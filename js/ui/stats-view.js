/**
 * Pestaña "Estadísticas": récords de pista, remontadas y cara a cara.
 */
(function (App) {
    'use strict';

    const { escapeHTML, formatLapTime, formatDate, safeColor, hexToRgba, signed } = App.utils;
    const C = App.components;
    let h2h = { a: null, b: null };

    const noData = text => `<div class="card-inset p-6 text-center text-sm text-gray-400">${text}</div>`;

    function driverChip(d) {
        if (!d) return '<span class="text-gray-500">—</span>';
        return `<span class="inline-flex items-center gap-1.5 min-w-0">${C.teamStripe(d.color, 'w-1 h-4')}<span class="font-semibold text-white truncate">${escapeHTML(d.name)}</span></span>`;
    }

    // ------------------------------------------------------------------
    // Récords de pista
    // ------------------------------------------------------------------
    function recordsHTML(state) {
        const recs = App.stats.trackRecords(state).filter(r => r.raceRecord || r.qualiRecord);
        if (!recs.length) return noData('Los récords aparecen cuando hay carreras con tiempos de Assetto Corsa.');
        const lastRaceId = state.races.length ? state.races[state.races.length - 1].id : null;
        const block = (label, rec, cls) => rec ? `
            <div class="min-w-0">
                <div class="text-[10px] font-bold uppercase tracking-wider text-gray-500">${label}</div>
                <div class="font-mono text-lg font-bold ${cls}">${formatLapTime(rec.time)}</div>
                <div class="text-xs text-gray-300 truncate">${escapeHTML(rec.name)}</div>
                <div class="text-[10px] text-gray-500 truncate">${formatDate(rec.date)}${rec.current ? '' : ` • ${escapeHTML(rec.season)}`}</div>
            </div>` : `<div><div class="text-[10px] font-bold uppercase tracking-wider text-gray-500">${label}</div><div class="text-gray-600">—</div></div>`;

        return `<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">${recs.map(r => {
            const fresh = r.raceRecord && r.raceRecord.raceId === lastRaceId;
            return `
            <div class="card-inset p-4 space-y-3 ${fresh ? 'border-purple-500/50' : ''}">
                <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                        <div class="font-racing text-base font-bold uppercase text-white truncate">${escapeHTML(r.circuit)}</div>
                        <div class="text-[11px] text-gray-500">${r.carName ? escapeHTML(r.carName) + ' • ' : ''}${r.races} ${r.races === 1 ? 'carrera' : 'carreras'}</div>
                    </div>
                    ${fresh ? '<span class="chip chip-purple shrink-0">NUEVO</span>' : ''}
                </div>
                <div class="grid grid-cols-2 gap-3">
                    ${block('Vuelta en carrera', r.raceRecord, 'text-purple-300')}
                    ${block('Clasificación', r.qualiRecord, 'text-amber-300')}
                </div>
            </div>`;
        }).join('')}</div>`;
    }

    // ------------------------------------------------------------------
    // Remontadas
    // ------------------------------------------------------------------
    function gainBadge(n) {
        if (n === null || n === undefined) return '<span class="text-gray-600">—</span>';
        if (n === 0) return '<span class="move move-same">=</span>';
        return `<span class="move ${n > 0 ? 'move-up' : 'move-down'}">${n > 0 ? '▲' : '▼'}${Math.abs(n)}</span>`;
    }

    function comebacksHTML(state) {
        const { ranking, biggest } = App.stats.comebacks(state);
        if (!ranking.length) return noData('Las remontadas se calculan con la clasificación (QUALIFY) de cada fecha.');
        const byId = Object.fromEntries(state.drivers.map(d => [d.id, d]));

        const table = `
        <div class="overflow-x-auto custom-scrollbar border border-f1-border rounded-xl">
            <table class="w-full text-left border-collapse text-xs sm:text-sm">
                <thead><tr class="table-head">
                    <th class="py-2 px-3">Piloto</th>
                    <th class="py-2 px-3 text-center" title="Posiciones ganadas en total (llegada vs. largada)">Ganadas</th>
                    <th class="py-2 px-3 text-center hidden sm:table-cell">Largada prom.</th>
                    <th class="py-2 px-3 text-center hidden sm:table-cell">Llegada prom.</th>
                    <th class="py-2 px-3">Mejor remontada</th>
                </tr></thead>
                <tbody>${ranking.map(r => `
                    <tr class="border-b border-f1-border/50 last:border-0">
                        <td class="py-2 px-3">${driverChip(byId[r.driverId])}</td>
                        <td class="py-2 px-3 text-center font-bold">${gainBadge(r.gained)}</td>
                        <td class="py-2 px-3 text-center text-gray-300 hidden sm:table-cell">${r.avgGrid ? r.avgGrid.toFixed(1) + 'º' : '—'}</td>
                        <td class="py-2 px-3 text-center text-gray-300 hidden sm:table-cell">${r.avgFinish ? r.avgFinish.toFixed(1) + 'º' : '—'}</td>
                        <td class="py-2 px-3 text-gray-400 text-xs">${r.bestGain && r.bestGain.gained > 0 ? `${r.bestGain.grid}º → ${r.bestGain.finish}º <span class="text-gray-500">(${escapeHTML(App.utils.shortCircuit(r.bestGain.circuit))})</span>` : '—'}</td>
                    </tr>`).join('')}
                </tbody>
            </table>
        </div>`;

        const top = biggest.slice(0, 5);
        const list = top.length ? top.map((g, i) => `
            <div class="flex items-center justify-between gap-2 py-2 px-3 rounded-lg ${i === 0 ? 'race-row-win' : 'bg-f1-bg/60'} text-xs">
                <div class="flex items-center gap-2 min-w-0">${driverChip(byId[g.driverId])}<span class="text-gray-500 truncate">R${g.round} ${escapeHTML(App.utils.shortCircuit(g.circuit))}</span></div>
                <div class="flex items-center gap-2 shrink-0"><span class="font-mono text-gray-300">${g.grid}º → ${g.finish}º</span>${gainBadge(g.gained)}</div>
            </div>`).join('') : '<p class="text-xs text-gray-500">Todavía nadie ganó posiciones.</p>';

        return `<div class="grid grid-cols-1 lg:grid-cols-5 gap-4">
            <div class="lg:col-span-3">${table}</div>
            <div class="lg:col-span-2 space-y-1.5"><h4 class="section-label">Mejores remontadas</h4>${list}</div>
        </div>`;
    }

    // ------------------------------------------------------------------
    // Cara a cara
    // ------------------------------------------------------------------
    function pickDefaults(standings) {
        const ids = standings.map(d => d.id);
        if (!ids.includes(h2h.a)) h2h.a = ids[0] || null;
        if (!ids.includes(h2h.b) || h2h.b === h2h.a) h2h.b = ids.find(id => id !== h2h.a) || null;
    }

    function duelBar(label, a, b, colorA, colorB) {
        const total = a + b;
        const pa = total ? (a / total) * 100 : 50;
        return `
        <div>
            <div class="flex items-center justify-between text-xs mb-1">
                <span class="font-racing text-lg font-black ${a > b ? 'text-white' : 'text-gray-400'}">${a}</span>
                <span class="text-[11px] font-bold uppercase tracking-wider text-gray-400">${label}</span>
                <span class="font-racing text-lg font-black ${b > a ? 'text-white' : 'text-gray-400'}">${b}</span>
            </div>
            <div class="flex h-2 rounded-full overflow-hidden bg-f1-bg">
                <div style="width:${pa}%;background:${colorA}"></div>
                <div style="width:${100 - pa}%;background:${colorB}"></div>
            </div>
        </div>`;
    }

    function h2hHTML(state, derived) {
        const standings = derived.standings;
        if (standings.length < 2) return noData('Hacen falta al menos dos pilotos.');
        pickDefaults(standings);
        const A = standings.find(d => d.id === h2h.a);
        const B = standings.find(d => d.id === h2h.b);
        const res = App.stats.headToHead(state, A.id, B.id);
        const cA = safeColor(A.color);
        let cB = safeColor(B.color);
        if (cA.toLowerCase() === cB.toLowerCase()) cB = '#9ca3af';

        const options = sel => standings.map(d => `<option value="${d.id}" ${d.id === sel ? 'selected' : ''}>${escapeHTML(d.name)}</option>`).join('');
        const row = (label, va, vb, betterLow = false) => {
            const na = Number(va), nb = Number(vb);
            const aBetter = !isNaN(na) && !isNaN(nb) && na !== nb && (betterLow ? na < nb : na > nb);
            const bBetter = !isNaN(na) && !isNaN(nb) && na !== nb && !aBetter;
            return `<div class="grid grid-cols-3 items-center py-1.5 text-sm border-b border-f1-border/40 last:border-0">
                <span class="text-left font-mono ${aBetter ? 'text-white font-bold' : 'text-gray-400'}">${va ?? '—'}</span>
                <span class="text-center text-[11px] text-gray-500 uppercase tracking-wider">${label}</span>
                <span class="text-right font-mono ${bBetter ? 'text-white font-bold' : 'text-gray-400'}">${vb ?? '—'}</span>
            </div>`;
        };
        const pos = r => r.dnf ? '<span class="text-red-400">DNF</span>' : `${r.position}º`;
        const mark = (w, side) => w === side ? 'text-white font-bold' : 'text-gray-500';

        return `
        <div class="space-y-4">
            <div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
                <select data-change="h2h-pick" name="a" class="input" style="border-color:${hexToRgba(cA, 0.7)}">${options(A.id)}</select>
                <span class="font-racing font-black text-gray-500">VS</span>
                <select data-change="h2h-pick" name="b" class="input" style="border-color:${hexToRgba(cB, 0.7)}">${options(B.id)}</select>
            </div>

            ${res.shared ? `
            <div class="card-inset p-4 space-y-4">
                <p class="text-center text-xs text-gray-400">${res.shared} ${res.shared === 1 ? 'carrera' : 'carreras'} juntos esta temporada</p>
                ${duelBar('Carrera', res.a.race, res.b.race, cA, cB)}
                ${duelBar('Clasificación', res.a.quali, res.b.quali, cA, cB)}
                ${duelBar('Mejor vuelta', res.a.bestLap, res.b.bestLap, cA, cB)}
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div class="card-inset p-4">
                    ${row('Puntos', A.points, B.points)}
                    ${row('Posición', A.position + 'º', B.position + 'º', true)}
                    ${row('Victorias', A.wins, B.wins)}
                    ${row('Podios', A.podiums, B.podiums)}
                    ${row('Poles', A.poles, B.poles)}
                    ${row('Llegada prom.', A.avgFinish ? A.avgFinish.toFixed(1) : null, B.avgFinish ? B.avgFinish.toFixed(1) : null, true)}
                    ${row('Abandonos', A.dnfs, B.dnfs, true)}
                </div>
                <div class="space-y-1.5">
                    ${res.details.map(d => `
                    <div class="grid grid-cols-[3.5rem_1fr_3.5rem] items-center gap-2 py-2 px-3 rounded-lg bg-f1-bg/60 text-xs">
                        <span class="font-racing text-sm ${mark(d.raceWinner, 'a')}">${pos(d.a)}</span>
                        <span class="text-center text-gray-400 truncate">R${d.round} ${escapeHTML(App.utils.shortCircuit(d.circuit))}${d.a.grid && d.b.grid ? `<span class="block text-[10px] text-gray-600">largaron ${d.a.grid}º y ${d.b.grid}º</span>` : ''}</span>
                        <span class="text-right font-racing text-sm ${mark(d.raceWinner, 'b')}">${pos(d.b)}</span>
                    </div>`).join('')}
                </div>
            </div>` : noData('Estos dos pilotos todavía no corrieron juntos esta temporada.')}
        </div>`;
    }

    function render(state, derived) {
        App.ui.setHTML('stats-records', recordsHTML(state));
        App.ui.setHTML('stats-comebacks', comebacksHTML(state));
        App.ui.setHTML('stats-h2h', h2hHTML(state, derived));
    }

    App.ui.onChange('h2h-pick', el => {
        h2h[el.name] = el.value;
        // Si eligen el mismo piloto de los dos lados, se intercambian
        const other = el.name === 'a' ? 'b' : 'a';
        if (h2h[other] === el.value) h2h[other] = null;
        App.ui.setHTML('stats-h2h', h2hHTML(App.store.state, App.app.derived()));
    });

    App.views = App.views || {};
    App.views.stats = { render, gainBadge };
})(window.App = window.App || {});
