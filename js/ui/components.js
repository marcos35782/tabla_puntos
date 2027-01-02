/**
 * Piezas visuales reutilizables (devuelven strings HTML).
 */
(function (App) {
    'use strict';

    const { escapeHTML, safeColor, contrastText, hexToRgba } = App.utils;

    function positionBadge(pos, size = 'md', neutral = false) {
        const sz = size === 'sm' ? 'w-6 h-6 text-xs' : 'w-8 h-8 text-sm';
        const style = neutral ? 'pos-default' : pos === 1 ? 'pos-gold' : pos === 2 ? 'pos-silver' : pos === 3 ? 'pos-bronze' : 'pos-default';
        return `<span class="pos-badge ${style} ${sz}">${neutral ? '<span aria-label="Sin puesto todavía">–</span>' : pos}</span>`;
    }

    /** "3º", o "–" si en la temporada todavía no se corrió (el orden sería solo alfabético). */
    function posLabel(pos, state) {
        return state && !(state.races || []).length ? '–' : `${pos}º`;
    }

    function carNumber(driver, size = 'md') {
        if (driver.number === null || driver.number === undefined || driver.number === '') return '';
        const color = safeColor(driver.color);
        const sz = size === 'lg' ? 'min-w-[2.75rem] h-9 text-lg' : size === 'sm' ? 'min-w-[1.6rem] h-5 text-[11px]' : 'min-w-[2rem] h-6 text-xs';
        return `<span class="car-number ${sz}" style="background:${color};color:${contrastText(color)}">${escapeHTML(driver.number)}</span>`;
    }

    function teamStripe(color, cls = 'w-1 h-8') {
        return `<span class="${cls} rounded-full shrink-0" style="background:${safeColor(color)};box-shadow:0 0 10px ${hexToRgba(color, 0.55)}"></span>`;
    }

    function movementArrow(movement) {
        if (!movement) return '<span class="move move-same" title="Sin cambios">–</span>';
        const up = movement > 0;
        return `<span class="move ${up ? 'move-up' : 'move-down'}" title="${up ? 'Subió' : 'Bajó'} ${Math.abs(movement)} ${Math.abs(movement) === 1 ? 'puesto' : 'puestos'}">
            ${up ? '▲' : '▼'}${Math.abs(movement)}
        </span>`;
    }

    function licenseBadge(pts, max = App.config.LICENSE_MAX) {
        const level = pts <= 1 ? 'lic-red' : pts <= 3 ? 'lic-amber' : 'lic-green';
        let segments = '';
        for (let i = 1; i <= max; i++) segments += `<span class="lic-seg ${i <= pts ? 'on' : ''}"></span>`;
        return `<div class="lic ${level}" title="${pts}/${max} puntos de Super Licencia${pts === 0 ? ' (SUSPENDIDO)' : ''}">
            <div class="flex gap-0.5">${segments}</div>
            <span class="font-mono text-[11px] font-bold leading-none">${pts === 0 ? '0/' + max + ' ⚠' : pts + '/' + max}</span>
        </div>`;
    }

    function adjustmentChip(total, adjustments) {
        if (!total) return '';
        const detail = (adjustments || []).map(a => `${a.points > 0 ? '+' : ''}${a.points} ${a.note}`).join(' • ');
        return `<span class="chip ${total > 0 ? 'chip-cyan' : 'chip-red'}" title="${escapeHTML(detail)}">${total > 0 ? '+' : ''}${total} aj.</span>`;
    }

    function emptyState(title, text, iconName = 'flag') {
        return `<div class="card p-10 text-center col-span-full">
            <div class="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-f1-red/10 text-f1-red mb-3">${App.ui.icon(iconName, 'w-6 h-6')}</div>
            <h3 class="font-racing text-xl font-bold uppercase text-white">${escapeHTML(title)}</h3>
            <p class="text-sm text-gray-400 max-w-md mx-auto mt-1">${text}</p>
        </div>`;
    }

    /** Mini gráfico SVG de puntos acumulados (para el modal de piloto). */
    function sparkline(values, color, width = 280, height = 64) {
        if (!values.length) return '';
        const data = [0, ...values];
        const max = Math.max(...data, 1);
        const min = Math.min(...data, 0);
        const span = max - min || 1;
        const stepX = width / Math.max(data.length - 1, 1);
        const pts = data.map((v, i) => [i * stepX, height - 6 - ((v - min) / span) * (height - 12)]);
        const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
        const area = `${line} L${width},${height} L0,${height} Z`;
        const c = safeColor(color);
        const gid = 'g' + Math.random().toString(36).slice(2, 8);
        return `<svg viewBox="0 0 ${width} ${height}" class="w-full h-16" preserveAspectRatio="none" aria-hidden="true">
            <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".35"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs>
            <path d="${area}" fill="url(#${gid})"/>
            <path d="${line}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
        </svg>`;
    }

    App.components = { positionBadge, posLabel, carNumber, teamStripe, movementArrow, licenseBadge, adjustmentChip, emptyState, sparkline };
})(window.App = window.App || {});
