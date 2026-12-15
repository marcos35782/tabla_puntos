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
function incidentsOf(session, plugin) {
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
    const out = groups.map((g, n) => ({
        kind: g.length === 1 ? g[0].kind : g.every(h => h.kind === 'wall') ? 'walls' : 'multi',
        guids: [...new Set(g.flatMap(h => h.guids))],
        speed: Math.round(Math.max(...g.map(h => h.speed))),
        contacts: g.length,
        walls: g.filter(h => h.kind === 'wall').length,
        order: n + 1,
        // Lugar del golpe más fuerte (coordenadas del mundo de AC, para el mapa del circuito)
        ...(() => { const h = g.slice().sort((a, b) => b.speed - a.speed)[0]; return h.pos && (h.pos.X || h.pos.Z) ? { x: Math.round(h.pos.X * 10) / 10, z: Math.round(h.pos.Z * 10) / 10 } : {}; })()
    }));
    estimateIncidentLaps(session, out).forEach((est, k) => { if (est) Object.assign(out[k], est); });
    // Con el archivo del plugin de choques, la vuelta y el minuto son exactos
    const exact = plugin ? exactTimes(session, plugin) : null;
    if (exact) {
        groups.forEach((g, n) => {
            const h = g.slice().sort((a, b) => b.speed - a.speed).find(x => exact.byEvent[x.i]) || g.find(x => exact.byEvent[x.i]);
            const e = h && exact.byEvent[h.i];
            if (!e) return;
            Object.assign(out[n], { lap: e.lap, lapTo: e.lap, sure: true, exact: true, from: e.ms, to: e.ms });
        });
    }
    return out;
}

/**
 * Hora y vuelta exactas de cada choque, con el archivo <resultado>_CHOQUES.json del plugin.
 * Cada choque del plugin se empareja con el evento del resultado (mismo orden, mismos autos).
 * La vuelta se corrige con las vueltas del resultado (por si el plugin se abrió con la carrera empezada):
 * cada vuelta del plugin se busca por su tiempo exacto en las vueltas de ese auto.
 * Devuelve { byEvent: { [índice del evento]: { lap, ms } } } o null si no encaja.
 */
function exactTimes(session, plugin) {
    const events = session.Events || [];
    const cols = (plugin && plugin.collisions) || [];
    if (!events.length || !cols.length) return null;
    // Vueltas del resultado por auto, en orden
    const resLaps = {};
    for (const l of session.Laps || []) (resLaps[l.CarId] = resLaps[l.CarId] || []).push(l.LapTime);
    // Corrección de la vuelta por auto: (vuelta real) - (vuelta contada por el plugin)
    const offset = {};
    const votes = {};
    for (const l of plugin.laps || []) {
        const list = resLaps[l.carId] || [];
        const idx = list.findIndex((t, k) => t === l.lapTime && (k + 1) - l.lap >= 0);
        if (idx < 0) continue;
        const d = (idx + 1) - l.lap;
        const v = votes[l.carId] = votes[l.carId] || {};
        v[d] = (v[d] || 0) + 1;
    }
    for (const [car, v] of Object.entries(votes)) offset[car] = Number(Object.entries(v).sort((a, b) => b[1] - a[1])[0][0]);
    // Largada: hora de cada vuelta terminada menos todo lo que ese auto llevaba corrido
    const starts = (plugin.laps || []).filter(l => offset[l.carId] !== undefined).map(l => {
        const n = l.lap + offset[l.carId];
        return l.ms - (resLaps[l.carId] || []).slice(0, n).reduce((a, b) => a + b, 0);
    });
    const start = starts.length ? Math.min(...starts) : null;
    const byEvent = {};
    let j = 0, matched = 0;
    events.forEach((ev, i) => {
        const type = ev.Type === 'COLLISION_WITH_CAR' ? 'car' : ev.Type === 'COLLISION_WITH_ENV' ? 'env' : null;
        if (!type) return;
        for (let k = j; k < Math.min(cols.length, j + 12); k++) {
            const c = cols[k];
            if (c.type !== type || c.carId !== ev.CarId || (type === 'car' && c.otherCarId !== ev.OtherCarId)) continue;
            byEvent[i] = { lap: Math.max(1, c.lap + (offset[c.carId] || 0)), ms: start !== null ? Math.max(0, c.ms - start) : null };
            j = k + 1; matched++;
            break;
        }
    });
    // Si casi nada coincide, el archivo es de otra carrera
    return matched >= Math.max(1, Math.ceil(events.filter(e => /^COLLISION/.test(e.Type)).length * 0.6)) ? { byEvent } : null;
}

/**
 * Vuelta estimada de cada incidente. El servidor no guarda la hora de los choques, pero:
 *  - los choques vienen en el orden en que pasaron (la vuelta nunca puede ir para atrás), y
 *  - en la vuelta de un choque los involucrados pierden tiempo contra su vuelta normal.
 * Se elige la secuencia de vueltas que mejor explica esas pérdidas (programación dinámica)
 * y, para guiar al comisario en la repetición, el rango de minutos de esa vuelta.
 * Devuelve, alineado con incidents: [{ lap, lapTo, sure, from, to }]: lap..lapTo es la vuelta (o el rango
 * de vueltas cuando no hay evidencia clara, sure = false) y from/to los ms desde la largada.
 */
