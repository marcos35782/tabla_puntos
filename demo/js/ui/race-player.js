/**
 * "▶ Ver carrera": reproduce la carrera con los autos vistos de arriba sobre la pista, con la torre
 * de posiciones, velocidad, a quién seguir con la cámara y una barra para saltar a cualquier
 * momento. Los datos salen de data/recorridos/<id>.json (repetición o plugin del servidor).
 */
(function (App) {
    'use strict';

    const { escapeHTML, safeColor } = App.utils;
    const SPEEDS = [1, 2, 4, 8, 16, 32, 64];
    // Autos vistos de arriba (race-tv.js); si ese archivo no cargó, quedan los puntitos
    const useCars = () => !!App.views.raceTv;
    let P = null;   // reproductor abierto

    function unpack(deltas) {
        const out = new Float32Array(deltas.length);
        let acc = 0;
        for (let i = 0; i < deltas.length; i++) { acc += deltas[i]; out[i] = acc / 10; }
        return out;
    }

    function lum(h) { const n = parseInt(String(h).slice(1), 16); return ((n >> 16) * .299 + ((n >> 8) & 255) * .587 + (n & 255) * .114) / 255; }
    const mmss = s => { s = Math.max(0, s); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`; };

    /** Busca la carrera en la temporada actual o en el Salón de la Fama. */
    function findRace(raceId) {
        const st = App.store.state;
        const r = st.races.find(x => x.id === raceId);
        if (r) return { race: r, drivers: st.drivers };
        for (const s of st.pastSeasons || []) {
            const rr = (s.races || []).find(x => x.id === raceId);
            if (rr) return { race: rr, drivers: s.drivers || [] };
        }
        return null;
    }

    /** Prepara los datos: posiciones, avance sobre la pista y orden en cada muestra. */
    function prepare(rec, drivers) {
        const byId = Object.fromEntries(drivers.map(d => [d.id, d]));
        const nowById = Object.fromEntries((App.store.state.drivers || []).map(d => [d.id, d]));
        const numOf = d => d && d.number != null && d.number !== '' ? String(d.number) : null;
        const cars = rec.cars.map((c, i) => {
            const d = byId[c.id] || {};
            return {
                id: c.id, name: d.name || c.name, num: numOf(d) || numOf(nowById[c.id]) || String(d.name || c.name || '?').charAt(0).toUpperCase(),
                color: safeColor(d.color || '#9ca3af'), ends: c.ends || [], x: unpack(c.x), z: unpack(c.z)
            };
        });
        const ref = rec.ref, RN = ref.length, N = cars[0].x.length;
        let mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9;
        ref.forEach(([x, z]) => { mnx = Math.min(mnx, x); mxx = Math.max(mxx, x); mnz = Math.min(mnz, z); mxz = Math.max(mxz, z); });
        const tAt = i => rec.from + i * rec.step;
        const finishers = cars.filter(c => c.ends.length === rec.laps);
        const leaderDone = finishers.length ? Math.min(...finishers.map(c => c.ends[c.ends.length - 1])) : Infinity;
        // avance de cada auto en cada muestra
        const prog = cars.map(() => new Float32Array(N)), near = cars.map(() => new Uint16Array(N));
        cars.forEach((c, ci) => {
            let hint = null;
            for (let i = 0; i < N; i++) {
                const x = c.x[i], z = c.z[i], t = tAt(i);
                let best = 1e18, bi = 0;
                const scan = (a, b) => { for (let k = a; k < b; k++) { const j = ((k % RN) + RN) % RN; const dx = ref[j][0] - x, dz = ref[j][1] - z; const dd = dx * dx + dz * dz; if (dd < best) { best = dd; bi = j; } } };
                if (hint != null) { scan(hint - 40, hint + 40); if (best > 900) scan(0, RN); } else scan(0, RN);
                hint = bi; near[ci][i] = bi;
                let laps = 0; while (laps < c.ends.length && c.ends[laps] <= t) laps++;
                let fr = bi / RN;
                if (laps === 0 && fr > 0.5 && t < 15) fr -= 1;
                if (laps > 0 && fr > 0.85 && t - c.ends[laps - 1] < 5) fr -= 1;
                if (fr < 0.15 && laps < c.ends.length && c.ends[laps] - t < 5) fr += 1;
                prog[ci][i] = laps + fr;
            }
        });
        const finAt = cars.map(c => { const e = c.ends.find(v => v >= leaderDone - 0.01); return e != null ? e : null; });
        const orderAt = i => {
            const t = tAt(i);
            return cars.map((_, ci) => ci).sort((a, b) => {
                const fa = finAt[a] != null && t >= finAt[a], fb = finAt[b] != null && t >= finAt[b];
                if (fa && fb) return finAt[a] - finAt[b];
                if (fa) return -1;
                if (fb) return 1;
                return prog[b][i] - prog[a][i];
            });
        };
        const order = [];
        for (let i = 0; i < N; i++) order.push(orderAt(i));
        return { rec, cars, ref, RN, N, prog, near, order, finAt, tAt, bounds: { mnx, mxx, mnz, mxz }, tEnd: tAt(N - 1) };
    }

    // ------------------------------------------------------------------
    // Dibujo
    // ------------------------------------------------------------------
    function sampleIndex(p, t) { return Math.max(0, Math.min(p.N - 1.001, (t - p.rec.from) / p.rec.step)); }

    function posOf(c, fi) { const i = Math.floor(fi), a = fi - i; return [c.x[i] + (c.x[i + 1] - c.x[i]) * a, c.z[i] + (c.z[i + 1] - c.z[i]) * a]; }

    function cameraTarget(p, fi, follow, pos) {
        const b = p.bounds;
        if (follow === 'all') return { x: (b.mnx + b.mxx) / 2, z: (b.mnz + b.mxz) / 2, k: 1 };
        const i = Math.round(fi), ord = p.order[i];
        let pts;
        if (follow === 'lead') {
            const t = p.tAt(i);
            const running = ord.filter(ci => !(p.finAt[ci] != null && t >= p.finAt[ci]));
            pts = (running.length ? running : ord).slice(0, 3).map(ci => pos[ci]);
            const far = (a, b2) => Math.hypot(a[0] - b2[0], a[1] - b2[1]);
            if (pts.length > 2 && far(pts[0], pts[2]) > 140) pts = pts.slice(0, 2);
            if (pts.length > 1 && far(pts[0], pts[1]) > 140) pts = pts.slice(0, 1);
        } else {
            const ci = p.cars.findIndex(c => c.id === follow);
            pts = [pos[ci >= 0 ? ci : ord[0]]];
        }
        let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
        pts.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); });
        return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, span: Math.max(x1 - x0, z1 - z0) + 90 };
    }

    function draw(p, ts) {
        if (p.tv) { App.views.raceTv.draw(p, ts); return; }
        const cv = p.canvas, ctx = cv.getContext('2d');
        const dpr = window.devicePixelRatio || 1;
        const W = cv.clientWidth, H = cv.clientHeight;
        if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const b = p.bounds;
        const S = Math.min((W - 40) / (b.mxx - b.mnx), (H - 40) / (b.mxz - b.mnz));
        const fi = sampleIndex(p, p.t);
        const pos = p.cars.map(c => posOf(c, fi));
        // cámara (suave, con un poco de adelanto para no quedar atrás a mucha velocidad)
        const tg = cameraTarget(p, fi, p.follow, pos);
        const k = tg.k || Math.max(1.3, Math.min(4.2, Math.min(W, H) / (tg.span * S)));
        const a = p.camReset ? 1 : 0.35;
        if (!p.cam || p.camReset) p.cam = { x: tg.x, z: tg.z, k };
        else {
            const lx = p.prevTg ? (tg.x - p.prevTg.x) * (1 - a) / a : 0, lz = p.prevTg ? (tg.z - p.prevTg.z) * (1 - a) / a : 0;
            const jump = p.prevTg && Math.hypot(tg.x - p.prevTg.x, tg.z - p.prevTg.z) > 60;
            p.cam = { x: p.cam.x + (tg.x + (jump ? 0 : lx) - p.cam.x) * a, z: p.cam.z + (tg.z + (jump ? 0 : lz) - p.cam.z) * a, k: p.cam.k + (k - p.cam.k) * 0.08 };
        }
        p.prevTg = { x: tg.x, z: tg.z };
        p.camReset = false;
        const C = p.cam, K = S * C.k;
        const sx = x => W / 2 + (x - C.x) * K, sy = z => H / 2 + (z - C.z) * K;

        ctx.fillStyle = '#0b0c10';
        ctx.fillRect(0, 0, W, H);
        // pista
        ctx.save();
        ctx.setTransform(dpr * K, 0, 0, dpr * K, dpr * (W / 2 - C.x * K), dpr * (H / 2 - C.z * K));
        ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        ctx.shadowColor = 'rgba(225,6,0,.45)'; ctx.shadowBlur = 18 * dpr;
        ctx.strokeStyle = '#2a2d36'; ctx.lineWidth = (16 + 6 * C.k) / K; ctx.stroke(p.track);
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#3a3e4a'; ctx.lineWidth = (11 + 5 * C.k) / K; ctx.stroke(p.track);
        ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.6 / K; ctx.stroke(p.track);
        ctx.restore();
        // meta
        const fx = sx(p.rec.finish.x), fz = sy(p.rec.finish.z), q = 3 + C.k * 1.2;
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { ctx.fillStyle = (i + j) % 2 ? '#fff' : '#111'; ctx.fillRect(fx - 2 * q + i * q, fz - 2 * q + j * q, q, q); }

        // autos
        const i = Math.round(fi), ord = p.order[i], t = p.t;
        const R = Math.max(11, Math.min(20, Math.min(W, H) / 42)) + C.k;
        const P2 = pos.map(([x, z]) => ({ X: sx(x), Y: sy(z) }));
        for (let it = 0; it < 3; it++) for (let a1 = 0; a1 < P2.length; a1++) for (let b1 = a1 + 1; b1 < P2.length; b1++) {
            const dx = P2[b1].X - P2[a1].X, dy = P2[b1].Y - P2[a1].Y, d = Math.hypot(dx, dy) || .01, m = 2 * R + 2;
            if (d < m) { const s2 = (m - d) / 2 / d; P2[a1].X -= dx * s2; P2[a1].Y -= dy * s2; P2[b1].X += dx * s2; P2[b1].Y += dy * s2; }
        }
        // etiquetas: primero las de adelante; si se pisan con otra, no se dibuja
        const labels = new Set(), boxes = [];
        if (C.k > 1.6 || p.follow !== 'lead') {
            ctx.font = '800 12px Inter, sans-serif';
            ord.forEach(ci => {
                const c = p.cars[ci];
                if (!(C.k > 1.6 || p.follow === c.id)) return;
                const w = ctx.measureText(c.name.toUpperCase()).width + 12, bx = P2[ci].X + R + 4, by = P2[ci].Y - 10;
                const hit = boxes.some(b2 => bx < b2[0] + b2[2] && bx + w > b2[0] && by < b2[1] + b2[3] && by + 20 > b2[1])
                    || P2.some((q2, j) => j !== ci && Math.abs(q2.X - (bx + w / 2)) < w / 2 + R && Math.abs(q2.Y - P2[ci].Y) < R + 8);
                if (!hit || p.follow === c.id) { labels.add(ci); boxes.push([bx, by, w, 20]); }
            });
        }
        [...ord].reverse().forEach(ci => {
            const c = p.cars[ci], { X, Y } = P2[ci];
            const done = p.finAt[ci] != null && t >= p.finAt[ci];
            const mine = App.me && App.me.is && App.me.is(c.id);
            ctx.save();
            ctx.globalAlpha = done ? .55 : 1;
            const g = p.gain[ci];
            if (g != null && t >= g && t - g < 3 * p.speedFactor()) { const s3 = (t - g) / (3 * p.speedFactor()); ctx.beginPath(); ctx.arc(X, Y, R + 4 + s3 * 26, 0, 7); ctx.strokeStyle = `rgba(74,222,128,${1 - s3})`; ctx.lineWidth = 3; ctx.stroke(); }
            ctx.shadowColor = c.color; ctx.shadowBlur = 14;
            ctx.beginPath(); ctx.arc(X, Y, R, 0, 7); ctx.fillStyle = c.color; ctx.fill();
            ctx.shadowBlur = 0; ctx.lineWidth = mine ? 4 : 2.5; ctx.strokeStyle = mine ? '#38bdf8' : '#fff'; ctx.stroke();
            ctx.fillStyle = lum(c.color) > .6 ? '#111' : '#fff';
            ctx.font = `italic 900 ${Math.round(R * (c.num.length > 2 ? .7 : .9))}px "Titillium Web", Inter, sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.num, X, Y + 1);
            if (labels.has(ci)) {
                ctx.font = '800 12px Inter, sans-serif'; ctx.textAlign = 'left';
                const label = c.name.toUpperCase(), w = ctx.measureText(label).width;
                ctx.fillStyle = 'rgba(8,9,12,.8)'; ctx.beginPath(); ctx.roundRect(X + R + 4, Y - 10, w + 12, 20, 6); ctx.fill();
                ctx.fillStyle = '#fff'; ctx.fillText(label, X + R + 10, Y + 1);
            }
            ctx.restore();
        });

        // minimapa
        if (p.follow !== 'all') {
            const mw = Math.min(200, W * .32), mh = mw * .66, mx = W - mw - 10, my = H - mh - 10;
            ctx.fillStyle = 'rgba(8,9,12,.85)'; ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 10); ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1; ctx.stroke();
            const ms = Math.min((mw - 16) / (b.mxx - b.mnx), (mh - 16) / (b.mxz - b.mnz));
            const ox = mx + (mw - (b.mxx - b.mnx) * ms) / 2, oz = my + (mh - (b.mxz - b.mnz) * ms) / 2;
            const mX = x => ox + (x - b.mnx) * ms, mZ = z => oz + (z - b.mnz) * ms;
            ctx.beginPath(); p.ref.forEach(([x, z], j) => j ? ctx.lineTo(mX(x), mZ(z)) : ctx.moveTo(mX(x), mZ(z))); ctx.closePath();
            ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.8; ctx.stroke();
            [...ord].reverse().forEach(ci => { const [x, z] = pos[ci]; ctx.beginPath(); ctx.arc(mX(x), mZ(z), 3.5, 0, 7); ctx.fillStyle = p.cars[ci].color; ctx.fill(); });
            const vw = W / K * ms, vh = H / K * ms;
            ctx.strokeStyle = '#e10600'; ctx.lineWidth = 1.5; ctx.strokeRect(mX(C.x) - vw / 2, mZ(C.z) - vh / 2, vw, vh);
        }
    }

    /** Torre (HTML, con animación al cambiar de puesto) y textos. */
    function updateHud(p) {
        const fi = sampleIndex(p, p.t), i = Math.round(fi), ord = p.order[i], t = p.t;
        const root = p.root;
        const leadProg = p.prog[ord[0]][i];
        const lapNow = Math.max(1, Math.min(p.rec.laps, Math.floor(leadProg) + 1));
        const leaderDone = p.finAt[ord[0]] != null && t >= p.finAt[ord[0]];
        root.querySelector('.rp-lap').textContent = leaderDone ? '🏁 Final' : `Vuelta ${lapNow}/${p.rec.laps}`;
        root.querySelector('.rp-time').textContent = mmss(t);
        const bar = root.querySelector('.rp-seek');
        if (!p.seeking) bar.value = String(Math.round((t - p.rec.from) / (p.tEnd - p.rec.from) * 1000));
        // adelantamientos
        if (p.lastOrd) ord.forEach((ci, pidx) => { const prev = p.lastOrd.indexOf(ci); if (pidx < prev && t > 2 && !p.jumped) p.gain[ci] = t; });
        p.lastOrd = ord; p.jumped = false;
        ord.forEach((ci, pidx) => {
            const row = p.rows[ci];
            row.style.transform = `translateY(${pidx * 100}%)`;
            row.querySelector('.rp-pos').textContent = pidx + 1;
            const done = p.finAt[ci] != null && t >= p.finAt[ci];
            const g = p.gain[ci];
            const up = g != null && t >= g && t - g < 3 * p.speedFactor();
            row.classList.toggle('rp-up', up);
            let gap = '';
            if (done) gap = '🏁';
            else if (up) gap = '▲';
            else if (pidx === 0) gap = t > 0 ? 'Líder' : '';
            else if (t > 1) { const d = leadProg - p.prog[ci][i]; gap = d >= 1 ? `+${Math.floor(d)} v` : `+${(d * p.lapAvg).toFixed(1)}`; }
            row.querySelector('.rp-gap').textContent = gap;
        });
    }

    function loop(ts) {
        if (!P) return;
        const p = P;
        const dt = p.lastTs ? Math.min(0.1, (ts - p.lastTs) / 1000) : 0;
        p.lastTs = ts;
        if (p.playing) {
            p.t += dt * p.speed;
            if (p.t >= p.tEnd) { p.t = p.tEnd; p.playing = false; syncPlay(p); }
        }
        draw(p, ts);
        if (ts - (p.hudTs || 0) > 90) { updateHud(p); p.hudTs = ts; }
        p.raf = requestAnimationFrame(loop);
    }

    function syncPlay(p) {
        const b = p.root.querySelector('[data-action="rp-play"]');
        if (b) b.innerHTML = p.playing ? '❚❚' : '▶';
        if (b) b.setAttribute('aria-label', p.playing ? 'Pausa' : 'Reproducir');
    }

    function shell(race, cars, tv) {
        const start = tv ? 2 : 16;
        const opts = [`<option value="lead">Pelea por la punta</option>`, `<option value="all">Pista completa</option>`]
            .concat(cars.slice().sort((a, b) => a.name.localeCompare(b.name)).map(c => `<option value="${escapeHTML(c.id || '')}">Seguir a ${escapeHTML(c.name)}</option>`)).join('');
        const rows = cars.map((c, ci) => `
            <div class="rp-row" data-ci="${ci}" style="transform:translateY(${ci * 100}%)">
                <span class="rp-pos">${ci + 1}</span>
                <span class="rp-stripe" style="background:${c.color}"></span>
                <span class="rp-num" style="background:${c.color};color:${lum(c.color) > .6 ? '#111' : '#fff'}">${escapeHTML(c.num)}</span>
                <span class="rp-name">${escapeHTML(c.name)}</span>
                <span class="rp-gap"></span>
            </div>`).join('');
        return `
        <div class="rp-root ${tv ? 'rp-tv' : ''}">
            <div class="rp-main">
            <div class="rp-stage">
                <canvas class="rp-canvas"></canvas>
                <div class="rp-badge"><span class="rp-lap">Vuelta 1</span><span class="rp-time">00:00</span></div>
            </div>
            <div class="rp-controls">
                <button type="button" data-action="rp-play" class="rp-play" aria-label="Pausa">❚❚</button>
                <input type="range" class="rp-seek" min="0" max="1000" value="0" aria-label="Momento de la carrera">
                <select class="rp-select" data-change="rp-speed" aria-label="Velocidad">
                    ${SPEEDS.map(s => `<option value="${s}" ${s === start ? 'selected' : ''}>×${s}</option>`).join('')}
                </select>
            </div>
            </div>
            <div class="rp-side">
            <div class="rp-controls rp-controls-2">
                <select class="rp-select rp-follow" data-change="rp-follow" aria-label="Cámara">${opts}</select>
            </div>
            <div class="rp-tower" style="height:${cars.length * 38}px">${rows}</div>
            <p class="rp-note">Posiciones reales sacadas ${race.recorridoSource === 'plugin' ? 'del servidor' : 'de la repetición del juego'}. Las diferencias son aproximadas.</p>
            </div>
        </div>`;
    }

    async function open(raceId, opts = {}) {
        const found = findRace(raceId);
        if (!found || !found.race.recorrido) return;
        const { race, drivers } = found;
        App.ui.openModal({
            id: 'race-player', size: 'player', accent: 'bg-f1-red',
            title: `▶ ${race.circuit}${race.heat ? ` · Carrera ${race.heat}` : ''} · R${race.round}`,
            body: '<div class="rp-loading">Cargando la carrera…</div>',
            onClose: close
        });
        let rec;
        try {
            const r = await fetch(race.recorrido, { cache: 'force-cache' });
            if (!r.ok) throw new Error(r.status);
            rec = await r.json();
        } catch (e) {
            const box = document.querySelector('[data-modal="race-player"] .rp-loading');
            if (box) box.textContent = 'No se pudo cargar la carrera.';
            return;
        }
        const data = prepare(rec, drivers);
        const host = document.querySelector('[data-modal="race-player"] .rp-loading');
        if (!host) return;
        host.outerHTML = shell({ ...race, recorridoSource: /plugin/i.test(rec.source || '') ? 'plugin' : 'replay' }, data.cars, useCars());
        const root = document.querySelector('[data-modal="race-player"] .rp-root');
        const cv = root.querySelector('.rp-canvas'), T = useCars() ? App.views.raceTv : null;
        if (T) T.orient(data, cv.clientWidth || 360, cv.clientHeight || 420);
        const track = new Path2D();
        data.ref.forEach(([x, z], j) => j ? track.lineTo(x, z) : track.moveTo(x, z));
        track.closePath();
        const laps = data.cars.flatMap(c => c.ends.slice(1).map((e, j) => e - c.ends[j]));
        const lapAvg = laps.length ? laps.sort((a, b) => a - b)[Math.floor(laps.length / 2)] : 90;
        P = {
            ...data, root, track, lapAvg,
            canvas: root.querySelector('.rp-canvas'),
            rows: [...root.querySelectorAll('.rp-row')],
            t: rec.from, speed: T ? 2 : 16, tv: T ? T.build(data) : null, quality: 2, playing: true, follow: 'lead', camReset: true,
            gain: data.cars.map(() => null),
            speedFactor() { return Math.max(1, this.speed / 4); }
        };
        if (T) P.calls = T.calls(P, race);
        const seek = root.querySelector('.rp-seek');
        seek.addEventListener('input', () => {
            P.seeking = true;
            P.t = P.rec.from + (Number(seek.value) / 1000) * (P.tEnd - P.rec.from);
            P.camReset = true; P.jumped = true; P.lastOrd = null; P.gain = P.cars.map(() => null);
        });
        seek.addEventListener('change', () => { P.seeking = false; });
        if (opts.t != null) { P.t = Math.max(rec.from, Math.min(P.tEnd, opts.t - 4)); P.speed = T ? 1 : 4; const sp = root.querySelector('[data-change="rp-speed"]'); if (sp) sp.value = String(P.speed); }
        if (opts.follow && data.cars.some(c => c.id === opts.follow)) { P.follow = opts.follow; const fs = root.querySelector('[data-change="rp-follow"]'); if (fs) fs.value = opts.follow; }
        syncPlay(P);
        P.raf = requestAnimationFrame(loop);
    }

    function close() {
        if (P && P.raf) cancelAnimationFrame(P.raf);
        P = null;
    }

    App.ui.on('race-play', el => open(el.dataset.id));
    App.ui.on('race-play-at', el => open(el.dataset.id, { t: Number(el.dataset.t), follow: el.dataset.follow }));
    App.ui.on('rp-play', () => {
        if (!P) return;
        if (!P.playing && P.t >= P.tEnd) { P.t = P.rec.from; P.camReset = true; P.lastOrd = null; P.gain = P.cars.map(() => null); }
        P.playing = !P.playing;
        P.lastTs = 0;
        syncPlay(P);
    });
    App.ui.onChange('rp-speed', el => { if (P) P.speed = Number(el.value) || 16; });
    App.ui.onChange('rp-follow', el => { if (P) { P.follow = el.value; P.camReset = el.value === 'all'; } });

    App.views = App.views || {};
    App.views.player = { open, available: race => !!(race && race.recorrido) };
})(window.App = window.App || {});
