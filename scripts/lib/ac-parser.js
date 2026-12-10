/**
 * Parser de archivos de resultados de Assetto Corsa (acServer / Content Manager).
 *
 * Patrones detectados en los JSON del servidor:
 *  - Nombre de archivo: YYYY_M_D_H_m_TIPO.json  (TIPO = PRACTICE | QUALIFY | RACE), sin ceros a la izquierda.
 *  - TrackName: "csp/0/../<id_pista>"  -> nos quedamos con el último segmento.
 *  - Result: ya viene en el orden oficial de AC (más vueltas primero, luego menor tiempo total).
 *    Los doblados terminan con menos vueltas pero SIGUEN clasificados.
 *  - Slots vacíos / pilotos que nunca salieron: DriverName "" o BestLap 999999999 con 0 vueltas.
 *  - Laps: cada vuelta con DriverGuid, LapTime (ms) y Cuts (cortes de pista).
 */

const INVALID_LAP = 999999999;

/** "2026_12_1_3_9_RACE.json" -> { date: '2026-12-01', type: 'RACE', sortKey: 202612010309 } */
function parseSessionFilename(filename) {
    const m = /^(\d{4})_(\d{1,2})_(\d{1,2})_(\d{1,2})_(\d{1,2})_([A-Z]+)\.json$/i.exec(filename);
    if (!m) return null;
    const [, y, mo, d, h, mi, type] = m;
    const pad = (n) => String(n).padStart(2, '0');
    return {
        date: `${y}-${pad(mo)}-${pad(d)}`,
        time: `${pad(h)}:${pad(mi)}`,
        type: type.toUpperCase(),
        sortKey: Number(`${y}${pad(mo)}${pad(d)}${pad(h)}${pad(mi)}`),
    };
}

/** "csp/0/../lilski_road_america" -> "lilski_road_america" */
function trackIdFrom(trackName) {
    const parts = String(trackName || '').split('/').filter(Boolean);
    return parts[parts.length - 1] || 'desconocido';
}

function lapsByGuid(session) {
    const map = {};
    for (const lap of session.Laps || []) {
        (map[lap.DriverGuid] = map[lap.DriverGuid] || []).push(lap);
    }
    return map;
}

/** Un piloto "participó" si tiene nombre o completó al menos una vuelta. */
function isRealEntry(entry, laps) {
    return (entry.DriverName && entry.DriverName.trim() !== '') || (laps && laps.length > 0);
}

/**
 * Procesa una sesión RACE.
 * @returns {{ classification: Array, fastestLap: {guid, time}|null, raceLaps: number }}
 */
function parseRace(session, { dnfMinLapsPct = 0.5 } = {}) {
    const laps = lapsByGuid(session);
    const entries = (session.Result || [])
        .map((r) => ({
            guid: r.DriverGuid,
            name: r.DriverName,
            laps: (laps[r.DriverGuid] || []).length,
            bestLap: r.BestLap < INVALID_LAP ? r.BestLap : null,
            totalTime: r.TotalTime,
            _raw: r,
        }))
        .filter((e) => isRealEntry(e._raw, laps[e.guid]))
        .filter((e) => e.laps > 0); // 0 vueltas en carrera = no largó (DNS)

    const winnerLaps = entries.length ? Math.max(...entries.map((e) => e.laps)) : 0;
    const minLaps = Math.ceil(winnerLaps * dnfMinLapsPct);

    const classification = entries.map((e, i) => ({
        guid: e.guid,
        name: e.name,
        position: i + 1,
        laps: e.laps,
        bestLap: e.bestLap,
        totalTime: e.totalTime,
        dnf: e.laps < minLaps,
    }));

    return { classification, fastestLap: findFastestLap(session, classification), raceLaps: session.RaceLaps || winnerLaps };
}

/** Vuelta rápida: la vuelta más rápida SIN cortes entre los pilotos clasificados. */
function findFastestLap(session, classification) {
    const valid = new Set(classification.map((c) => c.guid));
    let best = null;
    for (const lap of session.Laps || []) {
        if (!valid.has(lap.DriverGuid) || lap.Cuts > 0 || !(lap.LapTime > 0)) continue;
        if (!best || lap.LapTime < best.time) best = { guid: lap.DriverGuid, time: lap.LapTime };
    }
    if (best) return best;
    // Fallback: BestLap reportado por el servidor
    for (const c of classification) {
        if (c.bestLap && (!best || c.bestLap < best.time)) best = { guid: c.guid, time: c.bestLap };
    }
    return best;
}

/** Pole: mejor vuelta válida de la sesión QUALIFY. */
function findPole(qualifySession) {
    if (!qualifySession) return null;
    const valid = (qualifySession.Result || [])
        .filter((r) => r.BestLap > 0 && r.BestLap < INVALID_LAP)
        .sort((a, b) => a.BestLap - b.BestLap);
    return valid.length ? { guid: valid[0].DriverGuid, time: valid[0].BestLap } : null;
}

/**
 * Orden de la clasificación (grilla de largada): mejor vuelta válida primero.
 * Los que no marcaron tiempo van al final, en el orden en que figuran.
 * @returns {Array<{ guid, time }>}
 */
