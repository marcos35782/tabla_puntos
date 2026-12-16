/**
 * Mapa de choques: los incidentes de una carrera marcados sobre el dibujo del circuito.
 * El dibujo y su escala salen de Assetto Corsa (assets/tracks/<pista>/map.png + map.ini),
 * y la posición de cada choque viene en el archivo de resultados del servidor.
 */
(function (App) {
    'use strict';
    const { escapeHTML, safeColor } = App.utils;

    const KIND = {
        car: { color: '#ef4444', label: 'Auto contra auto' },
        multi: { color: '#ef4444', label: 'Choque múltiple' },
        wall: { color: '#f59e0b', label: 'Contra el muro' },
        walls: { color: '#f59e0b', label: 'Contra el muro (varios golpes)' },
        spin: { color: '#a855f7', label: 'Trompo (según la repetición)' },
        off: { color: '#a855f7', label: 'Salida de pista (según la repetición)' }
    };

    let current = null;   // { raceId, sel }

    function mapOf(state, race) {
        return race && state.trackMaps && state.trackMaps[race.trackId] || null;
    }

    function points(race) {
        const incs = (race.incidents || []).map((inc, idx) => ({ inc, idx }));
        // Trompos y salidas de pista de la repetición (fechas cargadas a mano)
        const n = incs.length;
        const offs = (race.offs || []).map((o, k) => ({ idx: 1000 + k, inc: { kind: o.kind, x: o.x, z: o.z, speed: o.minSpeed || 0, drivers: [o.driverId],
            lap: o.lap, lapTo: o.lap, sure: true, exact: true, from: o.ms, contacts: 1, order: n + k + 1 } }));
        return [...incs, ...offs].filter(p => Number.isFinite(p.inc.x) && Number.isFinite(p.inc.z));
    }

    function available(state, race) {
        return !!(mapOf(state, race) && points(race).length);
    }

    function lapText(inc) {
        if (!inc.lap) return '';
        const l = inc.lapTo && inc.lapTo !== inc.lap ? `vueltas ${inc.lap}–${inc.lapTo}` : `vuelta ${inc.lap}`;
        if (inc.exact) return inc.from != null ? `${l} · minuto ${Math.floor(inc.from / 60000)}:${String(Math.floor(inc.from / 1000) % 60).padStart(2, '0')}` : l;
        return inc.sure ? l : `${l} (aprox.)`;
    }

    function who(state, inc) {
        const name = id => {
            const d = state.drivers.find(x => x.id === id);
            return d ? d.name : id;
        };
        const names = (inc.drivers || []).map(name);
        if (inc.kind === 'wall' || inc.kind === 'walls') return names.join(', ');
        if (names.length === 2) return `${names[0]} y ${names[1]}`;
        return names.slice(0, -1).join(', ') + ' y ' + names[names.length - 1];
    }

    function radius(inc) {
        return Math.max(10, Math.min(24, 8 + inc.speed * 0.5));
    }

    function detailHTML(state, race, p) {
        if (!p) return '<p class="text-xs text-gray-400 text-center">Tocá un punto para ver quiénes chocaron.</p>';
        const inc = p.inc, k = KIND[inc.kind] || KIND.car;
        const dots = (inc.drivers || []).map(id => {
            const d = state.drivers.find(x => x.id === id) || {};
            return `<span class="inline-block w-1.5 h-4 rounded-sm align-middle" style="background:${safeColor(d.color)}"></span>`;
        }).join('');
        return `
        <div class="crash-detail" style="--k:${k.color}">
            <div class="flex items-center gap-2 min-w-0">${dots}<b class="truncate">${escapeHTML(who(state, inc))}</b></div>
            <div class="text-xs text-gray-300 mt-1">${k.label} · <b>${inc.speed} km/h</b>${lapText(inc) ? ` · ${lapText(inc)}` : ''}${inc.contacts > 1 ? ` · ${inc.contacts} golpes` : ''}</div>
            <div class="text-[11px] text-gray-500 mt-0.5">${inc.kind === 'spin' || inc.kind === 'off' ? `${inc.speed} km/h como mínimo` : `Incidente ${inc.order} de ${race.incidents.length}`}</div>
        </div>`;
    }

    function svgHTML(map, list, sel, action = 'crash-pick') {
        const W = map.width, H = map.height;
        const pos = inc => ({ x: (inc.x + map.xOffset) / map.scale, y: (inc.z + map.zOffset) / map.scale });
        // Los más fuertes arriba (se dibujan al final) y el elegido encima de todos
        const ordered = list.slice().sort((a, b) => (a.idx === sel) - (b.idx === sel) || a.inc.speed - b.inc.speed);
        return `
        <svg class="crash-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Mapa del circuito con los choques">
            <image href="${escapeHTML(map.img)}" x="0" y="0" width="${W}" height="${H}" class="crash-track"/>
            ${ordered.map(p => {
                const { x, y } = pos(p.inc), k = KIND[p.inc.kind] || KIND.car, r = radius(p.inc), on = p.idx === sel;
                return `<g class="crash-pt ${on ? 'is-on' : ''}" data-action="${action}" data-idx="${p.idx}" style="--k:${k.color}">
                    <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * 2.2).toFixed(1)}" class="crash-halo"/>
                    <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" class="crash-dot"/>
                    <text x="${x.toFixed(1)}" y="${(y + 4.5).toFixed(1)}" text-anchor="middle" class="crash-num">${p.inc.order}</text>
                </g>`;
            }).join('')}
        </svg>`;
    }

    function body(state, race, sel, action = 'crash-pick') {
        const map = mapOf(state, race);
        const list = points(race);
        const car = list.filter(p => p.inc.kind === 'car' || p.inc.kind === 'multi').length;
        const offN = list.filter(p => p.inc.kind === 'spin' || p.inc.kind === 'off').length;
        const wall = list.length - car - offN;
        const chosen = list.find(p => p.idx === sel) || null;
        return `
        <div class="space-y-3">
            <div class="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-gray-300">
                <span class="flex items-center gap-1.5 whitespace-nowrap"><i class="crash-key" style="--k:#ef4444"></i>${car} entre autos</span>
                ${offN && !car && !wall ? '' : `<span class="flex items-center gap-1.5 whitespace-nowrap"><i class="crash-key" style="--k:#f59e0b"></i>${wall} contra el muro</span>`}
                ${offN ? `<span class="flex items-center gap-1.5 whitespace-nowrap"><i class="crash-key" style="--k:#a855f7"></i>${offN} trompos y salidas</span>` : ''}
                <span class="text-gray-500 whitespace-nowrap">Más grande = más fuerte</span>
            </div>
            <div class="crash-wrap">${svgHTML(map, list, sel, action)}</div>
            <div class="crash-detail-box">${detailHTML(state, race, chosen)}</div>
            <p class="text-[11px] text-gray-500 text-center">El número es el orden en que pasaron. ${list.some(p => p.inc.exact) ? 'Vuelta y minuto exactos (plugin de choques).' : 'La vuelta es una estimación: el servidor no anota la hora de los choques.'}</p>
        </div>`;
    }

    function render() {
        const state = App.store.state;
        const race = state.races.find(r => r.id === current.raceId);
        const box = document.querySelector('[data-modal="crash-map"] .crash-root');
        if (box && race) box.innerHTML = body(state, race, current.sel);
    }

    /** Choque que se muestra primero: el más fuerte. */
    function strongestIdx(race) {
        const s = points(race).sort((a, b) => b.inc.speed - a.inc.speed)[0];
        return s ? s.idx : null;
    }

    function open(raceId, idx) {
        const state = App.store.state;
        const race = state.races.find(r => r.id === raceId);
        if (!available(state, race)) return;
        // Arranca mostrando el choque más fuerte
        const strongest = points(race).sort((a, b) => b.inc.speed - a.inc.speed)[0];
        const pick = Number.isFinite(idx) && points(race).some(p => p.idx === idx) ? idx : (strongest ? strongest.idx : null);
        current = { raceId, sel: pick };
        App.ui.openModal({
            id: 'crash-map', size: 'md', accent: 'bg-red-500',
            title: `Choques · ${App.scoring.raceLabel ? App.scoring.raceLabel(race) : race.circuit}`,
            body: `<div class="crash-root">${body(state, race, current.sel)}</div>`,
            onClose: () => { current = null; }
        });
    }

    App.ui.on('crash-map-open', el => open(el.dataset.id, el.dataset.idx !== undefined ? Number(el.dataset.idx) : undefined));
    App.ui.on('crash-pick', el => {
        if (!current) return;
        current.sel = Number(el.dataset.idx);
        render();
    });

    App.views = App.views || {};
    App.views.crashMap = { open, available, body, strongestIdx };
})(window.App = window.App || {});
