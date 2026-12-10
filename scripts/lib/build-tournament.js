/**
 * Une los resultados crudos de una temporada (data/raw/<season>/<circuito>/*.json)
 * con la configuración (config/*.json) y arma el estado que consume la web.
 */
const fs = require('fs');
const path = require('path');
const { parseSessionFilename, trackIdFrom, parseRace, findPole, qualifyingOrder, lapsPerDriver, contactsPerDriver, incidentsOf, mainCarModel } = require('./ac-parser');
const { snapshotSeason } = require('../../js/core/scoring');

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

function buildTournament({ rawDir, championship, drivers, rawRoot, configDir }) {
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
        .map((d) => ({ folder: d.name, ...loadEventFolder(path.join(rawDir, d.name)) }))
        .filter((e) => e.firstKey !== Infinity)
        .sort((a, b) => a.firstKey - b.firstKey);

    const races = [];
    const pendingRounds = [];

    events.forEach((ev, idx) => {
        const round = idx + 1;
        const anySession = Object.values(ev.sessions).flat()[0];
        const trackId = trackIdFrom(anySession.data.TrackName);
        const circuit = championship.trackNames?.[trackId] || `GP de ${titleCase(ev.folder)}`;
        const raceList = ev.sessions.RACE || [];

        if (raceList.length === 0) {
            warnings.push(`Ronda ${round} (${circuit}): no hay archivo *_RACE.json en "${ev.folder}". No suma puntos.`);
            pendingRounds.push({ round, circuit, trackId, folder: ev.folder, date: anySession.meta.date, reason: 'Falta el archivo de carrera (RACE)' });
            return;
        }
        if (raceList.length > 1) {
            warnings.push(`Ronda ${round} (${circuit}): hay ${raceList.length} archivos RACE, se usa el último (${raceList[raceList.length - 1].file}).`);
        }

        const raceSession = raceList[raceList.length - 1];
        const qualiList = ev.sessions.QUALIFY || [];
        const qualiSession = qualiList[qualiList.length - 1];

        const parsed = parseRace(raceSession.data, { dnfMinLapsPct: championship.dnfMinLapsPct });
        const pole = findPole(qualiSession && qualiSession.data);

        // Grilla de largada = orden de la clasificación; los que corrieron sin clasificar largan al fondo
        const classified = parsed.classification.map((c) => c.guid);
        const qualiOrder = qualifyingOrder(qualiSession && qualiSession.data).map((q) => q.guid).filter((g) => classified.includes(g));
        const gridOrder = [...qualiOrder, ...classified.filter((g) => !qualiOrder.includes(g))];
        const grid = qualiSession ? Object.fromEntries(gridOrder.map((g, i) => [resolveDriver(g), i + 1])) : null;
        const qualiTimes = qualiSession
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
        const incidents = incidentsOf(raceSession.data).map(({ guids, ...x }) => ({ ...x, drivers: guids.map(resolveDriver) }));

        races.push({
            id: `r_${championship.season}_${String(round).padStart(2, '0')}_${trackId}`,
            round,
            circuit,
            trackId,
            folder: ev.folder,
            date: raceSession.meta.date,
            raceLaps: parsed.raceLaps,
            sourceFile: `${ev.folder}/${raceSession.file}`,
            fastestLapDriverId: parsed.fastestLap ? resolveDriver(parsed.fastestLap.guid) : '',
            fastestLapTime: parsed.fastestLap ? parsed.fastestLap.time : null,
            poleDriverId: pole ? resolveDriver(pole.guid) : '',
            poleTime: pole ? pole.time : null,
            car: mainCarModel(raceSession.data),
            grid,
            qualiTimes,
            lapTimes,
            lapCuts,
            contacts,
            incidents,
            flBonus: !!championship.fastestLapBonus,
            poleBonus: !!championship.poleBonus,
            results: parsed.classification.map((c) => ({
                driverId: resolveDriver(c.guid, c.name),
                position: c.position,
                dnf: c.dnf,
                laps: c.laps,
                bestLap: c.bestLap,
                totalTime: c.totalTime,
            })),
        });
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
        dnfMinLapsPct: championship.dnfMinLapsPct ?? 0.5
    };

    return {
        title: championship.title,
        season: championship.season,
        pointsSystem: championship.pointsSystem,
        totalRounds: championship.totalRounds || null,
        drivers: driverList,
        races,
        pendingRounds,
        warnings,
        pastSeasons,
        rules,
    };
}

module.exports = { buildTournament, loadEventFolder, readJson, normalizeDriverConfig };
