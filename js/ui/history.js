/**
 * Historial de carreras de la temporada actual.
 */
(function (App) {
    'use strict';

    const { escapeHTML, formatDate, formatLapTime } = App.utils;
    const C = App.components;

    /** Quién largó primero (en la Carrera 2, por la grilla invertida). */
    function firstOnGrid(race, state) {
        const id = race.grid && Object.keys(race.grid).find(k => race.grid[k] === 1);
        const d = id && state.drivers.find(x => x.id === id);
        return d ? d.name : '—';
    }

    /** Chip del piloto de la fecha: abre su carta dorada con los números de esa carrera. */
    function potdChip(race, state) {
        // Con 2 carreras por fecha, el chip va en la última carrera de la fecha
        if (race.heat && state.races.some(r => r.round === race.round && (r.heat || 1) > race.heat)) return '';
        const best = App.stats.raceOfTheDay(state, race.id);
        const d = best && state.drivers.find(x => x.id === best.driverId);
        if (!d) return '';
        return `<button type="button" data-action="card-open-race" data-race="${race.id}" class="chip-lg chip-potd" title="Ver la carta del piloto de la fecha">
            🏅 Piloto de la fecha: <strong>${escapeHTML(d.name)}</strong> <span class="font-bold">${best.rating.overall}</span></button>`;
    }

    function raceCard(race, state, isAdmin, total, records) {
        const byId = id => state.drivers.find(d => d.id === id);
        const fl = byId(race.fastestLapDriverId);
        const pole = byId(race.poleDriverId);
        const racePoints = App.scoring.computeRacePoints(race, state.pointsSystem);
        const participantIds = new Set(race.results.map(r => r.driverId));
        const absent = state.drivers.filter(d => d.active && !participantIds.has(d.id));

        const rows = [...race.results].sort((a, b) => a.position - b.position).map(res => {
            const drv = byId(res.driverId) || { name: 'Piloto eliminado', color: '#4b5563' };
            const pts = racePoints[res.driverId] || 0;
            const podium = !res.dnf && res.position <= 3;
            return `
            <div class="race-row ${res.position === 1 && !res.dnf ? 'race-row-win' : ''}">
                <div class="flex items-center gap-2.5 min-w-0">
                    <span class="w-8 text-center font-racing font-bold ${res.dnf ? 'text-red-400 text-[12px]' : podium ? 'text-white' : 'text-gray-400'}">${res.dnf ? 'DNF' : res.position + 'º'}</span>
                    ${C.teamStripe(drv.color, 'w-1 h-4')}
                    <span class="font-semibold text-white truncate">${escapeHTML(drv.name)}</span>
                    ${race.fastestLapDriverId === res.driverId ? '<span class="chip chip-purple" title="Vuelta rápida">VR</span>' : ''}
                    ${race.poleDriverId === res.driverId ? '<span class="chip chip-amber" title="Pole position">P</span>' : ''}
                    ${race.grid && race.grid[res.driverId] && !res.dnf ? `<span title="Largó ${race.grid[res.driverId]}º">${App.views.stats.gainBadge(race.grid[res.driverId] - res.position)}</span>` : ''}
                </div>
                ${res.bestLap ? `<span class="hidden sm:inline font-mono text-[12px] text-gray-500 ml-auto mr-3" title="Mejor vuelta">${formatLapTime(res.bestLap)}</span>` : ''}
                ${res.dnf && Number.isFinite(res.laps) ? `<span class="font-mono text-[12px] text-red-400/70 ml-auto mr-3">${res.laps} v.</span>` : ''}
                <span class="font-mono font-bold shrink-0 ml-2 ${res.dnf ? 'text-red-400' : pts ? 'text-gray-200' : 'text-gray-500'}">+${pts}</span>
            </div>`;
        }).join('');

        const adminBar = isAdmin && !App.store.isPipeline ? `
            <div class="flex items-center gap-1">
                <button type="button" data-action="race-move" data-id="${race.id}" data-delta="-1" ${state.races[0].id === race.id ? 'disabled' : ''} class="icon-btn icon-btn-sm" title="Mover antes" aria-label="Mover antes">${App.ui.icon('up')}</button>
                <button type="button" data-action="race-move" data-id="${race.id}" data-delta="1" ${state.races[total - 1].id === race.id ? 'disabled' : ''} class="icon-btn icon-btn-sm" title="Mover después" aria-label="Mover después">${App.ui.icon('down')}</button>
                <button type="button" data-action="race-edit" data-id="${race.id}" class="icon-btn icon-btn-sm" title="Editar resultados" aria-label="Editar">${App.ui.icon('edit')}</button>
                <button type="button" data-action="race-delete" data-id="${race.id}" class="icon-btn icon-btn-sm icon-btn-danger" title="Eliminar carrera" aria-label="Eliminar">${App.ui.icon('trash')}</button>
            </div>` : '';

        return `
        <article class="card race-card p-4 sm:p-5 flex flex-col gap-3">
            <header class="flex items-start justify-between gap-2">
                <div class="flex items-start gap-3 min-w-0">
                    <div class="round-badge"><span class="text-[10px] font-bold text-gray-400">RONDA</span><span class="font-racing text-xl font-black text-white leading-none">${race.round}</span></div>
                    <div class="min-w-0">
                        <div class="text-[12px] font-bold uppercase tracking-wider text-red-400">${formatDate(race.date)}${race.heat ? ` · Carrera ${race.heat}` : ''}${race.gridType === 'reversed' ? ' · <span class="text-amber-300">Grilla invertida</span>' : ''}</div>
                        <h3 class="font-racing text-lg sm:text-xl font-black text-white uppercase leading-tight truncate">${escapeHTML(race.circuit)}</h3>
                    </div>
                </div>
                ${adminBar}
            </header>
            <div class="flex flex-wrap gap-2 text-xs">
                ${records.has(race.id) ? '<span class="chip-lg chip-purple" title="Récord de pista vigente">🏆 Récord de pista</span>' : ''}
                ${potdChip(race, state)}
                <span class="chip-lg chip-purple">⏱ VR: <strong>${fl ? escapeHTML(fl.name) : '—'}</strong>${race.fastestLapTime ? ` <span class="font-mono opacity-80">${formatLapTime(race.fastestLapTime)}</span>` : ''}${race.flBonus ? '' : ' <span class="opacity-60">(sin punto)</span>'}</span>
                ${race.gridType === 'reversed' ? `<span class="chip-lg chip-amber">🔄 Largó primero: <strong>${escapeHTML(firstOnGrid(race, state))}</strong></span>`
                    : `<span class="chip-lg chip-amber">⚡ Pole: <strong>${pole ? escapeHTML(pole.name) : '—'}</strong>${race.poleTime ? ` <span class="font-mono opacity-80">${formatLapTime(race.poleTime)}</span>` : ''}${race.poleBonus ? '' : ' <span class="opacity-60">(sin punto)</span>'}</span>`}
                ${race.raceLaps ? `<span class="chip-lg chip-gray">${race.raceLaps} vueltas</span>` : ''}
            </div>
            <div class="space-y-1">${rows}</div>
            <div class="flex flex-wrap gap-2">
                ${race.recorrido ? `<button type="button" data-action="race-play" data-id="${race.id}" class="btn btn-red btn-sm">▶ Ver carrera</button>` : ''}
                ${App.views.overtakes && App.views.overtakes.available(race) ? `<button type="button" data-action="overtakes-open" data-id="${race.id}" class="btn btn-ghost btn-sm">⚔ Adelantamientos <span class="text-gray-500">${race.overtakes.filter(e => e.kind === 'pass').length}</span></button>` : ''}
                ${race.lapTimes && Object.keys(race.lapTimes).length ? `<button type="button" data-action="race-pace" data-id="${race.id}" class="btn btn-ghost btn-sm">${App.ui.icon('chart')} Ritmo de carrera</button>` : ''}
                ${App.views.crashMap && App.views.crashMap.available(state, race) ? `<button type="button" data-action="crash-map-open" data-id="${race.id}" class="btn btn-ghost btn-sm">💥 Choques en el mapa</button>` : ''}
                <button type="button" data-action="share-race" data-id="${race.id}" class="btn btn-ghost btn-sm">${App.ui.icon('upload')} Compartir</button>
            </div>
            ${offsLine(race, state)}
            ${race.manual ? `<div class="text-[12px] text-gray-500">${race.replay
                ? `Resultado cargado a mano. Tiempos sacados de la repetición${race.replay.recordedBy && byId(race.replay.recordedBy) ? ` de ${escapeHTML(byId(race.replay.recordedBy).name)}` : ''}: los toques entre autos no figuran.`
                : 'Resultado cargado a mano: sin tiempos ni estadísticas de esta carrera.'}</div>` : ''}
            ${absent.length ? `<div class="text-[12px] text-gray-500">No corrieron: ${absent.map(d => escapeHTML(d.name)).join(', ')}</div>` : ''}
        </article>`;
    }

    /** Trompos y salidas de pista (salen de la repetición, en las fechas que la tienen). */
    function offsLine(race, state) {
        if (!race.offs || !race.offs.length) return '';
        const by = {};
        for (const o of race.offs) (by[o.driverId] = by[o.driverId] || []).push(o);
        const items = Object.entries(by).map(([id, list]) => {
            const d = state.drivers.find(x => x.id === id);
            const spins = list.filter(o => o.kind === 'spin').length, offs = list.length - spins;
            const parts = [spins ? `${spins} ${spins === 1 ? 'trompo' : 'trompos'}` : '', offs ? `${offs} ${offs === 1 ? 'salida' : 'salidas'}` : ''].filter(Boolean).join(' y ');
            return { name: d ? d.name : id, n: list.length, text: `${escapeHTML(d ? d.name : id)} (${parts}, ${list.length === 1 ? 'vuelta' : 'vueltas'} ${[...new Set(list.map(o => o.lap))].join(', ')})` };
        }).sort((a, b) => b.n - a.n);
        return `<div class="text-[12px] text-gray-400">🌀 Trompos y salidas de pista: ${items.map(i => i.text).join(' · ')}</div>`;
    }

    /** Ronda que existe en el calendario pero todavía no suma puntos (ej: falta el RACE.json). */
    function pendingCard(p) {
        return `
        <article class="card race-card p-4 sm:p-5 flex flex-col gap-3 border-dashed opacity-80">
            <header class="flex items-start gap-3">
                <div class="round-badge"><span class="text-[10px] font-bold text-gray-400">RONDA</span><span class="font-racing text-xl font-black text-white leading-none">${p.round}</span></div>
                <div class="min-w-0">
                    <div class="text-[12px] font-bold uppercase tracking-wider text-amber-400">${formatDate(p.date)} • Pendiente</div>
                    <h3 class="font-racing text-lg sm:text-xl font-black text-white uppercase leading-tight truncate">${escapeHTML(p.circuit)}</h3>
                </div>
            </header>
            <div class="banner banner-amber text-xs">${escapeHTML(p.reason || 'Resultado pendiente')}. Esta fecha todavía no suma puntos.</div>
        </article>`;
    }

    /** Fechas del calendario que todavía no se corrieron (la próxima, resaltada). */
    function upcomingCard(state) {
        const done = new Set([...state.races, ...(state.pendingRounds || [])].map(r => r.round));
        const left = (state.calendar || []).filter(c => !done.has(c.round)).sort((a, b) => a.round - b.round);
        if (!left.length) return '';
        const items = left.map((c, i) => `
            <li class="cal-item${i === 0 ? ' cal-next' : ''}">
                <img src="assets/tracks/${encodeURIComponent(c.trackId)}/map.png" alt="" class="cal-map" loading="lazy" onerror="this.style.visibility='hidden'">
                <div class="min-w-0">
                    <div class="text-[12px] font-bold uppercase tracking-wider ${i === 0 ? 'text-f1-gold' : 'text-gray-500'}">Fecha ${c.round}${i === 0 ? ' • Próxima' : ''}</div>
                    <div class="font-bold text-white truncate">${escapeHTML(c.circuit)}</div>
                </div>
            </li>`).join('');
        return `
        <section class="card p-4 sm:p-5">
            <h3 class="section-label mb-3">📅 Calendario • ${left.length === 1 ? 'queda 1 fecha' : `quedan ${left.length} fechas`}</h3>
            <ol class="cal-list">${items}</ol>
        </section>`;
    }

    function render(state, derived, isAdmin) {
        App.ui.setText('races-count-badge', state.races.length);
        const upcoming = App.views.calendar ? App.views.calendar.poster(state) : upcomingCard(state);
        if (!state.races.length) {
            App.ui.setHTML('races-history-container', upcoming + C.emptyState('Sin carreras todavía', 'Cuando el admin cargue la primera fecha, los resultados aparecen acá.', 'flag'));
            return;
        }
        const total = state.races.length;
        const records = App.stats.recordRaceIds(state);
        const items = [
            ...state.races.map(r => ({ key: r.round * 10 + (r.heat || 1), html: () => raceCard(r, state, isAdmin, total, records) })),
            ...(state.pendingRounds || []).map(p => ({ key: p.round * 10, html: () => pendingCard(p) }))
        ].sort((a, b) => b.key - a.key);
        App.ui.setHTML('races-history-container', upcoming + items.map(i => i.html()).join(''));
    }

    App.views = App.views || {};
    App.views.history = { render };
})(window.App = window.App || {});
