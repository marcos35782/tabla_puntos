/**
 * Estadísticas avanzadas (funciones puras, sin DOM):
 *  - trackRecords:  récords de pista (carrera y clasificación), todas las temporadas
 *  - comebacks:     posiciones ganadas/perdidas (grilla vs. llegada)
 *  - headToHead:    comparación entre dos pilotos
 *  - racePace:      ritmo vuelta a vuelta de una carrera
 * Usa los campos que genera el build a partir de Assetto Corsa:
 *   race.grid, race.qualiTimes, race.lapTimes, race.fastestLapTime, race.poleTime, race.car
 */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else {
        root.App = root.App || {};
        root.App.stats = api;
    }
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    const INVALID = 999999999;
    const validTime = t => typeof t === 'number' && t > 0 && t < INVALID;

    /** 'ks_mazda_mx5_cup' -> 'Mazda MX5 Cup' */
    function prettyCar(model) {
        if (!model) return '';
        return String(model)
            .replace(/^(ks|rss|vrc|acu|tc|urd|rt|csp)_/i, '')
            .split('_')
            .map(w => (/^[a-z]{1,3}\d|^\d|^(gt\d?|mx\d|gtr|amg|bmw|f\d+)$/i.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
            .join(' ');
    }

    function nameResolver(drivers) {
        const map = Object.fromEntries((drivers || []).map(d => [d.id, d.name]));
        return id => map[id] || 'Piloto desconocido';
    }

    /** Carreras de todas las temporadas con su contexto (temporada y nombres). */
    function allRaces(state) {
        const current = (state.races || []).map(race => ({ race, season: state.title, current: true, nameOf: nameResolver(state.drivers) }));
        const past = (state.pastSeasons || []).flatMap(s => (s.races || []).map(race => ({ race, season: s.title, seasonLabel: (n => n ? `Temporada ${n[1]}` : null)(String(s.season || s.id || '').match(/(\d+)$/)), current: false, nameOf: nameResolver(s.drivers) })));
        return [...current, ...past];
    }

    // ------------------------------------------------------------------
    // Récords de pista
    // ------------------------------------------------------------------
    function trackRecords(state) {
        const tracks = {};
        allRaces(state).forEach(({ race, season, seasonLabel, current, nameOf }) => {
            const key = `${race.trackId || race.circuit}|${race.car || ''}`;
            const t = tracks[key] = tracks[key] || {
                key, trackId: race.trackId || null, circuit: race.circuit, car: race.car || null,
                carName: prettyCar(race.car), races: 0, raceRecord: null, qualiRecord: null, lastDate: ''
            };
            t.races += 1;
            if (current) t.circuit = race.circuit; // el nombre vigente manda
            if ((race.date || '') > t.lastDate) t.lastDate = race.date || '';

            const entry = (time, driverId) => ({
                time, driverId, name: nameOf(driverId), date: race.date || '', round: race.round,
                season, seasonLabel, current, raceId: race.id
            });

            // Récord en carrera: la vuelta rápida válida (sin cortes) de cada carrera
            let rTime = race.fastestLapTime;
            let rDriver = race.fastestLapDriverId;
            if (!validTime(rTime)) {
                const best = (race.results || []).filter(r => validTime(r.bestLap)).sort((a, b) => a.bestLap - b.bestLap)[0];
                if (best) { rTime = best.bestLap; rDriver = best.driverId; }
            }
            if (validTime(rTime) && (!t.raceRecord || rTime < t.raceRecord.time)) t.raceRecord = entry(rTime, rDriver);

            if (validTime(race.poleTime) && (!t.qualiRecord || race.poleTime < t.qualiRecord.time)) {
                t.qualiRecord = entry(race.poleTime, race.poleDriverId);
            }
        });
        return Object.values(tracks).sort((a, b) => (b.lastDate || '').localeCompare(a.lastDate || '') || a.circuit.localeCompare(b.circuit));
    }

    /** IDs de carreras donde se marcó el récord vigente de esa pista. */
    function recordRaceIds(state) {
        const ids = new Set();
        trackRecords(state).forEach(t => { if (t.raceRecord) ids.add(t.raceRecord.raceId); });
        return ids;
    }

    // ------------------------------------------------------------------
    // Remontadas (grilla vs. llegada)
    // ------------------------------------------------------------------
    function raceGains(race) {
        if (!race.grid) return [];
        return (race.results || [])
            .filter(r => race.grid[r.driverId])
            .map(r => ({
                driverId: r.driverId,
                grid: race.grid[r.driverId],
                finish: r.position,
                dnf: !!r.dnf,
                gained: r.dnf ? null : race.grid[r.driverId] - r.position
            }));
    }

    function comebacks(state) {
        const perRace = [];
        const totals = {};
        (state.races || []).forEach(race => {
            const gains = raceGains(race);
            if (!gains.length) return;
            const best = gains.filter(g => g.gained > 0).sort((a, b) => b.gained - a.gained || a.finish - b.finish)[0] || null;
            perRace.push({ raceId: race.id, round: race.round, circuit: race.circuit, date: race.date, gains, best });
            gains.forEach(g => {
                const t = totals[g.driverId] = totals[g.driverId] || { driverId: g.driverId, gained: 0, races: 0, gridSum: 0, finishSum: 0, finishes: 0, bestGain: null };
                t.races += 1;
                t.gridSum += g.grid;
                if (g.gained === null) return;
                t.gained += g.gained;
                t.finishSum += g.finish;
                t.finishes += 1;
                if (!t.bestGain || g.gained > t.bestGain.gained) t.bestGain = { gained: g.gained, round: race.round, circuit: race.circuit, grid: g.grid, finish: g.finish };
            });
        });
        const ranking = Object.values(totals)
            .map(t => ({ ...t, avgGrid: t.races ? t.gridSum / t.races : null, avgFinish: t.finishes ? t.finishSum / t.finishes : null }))
            .sort((a, b) => b.gained - a.gained || (a.avgFinish || 99) - (b.avgFinish || 99));
        const biggest = perRace.flatMap(r => r.gains.filter(g => g.gained > 0).map(g => ({ ...g, round: r.round, circuit: r.circuit, date: r.date })))
            .sort((a, b) => b.gained - a.gained || a.finish - b.finish);
        return { perRace, ranking, biggest };
    }

    // ------------------------------------------------------------------
    // Cara a cara
    // ------------------------------------------------------------------
    function headToHead(state, aId, bId) {
        const side = () => ({ race: 0, quali: 0, bestLap: 0, points: 0, wins: 0, podiums: 0, dnfs: 0, finishes: 0, finishSum: 0 });
        const res = { a: side(), b: side(), shared: 0, details: [] };

        (state.races || []).forEach(race => {
            const ra = (race.results || []).find(r => r.driverId === aId);
            const rb = (race.results || []).find(r => r.driverId === bId);
            if (!ra || !rb) return;
            res.shared += 1;

            // Carrera: quien terminó adelante (un DNF pierde contra uno que terminó)
            let raceWinner = null;
            if (ra.dnf && !rb.dnf) raceWinner = 'b';
            else if (!ra.dnf && rb.dnf) raceWinner = 'a';
            else if (!ra.dnf && !rb.dnf) raceWinner = ra.position < rb.position ? 'a' : 'b';
            if (raceWinner) res[raceWinner].race += 1;

            // Clasificación
            let qualiWinner = null;
            if (race.grid && race.grid[aId] && race.grid[bId]) {
                qualiWinner = race.grid[aId] < race.grid[bId] ? 'a' : 'b';
                res[qualiWinner].quali += 1;
            }

            // Mejor vuelta en carrera
            let lapWinner = null;
            if (validTime(ra.bestLap) && validTime(rb.bestLap) && ra.bestLap !== rb.bestLap) {
                lapWinner = ra.bestLap < rb.bestLap ? 'a' : 'b';
                res[lapWinner].bestLap += 1;
            }

            [['a', ra], ['b', rb]].forEach(([k, r]) => {
                if (r.dnf) { res[k].dnfs += 1; return; }
                res[k].finishes += 1;
                res[k].finishSum += r.position;
                if (r.position === 1) res[k].wins += 1;
                if (r.position <= 3) res[k].podiums += 1;
            });

            res.details.push({
                raceId: race.id, round: race.round, circuit: race.circuit,
                a: { position: ra.position, dnf: !!ra.dnf, grid: race.grid ? race.grid[aId] || null : null, bestLap: ra.bestLap || null },
                b: { position: rb.position, dnf: !!rb.dnf, grid: race.grid ? race.grid[bId] || null : null, bestLap: rb.bestLap || null },
                raceWinner, qualiWinner, lapWinner
            });
        });

        ['a', 'b'].forEach(k => { res[k].avgFinish = res[k].finishes ? res[k].finishSum / res[k].finishes : null; });
        return res;
    }

    // ------------------------------------------------------------------
    // Ritmo de carrera
    // ------------------------------------------------------------------
    function mean(arr) { return arr.length ? arr.reduce((s, x) => s + x, 0) / arr.length : null; }
    function stdDev(arr) {
        if (arr.length < 2) return null;
        const m = mean(arr);
        return Math.sqrt(arr.reduce((s, x) => s + (x - m) ** 2, 0) / (arr.length - 1));
    }

    /**
     * Ritmo por piloto. Para promedio y constancia se descartan la vuelta 1 (largada)
     * y las vueltas 7% más lentas que la mejor del piloto (trompos, toques, boxes).
     */
    function racePace(race) {
        const lapTimes = race.lapTimes || {};
        const ids = Object.keys(lapTimes).filter(id => lapTimes[id].length);
        const finishOrder = Object.fromEntries((race.results || []).map(r => [r.driverId, r]));

        const drivers = ids.map(id => {
            const laps = lapTimes[id];
            const best = Math.min(...laps);
            const clean = laps.slice(1).filter(t => t <= best * 1.07);
            return {
                driverId: id,
                laps,
                best,
                bestLapNumber: laps.indexOf(best) + 1,
                avg: mean(clean),
                consistency: stdDev(clean),
                cleanLaps: clean.length,
                position: finishOrder[id] ? finishOrder[id].position : null,
                dnf: finishOrder[id] ? !!finishOrder[id].dnf : false
            };
        }).sort((a, b) => (a.position || 99) - (b.position || 99));

        // Posición al final de cada vuelta, por tiempo acumulado
        const maxLaps = Math.max(0, ...ids.map(id => lapTimes[id].length));
        const positions = Object.fromEntries(ids.map(id => [id, []]));
        const cumulative = Object.fromEntries(ids.map(id => [id, 0]));
        for (let lap = 0; lap < maxLaps; lap++) {
            const running = ids.filter(id => lapTimes[id][lap] !== undefined);
            running.forEach(id => { cumulative[id] += lapTimes[id][lap]; });
            running.sort((a, b) => cumulative[a] - cumulative[b]).forEach((id, i) => { positions[id][lap] = i + 1; });
            ids.filter(id => lapTimes[id][lap] === undefined).forEach(id => { positions[id][lap] = null; });
        }

        const ranked = drivers.filter(d => d.consistency !== null && d.cleanLaps >= 3);
        const mostConsistent = ranked.length ? ranked.reduce((a, b) => (b.consistency < a.consistency ? b : a)) : null;
        const fastestAvg = drivers.filter(d => d.avg).reduce((a, b) => (!a || b.avg < a.avg ? b : a), null);
        return { drivers, positions, maxLaps, mostConsistent, fastestAvg };
    }

    // ------------------------------------------------------------------
    // ¿Qué necesita para ser campeón?
    // ------------------------------------------------------------------

    /**
     * Escenarios matemáticos con R fechas por correr.
     * Máximo por fecha = puntos del 1º + bonus de pole y VR (si están activos).
     * Lo máximo que un piloto le puede descontar a otro en una fecha es ganar con pole y VR
     * mientras el otro sale 2º (P1 + bonus - P2).
     * Los empates en puntos se consideran "no asegurado" (se definirían por desempate).
     */
    function championScenarios(state, remaining, { scoring } = {}) {
        const S = scoring || (typeof self !== 'undefined' && self.App && self.App.scoring) || require('./scoring');
        const standings = S.calculateStandings(state);
        const R = Math.max(0, Math.floor(Number(remaining) || 0));
        const P = state.pointsSystem || [];
        const last = (state.races || [])[state.races.length - 1] || { flBonus: true, poleBonus: true };
        const bonus = (last.flBonus ? 1 : 0) + (last.poleBonus ? 1 : 0);
        const maxPerRace = (P[0] || 0) + bonus;
        const maxGain = maxPerRace - (P[1] || 0);
        const out = { remaining: R, maxPerRace, maxGain, finished: R === 0, drivers: [] };
        if (!standings.length) return out;

        const leader = standings[0];
        const rivalsOf = d => standings.filter(o => o.id !== d.id);

        out.drivers = standings.map(d => {
            const maxPossible = d.points + R * maxPerRace;
            const base = { id: d.id, name: d.name, points: d.points, position: d.position, maxPossible, gap: leader.points - d.points };

            if (d.id === leader.id) {
                const clinched = rivalsOf(d).every(o => o.points + R * maxPerRace < d.points);
                if (clinched) return { ...base, status: 'champion' };
                if (R === 0) return { ...base, status: 'tied' }; // empate en puntos al final: define el desempate
                // Para consagrarse en la PRÓXIMA fecha: después de ella, nadie puede alcanzarlo en las R-1 restantes
                const needs = rivalsOf(d)
                    .map(o => ({ id: o.id, name: o.name, need: (R - 1) * maxPerRace + 1 - (d.points - o.points) }))
                    // need > 0: tiene que sacarle esos puntos de ventaja; need <= 0: puede perder hasta |need|.
                    // En una fecha la diferencia entre dos pilotos se mueve como mucho maxPerRace
                    // (uno gana con pole y VR y el otro no suma).
                    .filter(x => x.need > -maxPerRace)
                    .sort((a, b) => b.need - a.need);
                const hardest = needs[0];
                return { ...base, status: 'leader', clinchNext: hardest ? { ...hardest, possible: hardest.need <= maxPerRace } : null, rivalsAlive: needs.map(n => n.name) };
            }

            if (R === 0 || maxPossible < leader.points) return { ...base, status: 'out' };
            // Depende de sí mismo: si gana todas con pole y VR, ningún rival lo alcanza
            const ownFate = rivalsOf(d).every(o => (o.points - d.points) < R * maxGain);
            if (ownFate) return { ...base, status: 'own' };
            // Necesita ayuda: aun ganando todo, el líder no puede sumar más que esto
            const leaderMax = d.points + R * maxPerRace - leader.points - 1;
            return { ...base, status: leaderMax >= 0 ? 'needs' : 'tie-only', leaderMax };
        });
        return out;
    }

    // ------------------------------------------------------------------
    // Objetivos por puesto (no solo el título)
    // ------------------------------------------------------------------

    /**
     * Qué resultados dan al menos x puntos en UNA fecha.
     * Devuelve el peor puesto que alcanza: sin bonus, con un bonus (pole o VR) y con los dos.
     * La pole suma aunque el piloto abandone; la VR solo si termina dentro del Top 10.
     */
    function resultsForPoints(x, pointsSystem, { pole = true, fl = true, flTopN = 10 } = {}) {
        const P = pointsSystem || [];
        const worstWith = extra => {
            let best = null;
            for (let k = 1; k <= Math.max(P.length, 1); k++) {
                if ((P[k - 1] || 0) + extra >= x) best = k;
            }
            return best;
        };
        const oneBonus = pole || fl ? 1 : 0;
        return {
            points: x,
            noBonus: x <= 0 ? null : worstWith(0),
            oneBonus: oneBonus ? (() => {
                const k = worstWith(1);
                // si el único bonus disponible es la VR, tiene que terminar en el Top N
                return k && !pole && k > flTopN ? Math.min(k, flTopN) : k;
            })() : null,
            twoBonus: pole && fl ? Math.min(worstWith(2) || 0, flTopN) || null : null,
            poleAlone: pole && x <= 1,
            possible: x <= (P[0] || 0) + (pole ? 1 : 0) + (fl ? 1 : 0)
        };
    }

    /**
     * Para cada piloto: mejor y peor puesto final posible, si su puesto ya está asegurado,
     * quiénes lo pueden pasar, cuántos puntos necesita en la PRÓXIMA fecha para asegurarlo
     * y qué necesita para pasar al de adelante.
     * Criterio conservador: los empates en puntos se toman como "no asegurado".
     */
    function positionGoals(state, remaining, { scoring } = {}) {
        const S = scoring || (typeof self !== 'undefined' && self.App && self.App.scoring) || require('./scoring');
        const standings = S.calculateStandings(state);
        const R = Math.max(0, Math.floor(Number(remaining) || 0));
        const P = state.pointsSystem || [];
        const last = (state.races || [])[state.races.length - 1] || { flBonus: true, poleBonus: true };
        const flags = { pole: !!last.poleBonus, fl: !!last.flBonus, flTopN: 10 };
        const M = (P[0] || 0) + (flags.pole ? 1 : 0) + (flags.fl ? 1 : 0); // máximo por fecha

        return standings.map((d, idx) => {
            const others = standings.filter(o => o.id !== d.id);
            // Seguro adelante: aunque él sume todo y el otro nada, no lo alcanza
            const surelyAhead = others.filter(o => o.points > d.points + R * M);
            // Pueden terminar adelante: los que ya están adelante o lo pueden alcanzar
            const canBeAhead = others.filter(o => o.points + R * M >= d.points);
            const bestPos = surelyAhead.length + 1;
            const worstPos = canBeAhead.length + 1;
            const threats = others
                .filter(o => standings.indexOf(o) > idx && o.points + R * M >= d.points)
                .map(o => ({ id: o.id, name: o.name, gap: d.points - o.points }));

            // Asegurar el puesto actual ya en la próxima fecha (aunque los de atrás sumen todo lo que queda)
            let keep = null;
            if (R > 0 && threats.length) {
                const x = Math.max(...threats.map(t => d.points - t.gap + R * M - d.points + 1));
                keep = { position: idx + 1, ...resultsForPoints(x, P, flags), mainThreat: threats.reduce((a, b) => (b.gap < a.gap ? b : a)) };
            }

            // Pasar al de adelante
            let climb = null;
            const above = standings[idx - 1];
            if (R > 0 && above) {
                const gain = above.points - d.points + 1; // estrictamente adelante
                const possible = gain <= R * M;
                // Con 1 fecha: si él gana con pole y VR, cuánto puede sumar como máximo el de adelante
                const rivalMax = R === 1 ? M - gain : null;
                climb = { id: above.id, name: above.name, position: idx, gain, possible, rivalMax };
            }

            return {
                id: d.id, name: d.name, points: d.points, position: idx + 1,
                bestPos, worstPos, secured: bestPos === worstPos, threats, keep, climb
            };
        });
    }

    // ------------------------------------------------------------------
    // Cartas de piloto: puntajes de 40 a 99 calculados con los datos de la temporada
    // ------------------------------------------------------------------
    const RATING_KEYS = [
        { key: 'pace', label: 'Ritmo', weight: 0.3 },
        { key: 'quali', label: 'Clasificación', weight: 0.2 },
        { key: 'consistency', label: 'Constancia', weight: 0.15 },
        { key: 'clean', label: 'Limpieza', weight: 0.15 },
        { key: 'racecraft', label: 'Remontada', weight: 0.2 }
    ];
    const clampRating = v => Math.max(40, Math.min(99, Math.round(v)));

    /**
     * Puntajes por piloto. Cada uno sale de algo concreto:
     *  - Ritmo: qué tan cerca estuvo su mejor vuelta de la más rápida de cada carrera
     *  - Clasificación: lugar promedio en la grilla de largada
     *  - Constancia: qué tan parejas fueron sus vueltas (sin la primera ni las vueltas con problemas)
     *  - Limpieza: toques por carrera (con autos o contra el muro)
     *  - Remontada: puestos ganados o perdidos entre la largada y la llegada
     * Devuelve { [driverId]: { overall, races, pace, quali, consistency, clean, racecraft, best } }.
     */
    function driverRatings(state) {
        const acc = {};
        const get = id => (acc[id] = acc[id] || { races: 0, gap: [], grid: [], cv: [], contacts: [], gain: [] });
        for (const race of state.races || []) {
            const valid = (race.results || []).filter(r => r.bestLap > 0);
            const fastest = Math.min(...valid.map(r => r.bestLap));
            for (const res of race.results || []) {
                const a = get(res.driverId);
                a.races++;
                if (res.bestLap > 0 && Number.isFinite(fastest)) a.gap.push(res.bestLap / fastest - 1);
                // Con grilla invertida (Carrera 2) la largada es por regla: no cuenta para clasificación ni remontada
                const grid = race.gridType !== 'reversed' && race.grid && race.grid[res.driverId];
                if (grid) {
                    a.grid.push(grid);
                    if (!res.dnf && res.position) a.gain.push(grid - res.position);
                }
                const laps = (race.lapTimes && race.lapTimes[res.driverId]) || [];
                const best = Math.min(...laps);
                const clean = laps.slice(1).filter(t => t > 0 && t < best * 1.07);
                if (clean.length >= 3) {
                    const m = mean(clean);
                    a.cv.push(Math.sqrt(mean(clean.map(t => (t - m) ** 2))) / m);
                }
                const c = race.contacts && race.contacts[res.driverId];
                if (c) a.contacts.push((c.car || 0) + (c.wall || 0));
            }
        }
        const out = {};
        for (const [id, a] of Object.entries(acc)) {
            const r = {
                pace: a.gap.length ? clampRating(99 - mean(a.gap) * 100 * 4) : null,
                quali: a.grid.length ? clampRating(100 - (mean(a.grid) - 1) * 8) : null,
                consistency: a.cv.length ? clampRating(100 - mean(a.cv) * 100 * 12) : null,
                clean: a.contacts.length ? clampRating(100 - mean(a.contacts) * 4) : null,
                racecraft: a.gain.length ? clampRating(80 + mean(a.gain) * 8) : null
            };
            const used = RATING_KEYS.filter(k => r[k.key] !== null);
            if (!used.length) continue;
            const weight = used.reduce((s, k) => s + k.weight, 0);
            const overall = clampRating(used.reduce((s, k) => s + r[k.key] * k.weight, 0) / weight);
            const best = used.slice().sort((x, y) => r[y.key] - r[x.key])[0].key;
            out[id] = { overall, races: a.races, best, ...r };
        }
        return out;
    }

    /** Carreras en orden de fecha (las más viejas primero). */
    function chronological(state) {
        return (state.races || []).slice().sort((a, b) => ((a.round || 0) - (b.round || 0)) || ((a.heat || 1) - (b.heat || 1)));
    }

    /**
     * Piloto de la fecha: la carta con los números de UNA carrera.
     * Si empatan, gana el que terminó más adelante. Devuelve { driverId, rating, ranking } o null.
     */
    function raceOfTheDay(state, raceId) {
        const race = (state.races || []).find(r => r.id === raceId);
        if (!race || !(race.results || []).length) return null;
        // Con 2 carreras por fecha, el piloto de la fecha sale de las dos
        const day = race.heat ? (state.races || []).filter(r => r.round === race.round && r.heat) : [race];
        const ratings = driverRatings({ ...state, races: day });
        const pos = id => day.reduce((sum, r) => {
            const x = (r.results || []).find(y => y.driverId === id);
            return sum + (x && !x.dnf ? x.position : 99);
        }, 0);
        const ranking = Object.entries(ratings)
            .map(([driverId, rating]) => ({ driverId, rating }))
            .sort((a, b) => b.rating.overall - a.rating.overall || pos(a.driverId) - pos(b.driverId));
        return ranking.length ? { driverId: ranking[0].driverId, rating: ranking[0].rating, ranking, races: day } : null;
    }

    /**
     * Cuánto cambió cada carta con la última carrera: { [driverId]: diferencia }.
     * Se calcula solo, comparando la temporada completa contra la temporada sin la última fecha.
     * Un piloto que se estrenó en la última fecha queda como 'new'.
     */
    function ratingTrend(state) {
        const races = chronological(state);
        // La última fecha con datos de pista (una cargada a mano no cambia las cartas)
        const measured = races.filter(r => !r.manual);
        const lastRound = measured.length ? measured[measured.length - 1].round : null;
        const before_ = races.filter(r => r.round !== lastRound);
        if (!before_.length) return {};
        const now = driverRatings({ ...state, races });
        const before = driverRatings({ ...state, races: before_ });
        const out = {};
        for (const id of Object.keys(now)) out[id] = before[id] ? now[id].overall - before[id].overall : 'new';
        return out;
    }

    /**
     * Títulos de temporadas anteriores (Salón de la Fama): { [driverId]: [{ season, label }] }, de la más vieja a la más nueva.
     * El campeón de cada temporada cerrada es el primero de su tabla final.
     */
    function championships(state) {
        const out = {};
        const seasons = (state.pastSeasons || []).slice().reverse();   // se guardan de la más nueva a la más vieja
        for (const s of seasons) {
            const champ = (s.standings || []).find(d => (d.racesCount || 0) > 0 || d.points > 0);
            if (!champ) continue;
            const part = String(s.title || '').split(/\s+-\s+/)[1];
            const label = part ? part.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase()) : `Temporada ${s.season || ''}`.trim();
            (out[champ.id] = out[champ.id] || []).push({ season: s.season || s.id, label });
        }
        return out;
    }

    const ACHIEVEMENTS = [
        { id: 'perfect', title: 'Carrera perfecta', desc: 'Pole, victoria y vuelta rápida', icon: '🏆' },
        { id: 'comeback', title: 'Remontada', desc: 'Ganó 3 puestos o más desde la largada', icon: '🚀' },
        { id: 'clean', title: 'Carrera limpia', desc: 'Terminó sin ningún toque', icon: '✨' },
        { id: 'streak', title: 'Racha', desc: 'Victorias seguidas', icon: '🔥' }
    ];

    /**
     * Logros de cada piloto en la temporada: { [driverId]: [{ id, title, desc, icon, count, races: [{ id, circuit, detail }] }] }.
     * La racha cuenta 2 o más victorias en fechas seguidas.
     */
    function achievements(state) {
        const out = {};
        const add = (driverId, id, race, detail) => {
            const list = (out[driverId] = out[driverId] || []);
            let a = list.find(x => x.id === id);
            if (!a) {
                a = { ...ACHIEVEMENTS.find(x => x.id === id), count: 0, races: [] };
                list.push(a);
            }
            a.count++;
            a.races.push({ id: race.id, circuit: race.heat ? `${race.circuit} (C${race.heat})` : race.circuit, detail: detail || '' });
        };
        const races = chronological(state);
        for (const race of races) {
            const winner = (race.results || []).find(r => r.position === 1 && !r.dnf);
            if (winner && race.poleDriverId === winner.driverId && race.fastestLapDriverId === winner.driverId) add(winner.driverId, 'perfect', race);
            for (const r of race.results || []) {
                if (r.dnf) continue;
                const grid = race.gridType !== 'reversed' && race.grid && race.grid[r.driverId];
                if (grid && grid - r.position >= 3) add(r.driverId, 'comeback', race, `del ${grid}º al ${r.position}º`);
                const c = race.contacts && race.contacts[r.driverId];
                if (c && !c.car && !c.wall) add(r.driverId, 'clean', race);
            }
        }
        // Rachas de victorias seguidas
        let current = null, run = [];
        const close = () => {
            if (current && run.length >= 2) {
                add(current, 'streak', run[run.length - 1], `${run.length} seguidas: ${run.map(r => r.circuit.replace(/^GP de /, '')).join(', ')}`);
            }
        };
        for (const race of races) {
            const winner = (race.results || []).find(r => r.position === 1 && !r.dnf);
            const id = winner ? winner.driverId : null;
            if (id && id === current) run.push(race);
            else { close(); current = id; run = id ? [race] : []; }
        }
        close();
        for (const list of Object.values(out)) list.sort((a, b) => ACHIEVEMENTS.findIndex(x => x.id === a.id) - ACHIEVEMENTS.findIndex(x => x.id === b.id));
        return out;
    }

    // ------------------------------------------------------------------
    // Resumen de temporada (estilo "Wrapped") de un piloto
    // ------------------------------------------------------------------
    /**
     * Todo lo que cuentan las tarjetas del resumen. `scoring` es App.scoring (para la tabla).
     * Devuelve null si el piloto no corrió en la temporada.
     */

    /**
     * Premios de la temporada: quién se destacó en cosas puntuales.
     * Choques y remontadas salen de las carreras con archivos de Assetto Corsa
     * (las cargadas a mano no tienen esos datos). Si hay empate, el premio es compartido.
     * Devuelve [{ key, emoji, title, desc, winners: [{ id, name, value, text }] }].
     */
    const AWARDS = [
        { key: 'clean', emoji: '🧼', title: 'El más limpio', desc: 'Menos toques por carrera' },
        { key: 'crash', emoji: '💥', title: 'Imán de choques', desc: 'Más toques por carrera' },
        { key: 'wall', emoji: '🧱', title: 'Amigo del muro', desc: 'Más golpes contra el muro' },
        { key: 'overtakes', emoji: '🚀', title: 'El que más adelantó', desc: 'Más puestos ganados en carrera' },
        { key: 'steady', emoji: '🎯', title: 'El más constante', desc: 'Las vueltas más parejas' },
        { key: 'quali', emoji: '⏱️', title: 'Rey del sábado', desc: 'Mejor largada promedio' },
        { key: 'fl', emoji: '⚡', title: 'Vuelta rápida', desc: 'Más vueltas rápidas' },
        { key: 'dnf', emoji: '🍀', title: 'Mala suerte', desc: 'Más abandonos' }
    ];
    function seasonAwards(state) {
        const names = Object.fromEntries((state.drivers || []).map(d => [d.id, d.name]));
        const races = chronological(state);
        const acc = {};
        const get = id => (acc[id] = acc[id] || { races: 0, dataRaces: 0, car: 0, wall: 0, gained: 0, grids: [], fl: 0, dnf: 0 });
        for (const race of races) {
            for (const res of race.results || []) {
                const a = get(res.driverId);
                a.races++;
                if (res.dnf) a.dnf++;
                if (race.fastestLapDriverId === res.driverId) a.fl++;
                if (race.contacts) {
                    const c = race.contacts[res.driverId] || {};
                    a.dataRaces++;
                    a.car += c.car || 0; a.wall += c.wall || 0;
                }
                const grid = race.gridType !== 'reversed' && race.grid && race.grid[res.driverId];
                if (grid && !race.manual) {
                    a.grids.push(grid);
                    if (!res.dnf && res.position && grid > res.position) a.gained += grid - res.position;
                }
            }
        }
        const ratings = driverRatings(state);
        const ids = Object.keys(acc);
        const maxData = Math.max(0, ...ids.map(id => acc[id].dataRaces));
        const maxRaces = Math.max(0, ...ids.map(id => acc[id].races));
        // Para los promedios hay que haber corrido una parte de las carreras
        const regular = id => acc[id].dataRaces >= Math.max(2, Math.ceil(maxData / 3));
        const regularAll = id => acc[id].races >= Math.max(2, Math.ceil(maxRaces / 2));
        const one = n => (Math.round(n * 10) / 10).toString().replace('.', ',');
        const pick = (key, list, value, better, text) => {
            const vals = list.map(id => ({ id, value: value(id) })).filter(x => x.value !== null && Number.isFinite(x.value));
            if (!vals.length) return null;
            const top = better === 'min' ? Math.min(...vals.map(x => x.value)) : Math.max(...vals.map(x => x.value));
            const winners = vals.filter(x => Math.abs(x.value - top) < 1e-9).map(x => ({ id: x.id, name: names[x.id] || x.id, value: x.value, text: text(x.value, x.id) }));
            return { ...AWARDS.find(a => a.key === key), winners };
        };
        const touches = id => acc[id].dataRaces ? (acc[id].car + acc[id].wall) / acc[id].dataRaces : null;
        const avgGrid = id => acc[id].grids.length >= 2 ? acc[id].grids.reduce((s, x) => s + x, 0) / acc[id].grids.length : null;
        const out = [
            maxData ? pick('clean', ids.filter(regular), touches, 'min', v => `${one(v)} toques por carrera`) : null,
            maxData ? pick('crash', ids.filter(regular), touches, 'max', (v, id) => `${one(v)} toques por carrera (${acc[id].car + acc[id].wall} en total)`) : null,
            pick('wall', ids, id => acc[id].wall || null, 'max', v => `${v} ${v === 1 ? 'golpe' : 'golpes'} contra el muro`),
            pick('overtakes', ids, id => acc[id].gained || null, 'max', v => `${v} ${v === 1 ? 'puesto ganado' : 'puestos ganados'}`),
            pick('steady', ids.filter(regularAll), id => ratings[id] && ratings[id].consistency !== null ? ratings[id].consistency : null, 'max', v => `${v} de constancia`),
            pick('quali', ids.filter(regularAll), avgGrid, 'min', v => `larga ${one(v)}º en promedio`),
            pick('fl', ids, id => acc[id].fl || null, 'max', v => `${v} ${v === 1 ? 'vuelta rápida' : 'vueltas rápidas'}`),
            pick('dnf', ids, id => acc[id].dnf || null, 'max', v => `${v} ${v === 1 ? 'abandono' : 'abandonos'}`)
        ];
        // El más limpio y el imán de choques no pueden ser el mismo (pasa si corrió uno solo)
        return out.filter(a => a && a.winners.length && a.winners.length < ids.length);
    }

    function seasonWrapped(state, driverId, scoring) {
        const races = chronological(state);
        const mine = races.map(r => ({ race: r, res: (r.results || []).find(x => x.driverId === driverId) })).filter(x => x.res);
        if (!mine.length) return null;
        const standings = scoring.calculateStandings(state);
        const me = standings.find(d => d.id === driverId);
        if (!me) return null;
        const idx = standings.indexOf(me);
        const pointsOf = r => (scoring.computeRacePoints(r, state.pointsSystem) || {})[driverId] || 0;
        const label = r => (scoring.raceLabel ? scoring.raceLabel(r) : r.circuit);

        // Mejor carrera: más puntos; a igualdad, mejor puesto y más reciente
        const scored = mine.map(x => ({ ...x, pts: pointsOf(x.race) }));
        const best = scored.slice().sort((a, b) => (b.pts - a.pts) || ((a.res.dnf ? 99 : a.res.position) - (b.res.dnf ? 99 : b.res.position)) || (races.indexOf(b.race) - races.indexOf(a.race)))[0];

        // Cruces contra cada rival y cuántas veces terminaron pegados
        const versus = {};
        for (const { race, res } of mine) {
            const fin = (race.results || []).filter(x => !x.dnf).sort((a, b) => a.position - b.position);
            const i = fin.findIndex(x => x.driverId === driverId);
            for (const o of race.results || []) {
                if (o.driverId === driverId) continue;
                const v = versus[o.driverId] = versus[o.driverId] || { won: 0, lost: 0, adjacent: 0 };
                const a = res.dnf ? 99 : res.position, b = o.dnf ? 99 : o.position;
                if (a < b) v.won += 1; else if (b < a) v.lost += 1;
            }
            if (i >= 0) [fin[i - 1], fin[i + 1]].forEach(o => { if (o) versus[o.driverId].adjacent += 1; });
        }
        const nameOf = id => (standings.find(d => d.id === id) || {}).name || id;
        const pts = id => (standings.find(d => d.id === id) || {}).points || 0;
        const list = Object.entries(versus).map(([id, v]) => ({ id, name: nameOf(id), ...v, meetings: v.won + v.lost, gap: pts(id) - me.points }));
        // Rival: con quien más peleó (terminaron pegados), y a igualdad el más cercano en la tabla
        const rival = list.filter(v => v.meetings >= 2).sort((a, b) => (b.adjacent - a.adjacent) || (Math.abs(a.gap) - Math.abs(b.gap)))[0] || null;
        // Víctima: al que más le ganó (al menos 3 cruces y ganando la mayoría), distinto del rival
        const victim = list.filter(v => v.meetings >= 3 && v.won > v.lost && (!rival || v.id !== rival.id))
            .sort((a, b) => ((b.won - b.lost) - (a.won - a.lost)) || (b.won - a.won))[0] || null;
        const second = victim ? list.filter(v => v.meetings >= 3 && v.won > v.lost && v.id !== victim.id && (!rival || v.id !== rival.id))
            .sort((a, b) => ((b.won - b.lost) - (a.won - a.lost)))[0] || null : null;

        const finished = mine.filter(x => !x.res.dnf);
        const finishes = finished.map(x => x.res.position);
        const bestLap = mine.filter(x => validTime(x.res.bestLap)).sort((a, b) => a.res.bestLap - b.res.bestLap)[0];
        const ratings = driverRatings(state)[driverId] || null;
        const podiumRaces = finished.filter(x => x.res.position <= 3).map(x => ({ circuit: x.race.circuit, label: label(x.race), position: x.res.position }));
        const winRaces = finished.filter(x => x.res.position === 1).map(x => x.race.circuit);
        const poleRaces = mine.filter(x => x.race.poleDriverId === driverId).map(x => x.race.circuit);
        const debut = races[0] && mine[0].race !== races[0] ? { circuit: mine[0].race.circuit, label: label(mine[0].race), position: mine[0].res.position, dnf: !!mine[0].res.dnf } : null;
        const rounds = new Set(races.map(r => r.round)).size;
        const myRounds = new Set(mine.map(x => x.race.round)).size;
        const ahead = standings[idx - 1] || null;
        const podiumGap = idx >= 3 ? standings[2].points - me.points : null;
        return {
            id: driverId, name: me.name, team: me.team, color: me.color, number: me.number || '',
            season: String(state.title || '').split(/\s+-\s+/)[1] || 'Temporada',
            position: me.position, points: me.points, wins: me.wins || 0, podiums: me.podiums || 0,
            poles: poleRaces.length, fastestLaps: mine.filter(x => x.race.fastestLapDriverId === driverId).length,
            champion: idx === 0, ahead: ahead ? { name: ahead.name, gap: ahead.points - me.points } : null,
            lead: idx === 0 && standings[1] ? { name: standings[1].name, gap: me.points - standings[1].points } : null,
            podiumGap, races: mine.length, rounds, myRounds,
            finished: finished.length, dnfs: mine.length - finished.length,
            worst: finishes.length ? Math.max(...finishes) : null, avgFinish: finishes.length ? finishes.reduce((s, x) => s + x, 0) / finishes.length : null,
            laps: mine.every(x => Number.isFinite(x.res.laps)) ? mine.reduce((s, x) => s + x.res.laps, 0) : null,
            scoredEvery: scored.every(x => x.pts > 0),
            best: best ? { circuit: best.race.circuit, label: label(best.race), position: best.res.position, dnf: !!best.res.dnf, points: best.pts, fastestLap: best.race.fastestLapDriverId === driverId, pole: best.race.poleDriverId === driverId } : null,
            rival, victim, victim2: second,
            bestLap: bestLap ? { time: bestLap.res.bestLap, circuit: bestLap.race.circuit } : null,
            ratings, podiumRaces, winRaces, poleRaces, debut,
            awards: seasonAwards(state).filter(a => a.winners.some(x => x.id === driverId)).map(a => ({ ...a, mine: a.winners.find(x => x.id === driverId), shared: a.winners.length > 1 }))
        };
    }

    return {
        seasonWrapped, seasonAwards, AWARDS, prettyCar, allRaces, trackRecords, recordRaceIds, raceGains, comebacks, headToHead, racePace,
        championScenarios, resultsForPoints, positionGoals, driverRatings, RATING_KEYS,
        raceOfTheDay, ratingTrend, achievements, ACHIEVEMENTS, championships
    };
});
