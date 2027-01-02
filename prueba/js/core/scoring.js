/**
 * Motor de puntos: ÚNICA fuente de verdad del cálculo.
 * Lo usan la web (window.App.scoring) y los scripts/tests de Node (require).
 * Si cambia el reglamento, se cambia acá y nada más.
 *
 * Funciones puras: reciben el estado y devuelven estadísticas. No tocan el DOM.
 */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else {
        root.App = root.App || {};
        root.App.scoring = api;
    }
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // Reglamento (la web puede sobreescribirlo desde App.config)
    const RULES = {
        LICENSE_MAX: 5,
        FASTEST_LAP_TOP_N: 10,
        BONUS_POINT_VALUE: 1
    };

    function rules() {
        const cfg = (typeof self !== 'undefined' && self.App && self.App.config) || {};
        return { ...RULES, ...cfg };
    }

    const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
    const safeColor = c => (typeof c === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c.trim()) ? c.trim() : '#e10600');

    /** Total de ajustes manuales (sanciones/bonus). Acepta el formato viejo bonusPoints. */
    function adjustmentTotal(driver) {
        if (Array.isArray(driver.adjustments)) {
            return driver.adjustments.reduce((acc, a) => acc + (Number(a.points) || 0), 0);
        }
        return Number(driver.bonusPoints) || 0;
    }

    function adjustmentsOf(driver) {
        if (Array.isArray(driver.adjustments)) return driver.adjustments;
        const legacy = Number(driver.bonusPoints) || 0;
        return legacy ? [{ id: 'legacy', points: legacy, note: driver.bonusNote || 'Ajuste manual', date: null }] : [];
    }

    /** Los que más puestos ganaron desde la largada (solo los que terminaron; nada si nadie ganó puestos). */
    function comebackWinners(race) {
        if (!race || !race.grid) return [];
        const gains = (race.results || [])
            .filter(r => !r.dnf && race.grid[r.driverId])
            .map(r => ({ id: r.driverId, gain: race.grid[r.driverId] - r.position }));
        const best = Math.max(0, ...gains.map(g => g.gain));
        return best > 0 ? gains.filter(g => g.gain === best).map(g => g.id) : [];
    }

    /** Los que terminaron la carrera con puntos de incidente dentro del límite de "carrera limpia". */
    function cleanWinners(race) {
        if (!race || !race.cleanBonus || !race.incidentPoints) return [];
        const max = Number(race.cleanMaxPoints) || 0;
        return (race.results || [])
            .filter(r => !r.dnf && race.incidentPoints[r.driverId] !== undefined && race.incidentPoints[r.driverId] <= max)
            .map(r => r.driverId);
    }

    /** Puntos que suma cada piloto en una carrera: { driverId: pts }.
     *  Una carrera puede tener su propia tabla de puntos (ej: la Carrera 2 de grilla invertida). */
    function computeRacePoints(race, pointsSystem) {
        const R = rules();
        const pointsMap = {};
        const results = Array.isArray(race.results) ? race.results : [];
        if (Array.isArray(race.pointsSystem) && race.pointsSystem.length) pointsSystem = race.pointsSystem;

        results.forEach(res => {
            pointsMap[res.driverId] = res.dnf ? 0 : (pointsSystem[res.position - 1] || 0);
        });

        // Vuelta rápida: solo si terminó la carrera dentro del Top N
        if (race.flBonus && race.fastestLapDriverId) {
            const fl = results.find(r => r.driverId === race.fastestLapDriverId);
            if (fl && !fl.dnf && fl.position <= R.FASTEST_LAP_TOP_N) pointsMap[fl.driverId] += R.BONUS_POINT_VALUE;
        }

        // Pole: suma si el piloto participó de la carrera
        if (race.poleBonus && race.poleDriverId && pointsMap[race.poleDriverId] !== undefined) {
            pointsMap[race.poleDriverId] += R.BONUS_POINT_VALUE;
        }

        // Terminar la carrera: +1 a todos los que llegan
        if (race.finishBonus) results.forEach(res => { if (!res.dnf) pointsMap[res.driverId] += R.BONUS_POINT_VALUE; });

        // Mejor remontada: +1 al que más puestos ganó desde la largada (si hay empate, a todos)
        const comeback = comebackWinners(race);
        if (race.comebackBonus) comeback.forEach(id => { pointsMap[id] += R.BONUS_POINT_VALUE; });

        // Carrera limpia: +1 a los que terminan con pocos puntos de incidente (solo carreras con archivos del servidor)
        cleanWinners(race).forEach(id => { pointsMap[id] += R.BONUS_POINT_VALUE; });
        return pointsMap;
    }

    /** Desempate: puntos > victorias > cantidad de 2º, 3º, ... (countback) > VR > nombre. */
    function compareDrivers(a, b) {
        if (b.points !== a.points) return b.points - a.points;
        if (b.wins !== a.wins) return b.wins - a.wins;
        const len = Math.max(a.finishCounts.length, b.finishCounts.length);
        for (let i = 1; i < len; i++) {
            const diff = (b.finishCounts[i] || 0) - (a.finishCounts[i] || 0);
            if (diff !== 0) return diff;
        }
        if (b.fastestLaps !== a.fastestLaps) return b.fastestLaps - a.fastestLaps;
        return String(a.name).localeCompare(String(b.name));
    }

    /** Orden de las carreras: por fecha y, dentro de la fecha, Carrera 1 antes que Carrera 2. */
    function raceOrder(a, b) {
        return ((a.round || 0) - (b.round || 0)) || ((a.heat || 1) - (b.heat || 1));
    }

    function racesInOrder(state) {
        return [...(state.races || [])].sort(raceOrder);
    }

    /** Nombre para mostrar: "GP de Tsukuba" o "GP de Tsukuba · Carrera 2". */
    function raceLabel(race) {
        return race && race.heat ? `${race.circuit} · Carrera ${race.heat}` : (race ? race.circuit : '');
    }

    /**
     * Tabla completa. Incluye pilotos activos y también retirados que hayan
     * corrido o tengan ajustes (así la historia no se pierde).
     */
    function calculateStandings(state) {
        const R = rules();
        const races = racesInOrder(state);
        const participants = new Set();
        races.forEach(r => (r.results || []).forEach(res => participants.add(res.driverId)));

        const stats = {};
        (state.drivers || []).forEach(driver => {
            const adj = adjustmentTotal(driver);
            if (driver.active === false && !participants.has(driver.id) && adj === 0) return;
            stats[driver.id] = {
                id: driver.id,
                name: driver.name,
                team: driver.team || '',
                color: safeColor(driver.color),
                number: driver.number ?? null,
                active: driver.active !== false,
                licensePoints: clamp(Number(driver.licensePoints ?? R.LICENSE_MAX), 0, R.LICENSE_MAX),
                adjustmentPoints: adj,
                adjustments: adjustmentsOf(driver),
                points: adj,
                racePoints: 0,
                wins: 0, podiums: 0, poles: 0, fastestLaps: 0,
                racesCount: 0, dnfs: 0,
                finishCounts: [],
                bestFinish: null,
                positionSum: 0,
                finishes: 0,
                historyPoints: [],
                historyPositions: []
            };
        });

        races.forEach(race => {
            const racePoints = computeRacePoints(race, state.pointsSystem);
            if (race.poleDriverId && stats[race.poleDriverId]) stats[race.poleDriverId].poles += 1;
            if (race.fastestLapDriverId && stats[race.fastestLapDriverId]) stats[race.fastestLapDriverId].fastestLaps += 1;

            (race.results || []).forEach(res => {
                const d = stats[res.driverId];
                if (!d) return;
                d.racesCount += 1;
                const pts = racePoints[res.driverId] || 0;
                d.points += pts;
                d.racePoints += pts;
                if (res.dnf) {
                    d.dnfs += 1;
                    return;
                }
                d.finishCounts[res.position] = (d.finishCounts[res.position] || 0) + 1;
                if (res.position === 1) d.wins += 1;
                if (res.position <= 3) d.podiums += 1;
                d.bestFinish = d.bestFinish === null ? res.position : Math.min(d.bestFinish, res.position);
                d.positionSum += res.position;
                d.finishes += 1;
            });

            // Foto del campeonato después de esta carrera
            Object.values(stats).sort(compareDrivers).forEach((d, idx) => {
                d.historyPoints.push(d.points);
                d.historyPositions.push(idx + 1);
            });
        });

        const ranked = Object.values(stats).sort(compareDrivers);
        const leaderPts = ranked.length ? ranked[0].points : 0;
        ranked.forEach((d, idx) => {
            d.position = idx + 1;
            d.gap = leaderPts - d.points;
            d.avgFinish = d.finishes ? d.positionSum / d.finishes : null;
            const hp = d.historyPositions;
            d.movement = hp.length >= 2 ? hp[hp.length - 2] - hp[hp.length - 1] : 0;
        });
        return ranked;
    }

    /** Campeonato de constructores agrupando por nombre de escudería. */
    function calculateConstructors(standings) {
        const teams = {};
        standings.forEach(d => {
            const name = (d.team || 'Privado').trim();
            const key = name.toLowerCase();
            if (!teams[key]) teams[key] = { name, color: d.color, points: 0, wins: 0, podiums: 0, drivers: [] };
            const t = teams[key];
            t.points += d.points;
            t.wins += d.wins;
            t.podiums += d.podiums;
            t.drivers.push(d.name);
        });
        const ranked = Object.values(teams).sort((a, b) =>
            b.points - a.points || b.wins - a.wins || b.podiums - a.podiums || a.name.localeCompare(b.name));
        const leader = ranked.length ? ranked[0].points : 0;
        ranked.forEach((t, i) => { t.position = i + 1; t.gap = leader - t.points; });
        return ranked;
    }

    /** Detalle carrera por carrera de un piloto (ficha del piloto). */
    function driverRaceLog(state, driverId) {
        return racesInOrder(state).map(race => {
            const res = (race.results || []).find(r => r.driverId === driverId);
            const pts = res ? (computeRacePoints(race, state.pointsSystem)[driverId] || 0) : 0;
            return {
                raceId: race.id,
                round: race.round,
                heat: race.heat || null,
                circuit: raceLabel(race),
                date: race.date,
                participated: !!res,
                position: res ? res.position : null,
                grid: res && race.grid ? race.grid[driverId] || null : null,
                dnf: res ? !!res.dnf : false,
                bestLap: res && res.bestLap ? res.bestLap : null,
                points: pts,
                pole: race.poleDriverId === driverId,
                fastestLap: race.fastestLapDriverId === driverId
            };
        });
    }

    function raceWinnerId(race) {
        const w = (race.results || []).find(r => r.position === 1 && !r.dnf);
        return w ? w.driverId : null;
    }

    /**
     * Calculadora de posiciones: para cada puesto en el que puede terminar `meId` en la próxima carrera,
     * en qué puestos tiene que terminar `rivalId` para que `meId` quede adelante en la tabla.
     * Arma una carrera hipotética y recalcula la tabla, así usa los puntos y el desempate reales
     * (puntos > victorias > 2º, 3º… > vueltas rápidas). No cuenta pole, vuelta rápida ni remontada.
     */
    function positionScenarios(state, meId, rivalId) {
        const standings = calculateStandings(state);
        const me = standings.find(d => d.id === meId), rival = standings.find(d => d.id === rivalId);
        if (!me || !rival || meId === rivalId) return null;
        const field = (state.drivers || []).filter(d => d.active !== false).map(d => d.id);
        [meId, rivalId].forEach(id => { if (!field.includes(id)) field.push(id); });
        const N = field.length;
        const races = racesInOrder(state);
        const last = races[races.length - 1];
        const rulesCfg = state.rules || {};
        const two = Number(rulesCfg.racesPerRound) === 2;
        const nextHeat = two && last && (last.heat || 1) === 1 ? 2 : 1;
        const nextRound = last ? (nextHeat === 2 ? last.round : last.round + 1) : 1;
        const race2 = rulesCfg.race2 || {};
        const points = nextHeat === 2 && Array.isArray(race2.pointsSystem) ? race2.pointsSystem : null;
        const finishBonus = !!(rulesCfg.finishBonus || (last && last.finishBonus));
        const others = field.filter(id => id !== meId && id !== rivalId);
        function ahead(myPos, rivalPos) {          // rivalPos === N: abandona
            const slots = new Array(N).fill(null);
            slots[myPos] = meId;
            if (rivalPos < N) slots[rivalPos] = rivalId;
            const rest = others.slice();
            for (let i = 0; i < N; i++) if (!slots[i] && rest.length) slots[i] = rest.shift();
            const results = slots.filter(Boolean).map((driverId, i) => ({ driverId, position: i + 1, dnf: false }));
            if (rivalPos >= N) results.push({ driverId: rivalId, position: N, dnf: true });
            results.forEach(r => { if (r.driverId !== rivalId || rivalPos < N) r.position = slots.indexOf(r.driverId) + 1; });
            const race = { id: '__calc', round: nextRound, heat: nextHeat, date: '9999-12-31', results,
                flBonus: false, poleBonus: false, finishBonus, ...(points ? { pointsSystem: points } : {}) };
            const after = calculateStandings({ ...state, races: [...(state.races || []), race] });
            return after.findIndex(d => d.id === meId) < after.findIndex(d => d.id === rivalId);
        }
        const rows = [];
        for (let i = 0; i < N; i++) {
            const opts = [];
            for (let j = 0; j <= N; j++) if (j !== i) opts.push(j);
            const ok = opts.filter(j => ahead(i, j));
            const pts = (points || state.pointsSystem || [])[i] || 0;
            let status, from = null, tieAt = null;
            if (ok.length === opts.length) status = 'always';
            else if (!ok.length) status = 'never';
            else {
                status = 'depends'; from = Math.min(...ok);
                // un puesto mejor que 'from' en el que empatan en puntos pero gana el rival por desempate
                const mine = me.points + pts + (finishBonus ? 1 : 0);
                for (const j of opts) {
                    if (j >= from) break;
                    const rp = rival.points + (((points || state.pointsSystem || [])[j]) || 0) + (finishBonus ? 1 : 0);
                    if (rp === mine) { tieAt = j; break; }
                }
            }
            rows.push({ position: i + 1, status, rivalFrom: from === null ? null : (from >= N ? 'dnf' : from + 1), tieAt: tieAt === null ? null : tieAt + 1 });
        }
        return { me: { id: me.id, name: me.name, points: me.points }, rival: { id: rival.id, name: rival.name, points: rival.points },
            gap: me.points - rival.points, field: N, nextHeat, twoRaces: two, rows };
    }

    /** Temporada terminada: ya se corrieron todas las fechas configuradas (totalRounds). */
    function seasonFinished(state) {
        const total = Number(state && state.totalRounds) || 0;
        return total > 0 && new Set((state.races || []).map(r => r.round)).size >= total;
    }

    /**
     * Foto compacta de una temporada terminada (para el Salón de la Fama).
     * La usan la web (Nueva temporada) y el build (temporadas archivadas en config).
     */
    function snapshotSeason(state, extra = {}) {
        const standings = calculateStandings(state).map(d => ({
            id: d.id, name: d.name, team: d.team, color: d.color, number: d.number,
            points: d.points, wins: d.wins, podiums: d.podiums, poles: d.poles,
            fastestLaps: d.fastestLaps, racesCount: d.racesCount, dnfs: d.dnfs
        }));
        return {
            title: state.title,
            pointsSystem: [...(state.pointsSystem || [])],
            standings,
            constructors: calculateConstructors(standings).map(t => ({ name: t.name, color: t.color, points: t.points, wins: t.wins })),
            // Con las vueltas y los toques (para la ficha y la carta de cada piloto); sin los incidentes del comisario
            races: (state.races || []).map(({ incidents, ...r }) => JSON.parse(JSON.stringify(r))),
            drivers: (state.drivers || []).map(d => ({ id: d.id, name: d.name, team: d.team, color: d.color, number: d.number ?? null,
                ...(d.carImage ? { carImage: d.carImage } : {}),
                active: d.active !== false, licensePoints: d.licensePoints ?? null,
                adjustments: (d.adjustments || []).map(a => ({ ...a })) })),
            ...extra
        };
    }

    return {
        RULES, adjustmentTotal, computeRacePoints, compareDrivers, calculateStandings,
        calculateConstructors, driverRaceLog, raceWinnerId, racesInOrder, raceOrder, raceLabel, snapshotSeason, seasonFinished, comebackWinners, cleanWinners, positionScenarios
    };
});
