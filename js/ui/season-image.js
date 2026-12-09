/**
 * Imágenes de fin de temporada (PNG 1080x1350) para guardar y compartir.
 * Tres diseños:
 *   'poster'  -> Póster del campeón (trofeo, nombre gigante y sus números)
 *   'table'   -> Tabla final completa con el campeón destacado
 *   'awards'  -> Premios de la temporada (campeón, podio y distinciones)
 * Recibe una "temporada" con { title, standings, constructors, races, drivers }:
 * sirve tanto para la temporada actual como para las archivadas del Salón de la Fama.
 */
(function (App) {
    'use strict';

    const { safeColor, hexToRgba, contrastText } = App.utils;
    const W = 1080;
    const H = 1350;
    const FONT = '"Titillium Web", "Arial Narrow", Arial, sans-serif';
    const BODY = 'Inter, Arial, sans-serif';
    const GOLD = '#f5b041';
    const SILVER = '#aeb6bf';
    const BRONZE = '#cd7f32';

    // ------------------------------------------------------------------
    // Helpers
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

    function text(ctx, str, x, y, maxW, { size, weight = 900, family = FONT, color = '#fff', align = 'left', italic = false, min = 16 }) {
        let s = size;
        do {
            ctx.font = `${italic ? 'italic ' : ''}${weight} ${s}px ${family}`;
            if (ctx.measureText(str).width <= maxW) break;
            s -= 2;
        } while (s > min);
        ctx.fillStyle = color;
        ctx.textAlign = align;
        ctx.fillText(str, x, y);
        return s;
    }

    function card(ctx, x, y, w, h, { fill = 'rgba(22,26,35,0.92)', stroke = 'rgba(255,255,255,0.08)', lw = 2, r = 22 } = {}) {
        rr(ctx, x, y, w, h, r);
        ctx.fillStyle = fill;
        ctx.fill();
        if (stroke) {
            ctx.lineWidth = lw;
            ctx.strokeStyle = stroke;
            ctx.stroke();
        }
    }

    function background(ctx, accent) {
        ctx.fillStyle = '#0b0d12';
        ctx.fillRect(0, 0, W, H);
        const g1 = ctx.createRadialGradient(W / 2, 260, 0, W / 2, 260, 760);
        g1.addColorStop(0, 'rgba(245,176,65,0.30)');
        g1.addColorStop(1, 'rgba(245,176,65,0)');
        ctx.fillStyle = g1;
        ctx.fillRect(0, 0, W, H);
        const g2 = ctx.createRadialGradient(0, H, 0, 0, H, 900);
        g2.addColorStop(0, hexToRgba(accent, 0.28));
        g2.addColorStop(1, hexToRgba(accent, 0));
        ctx.fillStyle = g2;
        ctx.fillRect(0, 0, W, H);
        // Franja a cuadros dorada
        for (let x = 0, i = 0; x < W; x += 15, i++) {
            ctx.fillStyle = i % 2 ? '#0b0d12' : GOLD;
            ctx.fillRect(x, 0, 15, 8);
            ctx.fillStyle = i % 2 ? GOLD : '#0b0d12';
            ctx.fillRect(x, 8, 15, 8);
        }
    }

    /** Papel picado dorado y de color de equipo (determinístico, siempre igual). */
    function confetti(ctx, accent, area = { y0: 40, y1: 600 }) {
        let seed = 7;
        const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
        for (let i = 0; i < 70; i++) {
            const x = rnd() * W;
            const y = area.y0 + rnd() * (area.y1 - area.y0);
            if (x > 300 && x < 780 && y > 140 && y < 560) continue; // no tapar el trofeo
            if (y < 160 && x > 180 && x < 900) continue;              // ni el título
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(rnd() * Math.PI);
            ctx.globalAlpha = 0.35 + rnd() * 0.45;
            ctx.fillStyle = [GOLD, accent, '#ffffff'][i % 3];
            ctx.fillRect(-7, -3, 14, 6);
            ctx.restore();
        }
        ctx.globalAlpha = 1;
    }

    /** Trofeo vectorial (sin emojis, para que se vea igual en todos lados). */
    function trophy(ctx, cx, top, scale = 1) {
        const s = scale;
        const gold = ctx.createLinearGradient(cx - 120 * s, 0, cx + 120 * s, 0);
        gold.addColorStop(0, '#b7791f');
        gold.addColorStop(0.35, '#ffe08a');
        gold.addColorStop(0.55, '#f5b041');
        gold.addColorStop(1, '#a16207');
        ctx.save();
        ctx.shadowColor = 'rgba(245,176,65,0.55)';
        ctx.shadowBlur = 50 * s;
        ctx.fillStyle = gold;
        ctx.strokeStyle = gold;
        // Copa
        ctx.beginPath();
        ctx.moveTo(cx - 110 * s, top);
        ctx.lineTo(cx + 110 * s, top);
        ctx.bezierCurveTo(cx + 110 * s, top + 150 * s, cx + 60 * s, top + 200 * s, cx, top + 205 * s);
        ctx.bezierCurveTo(cx - 60 * s, top + 200 * s, cx - 110 * s, top + 150 * s, cx - 110 * s, top);
        ctx.fill();
        ctx.shadowBlur = 0;
        // Asas
        ctx.lineWidth = 18 * s;
        ctx.beginPath();
        ctx.arc(cx - 112 * s, top + 60 * s, 48 * s, Math.PI * 0.5, Math.PI * 1.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx + 112 * s, top + 60 * s, 48 * s, Math.PI * 1.5, Math.PI * 0.5);
        ctx.stroke();
        // Pie y base
        ctx.fillRect(cx - 18 * s, top + 200 * s, 36 * s, 60 * s);
        rr(ctx, cx - 75 * s, top + 255 * s, 150 * s, 26 * s, 6 * s);
        ctx.fill();
        rr(ctx, cx - 100 * s, top + 278 * s, 200 * s, 42 * s, 8 * s);
        ctx.fill();
        // Brillo
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(cx - 48 * s, top + 70 * s, 14 * s, 52 * s, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        // Estrella
        star(ctx, cx, top + 95 * s, 30 * s, '#7c4a03');
    }

    function star(ctx, cx, cy, r, color) {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
            const a = (Math.PI / 5) * i - Math.PI / 2;
            const rad = i % 2 ? r * 0.45 : r;
            ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
    }

    function numberBadge(ctx, d, x, y, h = 48) {
        if (d.number === null || d.number === undefined || d.number === '') return 0;
        const color = safeColor(d.color);
        ctx.font = `italic 900 ${h * 0.66}px ${FONT}`;
        const label = String(d.number);
        const w = Math.max(h * 1.2, ctx.measureText(label).width + 24);
        rr(ctx, x, y, w, h, 10);
        ctx.fillStyle = color;
        ctx.fill();
        text(ctx, label, x + w / 2, y + h * 0.74, w - 8, { size: h * 0.66, italic: true, color: contrastText(color), align: 'center' });
        return w;
    }

    function footer(ctx, season) {
        const url = (App.config.SITE_URL || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
        text(ctx, url, 64, H - 30, 640, { size: 22, weight: 600, family: BODY, color: '#6b7280' });
        text(ctx, `${season.races.length} CARRERAS • RESULTADOS OFICIALES`, W - 64, H - 30, 440, { size: 20, weight: 800, family: BODY, color: GOLD, align: 'right' });
    }

    /** Distinciones de la temporada a partir de la tabla y las carreras. */
    function seasonAwards(season) {
        const st = season.standings;
        const top = key => {
            const max = Math.max(0, ...st.map(d => d[key] || 0));
            if (!max) return null;
            const names = st.filter(d => d[key] === max);
            return { value: max, drivers: names };
        };
        let comeback = null;
        if (App.stats && season.races.some(r => r.grid)) {
            const cb = App.stats.comebacks({ races: season.races });
            const best = cb.ranking[0];
            if (best && best.gained > 0) comeback = { value: best.gained, drivers: st.filter(d => d.id === best.driverId) };
        }
        const finishers = st.filter(d => d.racesCount === season.races.length && season.races.length);
        const iron = finishers.length ? { value: 0, drivers: finishers.filter(d => !d.dnfs) } : null;
        return {
            wins: top('wins'), poles: top('poles'), fastestLaps: top('fastestLaps'), podiums: top('podiums'),
            comeback, iron: iron && iron.drivers.length ? iron : null,
            constructor: (season.constructors || [])[0] || null
        };
    }

    /** "Antsaws", "Antsaws y Gaspar", "Antsaws, Gaspar, MarKE y Kiwi" */
    const names = a => {
        if (!a || !a.drivers.length) return '—';
        const n = a.drivers.map(d => d.name);
        return n.length === 1 ? n[0] : `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}`;
    };

    // ------------------------------------------------------------------
    // Diseño 1: Póster del campeón
    // ------------------------------------------------------------------
    async function drawPoster(ctx, season) {
        const [c, s2, s3] = season.standings;
        const accent = safeColor(c.color);
        const full = (season.drivers || []).find(d => d.id === c.id) || c;
        const hasCar = App.views.garage && App.views.garage.carImageOf(full);
        background(ctx, accent);
        confetti(ctx, accent, hasCar ? { y0: 40, y1: 170 } : undefined);

        text(ctx, 'CAMPEÓN', W / 2, 92, W - 128, { size: 46, color: GOLD, align: 'center' });
        text(ctx, season.title.toUpperCase(), W / 2, 136, W - 160, { size: 26, weight: 700, family: BODY, color: '#9ca3af', align: 'center' });
        if (hasCar) {
            // Piloto parado al lado de su auto, con dos trofeos chicos arriba
            trophy(ctx, 150, 34, 0.26);
            trophy(ctx, W - 150, 34, 0.26);
            await App.views.garage.drawGarage(ctx, { ...full, number: full.number ?? c.number }, 60, 175, W - 120, 395);
        } else {
            trophy(ctx, W / 2, 190, 1.05);
        }

        text(ctx, c.name.toUpperCase(), W / 2, 680, W - 120, { size: 150, color: '#ffffff', align: 'center' });
        // Equipo + número
        ctx.font = `600 32px ${BODY}`;
        const teamW = ctx.measureText(c.team || 'Privado').width;
        const badgeW = c.number !== null && c.number !== undefined ? 70 : 0;
        const startX = W / 2 - (teamW + badgeW + (badgeW ? 18 : 0)) / 2;
        if (badgeW) numberBadge(ctx, c, startX, 712, 46);
        text(ctx, c.team || 'Privado', startX + (badgeW ? badgeW + 18 : 0), 748, 600, { size: 32, weight: 600, family: BODY, color: '#d1d5db' });
        ctx.fillStyle = accent;
        ctx.fillRect(W / 2 - 60, 782, 120, 6);

        // Números del campeón
        const stats = [['PUNTOS', c.points], ['VICTORIAS', c.wins], ['PODIOS', c.podiums], ['POLES', c.poles], ['V. RÁPIDAS', c.fastestLaps]];
        const bw = (W - 128 - 4 * 16) / 5;
        stats.forEach(([label, v], i) => {
            const x = 64 + i * (bw + 16);
            card(ctx, x, 830, bw, 150, { stroke: i === 0 ? 'rgba(245,176,65,0.6)' : 'rgba(255,255,255,0.08)' });
            text(ctx, String(v), x + bw / 2, 920, bw - 20, { size: 64, color: i === 0 ? GOLD : '#fff', align: 'center' });
            text(ctx, label, x + bw / 2, 955, bw - 16, { size: 18, weight: 800, family: BODY, color: '#9ca3af', align: 'center' });
        });

        // Resto del podio
        const mini = (d, place, x, color) => {
            if (!d) return;
            card(ctx, x, 1020, 466, 120, { stroke: hexToRgba(color, 0.5) });
            text(ctx, `${place}º`, x + 30, 1098, 80, { size: 56, color, italic: true });
            ctx.fillStyle = safeColor(d.color);
            ctx.fillRect(x + 118, 1050, 6, 60);
            text(ctx, d.name.toUpperCase(), x + 142, 1088, 230, { size: 40 });
            text(ctx, d.team || 'Privado', x + 142, 1120, 230, { size: 20, weight: 600, family: BODY, color: '#9ca3af' });
            text(ctx, `${d.points} pts`, x + 440, 1092, 110, { size: 30, color: '#fff', align: 'right' });
        };
        mini(s2, 2, 64, SILVER);
        mini(s3, 3, 64 + 466 + 20, BRONZE);

        const gap = s2 ? c.points - s2.points : 0;
        if (s2) text(ctx, `Le sacó ${gap} ${gap === 1 ? 'punto' : 'puntos'} a ${s2.name}`, W / 2, 1210, W - 128, { size: 26, weight: 600, family: BODY, color: '#d1d5db', align: 'center' });
        const cons = (season.constructors || [])[0];
        if (cons) text(ctx, `Constructores: ${cons.name} (${cons.points} pts)`, W / 2, 1252, W - 128, { size: 24, weight: 600, family: BODY, color: '#9ca3af', align: 'center' });
        footer(ctx, season);
    }

    // ------------------------------------------------------------------
    // Diseño 2: Tabla final
    // ------------------------------------------------------------------
    function drawTable(ctx, season) {
        const st = season.standings;
        const c = st[0];
        const accent = safeColor(c.color);
        background(ctx, accent);

        text(ctx, 'TEMPORADA FINALIZADA', 64, 96, 600, { size: 30, color: GOLD });
        text(ctx, season.title.toUpperCase(), 64, 158, W - 128, { size: 54 });

        // Banner del campeón
        card(ctx, 64, 200, W - 128, 230, { fill: 'rgba(245,176,65,0.10)', stroke: 'rgba(245,176,65,0.65)', lw: 3, r: 28 });
        trophy(ctx, 190, 228, 0.52);
        text(ctx, 'CAMPEÓN', 330, 268, 300, { size: 26, color: GOLD });
        text(ctx, c.name.toUpperCase(), 330, 350, 470, { size: 88 });
        text(ctx, c.team || 'Privado', 330, 395, 400, { size: 26, weight: 600, family: BODY, color: '#d1d5db' });
        text(ctx, String(c.points), W - 104, 345, 220, { size: 96, color: GOLD, align: 'right' });
        text(ctx, 'PUNTOS', W - 104, 385, 220, { size: 20, weight: 800, family: BODY, color: '#9ca3af', align: 'right' });

        // Encabezado de tabla
        const cols = { pos: 96, name: 186, wins: 700, pod: 800, pts: W - 96 };
        const y0 = 490;
        text(ctx, 'POS', cols.pos, y0, 80, { size: 18, weight: 800, family: BODY, color: '#6b7280' });
        text(ctx, 'PILOTO', cols.name, y0, 200, { size: 18, weight: 800, family: BODY, color: '#6b7280' });
        text(ctx, 'VIC', cols.wins, y0, 80, { size: 18, weight: 800, family: BODY, color: '#6b7280', align: 'center' });
        text(ctx, 'POD', cols.pod, y0, 80, { size: 18, weight: 800, family: BODY, color: '#6b7280', align: 'center' });
        text(ctx, 'PTS', cols.pts, y0, 80, { size: 18, weight: 800, family: BODY, color: '#6b7280', align: 'right' });

        const rows = st.slice(0, 10);
        const rowH = Math.min(68, Math.floor(620 / Math.max(rows.length, 1)));
        rows.forEach((d, i) => {
            const y = y0 + 24 + i * rowH;
            const medal = [GOLD, SILVER, BRONZE][i];
            card(ctx, 64, y, W - 128, rowH - 10, { fill: i < 3 ? hexToRgba(medal, 0.09) : 'rgba(22,26,35,0.85)', stroke: i < 3 ? hexToRgba(medal, 0.35) : null, r: 14 });
            const mid = y + (rowH - 10) / 2 + 12;
            text(ctx, String(i + 1), cols.pos + 10, mid, 60, { size: 34, color: medal || '#d1d5db', align: 'center' });
            ctx.fillStyle = safeColor(d.color);
            ctx.fillRect(cols.name - 26, y + 12, 6, rowH - 34);
            text(ctx, d.name, cols.name, mid - 2, 300, { size: 34, color: '#fff' });
            text(ctx, d.team || '', cols.name + 320, mid - 4, 170, { size: 20, weight: 600, family: BODY, color: '#6b7280' });
            text(ctx, String(d.wins || 0), cols.wins, mid - 2, 80, { size: 30, weight: 700, family: BODY, color: d.wins ? '#fff' : '#4b5563', align: 'center' });
            text(ctx, String(d.podiums || 0), cols.pod, mid - 2, 80, { size: 30, weight: 700, family: BODY, color: d.podiums ? '#fff' : '#4b5563', align: 'center' });
            text(ctx, String(d.points), cols.pts, mid, 140, { size: 38, color: i === 0 ? GOLD : '#fff', align: 'right' });
        });

        // Constructores justo debajo de la tabla (sin dejar hueco si hay pocos pilotos)
        const cons = (season.constructors || [])[0];
        if (cons) {
            const cy = Math.min(1180, y0 + 24 + rows.length * rowH + 30);
            card(ctx, 64, cy, W - 128, 86, { stroke: hexToRgba(safeColor(cons.color), 0.5) });
            text(ctx, 'CAMPEÓN DE CONSTRUCTORES', 96, cy + 52, 400, { size: 20, weight: 800, family: BODY, color: '#9ca3af' });
            text(ctx, `${cons.name}  •  ${cons.points} pts`, W - 96, cy + 56, 460, { size: 34, color: '#fff', align: 'right' });
        }
        footer(ctx, season);
    }

    // ------------------------------------------------------------------
    // Diseño 3: Premios de la temporada
    // ------------------------------------------------------------------
    function drawAwards(ctx, season) {
        const [c, s2, s3] = season.standings;
        const accent = safeColor(c.color);
        background(ctx, accent);
        const aw = seasonAwards(season);

        text(ctx, 'PREMIOS DE LA TEMPORADA', 64, 96, W - 128, { size: 34, color: GOLD });
        text(ctx, season.title.toUpperCase(), 64, 140, W - 128, { size: 26, weight: 700, family: BODY, color: '#9ca3af' });

        // Campeón
        const grad = ctx.createLinearGradient(0, 180, 0, 560);
        grad.addColorStop(0, hexToRgba(accent, 0.45));
        grad.addColorStop(1, 'rgba(22,26,35,0.95)');
        card(ctx, 64, 180, W - 128, 380, { fill: grad, stroke: 'rgba(245,176,65,0.7)', lw: 4, r: 30 });
        trophy(ctx, W - 230, 222, 0.82);
        text(ctx, 'CAMPEÓN', 104, 252, 300, { size: 30, color: GOLD });
        text(ctx, c.name.toUpperCase(), 104, 372, 560, { size: 120 });
        const bw = numberBadge(ctx, c, 104, 400, 44);
        text(ctx, c.team || 'Privado', 104 + (bw ? bw + 16 : 0), 434, 420, { size: 28, weight: 600, family: BODY, color: '#e5e7eb' });
        text(ctx, `${c.points} pts  •  ${c.wins} victorias  •  ${c.podiums} podios`, 104, 512, 600, { size: 28, weight: 700, family: BODY, color: '#fff' });

        // Subcampeón y 3º
        const mini = (d, place, x, color) => {
            if (!d) return;
            card(ctx, x, 584, 466, 110, { stroke: hexToRgba(color, 0.5) });
            text(ctx, place === 2 ? 'SUBCAMPEÓN' : 'TERCERO', x + 28, 622, 300, { size: 18, weight: 800, family: BODY, color });
            text(ctx, d.name.toUpperCase(), x + 28, 672, 300, { size: 42 });
            text(ctx, `${d.points} pts`, x + 438, 670, 120, { size: 32, color: '#fff', align: 'right' });
        };
        mini(s2, 2, 64, SILVER);
        mini(s3, 3, 64 + 466 + 20, BRONZE);

        // Distinciones
        const tiles = [
            ['MÁS VICTORIAS', names(aw.wins), aw.wins ? `${aw.wins.value} victorias` : '', '#e10600'],
            ['REY DE LA POLE', names(aw.poles), aw.poles ? `${aw.poles.value} poles` : '', GOLD],
            ['REY DE LA VUELTA RÁPIDA', names(aw.fastestLaps), aw.fastestLaps ? `${aw.fastestLaps.value} vueltas rápidas` : '', '#a855f7'],
            ['REMONTADA DEL AÑO', names(aw.comeback), aw.comeback ? `+${aw.comeback.value} posiciones ganadas` : '', '#10b981'],
            ['SIN ABANDONOS', aw.iron ? names(aw.iron) : '—', aw.iron ? `${aw.iron.drivers.length === 1 ? 'terminó' : 'terminaron'} las ${season.races.length} carreras` : '', '#0ea5e9'],
            ['CONSTRUCTORES', aw.constructor ? aw.constructor.name : '—', aw.constructor ? `${aw.constructor.points} pts` : '', aw.constructor ? safeColor(aw.constructor.color) : '#6b7280']
        ];
        const tw = (W - 128 - 20) / 2;
        const th = 150;
        tiles.forEach(([label, who, sub, color], i) => {
            const x = 64 + (i % 2) * (tw + 20);
            const y = 720 + Math.floor(i / 2) * (th + 18);
            card(ctx, x, y, tw, th, { stroke: hexToRgba(color, 0.45) });
            ctx.fillStyle = color;
            ctx.fillRect(x, y + 22, 6, th - 44);
            text(ctx, label, x + 30, y + 44, tw - 60, { size: 18, weight: 800, family: BODY, color });
            text(ctx, who, x + 30, y + 98, tw - 60, { size: 40 });
            text(ctx, sub, x + 30, y + 132, tw - 60, { size: 22, weight: 600, family: BODY, color: '#9ca3af' });
        });
        footer(ctx, season);
    }

    // ------------------------------------------------------------------
    // API
    // ------------------------------------------------------------------
    const DESIGNS = { poster: drawPoster, table: drawTable, awards: drawAwards };

    /** Temporada actual en el formato que usan los diseños. */
    function currentSeason(state) {
        const standings = App.scoring.calculateStandings(state);
        return {
            title: state.title,
            standings,
            constructors: App.scoring.calculateConstructors(standings),
            races: state.races,
            drivers: state.drivers
        };
    }

    async function render(design, season) {
        if (document.fonts && document.fonts.load) {
            try { await Promise.race([document.fonts.load(`900 64px ${FONT}`), new Promise(r => setTimeout(r, 1500))]); } catch (e) { /* respaldo */ }
        }
        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        await (DESIGNS[design] || drawPoster)(canvas.getContext('2d'), season);
        return canvas;
    }

    /** Temporada archivada (Salón de la Fama) en el mismo formato. Soporta archivos viejos. */
    function archivedSeason(s) {
        const standings = (s.standings || []).map(d => ({ wins: 0, podiums: 0, poles: 0, fastestLaps: 0, racesCount: 0, dnfs: 0, ...d }));
        return {
            title: s.title,
            standings,
            constructors: s.constructors && s.constructors.length ? s.constructors : App.scoring.calculateConstructors(standings),
            races: s.races || [],
            drivers: s.drivers || []
        };
    }

    // ------------------------------------------------------------------
    // Modal: elegir diseño, descargar o compartir
    // ------------------------------------------------------------------
    const LABELS = { poster: 'Póster', table: 'Tabla final', awards: 'Premios' };
    let modalSeason = null;
    let modalDesign = 'poster';
    let modalBlob = null;
    let modalUrl = null;

    const slug = t => String(t || 'temporada').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);

    async function showDesign(design) {
        modalDesign = design;
        document.querySelectorAll('[data-action="champ-img-design"]').forEach(b => b.classList.toggle('seg-active', b.dataset.design === design));
        const img = document.getElementById('champ-img-preview');
        if (!img || !modalSeason) return;
        img.style.opacity = '0.4';
        const canvas = await render(design, modalSeason);
        modalBlob = await new Promise(res => canvas.toBlob(res, 'image/png'));
        if (modalUrl) URL.revokeObjectURL(modalUrl);
        modalUrl = URL.createObjectURL(modalBlob);
        img.src = modalUrl;
        img.style.opacity = '1';
        const shareBtn = document.getElementById('champ-img-share');
        if (shareBtn) {
            let can = false;
            try { can = !!(navigator.canShare && navigator.share && navigator.canShare({ files: [new File([modalBlob], 'x.png', { type: 'image/png' })] })); } catch (e) { can = false; }
            shareBtn.classList.toggle('hidden', !can);
        }
    }

    function fileName() {
        const es = { poster: 'poster', table: 'tabla', awards: 'premios' };
        return `campeon-${slug(modalSeason.title)}-${es[modalDesign] || modalDesign}.png`;
    }

    /** Abre el selector de imágenes para una temporada ya en formato de diseño. */
    function open(season) {
        if (!season || !season.standings || !season.standings.length) return App.ui.toast('Esta temporada no tiene tabla para armar la imagen.', 'error');
        modalSeason = season;
        const champ = season.standings[0];
        App.ui.openModal({
            id: 'champ-img',
            title: `Campeón • ${champ.name}`,
            size: 'lg',
            accent: 'bg-f1-gold',
            onClose: () => { if (modalUrl) URL.revokeObjectURL(modalUrl); modalUrl = null; modalBlob = null; },
            body: `
            <div class="space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="text-xs text-gray-400">${App.utils.escapeHTML(season.title)}</span>
                    <div class="seg" role="group" aria-label="Diseño de la imagen">
                        ${Object.keys(DESIGNS).map(d => `<button type="button" data-action="champ-img-design" data-design="${d}" class="seg-btn ${d === modalDesign ? 'seg-active' : ''}">${LABELS[d]}</button>`).join('')}
                    </div>
                </div>
                <img id="champ-img-preview" alt="Imagen del campeón" class="w-full max-h-[62vh] object-contain rounded-xl border border-f1-border bg-black transition-opacity">
                <div class="flex flex-wrap gap-2">
                    <button type="button" id="champ-img-share" data-action="champ-img-share" class="btn btn-green flex-1 hidden">Compartir (WhatsApp, etc.)</button>
                    <button type="button" data-action="champ-img-download" class="btn btn-gold flex-1">${App.ui.icon('download')} Descargar imagen</button>
                </div>
                <p class="text-[11px] text-gray-500">Elegí el diseño arriba. Podés descargar los tres.</p>
            </div>`
        });
        showDesign(modalDesign);
    }

    App.ui.on('champ-img-design', el => showDesign(el.dataset.design));
    App.ui.on('champ-img-download', () => {
        if (!modalBlob) return;
        const url = URL.createObjectURL(modalBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName();
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        App.ui.toast('Imagen descargada.', 'success');
    });
    App.ui.on('champ-img-share', async () => {
        if (!modalBlob) return;
        try {
            await navigator.share({ files: [new File([modalBlob], fileName(), { type: 'image/png' })], title: 'Campeón' });
        } catch (e) {
            if (e && e.name !== 'AbortError') App.ui.toast('No se pudo compartir: usá Descargar.', 'error');
        }
    });

    // Atajos desde la página
    App.ui.on('champ-img-current', () => open(currentSeason(App.store.state)));
    App.ui.on('champ-img-archived', (el, e) => {
        if (e) e.preventDefault(); // que no abra/cierre el <details>
        const s = (App.store.state.pastSeasons || []).find(x => x.id === el.dataset.id);
        if (s) open(archivedSeason(s));
    });

    App.views = App.views || {};
    App.views.seasonImage = { render, open, currentSeason, archivedSeason, seasonAwards, DESIGNS: Object.keys(DESIGNS) };
})(window.App = window.App || {});