function qualifyingOrder(qualifySession) {
    if (!qualifySession) return [];
    const entries = (qualifySession.Result || []).filter((r) => r.DriverGuid && r.DriverName && r.DriverName.trim());
    const timed = entries.filter((r) => r.BestLap > 0 && r.BestLap < INVALID_LAP).sort((a, b) => a.BestLap - b.BestLap);
    const untimed = entries.filter((r) => !(r.BestLap > 0 && r.BestLap < INVALID_LAP));
    return [...timed, ...untimed].map((r) => ({ guid: r.DriverGuid, time: r.BestLap < INVALID_LAP ? r.BestLap : null }));
}

/** Vueltas de cada piloto en orden: { guid: [{ time, cuts }] } */
function lapsPerDriver(session) {
    const map = {};
    for (const lap of session.Laps || []) {
        if (!(lap.LapTime > 0)) continue;
        (map[lap.DriverGuid] = map[lap.DriverGuid] || []).push({ time: lap.LapTime, cuts: lap.Cuts || 0 });
    }
    return map;
}

/**
 * Toques por piloto según los eventos del servidor: { guid: { car, wall } }.
 * Cada choque entre dos autos aparece una vez por auto, así que a cada uno le cuenta uno.
 */
function contactsPerDriver(session) {
    const map = {};
    for (const ev of session.Events || []) {
        const guid = ev.Driver && ev.Driver.Guid;
        if (!guid) continue;
        const c = (map[guid] = map[guid] || { car: 0, wall: 0 });
        if (ev.Type === 'COLLISION_WITH_CAR') c.car++;
        else if (ev.Type === 'COLLISION_WITH_ENV') c.wall++;
    }
    return map;
}

/**
 * Incidentes de la carrera, en el orden en que pasaron:
 * [{ kind: 'car' | 'wall' | 'multi' | 'walls', guids: [...], speed, contacts, order }].
 * ('walls': varios contra el muro en el mismo lugar, sin tocarse entre ellos)
 * - Un choque entre dos autos viene dos veces (una por auto): se cuenta una sola.
 * - Golpes seguidos en el mismo lugar (a menos de 15 m) se agrupan en un incidente múltiple.
 * - speed es el golpe más fuerte del incidente, en km/h. El servidor no dice en qué vuelta fue.
 */
function incidentsOf(session) {
    const events = session.Events || [];
    const used = new Set();
    const hits = [];
    events.forEach((ev, i) => {
        if (used.has(i) || !ev.Driver || !ev.Driver.Guid) return;
        const pos = ev.WorldPosition || { X: 0, Z: 0 };
        const speed = Math.max(0, Number(ev.ImpactSpeed) || 0);
        if (ev.Type === 'COLLISION_WITH_ENV') {
            hits.push({ i, kind: 'wall', guids: [ev.Driver.Guid], speed, pos });
            return;
        }
        if (ev.Type !== 'COLLISION_WITH_CAR' || !ev.OtherDriver || !ev.OtherDriver.Guid) return;
        for (let k = i + 1; k < Math.min(events.length, i + 6); k++) {
            const x = events[k];
            if (!used.has(k) && x.Type === 'COLLISION_WITH_CAR' && x.Driver && x.OtherDriver &&
                x.Driver.Guid === ev.OtherDriver.Guid && x.OtherDriver.Guid === ev.Driver.Guid) {
                used.add(k);
                break;
            }
        }
        hits.push({ i, kind: 'car', guids: [ev.Driver.Guid, ev.OtherDriver.Guid], speed, pos });
    });
    const groups = [];
    for (const h of hits) {
        const g = groups[groups.length - 1];
        const last = g && g[g.length - 1];
        if (last && h.i - last.i <= 4 && Math.hypot(h.pos.X - last.pos.X, h.pos.Z - last.pos.Z) < 15) g.push(h);
        else groups.push([h]);
    }
    return groups.map((g, n) => ({
        kind: g.length === 1 ? g[0].kind : g.every(h => h.kind === 'wall') ? 'walls' : 'multi',
        guids: [...new Set(g.flatMap(h => h.guids))],
        speed: Math.round(Math.max(...g.map(h => h.speed))),
        contacts: g.length,
        walls: g.filter(h => h.kind === 'wall').length,
        order: n + 1
    }));
}

/** Auto más usado en la sesión (ej: "ks_mazda_mx5_cup"). */
function mainCarModel(session) {
    const count = {};
    for (const lap of session.Laps || []) if (lap.CarModel) count[lap.CarModel] = (count[lap.CarModel] || 0) + 1;
    if (!Object.keys(count).length) for (const c of session.Cars || []) if (c.Model) count[c.Model] = (count[c.Model] || 0) + 1;
    const best = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
    return best ? best[0] : null;
}

module.exports = {
    INVALID_LAP, parseSessionFilename, trackIdFrom, parseRace, findFastestLap, findPole,
    qualifyingOrder, lapsPerDriver, contactsPerDriver, incidentsOf, mainCarModel,
};
