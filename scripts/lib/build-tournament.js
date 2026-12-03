/**
 * Une los resultados crudos de una temporada (data/raw/<season>/<circuito>/*.json)
 * con la configuración (config/*.json) y arma el estado que consume la web.
 */
const fs = require('fs');
const path = require('path');
const { parseSessionFilename, trackIdFrom, parseRace, findPole } = require('./ac-parser');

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

function buildTournament({ rawDir, championship, drivers }) {
    const warnings = [];
    const guidToId = {};
    const driverList = drivers.map(({ guids, ...d }) => {
        (guids || []).forEach((g) => (guidToId[g] = d.id));
        return d;
    });

    const resolveDriver = (guid, name) => {
        if (guidToId[guid]) return guidToId[guid];
        const id = `guid_${guid}`;
        warnings.push(`Piloto sin registrar en config/drivers.json: "${name}" (${guid}). Se agregó automáticamente.`);
        driverList.push({ id, name: name || guid, team: 'Privado', color: '#9ca3af', bonusPoints: 0, bonusNote: '', licensePoints: 5 });
        guidToId[guid] = id;
        return id;
    };

    const events = fs
        .readdirSync(rawDir, { withFileTypes: true })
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
            pendingRounds.push({ round, circuit, date: anySession.meta.date, reason: 'Falta el archivo de carrera (RACE)' });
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

        races.push({
            id: `r_${championship.season}_${String(round).padStart(2, '0')}_${trackId}`,
            round,
            circuit,
            trackId,
            date: raceSession.meta.date,
            raceLaps: parsed.raceLaps,
            sourceFile: `${ev.folder}/${raceSession.file}`,
            fastestLapDriverId: parsed.fastestLap ? resolveDriver(parsed.fastestLap.guid) : '',
            fastestLapTime: parsed.fastestLap ? parsed.fastestLap.time : null,
            poleDriverId: pole ? resolveDriver(pole.guid) : '',
            poleTime: pole ? pole.time : null,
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

    return {
        title: championship.title,
        season: championship.season,
        pointsSystem: championship.pointsSystem,
        drivers: driverList,
        races,
        pendingRounds,
        warnings,
    };
}

module.exports = { buildTournament, loadEventFolder, readJson };
