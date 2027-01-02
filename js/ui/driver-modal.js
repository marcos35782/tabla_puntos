/**
 * Ficha del piloto: estadísticas, evolución y resultados carrera por carrera.
 */
(function (App) {
    'use strict';

    const { escapeHTML, safeColor, hexToRgba, formatDate, formatLapTime, signed, plural } = App.utils;
    const C = App.components;

    function stat(label, value, cls = 'text-white') {
        return `<div class="stat-box"><div class="text-[12px] font-bold uppercase tracking-wider text-gray-400">${label}</div><div class="font-racing text-xl font-bold tabular-nums ${cls}">${value}</div></div>`;
    }

    /** Logros de la temporada (se calculan solos con los resultados). */
    function where(a) {
        if (a.id === 'streak') return a.races.map(r => r.detail).join('; ');
        return a.races.map(r => r.circuit.replace(/^GP de /i, '') + (r.detail ? ` (${r.detail})` : '')).join(', ');
    }

    function achievementsHTML(state, driverId, titlesMap) {
        const titles = (titlesMap || App.stats.championships(state))[driverId] || [];
        const list = [
            ...(titles.length ? [{ id: 'champion', icon: '🏆', title: titles.length > 1 ? `Campeón ×${titles.length}` : 'Campeón',
                desc: 'Ganó el campeonato', count: 1, races: titles.map(t => ({ circuit: t.label, detail: '' })) }] : []),
            ...(App.stats.achievements(state)[driverId] || [])
        ];
        if (!list.length) return '';
        const items = list.map(a => `
            <div class="ach ach-${a.id}">
                <span class="ach-icon" aria-hidden="true">${a.icon}</span>
                <span class="min-w-0">
                    <strong class="text-white">${escapeHTML(a.title)}${a.count > 1 ? ` ×${a.count}` : ''}</strong>
                    <span class="block text-xs text-gray-400">${escapeHTML(a.desc)} · ${escapeHTML(where(a))}</span>
                </span>
            </div>`).join('');
        return `
            <div>
                <h4 class="section-label ach-title"><span class="ach-medal" aria-hidden="true">🏅</span> Logros
                    <span class="ach-count">${list.reduce((n, a) => n + a.count, 0)}</span></h4>
                <div class="space-y-1.5">${items}</div>
            </div>`;
    }

    function meBar(d) {
        if (App.me.is(d.id)) {
            return `<div class="me-bar is-me">
                <span class="flex items-center gap-2 min-w-0">${App.me.tag()}<span>Este sos vos: te resaltamos en toda la página.</span></span>
                <button type="button" data-action="me-clear" data-id="${d.id}" class="btn btn-ghost btn-sm shrink-0">No soy yo</button>
            </div>`;
        }
        const other = App.me.id ? App.store.state.drivers.find(x => x.id === App.me.id) : null;
        return `<div class="me-bar">
            <span class="text-gray-300 min-w-0">${other ? `Ahora estás marcado como <strong class="text-white">${escapeHTML(other.name)}</strong>.` : '¿Sos este piloto? Te resaltamos en la tabla, la parrilla y las estadísticas.'}</span>
            <button type="button" data-action="me-set" data-id="${d.id}" class="btn btn-primary btn-sm shrink-0">Soy yo</button>
        </div>`;
    }

    /** seasonId: abre la ficha de una temporada del Salón de la Fama (solo con sus carreras). */
    function open(driverId, seasonId) {
        const past = seasonId ? App.views.seasons.ctx(seasonId) : null;
        if (seasonId && !past) return;
        const state = past ? past.state : App.store.state;
        const standings = past ? past.standings : App.app.derived().standings;
        const seasonAttr = past ? ` data-season="${escapeHTML(seasonId)}"` : '';
        const seasonName = past ? (String(past.season.title || '').split(/\s+-\s+/)[1] || past.season.title) : '';
        const d = standings.find(x => x.id === driverId);
        if (!d) return;
        const color = safeColor(d.color);
        const log = App.scoring.driverRaceLog(state, driverId);

        const raceRows = log.length ? log.map(r => {
            const result = !r.participated ? '<span class="text-gray-600">No corrió</span>'
                : r.dnf ? '<span class="text-red-400 font-bold">DNF</span>'
                : `<span class="font-racing font-bold ${r.position === 1 ? 'text-f1-gold' : r.position <= 3 ? 'text-white' : 'text-gray-300'}">${r.position}º</span>`;
            return `
            <div class="flex items-center justify-between gap-2 py-2 px-3 rounded-lg ${r.position === 1 && !r.dnf ? 'bg-f1-gold/10 border border-f1-gold/20' : 'bg-f1-bg/60'} text-xs">
                <div class="flex items-center gap-2.5 min-w-0">
                    <span class="w-7 text-gray-500 font-mono">R${r.round}</span>
                    <span class="font-semibold text-gray-200 truncate">${escapeHTML(r.circuit)}</span>
                    ${r.pole ? '<span class="chip chip-amber" title="Pole position">P</span>' : ''}
                    ${r.fastestLap ? '<span class="chip chip-purple" title="Vuelta rápida">VR</span>' : ''}
                </div>
                <div class="flex items-center gap-3 shrink-0">
                    ${r.grid ? `<span class="text-[12px] text-gray-500" title="Posición de largada">L${r.grid}º</span>${!r.dnf ? App.views.stats.gainBadge(r.grid - r.position) : ''}` : ''}
                    ${r.bestLap ? `<span class="hidden sm:inline font-mono text-[12px] text-gray-500">${formatLapTime(r.bestLap)}</span>` : ''}
                    ${result}
                    <span class="font-mono w-12 text-right ${r.points ? 'text-gray-200' : 'text-gray-600'}">+${r.points}</span>
                </div>
            </div>`;
        }).join('') : '<p class="text-xs text-gray-500">Todavía no hay carreras en esta temporada.</p>';

        const adjustments = d.adjustments.length ? `
            <div>
                <h4 class="section-label">Ajustes y sanciones</h4>
                <div class="space-y-1.5">
                    ${d.adjustments.map(a => `
                    <div class="flex items-center justify-between text-xs py-2 px-3 rounded-lg bg-f1-bg/60">
                        <span class="text-gray-300 truncate">${escapeHTML(a.note)}${a.date ? ` <span class="text-gray-500">• ${formatDate(a.date)}</span>` : ''}</span>
                        <span class="font-mono font-bold ${a.points > 0 ? 'text-cyan-300' : 'text-red-300'}">${signed(a.points)} pts</span>
                    </div>`).join('')}
                </div>
            </div>` : '';

        App.ui.openModal({
            id: 'driver',
            title: past ? `Ficha • ${seasonName}` : 'Ficha del piloto',
            size: 'lg',
            body: `
            <div class="space-y-5">
                ${App.views.garage.garageCardHTML({ ...(state.drivers.find(x => x.id === d.id) || d) }, {
                    size: 'lg',
                    stat: `<div class="font-racing text-4xl font-black text-white leading-none">${C.posLabel(d.position, state)}</div><div class="text-xs text-gray-300 mt-1">${d.points} pts</div>`
                })}
                ${past ? `<div class="banner banner-amber text-xs">🏆 Salón de la Fama: datos de <strong>${escapeHTML(past.season.title)}</strong>, hasta su última carrera. Así terminó esa temporada.</div>` : meBar(d)}
                ${App.stats.driverRatings(state)[d.id] ? `<button type="button" data-action="card-open" data-id="${d.id}"${seasonAttr} class="btn btn-ghost w-full">
                    <span class="pcard-mini-ovr">${App.stats.driverRatings(state)[d.id].overall}</span>
                    ${App.views.cards.trendHTML(App.stats.ratingTrend(state)[d.id])} Ver su carta de piloto
                </button>` : ''}
                ${!past && App.views.wrapped && App.views.wrapped.available(state) ? `<button type="button" data-action="wrapped-open" data-id="${d.id}" class="btn w-full wrapped-btn">🎬 ${App.me.is(d.id) ? 'Mi temporada' : 'Su temporada'}: el resumen para compartir</button>` : ''}
                <div class="driver-hero hidden" style="--team:${color};--team-glow:${hexToRgba(color, 0.3)}">
                    <div class="flex items-center gap-3">
                        ${C.carNumber(d, 'lg') || C.teamStripe(color, 'w-1.5 h-12')}
                        <div class="min-w-0">
                            <div class="font-racing text-2xl sm:text-3xl font-black uppercase text-white leading-none truncate">${escapeHTML(d.name)}</div>
                            <div class="text-sm text-gray-300 mt-1">${escapeHTML(d.team || 'Privado')}${!d.active ? ' • <span class="text-gray-500">Retirado</span>' : ''}</div>
                        </div>
                    </div>
                    <div class="text-right shrink-0">
                        <div class="font-racing text-4xl font-black text-white leading-none">${C.posLabel(d.position, state)}</div>
                        <div class="text-xs text-gray-300 mt-1">${d.points} pts</div>
                    </div>
                </div>

                <div class="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    ${stat('Victorias', d.wins, d.wins ? 'text-f1-gold' : 'text-white')}
                    ${stat('Podios', d.podiums)}
                    ${stat('Poles', d.poles, d.poles ? 'text-amber-400' : 'text-white')}
                    ${stat('V. rápidas', d.fastestLaps, d.fastestLaps ? 'text-purple-400' : 'text-white')}
                    ${stat('Carreras', d.racesCount)}
                    ${stat('Abandonos', d.dnfs, d.dnfs ? 'text-red-400' : 'text-white')}
                    ${stat('Mejor', d.bestFinish ? d.bestFinish + 'º' : '-')}
                    ${stat('Prom. llegada', d.avgFinish ? d.avgFinish.toFixed(1) : '-')}
                    ${stat('Pts por GP', d.racesCount ? (d.racePoints / d.racesCount).toFixed(1) : '-')}
                    <div class="stat-box flex flex-col justify-center items-start gap-1"><div class="text-[12px] font-bold uppercase tracking-wider text-gray-400">Licencia</div>${C.licenseBadge(d.licensePoints)}</div>
                </div>

                ${achievementsHTML(state, d.id, past && past.titles)}

                ${d.historyPoints.length >= 2 ? `
                <div class="card-inset p-3">
                    <div class="flex items-center justify-between mb-1">
                        <h4 class="section-label !mb-0">Puntos acumulados</h4>
                        <span class="text-[12px] text-gray-400">${plural(d.historyPoints.length, 'fecha')}</span>
                    </div>
                    ${C.sparkline(d.historyPoints, color)}
                </div>` : ''}

                <div>
                    <h4 class="section-label">Carrera por carrera</h4>
                    <div class="space-y-1.5">${raceRows}</div>
                </div>
                ${adjustments}
            </div>`
        });
    }

    App.ui.on('open-driver', el => open(el.dataset.id, el.dataset.season || null));
    App.views = App.views || {};
    App.views.driverModal = { open };
})(window.App = window.App || {});