function estimateIncidentLaps(session, incidents) {
    const laps = {};
    for (const l of session.Laps || []) (laps[l.DriverGuid] = laps[l.DriverGuid] || []).push(l);
    const guids = Object.keys(laps);
    if (!incidents.length || !guids.length) return incidents.map(() => null);
    const nLaps = Math.max(...guids.map(g => laps[g].length));
    // Pérdida de cada piloto en cada vuelta, sobre su vuelta típica (la primera vuelta siempre es más lenta)
    const loss = {};
    for (const g of guids) {
        const times = laps[g].map(l => l.LapTime);
        const median = [...times].sort((a, b) => a - b)[Math.floor(times.length / 2)];
        loss[g] = times.map((t, i) => Math.max(0, t / median - 1 - (i === 0 ? 0.12 : 0.01)));
    }
    const weight = inc => Math.log2(2 + inc.speed / 10);
    // Tiempo acumulado al final de cada vuelta: para chocarse, dos autos tienen que andar cerca en la pista
    const cum = {};
    for (const g of guids) { let t = 0; cum[g] = laps[g].map(l => (t += l.LapTime)); }
    const at = (g, i) => (i < 0 ? 0 : (cum[g] || [])[i]);
    const CLOSE = 2500;   // ms
    const close = (inc, lap) => {
        if (inc.kind === 'wall' || inc.kind === 'walls' || inc.guids.length < 2) return true;
        const [a, b] = inc.guids;
        if (!cum[a] || !cum[b] || at(a, lap) == null || at(b, lap) == null) return true;
        // Cerca al empezar esa vuelta (en la largada están todos juntos). Si al empezar la vuelta
        // estaban lejos, uno tendría que perder todo ese tiempo antes del toque: se descarta.
        return lap === 0 || Math.abs(at(a, lap - 1) - at(b, lap - 1)) <= CLOSE;
    };
    const score = (inc, lap) => inc.guids.reduce((s, g) => s + ((loss[g] || [])[lap] || 0), 0) * weight(inc) + (close(inc, lap) ? 0 : -1);
    const n = incidents.length;
    const dp = Array.from({ length: n }, () => new Array(nLaps).fill(-Infinity));
    const back = Array.from({ length: n }, () => new Array(nLaps).fill(0));
    for (let lap = 0; lap < nLaps; lap++) dp[0][lap] = score(incidents[0], lap);
    for (let k = 1; k < n; k++) {
        let best = -Infinity, arg = 0;
        for (let lap = 0; lap < nLaps; lap++) {
            if (dp[k - 1][lap] > best) { best = dp[k - 1][lap]; arg = lap; }
            dp[k][lap] = best + score(incidents[k], lap);
            back[k][lap] = arg;
        }
    }
    let lap = dp[n - 1].indexOf(Math.max(...dp[n - 1]));
    const chosen = new Array(n);
    for (let k = n - 1; k >= 0; k--) { chosen[k] = lap; lap = back[k][lap]; }
    // Seguro solo si algún involucrado perdió al menos 3% en esa vuelta; si no, rango entre los vecinos seguros
    const sure = incidents.map((inc, k) => close(inc, chosen[k]) && inc.guids.some(g => ((loss[g] || [])[chosen[k]] || 0) >= 0.03));
    const start = Math.min(...guids.map(g => laps[g][0].Timestamp - laps[g][0].LapTime));
    const lapStart = (L, list) => Math.min(...list.map(g => (L === 0 ? start : (laps[g][L - 1] || laps[g][laps[g].length - 1]).Timestamp)));
    const lapEnd = (L, list) => Math.max(...list.map(g => (laps[g][L] || laps[g][laps[g].length - 1]).Timestamp));
    return incidents.map((inc, k) => {
        let lo = chosen[k], hi = chosen[k];
        if (!sure[k]) {
            lo = 0; hi = nLaps - 1;
            for (let j = k - 1; j >= 0; j--) if (sure[j]) { lo = chosen[j]; break; }
            for (let j = k + 1; j < n; j++) if (sure[j]) { hi = chosen[j]; break; }
            // Y entre esas, solo las vueltas en que los dos andaban cerca
            const ok = []; for (let L = lo; L <= hi; L++) if (close(inc, L)) ok.push(L);
            if (ok.length) { lo = ok[0]; hi = ok[ok.length - 1]; }
        }
        const own = inc.guids.filter(g => laps[g] && laps[g].length);
        if (!own.length) return { lap: lo + 1, lapTo: hi + 1, sure: sure[k], from: null, to: null };
        return {
            lap: lo + 1,
            lapTo: hi + 1,
            sure: sure[k],
            from: Math.max(0, lapStart(lo, own) - start),
            to: lapEnd(hi, own) - start
        };
    });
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
    qualifyingOrder, lapsPerDriver, contactsPerDriver, incidentsOf, estimateIncidentLaps, exactTimes, mainCarModel,
};
