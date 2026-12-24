/**
 * "Ver carrera" con autos vistos de arriba. Las posiciones son las reales del recorrido; el ancho
 * de la pista sale de por dónde pasaron los autos y el decorado (pasto, árboles, tribunas) es inventado.
 * Todo se dibuja en el momento: no hay imágenes ni videos para bajar. Si el equipo va lento,
 * se sacan solos los detalles (p.quality: 2 todo, 1 sin decorado, 0 lo mínimo).
 */
(function (App) {
    'use strict';

    const lum = h => { const n = parseInt(String(h).slice(1), 16); return ((n >> 16) * .299 + ((n >> 8) & 255) * .587 + (n & 255) * .114) / 255; };
    const full = h => { h = String(h).replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); return '#' + h.slice(0, 6); };
    const shade = (h, f) => { const n = parseInt(full(h).slice(1), 16); return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))})`; };
    const rng = s => () => (s = s * 16807 % 2147483647, (s - 1) / 2147483646);
    const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; };
    const FONT = '"Titillium Web", Inter, sans-serif';

    // ------------------------------------------------------------------
    // Dibujitos que se preparan una sola vez
    // ------------------------------------------------------------------
    let art = null;
    function sprites() {
        if (art) return art;
        const noise = (size, base, n, a, b, w, seed) => mk(size, size, g => {
            const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, size, size);
            for (let i = 0; i < n; i++) { g.fillStyle = r() < .5 ? a : b; g.fillRect(r() * size, r() * size, w, w * 1.3); }
        });
        art = {
            grass: noise(256, '#4d7a35', 8000, 'rgba(20,50,10,.16)', 'rgba(170,205,100,.10)', 1.6, 3),
            sand: noise(128, '#c9b48c', 2200, 'rgba(110,85,45,.2)', 'rgba(255,245,215,.25)', 1.5, 4),
            tar: noise(256, '#45474d', 8000, 'rgba(0,0,0,.14)', 'rgba(255,255,255,.05)', 1.4, 6),
            trees: ['#2f6b34', '#27592f', '#3d7c38'].map((col, k) => mk(120, 120, g => {
                const r = rng(20 + k); g.translate(60, 60);
                g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.arc(9, 10, 43, 0, 7); g.fill();
                g.fillStyle = col; g.beginPath();
                for (let i = 0; i <= 26; i++) { const a = i / 26 * 6.283, R = 42 + 3 * Math.sin(a * 7 + k); g.lineTo(Math.cos(a) * R, Math.sin(a) * R); }
                g.fill();
                for (let i = 0; i < 30; i++) { const a = r() * 6.283, d = r() * 33, x = Math.cos(a) * d, y = Math.sin(a) * d; g.fillStyle = x + y < 0 ? 'rgba(190,230,130,.13)' : 'rgba(0,20,10,.13)'; g.beginPath(); g.arc(x, y, 5 + r() * 7, 0, 7); g.fill(); }
            })),
            crowd: mk(480, 168, g => {
                const r = rng(8); g.fillStyle = '#70757e'; g.fillRect(0, 0, 480, 168);
                const cols = ['#e8e4da', '#c0392b', '#2f4f8f', '#22252b', '#d9a441', '#8a8f98', '#8fb0c9'];
                for (let y = 6; y < 162; y += 11) {
                    g.fillStyle = '#565b64'; g.fillRect(0, y + 7, 480, 3);
                    for (let x = 5; x < 476; x += 6.4) { if (Math.abs(x % 160) < 9 || r() < .13) continue; g.fillStyle = cols[Math.floor(r() * 7)]; g.beginPath(); g.arc(x, y + 2, 2.5, 0, 7); g.fill(); }
                }
            })
        };
        return art;
    }

    /** Auto genérico visto de arriba (4,5 x 1,9 m) mirando a la derecha. */
    function carSprite(color) {
        return mk(320, 150, g => {
            g.translate(160, 75); g.scale(60, 60);
            g.fillStyle = '#0c0d10';
            [[1.35, .88], [1.35, -.88], [-1.3, .9], [-1.3, -.9]].forEach(([x, y]) => g.fillRect(x - .33, y - .13, .66, .26));
            const body = new Path2D('M2.22 0 C2.24 .45 2.1 .78 1.8 .87 C1.45 .97 1.1 .95 .8 .86 L-.7 .86 C-1 .97 -1.6 .98 -1.95 .9 C-2.17 .8 -2.2 .4 -2.2 0 C-2.2 -.4 -2.17 -.8 -1.95 -.9 C-1.6 -.98 -1 -.97 -.7 -.86 L.8 -.86 C1.1 -.95 1.45 -.97 1.8 -.87 C2.1 -.78 2.24 -.45 2.22 0Z');
            const gr = g.createLinearGradient(0, -1, 0, 1);
            [[0, -.3], [.25, .12], [.5, 0], [.8, .05], [1, -.35]].forEach(([s, f]) => gr.addColorStop(s, shade(color, f)));
            g.fillStyle = gr; g.fill(body); g.lineWidth = .06; g.strokeStyle = lum(full(color)) < .25 ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.55)'; g.stroke(body);
            g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = .03; g.stroke(new Path2D('M2 .52 L.95 .62 M2 -.52 L.95 -.62'));
            g.fillStyle = '#11151c';
            ['M.98 .66 C1.1 .3 1.1 -.3 .98 -.66 L.42 -.56 C.5 -.2 .5 .2 .42 .56Z', 'M-1.12 .56 C-1.2 .2 -1.2 -.2 -1.12 -.56 L-.74 -.52 L-.74 .52Z',
                'M.8 .77 L.35 .64 L-.66 .62 L-.95 .75Z M.8 -.77 L.35 -.64 L-.66 -.62 L-.95 -.75Z'].forEach(d => g.fill(new Path2D(d)));
            g.fillStyle = 'rgba(180,215,255,.28)'; g.fill(new Path2D('M1.02 .3 C1.06 .1 1.06 -.1 1.03 -.25 L.62 -.4 C.66 -.15 .66 0 .64 .12Z'));
            g.fillStyle = '#fdf6d8'; g.fillRect(1.86, .52, .2, .22); g.fillRect(1.86, -.74, .2, .22);
            g.fillStyle = '#ff2d20'; g.fillRect(-2.17, .5, .09, .3); g.fillRect(-2.17, -.8, .09, .3);
            g.fillStyle = '#0d0f13'; g.fillRect(-2.3, -.93, .34, 1.86);
            g.fillStyle = shade(color, -.15); g.fillRect(-2.32, -.96, .42, .07); g.fillRect(-2.32, .89, .42, .07);
        });
    }

    // ------------------------------------------------------------------
    // Preparar la carrera
    // ------------------------------------------------------------------
    const mod = (i, n) => ((i % n) + n) % n;

    /** Gira el circuito 90° si así entra mejor en la pantalla, con la largada hacia arriba. */
    function orient(data, W, H) {
        const b = data.bounds, w = b.mxx - b.mnx, h = b.mxz - b.mnz;
        if ((w > h) === (W > H * 1.02)) return;
        const R = data.ref, s = R[4][0] - R[0][0] <= 0 ? 1 : -1; // hacia dónde larga
        const rot = (x, z) => [-s * z, s * x];
        data.cars.forEach(c => { for (let i = 0; i < c.x.length; i++) { const p = rot(c.x[i], c.z[i]); c.x[i] = p[0]; c.z[i] = p[1]; } });
        data.ref = R.map(([x, z]) => rot(x, z));
        const f = rot(data.rec.finish.x, data.rec.finish.z);
        data.rec = { ...data.rec, finish: { x: f[0], z: f[1] } };
        const xs = data.ref.map(p => p[0]), zs = data.ref.map(p => p[1]);
        data.bounds = { mnx: Math.min(...xs), mxx: Math.max(...xs), mnz: Math.min(...zs), mxz: Math.max(...zs) };
    }

    /** Borde de la pista según por dónde pasaron los autos en toda la carrera. */
    function trackShape(data) {
        const R = data.ref, N = R.length;
        const off = R.map(() => []);
        data.cars.forEach((c, ci) => {
            for (let i = 0; i < data.N; i++) {
                const bi = data.near[ci][i], p = R[(bi + 1) % N], q = R[mod(bi - 1, N)];
                const tx = p[0] - q[0], tz = p[1] - q[1], l = Math.hypot(tx, tz) || 1;
                const o = ((c.x[i] - R[bi][0]) * -tz + (c.z[i] - R[bi][1]) * tx) / l;
                if (Math.abs(o) < 14) off[bi].push(o);
            }
        });
        const win = Math.max(2, Math.round(20 / (Math.hypot(R[1][0] - R[0][0], R[1][1] - R[0][1]) || 6)));
        let lo = [], hi = [];
        for (let i = 0; i < N; i++) {
            let o = []; for (let k = -win; k <= win; k++) o = o.concat(off[mod(i + k, N)]);
            o.sort((a, b) => a - b);
            lo.push(o.length ? o[Math.floor(o.length * .02)] : -3); hi.push(o.length ? o[Math.floor((o.length - 1) * .98)] : 3);
        }
        const blur = (a, w) => a.map((_, i) => { let s = 0, n = 0; for (let k = -w; k <= w; k++) { const g = Math.exp(-(k * k) / (w * w / 2)); s += a[mod(i + k, N)] * g; n += g; } return s / n; });
        lo = blur(lo, 12); hi = blur(hi, 12);
        const cen = R.map((p, i) => {
            const a = R[(i + 2) % N], b = R[mod(i - 2, N)], tx = a[0] - b[0], tz = a[1] - b[1], l = Math.hypot(tx, tz) || 1;
            const m = Math.max(-6, Math.min(6, (lo[i] + hi[i]) / 2));
            return [p[0] - tz / l * m, p[1] + tx / l * m];
        });
        const cx = blur(cen.map(p => p[0]), 3), cz = blur(cen.map(p => p[1]), 3);
        return { cen: cx.map((x, i) => [x, cz[i]]), half: lo.map((l, i) => Math.max(6, Math.min(9, (hi[i] - l) / 2 + 1.9))) };
    }

    function build(data) {
        const { cen, half } = trackShape(data), N = cen.length;
        const nor = cen.map((_, i) => { const a = cen[(i + 1) % N], b = cen[mod(i - 1, N)], x = a[0] - b[0], z = a[1] - b[1], l = Math.hypot(x, z) || 1; return [-z / l, x / l]; });
        const curv = cen.map((_, i) => {
            const w = 4, a = nor[mod(i - w, N)], b = nor[(i + w) % N], p = cen[mod(i - w, N)], q = cen[(i + w) % N];
            return Math.asin(Math.max(-1, Math.min(1, a[0] * b[1] - a[1] * b[0]))) / (Math.hypot(p[0] - q[0], p[1] - q[1]) || 1);
        });
        const pt = (i, o) => { i = mod(i, N); return [cen[i][0] + nor[i][0] * o, cen[i][1] + nor[i][1] * o]; };
        const dist = (x, z) => { let b = 1e9; for (let i = 0; i < N; i += 2) { const d = (cen[i][0] - x) ** 2 + (cen[i][1] - z) ** 2; if (d < b) b = d; } return Math.sqrt(b); };
        const line = (a, b, off) => { const p = new Path2D(); for (let i = a; i <= b; i++) { const [x, z] = pt(i, off(mod(i, N))); if (i === a) p.moveTo(x, z); else p.lineTo(x, z); } return p; };
        const runs = (f, min) => { const o = []; let s = -1; for (let i = 0; i <= N; i++) { const ok = i < N && f(i); if (ok && s < 0) s = i; if (!ok && s >= 0) { if (i - s >= min) o.push([s, i - 1]); s = -1; } } return o; };

        const asphalt = new Path2D(), center = new Path2D(), racing = new Path2D();
        [1, -1].forEach(s => { for (let k = 0; k <= N; k++) { const i = s > 0 ? k : N - k, [x, z] = pt(i, s * half[i % N]); if (k) asphalt.lineTo(x, z); else asphalt.moveTo(x, z); } asphalt.closePath(); });
        cen.forEach(([x, z], i) => i ? center.lineTo(x, z) : center.moveTo(x, z)); center.closePath();
        data.ref.forEach(([x, z], i) => i ? racing.lineTo(x, z) : racing.moveTo(x, z)); racing.closePath();
        const edges = [line(0, N, i => half[i] - .35), line(0, N, i => -half[i] + .35)];
        const kerbs = [], gravel = [], fences = [], boxes = [], trees = [];
        [1, -1].forEach(sg => {
            runs(i => curv[i] * sg > 1 / 130, 4).forEach(([a, b]) => { kerbs.push(line(a - 1, b + 1, i => sg * (half[i] + .55)), line(b - 1, b + 7, i => -sg * (half[i] + .55))); });
            runs(i => curv[i] * sg > 1 / 95, 5).forEach(([a, b]) => {
                const A = a - 6, B = b + 10, p = new Path2D();
                for (let i = A; i <= B; i++) { const [x, z] = pt(i, -sg * half[mod(i, N)]); if (i === A) p.moveTo(x, z); else p.lineTo(x, z); }
                for (let i = B; i >= A; i--) { const [x, z] = pt(i, -sg * (half[mod(i, N)] + 1 + 19 * Math.pow(Math.sin(Math.PI * (i - A) / (B - A)), .7))); p.lineTo(x, z); }
                p.closePath(); gravel.push(p);
            });
            runs(i => { const [x, z] = pt(i, sg * (half[i] + 25)); return dist(x, z) > half[i] + 22; }, 8).forEach(([a, b]) => fences.push(line(a, b, i => sg * (half[i] + 25))));
        });
        // tribunas y boxes en la recta principal, y alguna tribuna suelta en otras rectas
        const clear = (i, s, o) => { const [x, z] = pt(i, s * o); return dist(x, z) > o - 6; };
        const box = (i, s, o, len, dep, type) => { const [x, z] = pt(i, s * o), n = nor[mod(i, N)]; if (boxes.some(q => Math.hypot(q.x - x, q.z - z) < (q.len + len) / 2 + 1)) return; boxes.push({ x, z, a: Math.atan2(-n[0], n[1]), len, dep, type }); };
        const stepM = Math.hypot(cen[1][0] - cen[0][0], cen[1][1] - cen[0][1]) || 6, st = Math.max(1, Math.round(44 / stepM));
        for (let k = -6; k <= 4; k++) [1, -1].forEach(s => { const i = mod(k * st, N); if (Math.abs(curv[i]) < 1 / 400 && clear(i, s, 36)) box(i, s, 36, 40, 14, s > 0 ? 'stand' : 'pit'); });
        const r1 = rng(5);
        for (let i = 40; i < N - 50; i += st) [1, -1].forEach(s => { if (Math.abs(curv[i]) < 1 / 600 && r1() < .4 && clear(i, s, 40) && clear(i + 4, s, 40) && clear(i - 4, s, 40)) box(i, s, 38, 34, 13, 'stand'); });
        const r = rng(11), b = data.bounds, area = (b.mxx - b.mnx + 180) * (b.mxz - b.mnz + 180);
        for (let i = 0, n = Math.min(260, Math.round(area / 4500)); i < n; i++) {
            const x = b.mnx - 90 + r() * (b.mxx - b.mnx + 180), z = b.mnz - 90 + r() * (b.mxz - b.mnz + 180), R = 12 + r() * 24;
            if (dist(x, z) < 30) continue;
            for (let k = 0; k < R * .9; k++) {
                const a = r() * 6.283, d = Math.sqrt(r()) * R, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, s = 2.8 + r() * 3;
                if (dist(X, Z) < 36 + s || boxes.some(q => Math.hypot(q.x - X, q.z - Z) < 30)) continue;
                trees.push([X, Z, s * 2.75, Math.floor(r() * 3)]);
            }
        }
        let fi = 0, fb = 1e9; cen.forEach((p, i) => { const d = (p[0] - data.rec.finish.x) ** 2 + (p[1] - data.rec.finish.z) ** 2; if (d < fb) { fb = d; fi = i; } });
        // posiciones suavizadas (vienen redondeadas) y dibujo de cada auto
        const smooth = a => { const o = Float32Array.from(a); for (let i = 1; i < a.length - 1; i++) o[i] = (a[i - 1] + 2 * a[i] + a[i + 1]) / 4; return o; };
        const tang = i => Math.atan2(-nor[i][0], nor[i][1]);
        const cars = data.cars.map((c, ci) => ({ x: smooth(c.x), z: smooth(c.z), img: carSprite(c.color), rgb: (n => `${n >> 16},${(n >> 8) & 255},${n & 255}`)(parseInt(full(c.color).slice(1), 16)), h: tang(data.near[ci][0]), grid: [c.x[0], c.z[0], tang(data.near[ci][0])] }));
        return { cen, half, nor, asphalt, center, racing, edges, kerbs, gravel, fences, boxes, trees, cars, fin: { p: cen[fi], n: nor[fi], h: half[fi] - .4 }, tang };
    }

    // ------------------------------------------------------------------
    // Posición, dirección y cámara
    // ------------------------------------------------------------------
    const fidx = (p, t) => Math.max(1, Math.min(p.N - 3.001, (t - p.rec.from) / p.rec.step));
    const cr = (a, f) => { const i = Math.floor(f), u = f - i, p0 = a[i - 1], p1 = a[i], p2 = a[i + 1], p3 = a[i + 2]; return .5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u); };
    const at = (p, ci, t) => { const f = fidx(p, t), c = p.tv.cars[ci]; return [cr(c.x, f), cr(c.z, f)]; };
    const speedOf = (p, ci, t) => { const a = at(p, ci, t - .3), b = at(p, ci, t + .3); return Math.hypot(b[0] - a[0], b[1] - a[1]) / .6 * 3.6; };

    function heading(p, ci, t) {
        const c = p.tv.cars[ci], a = at(p, ci, t - .2), b = at(p, ci, t + .2), d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (d < .5) { if (c.t != null && Math.abs(t - c.t) < 3) return c.h; return c.h = p.tv.tang(p.near[ci][Math.round(fidx(p, t))]); }
        c.t = t; return c.h = Math.atan2(b[1] - a[1], b[0] - a[0]);
    }

    /** A quiénes encuadra la cámara en el momento t. */
    function focus(p, t) {
        if (p.follow !== 'lead') { const ci = p.cars.findIndex(c => c.id === p.follow); if (ci >= 0) return [ci]; }
        const ord = p.order[Math.round(fidx(p, t))];
        if (t < 4) return ord;
        const run = ord.filter(ci => !(p.finAt[ci] != null && t >= p.finAt[ci] + 1.5)), g = (run.length ? run : ord).slice(0, 4), out = [g[0]];
        for (let k = 1; k < g.length; k++) { const a = at(p, g[k - 1], t), b = at(p, g[k], t); if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 60) break; out.push(g[k]); }
        return out;
    }

    function camera(p, W, H) {
        const b = p.bounds, all = Math.min((W - 40) / (b.mxx - b.mnx), (H - 40) / (b.mxz - b.mnz));
        if (p.follow === 'all') return { x: (b.mnx + b.mxx) / 2, z: (b.mnz + b.mxz) / 2, s: all };
        // cuanto más rápido se reproduce, más lejos la cámara: si no, pasa todo volando
        const near = Math.min(W, H) / 62, sp = p.speed, smax = Math.max(all, sp <= 2 ? near : near / Math.pow(sp / 2, .75)), smin = Math.max(all, Math.min(smax, near * .42 / Math.max(1, Math.pow(sp / 2, .75))));
        const win = Math.min(8, Math.max(1, sp / 3)); let X = 0, Z = 0, S = 0, w = 0;
        for (let d = -1; d <= 1.001; d += .2) {
            const g = Math.exp(-d * d * 2), t = Math.max(p.rec.from, Math.min(p.tEnd, p.t + d * win));
            let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
            focus(p, t).forEach(ci => { const q = at(p, ci, t); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); });
            const s = Math.max(smin, Math.min(smax, Math.min(W * .6 / (x1 - x0 + 8), H * .55 / (z1 - z0 + 8))));
            X += (x0 + x1) / 2 * g; Z += (z0 + z1) / 2 * g; S += Math.log(s) * g; w += g;
        }
        return { x: X / w, z: Z / w, s: Math.exp(S / w) };
    }

    // ------------------------------------------------------------------
    // Cuadro
    // ------------------------------------------------------------------
    function draw(p, ts) {
        const cv = p.canvas, g = cv.getContext('2d'), V = p.tv, A = sprites();
        // ¿va lento? sacar detalles
        if (p.playing && p.tvTs && !document.hidden) {
            const d = ts - p.tvTs;
            if (d < 400) { p.slow = (p.slow || 16) * .96 + d * .04; p.frames = (p.frames || 0) + 1; }
            if (p.frames > 60 && p.slow > 34 && p.quality > 0) { p.quality--; p.frames = 0; p.slow = 16; }
        }
        p.tvTs = ts;
        const Q = p.quality, dpr = Math.min(window.devicePixelRatio || 1, Q === 2 ? 2 : Q === 1 ? 1.5 : 1);
        const W = cv.clientWidth, H = cv.clientHeight;
        if (!W || !H) return;
        if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
        const t = p.t, target = camera(p, W, H);
        // al cambiar de piloto o de velocidad, la cámara viaja en vez de saltar
        const key = p.follow + '|' + p.speed;
        if (p.camKey != null && p.camKey !== key && p.cam && !p.camReset) p.camFrom = { x: p.cam.x - target.x, z: p.cam.z - target.z, s: Math.log(p.cam.s / target.s), ts };
        if (p.camReset) p.camFrom = null;
        p.camKey = key; p.camReset = false;
        if (p.camFrom) {
            const u = Math.min(1, (ts - p.camFrom.ts) / 600), k = (1 - u) ** 3;
            target.x += p.camFrom.x * k; target.z += p.camFrom.z * k; target.s *= Math.exp(p.camFrom.s * k);
            if (u >= 1) p.camFrom = null;
        }
        const C = p.cam = target, s = C.s, cx = W / 2, cy = H / 2;
        const world = () => g.setTransform(dpr * s, 0, 0, dpr * s, dpr * (cx - C.x * s), dpr * (cy - C.z * s));
        const vx0 = C.x - cx / s, vx1 = C.x + cx / s, vz0 = C.z - cy / s, vz1 = C.z + cy / s;
        const seen = (x, z, m) => x > vx0 - m && x < vx1 + m && z > vz0 - m && z < vz1 + m;
        const tex = (img, k, flat) => { if (Q < 2 || s < 3) return flat; const q = g.createPattern(img, 'repeat'); q.setTransform(new DOMMatrix([k, 0, 0, k, 0, 0])); return q; };
        world(); g.lineJoin = 'round'; g.lineCap = 'butt';
        g.fillStyle = tex(A.grass, .09, '#4c7834'); g.fillRect(vx0, vz0, vx1 - vx0, vz1 - vz0);
        if (Q > 0) {
            g.save(); g.fillStyle = 'rgba(215,240,130,.075)'; g.rotate(-.35);
            const R = Math.hypot(vx1 - vx0, vz1 - vz0) / 2 + 10, ux = C.x * Math.cos(.35) - C.z * Math.sin(.35), uz = C.x * Math.sin(.35) + C.z * Math.cos(.35), sw = s < 3 ? 32 : 16;
            for (let q = Math.floor((ux - R) / sw) * sw; q < ux + R; q += sw) g.fillRect(q, uz - R, sw / 2, 2 * R);
            g.restore();
            g.fillStyle = tex(A.sand, .07, '#c6b189'); V.gravel.forEach(q => g.fill(q));
        }
        if (Q === 2 && s > 2) V.fences.forEach(q => { g.strokeStyle = '#d8dbe0'; g.lineWidth = .55; g.stroke(q); g.strokeStyle = '#c2281d'; g.setLineDash([3, 3]); g.stroke(q); g.setLineDash([]); });
        // pista (de lejos se dibuja más ancha, para que se vea)
        const wide = 17 / s;
        if (wide > 13) { g.strokeStyle = '#e5e7eb'; g.lineWidth = wide + 3 / s; g.stroke(V.center); g.strokeStyle = '#43454b'; g.lineWidth = wide; g.stroke(V.center); }
        else {
            g.strokeStyle = 'rgba(20,30,12,.35)'; g.lineWidth = 1.6; g.stroke(V.asphalt);
            g.fillStyle = tex(A.tar, .05, '#43454b'); g.fill(V.asphalt, 'evenodd');
            if (Q === 2 && s > 3) { g.strokeStyle = 'rgba(12,12,16,.14)'; [6, 3].forEach(w => { g.lineWidth = w; g.stroke(V.racing); }); }
            g.strokeStyle = '#eef0f2'; g.lineWidth = Math.max(.32, 1 / s); V.edges.forEach(q => g.stroke(q));
            if (s > 2.2) V.kerbs.forEach(q => { g.strokeStyle = '#f1f1ee'; g.lineWidth = 1.25; g.stroke(q); g.strokeStyle = '#cf2417'; g.setLineDash([1.7, 1.7]); g.stroke(q); g.setLineDash([]); });
        }
        // meta y cajones de largada
        { const f = V.fin, h = Math.max(f.h, wide / 2), q = Math.max(.75, 2.6 / s), m = Math.floor(2 * h / q); g.save(); g.translate(f.p[0], f.p[1]); g.rotate(Math.atan2(f.n[1], f.n[0])); for (let i = 0; i < m; i++) for (let j = 0; j < 3; j++) { g.fillStyle = (i + j) % 2 ? '#fff' : '#15161a'; g.fillRect(-h + i * q, (j - 1.5) * q, q, q); } g.restore(); }
        if (s > 5) V.cars.forEach(({ grid: [x, z, h] }) => { if (!seen(x, z, 5)) return; g.save(); g.translate(x, z); g.rotate(h); g.strokeStyle = '#eef0f2'; g.lineWidth = .22; g.beginPath(); g.moveTo(2.6, -1.75); g.lineTo(3.5, -1.75); g.lineTo(3.5, 1.75); g.lineTo(2.6, 1.75); g.stroke(); g.restore(); });
        if (Q > 0) V.boxes.forEach(b => {
            if (!seen(b.x, b.z, 30)) return;
            g.save(); g.translate(b.x, b.z); g.rotate(b.a);
            g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(-b.len / 2 + 1.6, -b.dep / 2 + 1.8, b.len, b.dep);
            if (b.type === 'stand') { if (Q === 2) g.drawImage(A.crowd, -b.len / 2, -b.dep / 2, b.len - .8, b.dep); else { g.fillStyle = '#70757e'; g.fillRect(-b.len / 2, -b.dep / 2, b.len - .8, b.dep); } }
            else { g.fillStyle = '#d5d8dd'; g.fillRect(-b.len / 2, -b.dep / 2, b.len - .3, b.dep); g.fillStyle = '#b4b9c1'; g.fillRect(-b.len / 2, -.3, b.len - .3, .6); g.fillStyle = '#8c929c'; for (let i = 0; i < 4; i++) g.fillRect(-b.len / 2 + 4 + i * 10, -b.dep / 2 + 2, 3, 2.4); }
            g.restore();
        });
        if (Q === 2) V.trees.forEach(([x, z, w, k]) => { if (seen(x, z, w / 2)) g.drawImage(A.trees[k], x - w / 2, z - w / 2, w, w); });

        // autos: 1,3 veces más grandes que en la realidad, y nunca tan chicos que no se vean
        const CS = Math.max(1.32, 27 / (4.5 * s)), ord = p.order[Math.round(fidx(p, t))];
        const P = p.cars.map((_, ci) => at(p, ci, t)), Hd = p.cars.map((_, ci) => heading(p, ci, t));
        const LX = 4.4 * CS, LY = 2 * CS;
        for (let k = 0; k < 3; k++) for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) {
            const dx = P[b][0] - P[a][0], dz = P[b][1] - P[a][1], h = Hd[a], lo = dx * Math.cos(h) + dz * Math.sin(h), la = -dx * Math.sin(h) + dz * Math.cos(h);
            if (Math.abs(lo) < LX && Math.abs(la) < LY) { const m = (LY - Math.abs(la)) / 2 * Math.min(1, (LX - Math.abs(lo)) / (.35 * CS + .8)), sg = la < 0 ? -1 : 1, ex = -Math.sin(h) * m * sg, ez = Math.cos(h) * m * sg; P[a][0] -= ex; P[a][1] -= ez; P[b][0] += ex; P[b][1] += ez; }
        }
        if (Q > 0) V.cars.forEach((c, ci) => {
            if (!seen(P[ci][0], P[ci][1], 60)) return;
            const v = speedOf(p, ci, t); if (v < 40) return;
            const span = .6 * Math.max(1, Math.min(3, 6 / s)), e = at(p, ci, t - span), al = .5 * Math.min(1, (v - 40) / 80), gr = g.createLinearGradient(P[ci][0], P[ci][1], e[0], e[1]);
            gr.addColorStop(0, `rgba(${c.rgb},${al})`); gr.addColorStop(.5, `rgba(${c.rgb},${al * .35})`); gr.addColorStop(1, `rgba(${c.rgb},0)`);
            g.strokeStyle = gr; g.lineWidth = 1.15 * CS; g.beginPath(); g.moveTo(P[ci][0], P[ci][1]);
            for (let i = 2; i <= 8; i++) { const q = at(p, ci, t - span * i / 8); g.lineTo(q[0], q[1]); } g.stroke();
        });
        const S2 = ([x, z]) => [cx + (x - C.x) * s, cy + (z - C.z) * s], R = 1.05 * CS * s, tags = [];
        const w = 320 / 60 * CS, h = 150 / 60 * CS, done = ci => p.finAt[ci] != null && t >= p.finAt[ci];
        [...ord].reverse().forEach(ci => {
            const [x, z] = P[ci]; if (!seen(x, z, 8 * CS)) return;
            world(); g.globalAlpha = done(ci) ? .7 : 1;
            if (Q > 0) { g.save(); g.translate(x + .4 * CS, z + .5 * CS); g.rotate(Hd[ci]); g.fillStyle = 'rgba(0,0,0,.33)'; g.fillRect(-2.15 * CS, -.93 * CS, 4.3 * CS, 1.86 * CS); g.restore(); }
            g.save(); g.translate(x, z); g.rotate(Hd[ci]); g.drawImage(V.cars[ci].img, -w / 2, -h / 2, w, h); g.restore();
            g.globalAlpha = 1;
        });
        // carteles: número y nombre, sin taparse entre ellos
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.textBaseline = 'middle';
        const cars2 = P.map(S2), big = R > 11;
        ord.forEach(ci => {
            const c = p.cars[ci], [X, Y] = cars2[ci]; if (X < -10 || X > W + 10 || Y < -10 || Y > H + 10) return;
            const mine = App.me && App.me.is && App.me.is(c.id), up = p.gain[ci] != null && t >= p.gain[ci] && t - p.gain[ci] < 3 * p.speedFactor();
            if (big) { // número en el techo
                g.fillStyle = '#fff'; g.beginPath(); g.arc(X, Y, R * .62, 0, 7); g.fill();
                g.fillStyle = '#111'; g.font = `900 ${Math.round(R * (c.num.length > 2 ? .6 : .85))}px ${FONT}`; g.textAlign = 'center'; g.fillText(c.num, X, Y + R * .05);
            }
            g.font = `800 12px ${FONT}`;
            const label = (big ? '' : c.num + ' ') + c.name.toUpperCase(), tw = g.measureText(label).width + 14, side = LX * s / 2 * .5 + R * .8 + 5;
            const spot = [[X + side, Y - 10], [X - side - tw, Y - 10], [X - tw / 2, Y - LX * s / 2 - 24], [X - tw / 2, Y + LX * s / 2 + 5]].find(([bx, by]) =>
                bx > 2 && bx + tw < W - 2 && !tags.some(q => bx < q[0] + q[2] && bx + tw > q[0] && by < q[1] + 21 && by + 21 > q[1]) && !cars2.some(([qx, qy], j) => j !== ci && qx > bx - R && qx < bx + tw + R && qy > by - R && qy < by + 20 + R));
            if (!spot && p.follow !== c.id) return;
            const [bx, by] = spot || [X + side, Y - 10]; tags.push([bx, by, tw]);
            g.fillStyle = up ? '#16a34a' : 'rgba(8,9,12,.82)'; g.beginPath(); g.roundRect(bx, by, tw, 20, 5); g.fill();
            if (mine) { g.strokeStyle = '#38bdf8'; g.lineWidth = 2; g.stroke(); }
            g.fillStyle = c.color; g.fillRect(bx, by + 4, 3, 12);
            g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(label, bx + 8, by + 11);
        });
        overlay(p, g, W, H, ord, P);
    }

    /** Mapa chico, velocidad y relator. */
    function overlay(p, g, W, H, ord, P) {
        const b = p.bounds, t = p.t;
        if (p.follow !== 'all') {
            const bw = b.mxx - b.mnx, bh = b.mxz - b.mnz, k = Math.min(Math.min(150, W * .25) / bw, Math.min(130, H * .26) / bh), mw = Math.max(66, bw * k + 18), mh = bh * k + 18 + 20, mx = W - mw - 8, my = 8;
            g.fillStyle = 'rgba(8,9,12,.82)'; g.beginPath(); g.roundRect(mx, my, mw, mh, 9); g.fill();
            const X = x => mx + mw / 2 + (x - (b.mnx + b.mxx) / 2) * k, Z = z => my + 9 + (z - b.mnz) * k;
            g.beginPath(); p.ref.forEach(([x, z], j) => j ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))); g.closePath(); g.strokeStyle = '#8b919c'; g.lineWidth = 2; g.stroke();
            [...ord].reverse().forEach(ci => { g.beginPath(); g.arc(X(P[ci][0]), Z(P[ci][1]), 3.4, 0, 7); g.fillStyle = p.cars[ci].color; g.fill(); });
            const f = focus(p, t)[0];
            if (!p.kmh || Math.abs(performance.now() - p.kmhTs) > 180) { p.kmh = Math.round(speedOf(p, f, t)); p.kmhTs = performance.now(); }
            g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 12px ${FONT}`; g.fillText(`${p.kmh} km/h`, mx + mw / 2, my + mh - 12);
        }
        // relator: solo a velocidades en que se llega a leer
        if (p.speed > 8) return;
        const hold = 2.4 * Math.max(1, p.speed * .8), last = p.calls.filter(c => t >= c.t && t < c.t + hold).pop();
        if (!last) return;
        const u = Math.min(1, (t - last.t) / (.2 * p.speed)), o = Math.min(1, (last.t + hold - t) / (.2 * p.speed));
        const fs = Math.max(15, Math.min(26, W / 21)); g.font = `800 ${fs}px ${FONT}`;
        const tw = last.parts.reduce((a, [x]) => a + g.measureText(x).width, 0), y = H - fs * 1.7;
        g.save(); g.globalAlpha = Math.min(u, o); g.fillStyle = 'rgba(8,9,12,.9)'; g.beginPath(); g.roundRect((W - tw) / 2 - 14, y - fs, tw + 28, fs * 2, 9); g.fill();
        g.textAlign = 'left'; let x = (W - tw) / 2; last.parts.forEach(([tx, col]) => { g.fillStyle = col || '#fff'; g.fillText(tx, x, y + 1); x += g.measureText(tx).width; }); g.restore();
    }

    /** Frases del relator, sacadas de lo que pasó de verdad. */
    function calls(p, race) {
        const who = id => { const c = p.cars.find(q => q.id === id); return c ? [c.name, lum(full(c.color)) < .5 ? shade(c.color, .45) : c.color] : null; };
        const out = [{ t: 0, parts: [['¡Largaron!']] }], posAt = (id, t) => p.order[Math.round(fidx(p, t))].findIndex(ci => p.cars[ci].id === id) + 1;
        (race.overtakes || []).filter(e => e.kind !== 'start').forEach(e => {
            const a = who(e.by), b = who(e.on); if (!a || !b) return;
            const pos = posAt(e.by, e.t + .5);
            out.push({ t: e.t, parts: pos === 1 ? [['¡'], a, [' es el nuevo líder!']] : [['¡'], a, [' pasa a '], b, [e.kind === 'error' ? ', que se quedó!' : `! Va ${pos}º`]] });
        });
        p.finAt.map((t, ci) => [t, ci]).filter(q => q[0] != null).sort((a, b) => a[0] - b[0]).slice(0, 3).forEach(([t, ci], k) => out.push({ t, parts: [[['¡Ganó ', '¡Segundo ', '¡Tercero '][k]], who(p.cars[ci].id), ['!']] }));
        return out.filter(c => c.parts.every(Boolean)).sort((a, b) => a.t - b.t);
    }

    App.views = App.views || {};
    App.views.raceTv = { orient, build, draw, calls };
})(window.App = window.App || {});
