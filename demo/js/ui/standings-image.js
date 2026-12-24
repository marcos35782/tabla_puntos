/**
 * Imagen de la clasificación completa (1080×1350) para mandar al grupo después de cada fecha:
 * posición, color, escudería, si subió o bajó con la última fecha, distancia al líder y puntos.
 */
(function (App) {
    'use strict';

    const { safeColor } = App.utils;
    const W = 1080;
    const H = 1350;
    const FONT = '"Titillium Web", "Arial Narrow", Arial, sans-serif';
    const BODY = 'Inter, Arial, sans-serif';
    const RED = '#e10600';
    const MEDALS = ['#f5b041', '#d1d5db', '#cd7f32'];

    function rr(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }

    function txt(ctx, s, x, y, { size, weight = 900, family = FONT, color = '#fff', align = 'left', max = 0, spacing = 0 }) {
        let sz = size;
        ctx.font = `${weight} ${sz}px ${family}`;
        while (max && ctx.measureText(s).width > max && sz > 12) {
            sz -= 2;
            ctx.font = `${weight} ${sz}px ${family}`;
        }
        if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
        ctx.fillStyle = color;
        ctx.textAlign = align;
        ctx.fillText(s, x, y);
        if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    }

    function lastRace(state) {
        return (state.races || []).slice().sort(App.scoring.raceOrder).pop() || null;
    }

    async function render() {
        const state = App.store.state;
        const derived = App.app.derived();
        const rows = derived.standings.filter(d => d.active !== false || d.points > 0);
        await App.views.share.waitFonts();

        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#0b0c10';
        ctx.fillRect(0, 0, W, H);
        const leader = rows[0];
        if (leader) {
            const g = ctx.createRadialGradient(W - 120, 40, 20, W - 120, 40, 620);
            g.addColorStop(0, `${safeColor(leader.color)}44`);
            g.addColorStop(1, 'transparent');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, W, H);
        }
        ctx.fillStyle = RED;
        ctx.fillRect(0, 0, 16, H);

        // Encabezado
        const races = new Set((state.races || []).map(r => r.round)).size;
        const total = Number(state.totalRounds) || 0;
        const season = String(state.title || '').split(/\s+-\s+/)[1] || 'Temporada';
        const after = App.scoring.seasonFinished(state) ? 'final · temporada terminada' : total ? `después de la fecha ${races} de ${total}` : `después de la fecha ${races}`;
        txt(ctx, `${season} · ${after}`.toUpperCase(), 86, 104, { size: 24, weight: 700, family: BODY, color: '#9ca3af', spacing: 4, max: W - 160 });
        txt(ctx, 'CLASIFICACIÓN', 82, 196, { size: 96 });
        ctx.fillStyle = RED;
        ctx.fillRect(86, 222, 360, 10);

        // Filas: se achican si hay muchos pilotos
        const top = 262;
        const bottom = H - 110;
        const gap = 14;
        const rowH = Math.min(126, Math.floor((bottom - top - gap * (rows.length - 1)) / Math.max(rows.length, 1)));
        const scale = rowH / 126;
        rows.forEach((d, i) => {
            const y = top + i * (rowH + gap);
            const x = 70;
            const w = W - 140;
            rr(ctx, x, y, w, rowH, 22 * scale);
            if (i === 0) {
                const g = ctx.createLinearGradient(x, 0, x + w, 0);
                g.addColorStop(0, 'rgba(245,176,65,0.16)');
                g.addColorStop(0.6, '#161a23');
                ctx.fillStyle = g;
            } else {
                ctx.fillStyle = '#161a23';
            }
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = i === 0 ? 'rgba(245,176,65,0.55)' : '#262c3a';
            ctx.stroke();

            const cy = y + rowH / 2;
            txt(ctx, String(d.position), x + 66, cy + 22 * scale, { size: 60 * scale, color: MEDALS[i] || '#9ca3af', align: 'center' });
            ctx.fillStyle = safeColor(d.color);
            rr(ctx, x + 110, cy - 33 * scale, 10, 66 * scale, 5);
            ctx.fill();
            txt(ctx, d.name.toUpperCase(), x + 146, cy + 6 * scale, { size: 52 * scale, max: 400 });
            txt(ctx, d.team || 'Privado', x + 148, cy + 38 * scale, { size: 22 * scale, weight: 700, family: BODY, color: '#9ca3af', max: 400 });

            // Movimiento con la última fecha
            const mv = d.movement || 0;
            const mvText = mv > 0 ? `▲${mv}` : mv < 0 ? `▼${-mv}` : '=';
            txt(ctx, mvText, x + 590, cy + 9 * scale, { size: 26 * scale, family: BODY, color: mv > 0 ? '#34d399' : mv < 0 ? '#f87171' : '#6b7280', align: 'center' });
            txt(ctx, i === 0 ? 'LÍDER' : `-${leader.points - d.points}`, x + 720, cy + 9 * scale, { size: 24 * scale, weight: 700, family: BODY, color: '#9ca3af', align: 'right' });
            txt(ctx, String(d.points), x + w - 92, cy + 22 * scale, { size: 60 * scale, align: 'right', max: 150 });
            txt(ctx, 'PTS', x + w - 30, cy + 22 * scale, { size: 18 * scale, weight: 700, family: BODY, color: '#9ca3af', align: 'right' });
        });

        // Pie: última carrera y ganador
        const last = lastRace(state);
        if (last) {
            const win = (last.results || []).find(r => r.position === 1 && !r.dnf);
            const wd = win && state.drivers.find(x => x.id === win.driverId);
            ctx.font = `700 24px ${BODY}`;
            let x = 70;
            const part = (s, color) => { txt(ctx, s, x, H - 50, { size: 24, weight: 700, family: BODY, color }); x += ctx.measureText(s).width; };
            part('Última: ', '#6b7280');
            part(App.scoring.raceLabel(last), '#ffffff');
            if (wd) {
                part(' · ganó ', '#6b7280');
                part(wd.name, safeColor(wd.color));
            }
        }
        const brand = String(state.title || '').split(/\s+-\s+/)[0].replace(/^campeonato de\s+/i, '');
        txt(ctx, brand.toUpperCase(), W - 70, H - 50, { size: 24, weight: 700, family: BODY, color: '#6b7280', align: 'right', spacing: 3 });
        return canvas;
    }

    async function open() {
        const state = App.store.state;
        if (!(state.races || []).length) return App.ui.toast('Todavía no hay carreras para armar la tabla.', 'info');
        const canvas = await render();
        const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
        App.views.share.present({
            blob,
            name: `clasificacion-fecha-${state.races.length}.png`,
            title: 'Compartir tabla',
            alt: 'Imagen de la clasificación del campeonato'
        });
    }

    App.ui.on('share-standings', open);

    App.views = App.views || {};
    App.views.standingsImage = { open, render };
})(window.App = window.App || {});
