/**
 * Calendario de la temporada: póster con las fechas (bandera, circuito, trazado, día y hora si están)
 * en Carreras, y una tira chica en Clasificación que lleva ahí.
 */
(function (App) {
    'use strict';

    const { escapeHTML } = App.utils;

    // Banderas en SVG (los emojis de bandera no se ven en Windows)
    const FLAGS = {
        IT: '<rect width="20" height="40" fill="#009246"/><rect x="20" width="20" height="40" fill="#fff"/><rect x="40" width="20" height="40" fill="#ce2b37"/>',
        BE: '<rect width="20" height="40" fill="#000"/><rect x="20" width="20" height="40" fill="#fdda24"/><rect x="40" width="20" height="40" fill="#ef3340"/>',
        FR: '<rect width="20" height="40" fill="#0055a4"/><rect x="20" width="20" height="40" fill="#fff"/><rect x="40" width="20" height="40" fill="#ef4135"/>',
        CH: '<rect width="60" height="40" fill="#da291c"/><path d="M30 8V32M18 20H42" stroke="#fff" stroke-width="7"/>',
        JP: '<rect width="60" height="40" fill="#fff"/><circle cx="30" cy="20" r="11" fill="#bc002d"/>',
        GB: '<rect width="60" height="40" fill="#012169"/><path d="M0 0L60 40M60 0L0 40" stroke="#fff" stroke-width="8"/><path d="M0 0L60 40M60 0L0 40" stroke="#c8102e" stroke-width="3"/><path d="M30 0V40M0 20H60" stroke="#fff" stroke-width="12"/><path d="M30 0V40M0 20H60" stroke="#c8102e" stroke-width="7"/>',
        US: (() => {
            let s = '<rect width="60" height="40" fill="#fff"/>';
            for (let i = 0; i < 13; i += 2) s += `<rect y="${(i * 40 / 13).toFixed(2)}" width="60" height="${(40 / 13).toFixed(2)}" fill="#b22234"/>`;
            s += '<rect width="26" height="21.5" fill="#3c3b6e"/>';
            for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) s += `<circle cx="${3 + c * 5 + (r % 2) * 2.5}" cy="${3 + r * 5}" r="1" fill="#fff"/>`;
            return s;
        })(),
        // Pista ficticia: bandera a cuadros
        XX: (() => {
            let s = '<rect width="60" height="40" fill="#fff"/>';
            for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) if ((x + y) % 2) s += `<rect x="${x * 10}" y="${y * 10}" width="10" height="10" fill="#111"/>`;
            return s;
        })()
    };

    function flag(code, cls = 'cal-flag') {
        const k = FLAGS[code] ? code : 'XX';
        return `<svg class="${cls}" viewBox="0 0 60 40" role="img" aria-label="${code ? `Bandera ${code}` : 'Pista ficticia'}"><title>${code || 'Pista ficticia'}</title>${FLAGS[k]}</svg>`;
    }

    const shortName = c => String(c.circuit || '').replace(/^GP de\s+/i, '');
    const DAYS = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];
    const MONTHS = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

    const LONG_DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    const LONG_MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    const hour = t => `${String(t).replace(/^0/, '').replace(/:00$/, '')} hs`;   // 20:00 → 20 hs

    function when(c) {
        if (!c.date) return { top: 'Fecha', main: 'A confirmar', tbd: true };
        const [y, m, d] = c.date.split('-').map(Number);
        const dt = new Date(y, m - 1, d);
        return { top: MONTHS[m - 1], main: String(d).padStart(2, '0'), bottom: `${DAYS[dt.getDay()]}${c.time ? ` ${c.time}` : ''}`, tbd: false, long: `${LONG_DAYS[dt.getDay()]} ${d} de ${LONG_MONTHS[m - 1]}`, short: `${d} ${MONTHS[m - 1]}` };
    }

    /** Estado de cada fecha: corrida (con ganadores), próxima o pendiente. */
    function rounds(state) {
        const cal = (state.calendar || []).slice().sort((a, b) => a.round - b.round);
        const nameOf = id => { const d = state.drivers.find(x => x.id === id); return d ? d.name : null; };
        let nextFound = false;
        return cal.map(c => {
            const races = (state.races || []).filter(r => r.round === c.round).sort((a, b) => (a.heat || 1) - (b.heat || 1));
            const done = races.length > 0 || (state.pendingRounds || []).some(p => p.round === c.round);
            const winners = races.map(r => ({ heat: r.heat || null, name: nameOf(App.scoring.raceWinnerId(r)) })).filter(w => w.name);
            const next = !done && !nextFound;
            if (next) nextFound = true;
            return { ...c, done, next, winners };
        });
    }

    function row(c) {
        const w = when(c);
        const status = c.done
            ? `<span class="cal-status cal-done">${c.winners.length ? c.winners.map(x => `🏆 ${x.heat ? `C${x.heat} ` : ''}${escapeHTML(x.name)}`).join(' · ') : '✓ Corrida'}</span>`
            : c.next ? '<span class="cal-status cal-next-badge">Próxima</span>' : '';
        return `
        <li class="cal-row${c.next ? ' is-next' : ''}${c.done ? ' is-done' : ''}${w.tbd ? ' no-date' : ''}">
            <span class="cal-num" aria-hidden="true">${String(c.round).padStart(2, '0')}</span>
            ${flag(c.country)}
            ${w.tbd ? '' : `<span class="cal-when"><span>${w.top}</span><b>${w.main}</b><span class="cal-when-sub">${w.bottom}</span></span>`}
            <span class="cal-info">
                <span class="cal-round">Fecha ${c.round}${c.layoutLabel ? ` · ${escapeHTML(c.layoutLabel)}` : ''}</span>
                <span class="cal-name">${escapeHTML(shortName(c))}</span>
                ${c.place ? `<span class="cal-place">${escapeHTML(c.place)}</span>` : ''}
                ${status}
            </span>
            <img src="assets/tracks/${encodeURIComponent(c.trackId)}/map.png" alt="" class="cal-trackmap" loading="lazy" onerror="this.remove()">
        </li>`;
    }

    /** Póster grande (pestaña Carreras). */
    function poster(state) {
        const list = rounds(state);
        if (!list.length) return '';
        const [champ, season] = String(state.title || '').split(/\s+-\s+/);
        const heats = state.racesPerRound > 1 ? state.racesPerRound : 1;
        const left = list.filter(c => !c.done).length;
        return `
        <section class="cal-poster" id="season-calendar">
            <header class="cal-head">
                <div class="cal-kicker">${escapeHTML(champ || '')}</div>
                <h3 class="cal-title">Calendario</h3>
                <div class="cal-season">${escapeHTML(season || '')}</div>
                <div class="cal-meta">${list.length} fechas${heats > 1 ? ` · ${list.length * heats} carreras` : ''} · ${left ? (left === list.length ? (list[0].date ? `arranca el ${when(list[0]).long}` : 'arranca pronto') : `${left === 1 ? 'queda 1 fecha' : `quedan ${left} fechas`}`) : 'temporada terminada'}</div>
            </header>
            <ol class="cal-rows">${list.map(row).join('')}</ol>
            ${list.some(c => !c.date) ? `<p class="cal-foot">${list.some(c => c.date) ? 'Los demás días y horarios, a confirmar.' : 'Días y horarios a confirmar.'}</p>` : ''}
        </section>`;
    }

    /** Antes de la primera carrera: la próxima fecha en grande y las demás abajo. */
    function opener(list) {
        const c = list.find(x => x.next), rest = list.filter(x => x !== c), w = when(c);
        return `
        <button type="button" data-action="calendar-go" class="cal-open" aria-label="Ver el calendario completo">
            <span class="cal-open-main">
                <img src="assets/tracks/${encodeURIComponent(c.trackId)}/map.png" alt="" class="cal-open-map" onerror="this.remove()">
                <span class="cal-open-kicker">Fecha ${c.round}${c.layoutLabel ? `, trazado ${escapeHTML(c.layoutLabel)}` : ''}</span>
                <span class="cal-open-name">${flag(c.country, 'cal-open-flag')}${escapeHTML(shortName(c))}</span>
                <span class="cal-open-when">${w.tbd ? 'Día y horario a confirmar' : `${w.long.charAt(0).toUpperCase()}${w.long.slice(1)}${c.time ? `, ${escapeHTML(hour(c.time))}` : ''}`}</span>
            </span>
            <span class="cal-open-rest">
                <span class="cal-open-flags">${rest.map(x => `<span>${flag(x.country, 'cal-chip-flag')}<small>F${x.round}</small></span>`).join('')}</span>
                <span class="cal-strip-more">Ver calendario</span>
            </span>
        </button>`;
    }

    /** Tira chica (Clasificación): las fechas con su bandera; lleva al póster. */
    function strip(state) {
        const list = rounds(state);
        if (!list.length) return '';
        if (!(state.races || []).length && list.some(c => c.next)) return opener(list);
        return `
        <button type="button" data-action="calendar-go" class="cal-strip" aria-label="Ver el calendario completo">
            <span class="cal-strip-head"><span>📅 Calendario</span><span class="cal-strip-more">Ver completo ›</span></span>
            <span class="cal-strip-list">
                ${list.map(c => `
                <span class="cal-chip${c.next ? ' is-next' : ''}${c.done ? ' is-done' : ''}">
                    ${flag(c.country, 'cal-chip-flag')}
                    <span class="cal-chip-r">${c.done ? '✓ ' : ''}F${c.round}</span>
                    <span class="cal-chip-name">${escapeHTML(shortName(c))}</span>
                    ${c.next ? `<span class="cal-chip-when">${c.date ? when(c).short : 'Próxima'}</span>` : ''}
                </span>`).join('')}
            </span>
        </button>`;
    }

    App.ui.on('calendar-go', () => {
        document.querySelector('[data-action="tab"][data-tab="history"]')?.click();
        setTimeout(() => document.getElementById('season-calendar')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    });

    App.views = App.views || {};
    App.views.calendar = { poster, strip, flag, rounds };
})(window.App = window.App || {});
