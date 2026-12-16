/**
 * Une los resultados crudos de una temporada (data/raw/<season>/<circuito>/*.json)
 * con la configuración (config/*.json) y arma el estado que consume la web.
 */
const fs = require('fs');
const path = require('path');
const { parseSessionFilename, trackIdFrom, parseRace, findPole, qualifyingOrder, lapsPerDriver, contactsPerDriver, incidentsOf, mainCarModel } = require('./ac-parser');
const { snapshotSeason } = require('../../js/core/scoring');

const MANUAL_FILE = 'resultados.json';

function readJson(file) {
    // Algunos archivos de AC pueden venir con BOM
    return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
}

function titleCase(s) {
    return s.replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Lee una carpeta de circuito y devuelve sus sesiones agrupadas por tipo. */
function loadEventFolder(folderPath) {
    const sessions = {};
    for (const file of fs.readdirSync(folderPath)) {
        const meta = parseSessionFilename(file);
        if (!meta) continue;
        const entry = { file, meta, data: readJson(path.join(folderPath, file)) };
        (sessions[meta.type] = sessions[meta.type] || []).push(entry);
    }
    for (const list of Object.values(sessions)) list.sort((a, b) => a.meta.sortKey - b.meta.sortKey);
    const all = Object.values(sessions).flat();
    const firstKey = all.length ? Math.min(...all.map((s) => s.meta.sortKey)) : Infinity;
    return { sessions, firstKey };
}

/** Formato actual de piloto (convierte el viejo bonusPoints/bonusNote en un ajuste). */
function normalizeDriverConfig(d) {
    const { bonusPoints, bonusNote, ...rest } = d;
    const adjustments = Array.isArray(d.adjustments) ? d.adjustments
        : (Number(bonusPoints) ? [{ id: `adj_${d.id}_legacy`, points: Number(bonusPoints), note: bonusNote || 'Ajuste manual', date: null }] : []);
    return {
        ...rest,
        guids: d.guids || [],
        number: d.number === null || d.number === undefined || String(d.number).trim() === '' ? null : String(d.number).trim(),
        active: d.active !== false,
        licensePoints: d.licensePoints ?? 5,
        adjustments,
        carImage: typeof d.carImage === 'string' && d.carImage.trim() ? d.carImage.trim() : null,
    };
}

/**
 * Grilla de la Carrera 2: el resultado de la Carrera 1 invertido.
 * reverse: 'all' (o vacío) invierte a todos; un número N invierte solo los N primeros.
 * Los que abandonaron en la Carrera 1 largan atrás, en el orden en que quedaron.
 */
function reversedGrid(classification, reverse) {
    // Como el server de Assetto Corsa: se invierte el orden de llegada completo (los que abandonaron
    // quedan últimos en el resultado, así que con la grilla invertida entera largan adelante).
    // Comprobado con la pretemporada de Nürburgring: Kiwi abandonó la Carrera 1 y largó 1º la Carrera 2.
    const order = [...classification.filter((c) => !c.dnf), ...classification.filter((c) => c.dnf)].map((c) => c.guid);
    const n = Number(reverse) > 0 ? Math.min(Number(reverse), order.length) : order.length;
    return [...order.slice(0, n).reverse(), ...order.slice(n)];
}

function buildTournament({ rawDir, championship, drivers, rawRoot, configDir, includeManual = true, tracksDir }) {
    const warnings = [];
    const guidToId = {};
    const driverList = drivers.map((raw) => {
        const d = normalizeDriverConfig(raw);
        d.guids.forEach((g) => (guidToId[g] = d.id));
        return d;
    });

    const resolveDriver = (guid, name) => {
        if (guidToId[guid]) return guidToId[guid];
        const id = `guid_${guid}`;
        warnings.push(`Piloto sin registrar en config/drivers.json: "${name}" (${guid}). Se agregó automáticamente.`);
        driverList.push(normalizeDriverConfig({ id, guids: [guid], name: name || guid, team: 'Privado', color: '#9ca3af' }));
        guidToId[guid] = id;
        return id;
    };

    // Temporada recién creada: la carpeta puede no existir todavía
    const events = (fs.existsSync(rawDir) ? fs.readdirSync(rawDir, { withFileTypes: true }) : [])
        .filter((d) => d.isDirectory())
        .map((d) => {
            // Fecha cargada a mano (sin archivos del juego): <circuito>/resultados.json
            const manualFile = path.join(rawDir, d.name, MANUAL_FILE);
            if (fs.existsSync(manualFile)) {
                if (!includeManual) return { folder: d.name, sessions: {}, firstKey: Infinity };
                const manual = readJson(manualFile);
                const [y, mo, day] = String(manual.date).split('-');
                const [h, mi] = String(manual.time || '23:59').split(':');
                const pad = (n) => String(Number(n)).padStart(2, '0');
                return { folder: d.name, manual, sessions: {}, firstKey: Number(`${y}${pad(mo)}${pad(day)}${pad(h)}${pad(mi)}`) };
            }
            return { folder: d.name, ...loadEventFolder(path.join(rawDir, d.name)) };
        })
        .filter((e) => e.firstKey !== Infinity)
        .sort((a, b) => a.firstKey - b.firstKey);

    const races = [];
    const pendingRounds = [];
    // Nombre en el juego → piloto (para las repeticiones, que traen nombres y no Steam GUID)
    const nameToId = {};
    for (const d of driverList) nameToId[d.name.toLowerCase()] = d.id;
    for (const ev of events) {
        for (const ses of Object.values(ev.sessions || {}).flat()) {
            for (const r of (ses.data && ses.data.Result) || []) {
                if (r.DriverName && r.DriverGuid && guidToId[r.DriverGuid]) nameToId[r.DriverName.trim().toLowerCase()] = guidToId[r.DriverGuid];
            }
        }
    }

    events.forEach((ev, idx) => {
        const round = idx + 1;
        if (ev.manual) {
            const m = ev.manual;
            const known = new Set(driverList.map((d) => d.id));
            m.results.forEach((r) => { if (!known.has(r.driverId)) warnings.push(`Ronda ${round} (${m.circuit}): piloto desconocido "${r.driverId}" en ${MANUAL_FILE}.`); });
            races.push({
                id: `r_${championship.season}_${String(round).padStart(2, '0')}_${m.trackId}`,
                round,
                circuit: m.circuit || championship.trackNames?.[m.trackId] || `GP de ${titleCase(ev.folder)}`,
                trackId: m.trackId,
                folder: ev.folder,
                date: m.date,
                manual: true,
                raceLaps: null,
                sourceFile: `${ev.folder}/${MANUAL_FILE}`,
                fastestLapDriverId: m.fastestLapDriverId || '',
                fastestLapTime: null,
                poleDriverId: m.poleDriverId || '',
                poleTime: null,
                car: null,
                grid: null,
                qualiTimes: null,
                lapTimes: {},
                lapCuts: {},
                contacts: null,
                incidents: [],
                flBonus: !!championship.fastestLapBonus,
                poleBonus: !!championship.poleBonus,
                results: m.results.map((r, i) => ({
                    driverId: r.driverId,
                    position: r.position || i + 1,
                    dnf: !!r.dnf,
                    laps: null,
                    bestLap: null,
                    totalTime: null,
                })),
            });
            // Si hay una repetición procesada (scripts/replay.js), se completan tiempos y salidas de pista
            const replayFile = path.join(rawDir, ev.folder, 'replay.json');
            if (fs.existsSync(replayFile)) applyReplay(races[races.length - 1], readJson(replayFile), nameToId, warnings, round);
            return;
        }
        const anySession = Object.values(ev.sessions).flat()[0];
        const trackId = trackIdFrom(anySession.data.TrackName);
        const circuit = championship.trackNames?.[trackId] || `GP de ${titleCase(ev.folder)}`;
        const raceList = ev.sessions.RACE || [];

        if (raceList.length === 0) {
            warnings.push(`Ronda ${round} (${circuit}): no hay archivo *_RACE.json en "${ev.folder}". No suma puntos.`);
            pendingRounds.push({ round, circuit, trackId, folder: ev.folder, date: anySession.meta.date, reason: 'Falta el archivo de carrera (RACE)' });
            return;
        }
        // Formato de 2 carreras por fecha (racesPerRound: 2): Carrera 1 con la grilla de la clasificación
        // y Carrera 2 con la grilla invertida según cómo terminó la Carrera 1.
        const twoRaces = Number(championship.racesPerRound) === 2;
        if (raceList.length > 1 && !twoRaces) {
            warnings.push(`Ronda ${round} (${circuit}): hay ${raceList.length} archivos RACE, se usa el último (${raceList[raceList.length - 1].file}).`);
        }
        if (twoRaces && raceList.length > 2) {
            warnings.push(`Ronda ${round} (${circuit}): hay ${raceList.length} archivos RACE; se usan los dos últimos como Carrera 1 y Carrera 2.`);
        }
        if (twoRaces && raceList.length === 1) {
            warnings.push(`Ronda ${round} (${circuit}): falta la Carrera 2 (hay un solo archivo RACE).`);
        }

        const qualiList = ev.sessions.QUALIFY || [];
        const qualiSession = qualiList[qualiList.length - 1];
        const pole = findPole(qualiSession && qualiSession.data);
        const race2Cfg = championship.race2 || {};

        const buildRace = (raceSession, { heat = null, gridGuids = null, gridType = null } = {}) => {
            const parsed = parseRace(raceSession.data, { dnfMinLapsPct: championship.dnfMinLapsPct });
            const classified = parsed.classification.map((c) => c.guid);
            let grid = null;
            if (gridGuids) {
                const order = [...gridGuids.filter((g) => classified.includes(g)), ...classified.filter((g) => !gridGuids.includes(g))];
                grid = Object.fromEntries(order.map((g, i) => [resolveDriver(g), i + 1]));
            }
            // Clasificación: solo para la carrera que larga según la clasificación
            const qualiTimes = qualiSession && heat !== 2
                ? Object.fromEntries(qualifyingOrder(qualiSession.data).filter((q) => q.time && classified.includes(q.guid)).map((q) => [resolveDriver(q.guid), q.time]))
                : null;

            // Tiempos vuelta a vuelta (para el gráfico de ritmo)
            const laps = lapsPerDriver(raceSession.data);
            const lapTimes = {};
            const lapCuts = {};
            classified.forEach((g) => {
                const list = laps[g] || [];
                lapTimes[resolveDriver(g)] = list.map((l) => l.time);
                if (list.some((l) => l.cuts > 0)) lapCuts[resolveDriver(g)] = list.map((l) => l.cuts);
            });

            // Toques con otros autos y contra el muro (para la "limpieza" de las cartas)
            const events = contactsPerDriver(raceSession.data);
            const contacts = Object.fromEntries(classified.map((g) => [resolveDriver(g), events[g] || { car: 0, wall: 0 }]));
            // Incidentes agrupados (para el panel de comisario)
            // Si Brian subió el archivo del plugin de choques, la vuelta de cada choque es exacta
            const pluginFile = path.join(rawDir, ev.folder, raceSession.file.replace(/\.json$/i, '_CHOQUES.json'));
            let plugin = null;
            if (fs.existsSync(pluginFile)) {
                try { plugin = readJson(pluginFile); } catch (e) { warnings.push(`Ronda ${round}: no se pudo leer ${path.basename(pluginFile)}.`); }
            }
            const incidents = incidentsOf(raceSession.data, plugin).map(({ guids, ...x }) => ({ ...x, drivers: guids.map(resolveDriver) }));

            const race = {
                id: `r_${championship.season}_${String(round).padStart(2, '0')}_${trackId}${heat ? `_c${heat}` : ''}`,
                round,
                circuit,
                trackId,
                folder: ev.folder,
                date: raceSession.meta.date,
                raceLaps: parsed.raceLaps,
                sourceFile: `${ev.folder}/${raceSession.file}`,
                fastestLapDriverId: parsed.fastestLap ? resolveDriver(parsed.fastestLap.guid) : '',
                fastestLapTime: parsed.fastestLap ? parsed.fastestLap.time : null,
                poleDriverId: heat === 2 ? '' : (pole ? resolveDriver(pole.guid) : ''),
                poleTime: heat === 2 ? null : (pole ? pole.time : null),
                car: mainCarModel(raceSession.data),
                grid,
                qualiTimes,
                lapTimes,
                lapCuts,
                contacts,
                incidents,
                flBonus: heat === 2 ? (race2Cfg.fastestLapBonus ?? !!championship.fastestLapBonus) : !!championship.fastestLapBonus,
                poleBonus: heat === 2 ? false : !!championship.poleBonus,
                results: parsed.classification.map((c) => ({
                    driverId: resolveDriver(c.guid, c.name),
                    position: c.position,
                    dnf: c.dnf,
                    laps: c.laps,
                    bestLap: c.bestLap,
                    totalTime: c.totalTime,
                })),
            };
            if (championship.finishBonus) race.finishBonus = true;
            if (championship.comebackBonus) race.comebackBonus = true;
            if (heat) race.heat = heat;
            if (gridType) race.gridType = gridType;
            if (heat === 2 && Array.isArray(race2Cfg.pointsSystem) && race2Cfg.pointsSystem.length) race.pointsSystem = race2Cfg.pointsSystem;
            return { race, classified: parsed.classification };
        };

        // Grilla de largada = orden de la clasificación; los que corrieron sin clasificar largan al fondo
        const qualiGrid = qualiSession ? qualifyingOrder(qualiSession.data).map((q) => q.guid) : null;

        if (!twoRaces || raceList.length === 1) {
            const raceSession = raceList[raceList.length - 1];
            races.push(buildRace(raceSession, { heat: twoRaces ? 1 : null, gridGuids: qualiGrid }).race);
            return;
        }

        const [s1, s2] = raceList.slice(-2);
        const r1 = buildRace(s1, { heat: 1, gridGuids: qualiGrid });
        races.push(r1.race);
        races.push(buildRace(s2, { heat: 2, gridGuids: reversedGrid(r1.classified, race2Cfg.reverseGrid), gridType: 'reversed' }).race);
    });

    // Temporadas terminadas: se recalculan desde sus propios archivos crudos (Salón de la Fama)
    const pastSeasons = (championship.archivedSeasons || []).slice().reverse().map((arch) => {
        if (!rawRoot) return null;
        const dir = path.join(rawRoot, arch.season);
        if (!fs.existsSync(dir)) {
            warnings.push(`Temporada archivada "${arch.season}": no existe la carpeta data/raw/${arch.season}.`);
            return null;
        }
        // Pilotos tal como estaban al cerrar esa temporada (sanciones incluidas), si se guardaron
        const snapshotFile = configDir && path.join(configDir, 'seasons', `${arch.season}.drivers.json`);
        const seasonDrivers = snapshotFile && fs.existsSync(snapshotFile) ? readJson(snapshotFile) : drivers;
        const past = buildTournament({
            rawDir: dir,
            championship: { ...championship, ...arch, archivedSeasons: [] },
            drivers: seasonDrivers,
        });
        return snapshotSeason(past, { id: `season_${arch.season}`, season: arch.season, archivedAt: arch.archivedAt || null });
    }).filter(Boolean);

    // Reglamento: lo escrito (config/rules.md, opcional) y lo que sale de la configuración
    const rulesFile = configDir && path.join(configDir, 'rules.md');
    const rules = {
        text: rulesFile && fs.existsSync(rulesFile) ? fs.readFileSync(rulesFile, 'utf8') : '',
        fastestLapBonus: !!championship.fastestLapBonus,
        poleBonus: !!championship.poleBonus,
        dnfMinLapsPct: championship.dnfMinLapsPct ?? 0.5,
        finishBonus: !!championship.finishBonus,
        comebackBonus: !!championship.comebackBonus,
        // Formato: 1 o 2 carreras por fecha (la segunda con grilla invertida)
        racesPerRound: Number(championship.racesPerRound) === 2 ? 2 : 1,
        race2: Number(championship.racesPerRound) === 2 ? {
            pointsSystem: Array.isArray(championship.race2?.pointsSystem) && championship.race2.pointsSystem.length ? championship.race2.pointsSystem : null,
            fastestLapBonus: championship.race2?.fastestLapBonus ?? !!championship.fastestLapBonus,
            reverseGrid: Number(championship.race2?.reverseGrid) > 0 ? Number(championship.race2.reverseGrid) : 'all'
        } : null
    };

    return {
        title: championship.title,
        season: championship.season,
        pointsSystem: championship.pointsSystem,
        totalRounds: championship.totalRounds || null,
        ...(championship.testSeason ? { testSeason: true } : {}),
        drivers: driverList,
        races,
        pendingRounds,
        warnings,
        pastSeasons,
        rules,
        trackMaps: loadTrackMaps(tracksDir === undefined ? path.join(__dirname, '..', '..', 'assets', 'tracks') : tracksDir, races.map(r => r.trackId)),
    };
}

/**
 * Completa una fecha cargada a mano con lo que salió de la repetición (data/raw/.../replay.json):
 * tiempos de vuelta, mejor vuelta y salidas de pista. Los puntos no cambian: el resultado sigue
 * siendo el cargado a mano (si el orden de la repetición no coincide, se avisa).
 */
function applyReplay(race, rep, nameToId, warnings, round) {
    const ids = {};
    for (const c of rep.cars || []) {
        const id = nameToId[String(c.name).trim().toLowerCase()];
        if (id) ids[c.name] = id;
        else warnings.push(`Ronda ${round}: en la repetición hay un piloto que no se reconoce ("${c.name}").`);
    }
    const byId = Object.fromEntries((rep.cars || []).filter(c => ids[c.name]).map(c => [ids[c.name], c]));
    // Control: el orden de llegada de la repetición tiene que ser el cargado a mano
    const order = (rep.cars || []).filter(c => ids[c.name] && c.laps.length)
        .sort((a, b) => (b.laps.length - a.laps.length) || (a.finishTime - b.finishTime)).map(c => ids[c.name]);
    const manualOrder = race.results.filter(r => !r.dnf && byId[r.driverId]).sort((a, b) => a.position - b.position).map(r => r.driverId);
    if (order.slice(0, manualOrder.length).join() !== manualOrder.join()) {
        warnings.push(`Ronda ${round} (${race.circuit}): el orden de la repetición (${order.join(', ')}) no coincide con el cargado a mano.`);
    }
    race.replay = { recordedBy: nameToId[String(rep.recordedBy).toLowerCase()] || rep.recordedBy, source: rep.source || null };
    race.raceLaps = rep.laps || null;
    race.car = rep.model || race.car;
    for (const res of race.results) {
        const c = byId[res.driverId];
        if (!c || !c.laps.length) continue;
        race.lapTimes[res.driverId] = c.laps;
        res.laps = c.laps.length;
        res.bestLap = Math.min(...c.laps);
        res.totalTime = c.laps.length === rep.laps ? c.finishTime : null;
    }
    const fl = race.results.find(r => r.driverId === race.fastestLapDriverId);
    const bestAll = race.results.filter(r => r.bestLap).sort((a, b) => a.bestLap - b.bestLap)[0];
    race.fastestLapTime = fl && fl.bestLap ? fl.bestLap : (bestAll ? bestAll.bestLap : null);
    if (!race.fastestLapDriverId && bestAll) race.fastestLapDriverId = bestAll.driverId;
    // Trompos y salidas de pista (posición en el mundo de AC, para el mapa)
    race.offs = (rep.cars || []).filter(c => ids[c.name]).flatMap(c => (c.offs || []).map(o => ({ driverId: ids[c.name], ...o })))
        .sort((a, b) => a.ms - b.ms);
}

/**
 * Mapas de circuito: assets/tracks/<trackId>/map.png + map.ini (los dos salen de la carpeta
 * del circuito en Assetto Corsa: content/tracks/<pista>/map.png y data/map.ini).
 * Devuelve { [trackId]: { img, width, height, xOffset, zOffset, scale, margin } }.
 */
function loadTrackMaps(tracksDir, trackIds) {
    const out = {};
    if (!tracksDir || !fs.existsSync(tracksDir)) return out;
    for (const id of new Set(trackIds)) {
        const dir = path.join(tracksDir, id);
        const ini = path.join(dir, 'map.ini');
        if (!fs.existsSync(ini) || !fs.existsSync(path.join(dir, 'map.png'))) continue;
        const v = {};
        for (const line of fs.readFileSync(ini, 'utf8').split(/\r?\n/)) {
            const m = line.match(/^\s*([A-Z_]+)\s*=\s*([-\d.]+)/);
            if (m) v[m[1]] = Number(m[2]);
        }
        if (![v.WIDTH, v.HEIGHT, v.X_OFFSET, v.Z_OFFSET].every(Number.isFinite)) continue;
        out[id] = { img: `assets/tracks/${id}/map.png`, width: v.WIDTH, height: v.HEIGHT, xOffset: v.X_OFFSET, zOffset: v.Z_OFFSET,
            scale: v.SCALE_FACTOR || 1, margin: v.MARGIN || 0 };
    }
    return out;
}

module.exports = { loadTrackMaps, reversedGrid, buildTournament, loadEventFolder, readJson, normalizeDriverConfig };
