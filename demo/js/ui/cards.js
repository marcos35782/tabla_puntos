/**
 * Cartas de piloto: un puntaje general y cinco puntajes (ritmo, clasificación, constancia,
 * limpieza y remontada) calculados con los datos reales de la temporada.
 * Aparecen en la Parrilla (botón "Cartas") y en la ficha de cada piloto, y se pueden
 * compartir como imagen (1080×1350).
 */
(function (App) {
    'use strict';

    const { escapeHTML, safeColor, contrastText } = App.utils;
    const W = 1080;
    const H = 1350;
    const FONT = '"Titillium Web", "Arial Narrow", Arial, sans-serif';
    const BODY = 'Inter, Arial, sans-serif';
    const SHORT = { pace: 'RIT', quali: 'CLA', consistency: 'CON', clean: 'LIM', racecraft: 'REM' };

    let mode = 'cars';      // Parrilla: 'cars' (autos) o 'cards' (cartas)
    let lastBlob = null;
    let lastName = 'carta.png';

    const keys = () => App.stats.RATING_KEYS;
    const shade = (hex, amount) => App.views.garage.shade(hex, amount);

    function seasonLabel(state) {
        const parts = String(state.title || '').split(/\s+-\s+/);
        return parts[1] || (state.season ? `Temporada ${state.season}` : 'Temporada');
    }

    function bestLabel(r) {
        const k = keys().find(x => x.key === r.best);
        return k ? `Mejor en ${k.label.toLowerCase()} · ${r[r.best]}` : '';
    }

    /** Datos que necesita una carta: piloto + posición + puntajes. */
    function cardData(driverId, past) {
        const state = past ? past.state : App.store.state;
        const standings = past ? past.standings : App.app.derived().standings;
        const ratings = App.stats.driverRatings(state);
        const s = standings.find(x => x.id === driverId);
        const d = state.drivers.find(x => x.id === driverId);
        if (!s || !d || !ratings[driverId]) return null;
        return { d: { ...d }, s, r: ratings[driverId], titles: ((past && past.titles) || App.stats.championships(state))[driverId] || [], state };
    }

    /** Versión corta para la carta chica: "Campeón 2025" o "Campeón ×2". */
    function titlesShort(titles) {
        return titles.length === 1 ? `Campeón ${titles[0].label.replace(/^Temporada\s+/i, '')}` : `Campeón ×${titles.length}`;
    }

    /** "Campeón Temporada 2026" o "Campeón ×2 · 2026, 2027". */
    function titlesText(titles) {
        if (!titles || !titles.length) return '';
        if (titles.length === 1) return `Campeón ${titles[0].label}`;
        return `Campeón ×${titles.length} · ${titles.map(t => t.label.replace(/^Temporada\s+/i, '')).join(', ')}`;
    }

    /** Datos de la carta dorada de una carrera (piloto de la fecha). */
    function raceCardData(raceId) {
        const state = App.store.state;
        const best = App.stats.raceOfTheDay(state, raceId);
        if (!best) return null;
        const race = state.races.find(r => r.id === raceId);
        const d = state.drivers.find(x => x.id === best.driverId);
        const s = App.app.derived().standings.find(x => x.id === best.driverId);
        if (!d || !s) return null;
        // Con 2 carreras por fecha, la carta resume las dos
        const day = best.races || [race];
        const posOf = r => { const x = r.results.find(y => y.driverId === d.id); return x && !x.dnf ? `${x.position}º` : 'Abandono'; };
        const facts = [day.length > 1 ? day.map(r => `C${r.heat} ${posOf(r)}`).join(' · ') : posOf(race)];
        if (day.some(r => r.poleDriverId === d.id)) facts.push('Pole');
        const fls = day.filter(r => r.fastestLapDriverId === d.id).length;
        if (fls) facts.push(fls > 1 ? `${fls} V. rápidas` : 'V. rápida');
        const touches = day.reduce((n, r) => { const c = r.contacts && r.contacts[d.id]; return c ? n + c.car + c.wall : n; }, 0);
        if (day.some(r => r.contacts && r.contacts[d.id])) facts.push(touches === 0 ? 'Sin toques' : `${touches} ${touches === 1 ? 'toque' : 'toques'}`);
        return { d: { ...d }, s, r: best.rating, race, facts, gold: true };
    }

    /** Última carrera disputada con datos de pista (las cargadas a mano no tienen piloto de la fecha). */
    function lastRace(state) {
        return (state.races || []).filter(r => !r.manual).sort(App.scoring.raceOrder).pop() || null;
    }

    const circuitShort = race => String(race.circuit || '').replace(/^GP de /i, '');

    function trendHTML(delta) {
        if (delta === undefined) return '';
        if (delta === 'new') return '<span class="pcard-trend is-new" title="Debutó en la última fecha">NUEVO</span>';
        if (delta > 0) return `<span class="pcard-trend is-up" title="Subió ${delta} con la última fecha">▲${delta}</span>`;
        if (delta < 0) return `<span class="pcard-trend is-down" title="Bajó ${-delta} con la última fecha">▼${-delta}</span>`;
        return '<span class="pcard-trend" title="Igual que antes de la última fecha">=</span>';
    }

    function visual(d, cls) {
        const car = App.views.garage.carImageOf(d);
        return car
            ? `<img src="${escapeHTML(car)}" alt="" class="${cls}" loading="lazy">`
            : `<div class="${cls} pcard-figure">${App.views.garage.driverFigureSVG(d)}</div>`;
    }

    function numberTag(d) {
        if (!d.number) return '';
        const c = safeColor(d.color);
        return `<span class="pcard-num" style="background:${c};color:${contrastText(c)}">${escapeHTML(d.number)}</span>`;
    }

    /** Carta en HTML (la de la Parrilla). */
    function cardHTML({ d, s, r, gold, race, facts, titles }, trend) {
        const c = safeColor(d.color);
        const stats = keys().map(k => `
            <span class="pcard-stat"><b>${r[k.key] ?? '–'}</b><span>${SHORT[k.key]}</span></span>`).join('');
        const action = gold ? `data-action="card-open-race" data-race="${race.id}"` : `data-action="card-open" data-id="${d.id}"`;
        return `
        <button type="button" ${action} class="pcard ${gold ? 'pcard-gold' : ''} ${!gold && titles && titles.length ? 'pcard-champ' : ''} ${App.me.is(d.id) ? 'garage-me' : ''}"
            ${gold ? '' : `style="background:linear-gradient(160deg, ${c} 0%, ${shade(c, 0.55)} 48%, #0d0f14 100%)"`}>
            ${App.me.is(d.id) && !gold ? App.me.tag('me-tag-corner') : ''}
            ${gold ? `<span class="pcard-ribbon">${escapeHTML(circuitShort(race))}</span>` : ''}
            <span class="pcard-top">
                <span class="flex items-start gap-1.5"><span class="pcard-ovr">${r.overall}</span>${gold ? '' : trendHTML(trend)}</span>
                ${gold ? '' : `<span class="pcard-pos">${s.position}º ${numberTag(d)}</span>`}
            </span>
            ${gold ? '<span class="pcard-gold-label">Piloto de la fecha</span>' : ''}
            ${visual(d, 'pcard-car')}
            <span class="pcard-name">${escapeHTML(d.name)}</span>
            <span class="pcard-team">${gold ? escapeHTML(facts.join(' · ')) : escapeHTML(d.team || 'Privado')}</span>
            ${!gold && titles && titles.length ? `<span class="pcard-title" title="${escapeHTML(titlesText(titles))}">🏆 ${escapeHTML(titlesShort(titles))}</span>` : ''}
            <span class="pcard-stats">${stats}</span>
        </button>`;
    }

    function renderList(el, state, derived) {
        const ratings = App.stats.driverRatings(state);
        const list = derived.standings
            .filter(s => ratings[s.id])
            .map(s => cardData(s.id))
            .filter(Boolean)
            // De mayor a menor puntaje de carta; si empatan, manda la posición en el campeonato
            .sort((a, b) => b.r.overall - a.r.overall || a.s.position - b.s.position);
        el.className = 'pcard-grid';
        const trend = App.stats.ratingTrend(state);
        const last = lastRace(state);
        const gold = last ? raceCardData(last.id) : null;
        if (!list.length) {
            el.innerHTML = App.components.emptyState('Sin cartas todavía', 'Las cartas se arman con los resultados de las carreras.', 'user');
            return;
        }
        el.innerHTML = (gold ? cardHTML(gold) : '') + list.map(x => cardHTML(x, trend[x.d.id])).join('') + `
            <p class="pcard-note">Los puntajes salen de las carreras de la temporada: ritmo (distancia a la vuelta más rápida),
            clasificación (lugar en la largada), constancia (vueltas parejas), limpieza (toques por carrera) y remontada
            (puestos ganados). Están ordenadas por puntaje; la flechita muestra cuánto cambió con la última fecha
            y la carta dorada es el piloto de la fecha. Tocá una carta para compartirla.</p>`;
    }

    function toolbar() {
        return `
        <div class="seg" role="group" aria-label="Ver la parrilla como">
            <button type="button" data-action="grid-mode" data-mode="cars" class="seg-btn ${mode === 'cars' ? 'seg-active' : ''}" aria-pressed="${mode === 'cars'}">Autos</button>
            <button type="button" data-action="grid-mode" data-mode="cards" class="seg-btn ${mode === 'cards' ? 'seg-active' : ''}" aria-pressed="${mode === 'cards'}">Cartas</button>
        </div>`;
    }

    App.ui.on('grid-mode', el => {
        mode = el.dataset.mode === 'cards' ? 'cards' : 'cars';
        App.app.render();
    });

    // ------------------------------------------------------------------
    // Imagen para compartir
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

    function fit(ctx, text, x, y, maxW, { size, weight = 900, family = FONT, color = '#fff', align = 'left', min = 20, spacing = 0 }) {
        let s = size;
        do {
            ctx.font = `${weight} ${s}px ${family}`;
            s -= 2;
        } while (ctx.measureText(text).width > maxW && s > min);
        ctx.fillStyle = color;
        ctx.textAlign = align;
        if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
        ctx.fillText(text, x, y);
        if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    }

    async function render(data) {
        const { d, s, r, gold } = data;
        const state = data.state || App.store.state;
        try { await Promise.race([document.fonts.ready, new Promise(res => setTimeout(res, 1500))]); } catch (e) { /* sin fuentes */ }
        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');
        const c = safeColor(d.color);

        ctx.fillStyle = '#0d0f14';
        ctx.fillRect(0, 0, W, H);

        // Carta
        const X = 70, Y = 60, CW = W - 140, CH = H - 150;
        const g = ctx.createLinearGradient(X, Y, X + CW * 0.6, Y + CH);
        if (gold) {
            g.addColorStop(0, '#fde68a');
            g.addColorStop(0.3, '#d4a017');
            g.addColorStop(0.68, '#7a5a06');
            g.addColorStop(1, '#1a1406');
        } else {
            g.addColorStop(0, c);
            g.addColorStop(0.48, shade(c, 0.55));
            g.addColorStop(1, '#0d0f14');
        }
        rr(ctx, X, Y, CW, CH, 56);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.lineWidth = gold ? 6 : 3;
        ctx.strokeStyle = gold ? '#fde68a' : 'rgba(255,255,255,0.18)';
        ctx.stroke();

        // Puntaje general, posición (o "piloto de la fecha") y temporada
        const ink = gold ? '#1a1406' : '#fff';
        fit(ctx, String(r.overall), X + 60, Y + 200, 300, { size: 190, color: ink });
        if (!gold && data.trend !== undefined && data.trend !== 0) {
            const up = data.trend === 'new' || data.trend > 0;
            const txt = data.trend === 'new' ? 'NUEVO' : `${up ? '▲' : '▼'} ${Math.abs(data.trend)}`;
            ctx.font = `900 190px ${FONT}`;
            const ow = ctx.measureText(String(r.overall)).width;
            fit(ctx, txt, X + 60 + ow + 20, Y + 90, 200, { size: 44, weight: 900, family: BODY, color: up ? '#6ee7b7' : '#fca5a5' });
        }
        fit(ctx, gold ? 'PILOTO DE LA FECHA' : `${s.position}º · CAMPEONATO`, X + 66, Y + 258, 520,
            { size: 32, weight: 800, family: BODY, color: gold ? '#3d2e05' : 'rgba(255,255,255,0.88)', spacing: 4 });
        const season = (gold ? circuitShort(data.race) : seasonLabel(state)).toUpperCase();
        ctx.font = `800 26px ${BODY}`;
        const pw = ctx.measureText(season).width + 56;
        rr(ctx, X + CW - 50 - pw, Y + 50, pw, 56, 28);
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.25)';
        ctx.lineWidth = 2;
        ctx.stroke();
        fit(ctx, season, X + CW - 50 - pw / 2, Y + 88, pw, { size: 26, weight: 800, family: BODY, align: 'center', spacing: 3 });
        if (d.number && !gold) {
            ctx.font = `900 40px ${FONT}`;
            const nw = Math.max(76, ctx.measureText(d.number).width + 36);
            rr(ctx, X + CW - 50 - nw, Y + 130, nw, 62, 14);
            ctx.fillStyle = c;
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.5)';
            ctx.stroke();
            fit(ctx, d.number, X + CW - 50 - nw / 2, Y + 176, nw, { size: 40, color: contrastText(c), align: 'center' });
        }

        // Auto (o la ilustración del piloto si todavía no hay foto)
        const carSrc = App.views.garage.carImageOf(d);
        const img = carSrc ? await App.views.garage.loadImage(carSrc) : await App.views.garage.figureImage(d);
        if (img) {
            const boxW = carSrc ? CW - 120 : 220, boxH = 400;
            const ratio = img.width / img.height;
            let w = boxW, h = w / ratio;
            if (h > boxH) { h = boxH; w = h * ratio; }
            ctx.save();
            ctx.shadowColor = 'rgba(0,0,0,0.55)';
            ctx.shadowBlur = 40;
            ctx.shadowOffsetY = 24;
            ctx.drawImage(img, X + (CW - w) / 2, Y + 300 + (boxH - h), w, h);
            ctx.restore();
        }

        // Nombre y escudería
        const champ = !gold && data.titles && data.titles.length;
        const up = champ ? 24 : 0;      // con cinta de campeón, nombre y escudería suben un poco
        fit(ctx, d.name.toUpperCase(), W / 2, Y + 800 - up, CW - 120, { size: 120, align: 'center' });
        fit(ctx, gold ? data.facts.join(' · ') : (d.team || 'Privado'), W / 2, Y + 852 - up, CW - 160, { size: 34, weight: 500, family: BODY, color: 'rgba(255,255,255,0.75)', align: 'center' });
        if (champ) {
            const t = `🏆  ${titlesText(data.titles).toUpperCase()}`;
            ctx.font = `800 28px ${BODY}`;
            const tw = Math.min(ctx.measureText(t).width + 56, CW - 120);
            const ty = Y + 886;
            rr(ctx, W / 2 - tw / 2, ty - 34, tw, 48, 24);
            ctx.fillStyle = 'rgba(245,176,65,0.18)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(253,230,138,0.8)';
            ctx.lineWidth = 2;
            ctx.stroke();
            fit(ctx, t, W / 2, ty, tw - 30, { size: 28, weight: 800, family: BODY, color: '#fde68a', align: 'center', spacing: 2 });
        }
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(X + 60, Y + 892 + (champ ? 18 : 0), CW - 120, 2);

        // Puntajes
        const list = keys();
        list.forEach((k, i) => {
            const col = i % 2, row = Math.floor(i / 2);
            const x = X + 70 + col * (CW - 140) / 2;
            const y = Y + 980 + row * 82;
            fit(ctx, String(r[k.key] ?? '–'), x, y, 110, { size: 64 });
            fit(ctx, k.label.toUpperCase(), x + 108, y - 6, (CW - 140) / 2 - 120, { size: 30, weight: 800, family: BODY, color: 'rgba(255,255,255,0.85)', spacing: 2 });
        });
        const last = list.length;
        fit(ctx, gold ? `Fecha ${data.race.round}` : `${r.races} ${r.races === 1 ? 'carrera' : 'carreras'}`, X + 70 + (CW - 140) / 2 + (last % 2 ? 0 : -((CW - 140) / 2)), Y + 980 + Math.floor(last / 2) * 82 - 6,
            300, { size: 30, weight: 600, family: BODY, color: 'rgba(255,255,255,0.65)' });

        // Pie
        const title = String(state.title || '').split(/\s+-\s+/)[0];
        fit(ctx, title.toUpperCase(), W / 2, H - 40, W - 160, { size: 26, weight: 800, family: BODY, color: '#6b7280', align: 'center', spacing: 3 });
        return canvas;
    }

    function runnersUp(data) {
        const best = App.stats.raceOfTheDay(App.store.state, data.race.id);
        const names = best.ranking.slice(1, 3).map((x, i) => {
            const d = App.store.state.drivers.find(y => y.id === x.driverId);
            return `${i + 2}º ${d ? d.name : '?'} ${x.rating.overall}`;
        });
        return names.length ? `Detrás: ${names.join(' · ')}.` : '';
    }

    function canShareFiles(file) {
        try { return !!(navigator.canShare && navigator.share && navigator.canShare({ files: [file] })); } catch (e) { return false; }
    }

    async function open(driverId, seasonId) {
        const past = seasonId ? App.views.seasons.ctx(seasonId) : null;
        const data = cardData(driverId, past);
        if (!data) {
            App.ui.toast('Ese piloto todavía no tiene carreras para armar la carta.', 'info');
            return;
        }
        data.trend = App.stats.ratingTrend(data.state)[driverId];
        return show(data);
    }

    async function openRace(raceId) {
        const data = raceCardData(raceId);
        if (!data) return;
        return show(data);
    }

    async function show(data) {
        const canvas = await render(data);
        const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
        lastBlob = blob;
        lastName = `carta-${data.gold ? 'fecha-' + data.race.round + '-' : ''}${data.d.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
        const file = new File([blob], lastName, { type: 'image/png' });
        const url = URL.createObjectURL(blob);
        const share = canShareFiles(file);
        App.ui.openModal({
            id: 'player-card',
            title: data.gold ? `Piloto de la fecha · ${circuitShort(data.race)}` : `Carta de ${data.d.name}`,
            size: 'md',
            accent: 'bg-f1-gold',
            onClose: () => URL.revokeObjectURL(url),
            body: `
            <div class="space-y-4">
                <img src="${url}" alt="Carta de ${escapeHTML(data.d.name)}: ${data.r.overall} de puntaje general" class="w-full max-h-[62vh] object-contain rounded-xl">
                <p class="text-xs text-gray-400 text-center">${data.gold
                    ? `Los números son solo de esta carrera. ${escapeHTML(runnersUp(data))}`
                    : escapeHTML(bestLabel(data.r))}</p>
                <div class="flex flex-wrap gap-2">
                    ${share ? `<button type="button" data-action="card-share" class="btn btn-green flex-1">Compartir (WhatsApp, etc.)</button>` : ''}
                    <button type="button" data-action="card-download" class="btn ${share ? 'btn-ghost' : 'btn-green'} flex-1">${App.ui.icon('download')} Descargar imagen</button>
                </div>
            </div>`
        });
    }

    App.ui.on('card-open', el => open(el.dataset.id, el.dataset.season || null));
    App.ui.on('card-open-race', el => openRace(el.dataset.race));
    App.ui.on('card-download', () => {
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
    App.ui.on('card-share', async () => {
        if (!lastBlob) return;
        try {
            await navigator.share({ files: [new File([lastBlob], lastName, { type: 'image/png' })], title: 'Carta de piloto' });
        } catch (e) {
            if (e && e.name !== 'AbortError') App.ui.toast('No se pudo compartir: usá Descargar.', 'error');
        }
    });

    App.views = App.views || {};
    App.views.cards = { get mode() { return mode; }, toolbar, renderList, cardHTML, cardData, raceCardData, trendHTML, titlesText, open, openRace, render };
})(window.App = window.App || {});
