/**
 * Imagen del podio para compartir (PNG 1080x1350, formato vertical de WhatsApp/Instagram).
 * Se dibuja con <canvas>, sin librerías: podio con colores de equipo, pole, vuelta rápida,
 * remontada del día y cómo queda el campeonato después de esa fecha.
 */
(function (App) {
    'use strict';

    const { safeColor, hexToRgba, contrastText, formatDate, formatLapTime, shortCircuit } = App.utils;
    const W = 1080;
    const H = 1350;
    const FONT = '"Titillium Web", "Arial Narrow", Arial, sans-serif';
    const BODY = 'Inter, Arial, sans-serif';
    let lastBlob = null;
    let lastName = 'podio.png';

    // ------------------------------------------------------------------
    // Helpers de dibujo
    // ------------------------------------------------------------------
    function rr(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }

    /** Escribe achicando la letra hasta que entre en maxWidth. */
    function fitText(ctx, text, x, y, maxWidth, { size, weight = 900, family = FONT, color = '#fff', align = 'left', italic = false, min = 18 }) {
        let s = size;
        do {
            ctx.font = `${italic ? 'italic ' : ''}${weight} ${s}px ${family}`;
            if (ctx.measureText(text).width <= maxWidth) break;
            s -= 2;
        } while (s > min);
        ctx.fillStyle = color;
        ctx.textAlign = align;
        ctx.fillText(text, x, y);
        return s;
    }

    function standingsAfter(state, race) {
        const races = state.races.filter(r => r.round <= race.round);
        return App.scoring.calculateStandings({ ...state, races });
    }

    async function waitFonts() {
        if (!document.fonts || !document.fonts.load) return;
        try {
            await Promise.race([
                Promise.all([document.fonts.load(`900 64px ${FONT}`), document.fonts.load(`700 28px ${BODY}`)]),
                new Promise(r => setTimeout(r, 1500))
            ]);
        } catch (e) { /* sin fuentes web: se usa la de respaldo */ }
    }

    // ------------------------------------------------------------------
    // Dibujo
    // ------------------------------------------------------------------
    function drawBackground(ctx) {
        ctx.fillStyle = '#0d0f14';
        ctx.fillRect(0, 0, W, H);
        const g1 = ctx.createRadialGradient(120, 80, 0, 120, 80, 900);
        g1.addColorStop(0, 'rgba(225,6,0,0.28)');
        g1.addColorStop(1, 'rgba(225,6,0,0)');
        ctx.fillStyle = g1;
        ctx.fillRect(0, 0, W, H);
        const g2 = ctx.createRadialGradient(W, 500, 0, W, 500, 700);
        g2.addColorStop(0, 'rgba(245,176,65,0.10)');
        g2.addColorStop(1, 'rgba(245,176,65,0)');
        ctx.fillStyle = g2;
        ctx.fillRect(0, 0, W, H);
        // Franja superior: roja + cuadros
        ctx.fillStyle = '#e10600';
        ctx.fillRect(0, 0, W * 0.35, 14);
        for (let x = W * 0.35, i = 0; x < W; x += 14, i++) {
            ctx.fillStyle = i % 2 ? '#0d0f14' : '#ffffff';
            ctx.fillRect(x, 0, 14, 7);
            ctx.fillStyle = i % 2 ? '#ffffff' : '#0d0f14';
            ctx.fillRect(x, 7, 14, 7);
        }
    }

    function drawHeader(ctx, state, race) {
        fitText(ctx, state.title.toUpperCase(), 64, 86, W - 128, { size: 30, weight: 700, color: '#9ca3af' });
        fitText(ctx, `RONDA ${race.round}${race.heat ? ` · CARRERA ${race.heat}` : ''}${race.gridType === 'reversed' ? ' · GRILLA INVERTIDA' : ''}`, 64, 150, W - 128, { size: 34, weight: 900, color: '#e10600' });
        fitText(ctx, race.circuit.toUpperCase(), 64, 228, W - 128, { size: 84, weight: 900, color: '#ffffff' });
        const extra = [formatDate(race.date), race.raceLaps ? `${race.raceLaps} vueltas` : '', race.car ? App.stats.prettyCar(race.car) : ''].filter(Boolean).join('  •  ');
        fitText(ctx, extra, 64, 276, W - 128, { size: 28, weight: 500, family: BODY, color: '#9ca3af' });
    }

    function drawPodium(ctx, state, race) {
        const byId = Object.fromEntries(state.drivers.map(d => [d.id, d]));
        const pts = App.scoring.computeRacePoints(race, state.pointsSystem);
        const finishers = [...race.results].filter(r => !r.dnf).sort((a, b) => a.position - b.position).slice(0, 3);
        const colW = 310;
        const gap = 25;
        const x0 = (W - (colW * 3 + gap * 2)) / 2;
        const bottom = 860;
        const heights = { 1: 510, 2: 440, 3: 405 };
        const slots = [{ place: 2, col: 0 }, { place: 1, col: 1 }, { place: 3, col: 2 }];
        const medal = { 1: '#f5b041', 2: '#aeb6bf', 3: '#cd7f32' };

        slots.forEach(({ place, col }) => {
            const res = finishers[place - 1];
            if (!res) return;
            const d = byId[res.driverId] || { name: '?', team: '', color: '#6b7280' };
            const color = safeColor(d.color);
            const h = heights[place];
            const x = x0 + col * (colW + gap);
            const y = bottom - h;

            // Bloque
            const grad = ctx.createLinearGradient(0, y, 0, bottom);
            grad.addColorStop(0, hexToRgba(color, 0.45));
            grad.addColorStop(0.7, '#161a23');
            ctx.save();
            rr(ctx, x, y, colW, h, 28);
            ctx.fillStyle = grad;
            ctx.fill();
            ctx.lineWidth = place === 1 ? 4 : 2;
            ctx.strokeStyle = place === 1 ? 'rgba(245,176,65,0.7)' : 'rgba(255,255,255,0.08)';
            ctx.stroke();
            ctx.clip();
            ctx.fillStyle = color;
            ctx.fillRect(x, y, colW, 10);
            // Número gigante de fondo
            ctx.globalAlpha = 0.13;
            fitText(ctx, String(place), x + colW - 18, bottom + 40, 260, { size: 300, italic: true, color: medal[place], align: 'right' });
            ctx.globalAlpha = 1;
            ctx.restore();

            // Medalla
            ctx.beginPath();
            ctx.arc(x + 56, y + 70, 34, 0, Math.PI * 2);
            ctx.fillStyle = medal[place];
            ctx.fill();
            fitText(ctx, `${place}º`, x + 56, y + 82, 60, { size: 32, color: place === 3 ? '#fff' : '#111', align: 'center' });

            // Número de auto
            if (d.number !== null && d.number !== undefined && d.number !== '') {
                ctx.font = `italic 900 30px ${FONT}`;
                const label = String(d.number);
                const bw = Math.max(52, ctx.measureText(label).width + 22);
                rr(ctx, x + colW - bw - 24, y + 48, bw, 44, 8);
                ctx.fillStyle = color;
                ctx.fill();
                fitText(ctx, label, x + colW - bw / 2 - 24, y + 81, bw - 8, { size: 30, italic: true, color: contrastText(color), align: 'center' });
            }

            // Nombre, equipo, puntos
            fitText(ctx, d.name.toUpperCase(), x + 28, y + 168, colW - 56, { size: place === 1 ? 54 : 46 });
            fitText(ctx, d.team || 'Privado', x + 28, y + 206, colW - 56, { size: 24, weight: 500, family: BODY, color: '#cbd5e1' });
            fitText(ctx, `+${pts[res.driverId] || 0}`, x + 28, y + 296, colW - 56, { size: place === 1 ? 84 : 72, color: '#fff' });
            ctx.font = `800 24px ${BODY}`;
            ctx.fillStyle = '#9ca3af';
            ctx.textAlign = 'left';
            ctx.fillText('PUNTOS', x + 30, y + 330);

            // Largada
            if (race.grid && race.grid[res.driverId]) {
                const g = race.grid[res.driverId] - res.position;
                const txt = `Largó ${race.grid[res.driverId]}º`;
                fitText(ctx, txt, x + 28, y + 376, colW - 120, { size: 24, weight: 600, family: BODY, color: '#9ca3af' });
                if (g !== 0) {
                    ctx.font = `600 24px ${BODY}`;
                    const tw = ctx.measureText(txt).width;
                    fitText(ctx, `${g > 0 ? '▲' : '▼'}${Math.abs(g)}`, x + 40 + tw, y + 376, 80, { size: 24, weight: 800, family: BODY, color: g > 0 ? '#34d399' : '#f87171' });
                }
            }
        });
    }

    function infoBox(ctx, x, y, w, h, { label, value, sub, accent }) {
        rr(ctx, x, y, w, h, 22);
        ctx.fillStyle = 'rgba(22,26,35,0.92)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = hexToRgba(accent, 0.45);
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.fillRect(x, y + 18, 6, h - 36);
        fitText(ctx, label, x + 30, y + 40, w - 60, { size: 20, weight: 800, family: BODY, color: '#9ca3af' });
        fitText(ctx, value, x + 30, y + 82, w - 60, { size: 36, color: '#fff' });
        if (sub) fitText(ctx, sub, x + 30, y + 114, w - 60, { size: 22, weight: 600, family: BODY, color: accent });
    }

    function drawInfo(ctx, state, race) {
        const byId = Object.fromEntries(state.drivers.map(d => [d.id, d]));
        const name = id => (byId[id] || {}).name || '—';
        const y = 892;
        const w = (W - 128 - 24) / 2;
        const isRecord = App.stats.recordRaceIds(state).has(race.id);
        const firstId = race.gridType === 'reversed' && race.grid ? Object.keys(race.grid).find(k => race.grid[k] === 1) : null;
        infoBox(ctx, 64, y, w, 132, race.gridType === 'reversed'
            ? { label: 'LARGÓ PRIMERO • GRILLA INVERTIDA', accent: '#f5b041', value: name(firstId), sub: '' }
            : { label: 'POLE POSITION', accent: '#f5b041', value: name(race.poleDriverId), sub: race.poleTime ? formatLapTime(race.poleTime) : '' });
        infoBox(ctx, 64 + w + 24, y, w, 132, {
            label: isRecord ? 'VUELTA RÁPIDA • RÉCORD DE PISTA' : 'VUELTA RÁPIDA', accent: '#a855f7',
            value: name(race.fastestLapDriverId), sub: race.fastestLapTime ? formatLapTime(race.fastestLapTime) : ''
        });
    }

    function drawStandings(ctx, state, race) {
        const st = standingsAfter(state, race).slice(0, 5);
        const gains = App.stats.raceGains(race).filter(g => g.gained > 0).sort((a, b) => b.gained - a.gained || a.finish - b.finish);
        const best = gains[0];
        const byId = Object.fromEntries(state.drivers.map(d => [d.id, d]));
        const y = 1050;
        const leftW = best ? 640 : W - 128;

        rr(ctx, 64, y, leftW, 230, 22);
        ctx.fillStyle = 'rgba(22,26,35,0.92)';
        ctx.fill();
        fitText(ctx, `CAMPEONATO TRAS LA R${race.round}`, 92, y + 42, leftW - 56, { size: 20, weight: 800, family: BODY, color: '#9ca3af' });
        st.forEach((d, i) => {
            const ry = y + 80 + i * 34;
            fitText(ctx, `${i + 1}`, 92, ry, 30, { size: 26, color: i === 0 ? '#f5b041' : '#d1d5db' });
            ctx.fillStyle = safeColor(d.color);
            ctx.fillRect(126, ry - 22, 6, 26);
            fitText(ctx, d.name, 146, ry, leftW - 300, { size: 26, weight: 700, family: BODY, color: '#fff' });
            if (d.movement) {
                fitText(ctx, `${d.movement > 0 ? '▲' : '▼'}${Math.abs(d.movement)}`, 64 + leftW - 150, ry, 50, { size: 20, weight: 800, family: BODY, color: d.movement > 0 ? '#34d399' : '#f87171', align: 'right' });
            }
            fitText(ctx, `${d.points} pts`, 64 + leftW - 28, ry, 110, { size: 26, color: '#fff', align: 'right' });
        });

        if (best) {
            const x = 64 + leftW + 24;
            const w = W - 64 - x;
            const d = byId[best.driverId] || { name: '?' };
            rr(ctx, x, y, w, 230, 22);
            ctx.fillStyle = 'rgba(16,185,129,0.10)';
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = 'rgba(16,185,129,0.4)';
            ctx.stroke();
            fitText(ctx, 'REMONTADA DEL DÍA', x + 26, y + 42, w - 52, { size: 20, weight: 800, family: BODY, color: '#6ee7b7' });
            fitText(ctx, d.name.toUpperCase(), x + 26, y + 104, w - 52, { size: 44 });
            fitText(ctx, `▲${best.gained}`, x + 26, y + 168, w - 52, { size: 56, color: '#34d399' });
            fitText(ctx, `${best.grid}º → ${best.finish}º`, x + 26, y + 206, w - 52, { size: 26, weight: 600, family: BODY, color: '#d1d5db' });
        }
    }

    function drawFooter(ctx) {
        const url = (App.config.SITE_URL || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
        fitText(ctx, url, 64, H - 30, 700, { size: 22, weight: 600, family: BODY, color: '#6b7280' });
        fitText(ctx, 'RESULTADOS OFICIALES', W - 64, H - 30, 400, { size: 22, weight: 800, family: BODY, color: '#e10600', align: 'right' });
    }

    async function render(race) {
        const state = App.store.state;
        await waitFonts();
        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');
        drawBackground(ctx);
        drawHeader(ctx, state, race);
        drawPodium(ctx, state, race);
        drawInfo(ctx, state, race);
        drawStandings(ctx, state, race);
        drawFooter(ctx);
        return canvas;
    }

    // ------------------------------------------------------------------
    // Resumen de la fecha completa (formato de 2 carreras: C1 + C2 con grilla invertida)
    // ------------------------------------------------------------------
    const MEDAL = ['#f5b041', '#aeb6bf', '#cd7f32'];

    function roundRaces(state, round) {
        return state.races.filter(r => r.round === round).sort((a, b) => (a.heat || 1) - (b.heat || 1));
    }

    function drawRoundHeader(ctx, state, races) {
        const r0 = races[0];
        fitText(ctx, state.title.toUpperCase(), 64, 86, W - 128, { size: 30, weight: 700, color: '#9ca3af' });
        fitText(ctx, `FECHA ${r0.round} · RESUMEN${races.length > 1 ? ` · ${races.length} CARRERAS` : ''}`, 64, 150, W - 128, { size: 34, weight: 900, color: '#e10600' });
        fitText(ctx, r0.circuit.toUpperCase(), 64, 228, W - 128, { size: 84, weight: 900, color: '#ffffff' });
        const laps = races.map(r => r.raceLaps).filter(Boolean);
        const extra = [formatDate(r0.date), laps.length ? `${laps.join(' + ')} vueltas` : '', r0.car ? App.stats.prettyCar(r0.car) : ''].filter(Boolean).join('  •  ');
        fitText(ctx, extra, 64, 276, W - 128, { size: 28, weight: 500, family: BODY, color: '#9ca3af' });
    }

    /** Podio de una carrera en una columna: 1º grande, 2º y 3º debajo. */
    function drawRacePodium(ctx, state, race, x, y, w) {
        const byId = Object.fromEntries(state.drivers.map(d => [d.id, d]));
        const pts = App.scoring.computeRacePoints(race, state.pointsSystem);
        const top = [...race.results].filter(r => !r.dnf).sort((a, b) => a.position - b.position).slice(0, 3);
        const h = 440;
        rr(ctx, x, y, w, h, 26);
        ctx.fillStyle = 'rgba(22,26,35,0.92)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = race.gridType === 'reversed' ? 'rgba(245,176,65,0.45)' : 'rgba(225,6,0,0.45)';
        ctx.stroke();
        fitText(ctx, race.heat ? `CARRERA ${race.heat}` : 'CARRERA', x + 28, y + 50, w - 56, { size: 34, color: '#fff' });
        fitText(ctx, race.gridType === 'reversed' ? 'GRILLA INVERTIDA' : 'GRILLA DE LA CLASIFICACIÓN', x + 28, y + 82, w - 56, { size: 19, weight: 800, family: BODY, color: race.gridType === 'reversed' ? '#f5b041' : '#9ca3af' });
        top.forEach((res, i) => {
            const d = byId[res.driverId] || { name: '?', team: '', color: '#6b7280' };
            const color = safeColor(d.color);
            const big = i === 0;
            const ry = big ? y + 112 : y + 250 + (i - 1) * 92;
            const rh = big ? 122 : 80;
            rr(ctx, x + 18, ry, w - 36, rh, 18);
            const g = ctx.createLinearGradient(x, 0, x + w, 0);
            g.addColorStop(0, hexToRgba(color, big ? 0.42 : 0.26));
            g.addColorStop(1, 'rgba(255,255,255,0.02)');
            ctx.fillStyle = g;
            ctx.fill();
            // medalla con el puesto
            const cx = x + 18 + (big ? 52 : 42), cy = ry + rh / 2;
            ctx.beginPath(); ctx.arc(cx, cy, big ? 32 : 24, 0, Math.PI * 2); ctx.fillStyle = MEDAL[i]; ctx.fill();
            fitText(ctx, String(i + 1), cx, cy + (big ? 13 : 10), 50, { size: big ? 38 : 28, color: '#111', align: 'center' });
            const tx = cx + (big ? 50 : 40);
            const nameW = w - 36 - (tx - x - 18) - 96;
            fitText(ctx, d.name.toUpperCase(), tx, cy + (big ? 2 : 10), nameW, { size: big ? 44 : 32 });
            if (big) fitText(ctx, d.team || '', tx, cy + 38, nameW, { size: 22, weight: 600, family: BODY, color: '#d1d5db' });
            fitText(ctx, `+${pts[res.driverId] || 0}`, x + w - 36, cy + (big ? 16 : 12), 90, { size: big ? 44 : 32, color: '#fff', align: 'right' });
        });
    }

    function drawRoundInfo(ctx, state, races) {
        const byId = Object.fromEntries(state.drivers.map(d => [d.id, d]));
        const name = id => (byId[id] || {}).name || '—';
        const y = 790, gap = 20, w = (W - 128 - gap * 2) / 3, h = 150;
        const c1 = races[0];
        const records = App.stats.recordRaceIds(state);
        const fl = races.filter(r => r.fastestLapTime).sort((a, b) => a.fastestLapTime - b.fastestLapTime)[0];
        const gains = races.flatMap(r => App.stats.raceGains(r).map(g => ({ ...g, heat: r.heat })))
            .filter(g => g.gained > 0).sort((a, b) => b.gained - a.gained || a.finish - b.finish);
        const best = gains[0];
        infoBox(ctx, 64, y, w, h, { label: 'POLE POSITION', accent: '#f5b041', value: name(c1.poleDriverId), sub: c1.poleTime ? formatLapTime(c1.poleTime) : '' });
        infoBox(ctx, 64 + w + gap, y, w, h, fl
            ? { label: records.has(fl.id) ? 'VUELTA RÁPIDA • RÉCORD' : 'VUELTA RÁPIDA', accent: '#a855f7', value: name(fl.fastestLapDriverId), sub: `${formatLapTime(fl.fastestLapTime)}${races.length > 1 && fl.heat ? ` • C${fl.heat}` : ''}` }
            : { label: 'VUELTA RÁPIDA', accent: '#a855f7', value: '—', sub: '' });
        infoBox(ctx, 64 + (w + gap) * 2, y, w, h, best
            ? { label: 'REMONTADA DE LA FECHA', accent: '#34d399', value: `${name(best.driverId)} ▲${best.gained}`, sub: `${best.grid}º → ${best.finish}º${races.length > 1 && best.heat ? ` • C${best.heat}` : ''}` }
            : { label: 'REMONTADA DE LA FECHA', accent: '#34d399', value: '—', sub: '' });
    }

    function drawRoundStandings(ctx, state, races) {
        const round = races[0].round;
        const after = App.scoring.calculateStandings({ ...state, races: state.races.filter(r => r.round <= round) });
        const beforeRaces = state.races.filter(r => r.round < round);
        const before = beforeRaces.length ? App.scoring.calculateStandings({ ...state, races: beforeRaces }) : null;
        const prevPos = before ? Object.fromEntries(before.map((d, i) => [d.id, i + 1])) : {};
        const prevPts = before ? Object.fromEntries(before.map(d => [d.id, d.points])) : {};
        const st = after.slice(0, 6);
        const y = 970, h = 320;
        rr(ctx, 64, y, W - 128, h, 22);
        ctx.fillStyle = 'rgba(22,26,35,0.92)';
        ctx.fill();
        fitText(ctx, `CAMPEONATO TRAS LA FECHA ${round}`, 92, y + 44, W - 300, { size: 20, weight: 800, family: BODY, color: '#9ca3af' });
        fitText(ctx, 'EN LA FECHA', W - 270, y + 44, 160, { size: 16, weight: 800, family: BODY, color: '#6b7280', align: 'right' });
        st.forEach((d, i) => {
            const ry = y + 92 + i * 40;
            fitText(ctx, `${i + 1}`, 96, ry, 34, { size: 28, color: i === 0 ? '#f5b041' : '#d1d5db' });
            ctx.fillStyle = safeColor(d.color);
            ctx.fillRect(136, ry - 24, 6, 28);
            fitText(ctx, d.name, 158, ry, 420, { size: 28, weight: 700, family: BODY, color: '#fff' });
            const mv = before && prevPos[d.id] ? prevPos[d.id] - (i + 1) : 0;
            if (mv) fitText(ctx, `${mv > 0 ? '▲' : '▼'}${Math.abs(mv)}`, 640, ry, 60, { size: 22, weight: 800, family: BODY, color: mv > 0 ? '#34d399' : '#f87171' });
            const gained = d.points - (prevPts[d.id] || 0);
            fitText(ctx, gained ? `+${gained}` : '—', W - 270, ry, 90, { size: 24, weight: 800, family: BODY, color: gained ? '#34d399' : '#4b5563', align: 'right' });
            fitText(ctx, `${d.points} pts`, W - 92, ry, 150, { size: 28, color: '#fff', align: 'right' });
        });
    }

    async function renderRound(round) {
        const state = App.store.state;
        const races = roundRaces(state, round);
        await waitFonts();
        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');
        drawBackground(ctx);
        drawRoundHeader(ctx, state, races);
        const gap = 24, cw = (W - 128 - gap) / 2;
        races.slice(0, 2).forEach((r, i) => drawRacePodium(ctx, state, r, 64 + i * (cw + gap), 318, cw));
        drawRoundInfo(ctx, state, races);
        drawRoundStandings(ctx, state, races);
        drawFooter(ctx);
        return canvas;
    }

    async function openRound(round) {
        const races = roundRaces(App.store.state, round);
        if (races.length < 2) return races[0] && open(races[0].id);   // fecha de una sola carrera: la imagen de siempre
        const canvas = await renderRound(round);
        const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
        present({
            blob,
            name: `fecha-${round}-${shortCircuit(races[0].circuit).toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`,
            title: `Compartir • Fecha ${round}`,
            alt: `Resumen de la fecha ${round} en ${races[0].circuit}`
        });
    }

    // ------------------------------------------------------------------
    // Modal con vista previa
    // ------------------------------------------------------------------
    function canShareFiles(file) {
        try { return !!(navigator.canShare && navigator.share && navigator.canShare({ files: [file] })); } catch (e) { return false; }
    }

    /** Ventana con la vista previa y los botones Compartir / Descargar (la usan otras imágenes también). */
    function present({ blob, name, title, alt, accent = 'bg-emerald-500' }) {
        lastBlob = blob;
        lastName = name;
        const file = new File([blob], name, { type: 'image/png' });
        const url = URL.createObjectURL(blob);
        const share = canShareFiles(file);
        App.ui.openModal({
            id: 'share',
            title,
            size: 'lg',
            accent,
            onClose: () => URL.revokeObjectURL(url),
            body: `
            <div class="space-y-4">
                <img src="${url}" alt="${App.utils.escapeHTML(alt)}" class="w-full max-h-[62vh] object-contain rounded-xl border border-f1-border bg-black">
                <div class="flex flex-wrap gap-2">
                    ${share ? `<button type="button" data-action="share-native" class="btn btn-green flex-1">Compartir (WhatsApp, etc.)</button>` : ''}
                    <button type="button" data-action="share-download" class="btn ${share ? 'btn-ghost' : 'btn-green'} flex-1">${App.ui.icon('download')} Descargar imagen</button>
                </div>
                <p class="text-[11px] text-gray-500">En el celu, "Compartir" la manda directo por WhatsApp. En la PC, descargala y arrastrala al chat.</p>
            </div>`
        });
    }

    async function open(raceId) {
        const race = App.store.state.races.find(r => r.id === raceId);
        if (!race) return;
        const canvas = await render(race);
        const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
        present({
            blob,
            name: `podio-r${race.round}${race.heat ? `-c${race.heat}` : ''}-${shortCircuit(race.circuit).toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`,
            title: `Compartir • R${race.round}`,
            alt: `Imagen del podio de ${race.circuit}`
        });
    }

    App.ui.on('share-race', el => open(el.dataset.id));
    App.ui.on('share-round', el => openRound(Number(el.dataset.round)));
    App.ui.on('share-download', () => {
        if (!lastBlob) return;
        const url = URL.createObjectURL(lastBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = lastName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
    App.ui.on('share-native', async () => {
        if (!lastBlob) return;
        try {
            await navigator.share({ files: [new File([lastBlob], lastName, { type: 'image/png' })], title: 'Resultados' });
        } catch (e) {
            if (e && e.name !== 'AbortError') App.ui.toast('No se pudo compartir: usá Descargar.', 'error');
        }
    });

    App.views = App.views || {};
    App.views.share = { open, render, present, waitFonts, openRound, renderRound };
})(window.App = window.App || {});
