'use strict';
/**
 * Lectura de repeticiones de Assetto Corsa (.acreplay, versión 16) para las fechas que no
 * tienen los archivos del servidor.
 *
 * De la repetición sale:
 *  - la posición de cada auto (unas 33 veces por segundo),
 *  - las vueltas del que grabó la repetición (con sus tiempos exactos).
 * Con eso se ubica la línea de llegada y se miden las vueltas de todos, el orden vuelta por
 * vuelta y los trompos o salidas de pista. Los toques entre autos NO salen: en una repetición
 * online los otros autos se ven con retraso y no se puede saber si se tocaron.
 */

const FRAME = 288;          // bytes por cuadro de cada auto
const POS_X = 20, POS_Z = 28;

function reader(buf) {
    let o = 0;
    return {
        get pos() { return o; },
        set pos(v) { o = v; },
        i32() { const v = buf.readInt32LE(o); o += 4; return v; },
        f64() { const v = buf.readDoubleLE(o); o += 8; return v; },
        str() { const n = buf.readInt32LE(o); o += 4; const s = buf.toString('utf8', o, o + n); o += n; return s; }
    };
}

/** Lee la cabecera, los autos (nombre, posiciones) y las vueltas del que grabó. */
function parseReplay(buf) {
    const r = reader(buf);
    const version = r.i32();
    if (version < 14) throw new Error(`Versión de repetición no soportada (${version}).`);
    const hz = 1000 / r.f64();     // la cabecera trae los milisegundos entre cuadros (30 = 33,3 por segundo)
    r.str();                       // clima
    const track = r.str();
    const config = r.str();
    const nCars = r.i32();
    r.i32();                       // cuadro actual
    const nFrames = r.i32();
    // Los bloques de cada auto empiezan con el modelo: se buscan por el texto del modelo
    // (más simple y robusto que saltar los datos de pista, que cambian entre versiones)
    const cars = [];
    let from = r.pos;
    const starts = [];
    while (starts.length < nCars) {
        // Un bloque de auto: [largo][modelo][largo][nombre][largo][país][largo][equipo][largo][skin][cuadros]
        let found = -1;
        for (let p = from; p < buf.length - 64; p++) {
            const n = buf.readInt32LE(p);
            if (n < 3 || n > 64) continue;
            const model = buf.toString('latin1', p + 4, p + 4 + n);
            if (!/^[a-z0-9_]+$/.test(model)) continue;
            // Después de 5 textos tienen que venir la cantidad de cuadros
            try {
                const t = reader(buf); t.pos = p;
                for (let k = 0; k < 5; k++) { const len = buf.readInt32LE(t.pos); if (len < 0 || len > 128) throw 0; t.str(); }
                if (t.i32() !== nFrames) continue;
                found = p; break;
            } catch (e) { continue; }
        }
        if (found < 0) break;
        starts.push(found);
        from = found + 4 + nFrames * FRAME;
    }
    starts.forEach((st, idx) => {
        r.pos = st;
        const model = r.str(), name = r.str(), nation = r.str(), team = r.str(), skin = r.str();
        const frames = r.i32();
        r.i32();                   // alerones
        const at = r.pos;
        const x = new Float32Array(frames), z = new Float32Array(frames);
        for (let k = 0; k < frames; k++) {
            x[k] = buf.readFloatLE(at + k * FRAME + POS_X);
            z[k] = buf.readFloatLE(at + k * FRAME + POS_Z);
        }
        // Vueltas: solo las tiene el que grabó, al final de su bloque: [cantidad] + (tiempo, 1) por vuelta
        let laps = [];
        const end = idx + 1 < starts.length ? starts[idx + 1] : null;
        if (end) {
            for (let n = 120; n >= 1; n--) {
                const p = end - 8 * n - 4;
                if (p < at + frames * FRAME - 64) continue;
                if (buf.readInt32LE(p) !== n) continue;
                const list = [];
                let ok = true;
                for (let k = 0; k < n; k++) {
                    const t = buf.readUInt32LE(p + 4 + 8 * k), flag = buf.readUInt32LE(p + 8 + 8 * k);
                    if (t < 10000 || t > 20 * 60000 || flag > 1) { ok = false; break; }
                    list.push(t);
                }
                if (ok) { laps = list; break; }
            }
        }
        cars.push({ model, name: name.trim(), nation, team, skin, x, z, laps });
    });
    return { version, hz, track, config, nFrames, cars };
}

/** Posición del auto en el segundo t (interpolando entre cuadros). */
function at(car, hz, t) {
    const f = t * hz, i = Math.floor(f), a = f - i;
    if (i < 0 || i + 1 >= car.x.length) return null;
    return { x: car.x[i] + (car.x[i + 1] - car.x[i]) * a, z: car.z[i] + (car.z[i + 1] - car.z[i]) * a };
}

/**
 * Analiza la carrera: línea de llegada, vueltas de cada auto, orden y salidas de pista.
 * Devuelve { track, config, hz, start, finish: {x, z}, laps: N, cars: [{ name, skin, laps: [ms], finishTime, offs: [...] }] }.
 */
function analyzeReplay(rep) {
    const hz = rep.hz;
    const rec = rep.cars.find(c => c.laps.length >= 3);
    if (!rec) throw new Error('La repetición no tiene las vueltas del piloto que la grabó.');
    const cum = [];
    rec.laps.reduce((s, t) => { cum.push(s + t / 1000); return s + t / 1000; }, 0);
    // Largada: el momento t0 en que las vueltas del que grabó terminan siempre en el mismo punto
    const total = rep.nFrames / hz;
    let best = null;
    for (let t0 = 0; t0 + cum[cum.length - 1] < total; t0 += 1 / hz) {
        const pts = cum.map(c => at(rec, hz, t0 + c));
        if (pts.some(p => !p)) continue;
        const mx = pts.reduce((s, p) => s + p.x, 0) / pts.length, mz = pts.reduce((s, p) => s + p.z, 0) / pts.length;
        const cost = pts.reduce((s, p) => s + Math.hypot(p.x - mx, p.z - mz), 0) / pts.length;
        if (!best || cost < best.cost) best = { t0, cost, x: mx, z: mz };
    }
    if (!best || best.cost > 8) throw new Error('No se pudo ubicar la línea de llegada.');
    const t0 = best.t0;
    const finish = { x: best.x, z: best.z };
    // Dirección de la carrera en la línea
    const a1 = at(rec, hz, t0 + cum[1] - 0.2), b1 = at(rec, hz, t0 + cum[1] + 0.2);
    let dx = b1.x - a1.x, dz = b1.z - a1.z;
    const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;

    // Cruces de la línea de cada auto (hacia adelante, cerca de la línea y sin saltos)
    const crossings = car => {
        const out = [];
        for (let i = 1; i < car.x.length; i++) {
            const sx = car.x[i - 1] - finish.x, sz = car.z[i - 1] - finish.z;
            const ex = car.x[i] - finish.x, ez = car.z[i] - finish.z;
            const s0 = sx * dx + sz * dz, s1 = ex * dx + ez * dz;
            if (!(s0 < 0 && s1 >= 0)) continue;
            const lat = Math.abs(ex * dz - ez * dx);
            const step = Math.hypot(ex - sx, ez - sz);
            if (lat > 25 || step > 10) continue;
            out.push((i - 1 + s0 / (s0 - s1)) / hz);
        }
        return out;
    };
    const minLap = Math.min(...rec.laps) / 1000;
    const N = rec.laps.length;
    const raw = rep.cars.map(car => {
        // Un cruce falso (ej: un trompo justo en la línea, o una parte del circuito que pasa cerca)
        // no puede venir enseguida del anterior: entre dos cruces tiene que haber casi una vuelta
        const xs = [];
        for (const t of crossings(car)) {
            const prev = xs.length ? xs[xs.length - 1] : t0;
            if (t - prev > minLap * 0.6) xs.push(t);
        }
        return { car, xs };
    });
    // Fin de carrera: el primero que completa las N vueltas; después, cada uno termina en su próximo cruce
    const leaderEnd = Math.min(...raw.filter(r => r.xs.length >= N).map(r => r.xs[N - 1]));
    const result = raw.map(({ car, xs }) => {
        const last = xs.findIndex(t => t >= leaderEnd - 0.001);
        const used = last >= 0 ? xs.slice(0, last + 1).slice(0, N) : xs.slice(0, N);
        const ends = used;
        const laps = ends.map((t, i) => Math.round((t - (i === 0 ? t0 : ends[i - 1])) * 1000));
        return { name: car.name, skin: car.skin, laps, finishTime: ends.length ? Math.round((ends[ends.length - 1] - t0) * 1000) : null, ends, car };
    });
    // El que grabó: se usan sus tiempos exactos
    const r0 = result.find(r => r.car === rec);
    if (r0 && r0.laps.length === N) r0.laps = rec.laps.slice();

    // Trazada de referencia: las vueltas limpias del que grabó
    const CELL = 4;
    const grid = new Map();
    const key = (x, z) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
    const from = Math.floor((t0 + cum[0]) * hz), to = Math.floor((t0 + cum[N - 2]) * hz);
    for (let i = from; i < to; i += 2) {
        const k = key(rec.x[i], rec.z[i]);
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push([rec.x[i], rec.z[i]]);
    }
    const distToLine = (x, z) => {
        let d = Infinity;
        const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
        for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) {
            const list = grid.get(`${cx + a},${cz + b}`);
            if (list) for (const [px, pz] of list) d = Math.min(d, Math.hypot(px - x, pz - z));
        }
        return d;
    };
    // Salidas de pista y trompos: lejos de la trazada medio segundo o más
    const OFF = 9;
    for (const r of result) {
        const car = r.car;
        r.offs = [];
        const endT = r.ends.length ? r.ends[r.ends.length - 1] : t0;
        const i0 = Math.floor(t0 * hz), i1 = Math.floor(endT * hz);
        let i = i0;
        while (i < i1) {
            if (distToLine(car.x[i], car.z[i]) <= OFF) { i += 3; continue; }
            let j = i;
            while (j < i1 && distToLine(car.x[j], car.z[j]) > OFF) j += 3;
            const dur = (j - i) / hz;
            const speed = k => Math.hypot(car.x[k + 1] - car.x[k], car.z[k + 1] - car.z[k]) * hz * 3.6;
            const jump = speed(Math.min(i, car.x.length - 2)) > 400;   // salto (ej: vuelve a boxes): no es una salida
            if (dur >= 0.5 && !jump) {
                let vmin = Infinity;
                for (let k = i; k < j && k < car.x.length - 1; k++) vmin = Math.min(vmin, speed(k));
                const t = i / hz;
                r.offs.push({
                    kind: vmin < 25 ? 'spin' : 'off',
                    lap: r.ends.filter(e => e <= t).length + 1,
                    ms: Math.round((t - t0) * 1000),
                    x: Math.round(car.x[i] * 10) / 10, z: Math.round(car.z[i] * 10) / 10,
                    seconds: Math.round(dur * 10) / 10,
                    minSpeed: Math.round(vmin)
                });
            }
            i = j + 3;
        }
    }
    return {
        track: rep.track, config: rep.config, hz, start: Math.round(t0 * 1000), finish, laps: N,
        recordedBy: rec.name,
        model: rec.model,
        cars: result.filter(r => r.name).map(({ name, skin, laps, finishTime, offs }) => ({ name, skin, laps, finishTime, offs }))
    };
}

module.exports = { parseReplay, analyzeReplay };
