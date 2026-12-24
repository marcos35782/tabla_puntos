/**
 * Salón de la Fama: temporadas archivadas.
 */
(function (App) {
    'use strict';

    const { escapeHTML, formatDate, safeColor, hexToRgba } = App.utils;
    const C = App.components;

    function seasonCard(season, isAdmin, open) {
        const st = season.standings || [];
        const champion = st[0];
        const drivers = season.drivers || [];
        const races = season.races || [];
        const constructors = season.constructors || [];
        const champColor = champion ? safeColor(champion.color) : '#f5b041';

        const rows = st.map((d, i) => `
            <tr class="border-b border-f1-border/50 last:border-0 text-xs sm:text-sm hof-row" data-action="open-driver" data-id="${escapeHTML(d.id)}" data-season="${escapeHTML(season.id)}" title="Ver la ficha de ${escapeHTML(d.name)} en esta temporada">
                <td class="py-2 px-3">${C.positionBadge(i + 1, 'sm')}</td>
                <td class="py-2 px-3"><div class="flex items-center gap-2 min-w-0">${C.teamStripe(d.color, 'w-1 h-5')}<span class="font-bold text-white truncate">${escapeHTML(d.name)}</span><span class="text-xs text-gray-400 hidden sm:inline truncate">${escapeHTML(d.team || '')}</span></div></td>
                <td class="py-2 px-3 text-right font-racing font-black text-white">${d.points}</td>
                <td class="py-2 px-3 text-center text-gray-300">${d.wins || 0}</td>
                <td class="py-2 px-3 text-center text-gray-300 hidden sm:table-cell">${d.podiums || 0}</td>
                <td class="py-2 px-3 text-center text-amber-400 hidden sm:table-cell">${d.poles || 0}</td>
                <td class="py-2 px-3 text-center text-purple-400">${d.fastestLaps || 0}</td>
            </tr>`).join('');

        const raceChips = races.map(r => {
            const winId = App.scoring.raceWinnerId(r);
            const w = drivers.find(d => d.id === winId);
            const play = r.recorrido ? `<button type="button" data-action="race-play" data-id="${escapeHTML(r.id)}" class="race-chip-play" title="Ver la carrera" aria-label="Ver la carrera de ${escapeHTML(r.circuit)}">▶</button>` : '';
            return `<div class="race-chip">${play}<span class="font-semibold text-gray-200 truncate">R${r.round} • ${escapeHTML(r.circuit)}</span><span class="text-f1-gold font-bold shrink-0 ml-auto">🏆 ${w ? escapeHTML(w.name) : '-'}</span></div>`;
        }).join('');

        return `
        <details class="card season-card overflow-hidden" ${open ? 'open' : ''}>
            <summary class="season-summary" style="--team:${champColor};--team-glow:${hexToRgba(champColor, 0.18)}">
                <div class="min-w-0">
                    <div class="text-[11px] font-bold uppercase tracking-wider text-f1-gold">Finalizada • ${formatDate(season.archivedAt)} • ${races.length} carreras</div>
                    <h3 class="font-racing text-lg sm:text-2xl font-black uppercase text-white leading-tight">${escapeHTML(season.title)}</h3>
                    ${champion ? `<div class="mt-1.5 text-sm text-gray-200">🏆 <strong class="text-white">${escapeHTML(champion.name)}</strong> <span class="text-gray-400">• ${champion.points} pts</span>${constructors[0] ? ` <span class="text-gray-500">• Constructores: ${escapeHTML(constructors[0].name)}</span>` : ''}</div>` : ''}
                </div>
                <div class="flex items-center gap-2 shrink-0">
                    ${st.length ? `<button type="button" data-action="champ-img-archived" data-id="${season.id}" class="btn btn-gold btn-sm" title="Imágenes del campeón">🏆 <span class="hidden sm:inline">Imágenes del campeón</span></button>` : ''}
                    ${isAdmin && !App.store.isPipeline ? `<button type="button" data-action="season-delete" data-id="${season.id}" class="icon-btn icon-btn-danger" title="Eliminar temporada" aria-label="Eliminar temporada">${App.ui.icon('trash')}</button>` : ''}
                    <span class="season-chevron">${App.ui.icon('down', 'w-5 h-5')}</span>
                </div>
            </summary>
            <div class="p-4 sm:p-5 space-y-4 border-t border-f1-border">
                ${champion ? `
                <div class="hof-trophy-row">
                    <div class="hof-trophy">
                        <img src="assets/brand/trofeo.webp" alt="Trofeo del campeón" loading="lazy">
                        <div class="hof-plate" aria-hidden="true"><span>Campeón ${escapeHTML((String(season.title).split(/\s+-\s+/)[1] || '').replace(/^temporada\s+/i, ''))}</span><b>${escapeHTML(champion.name)}</b></div>
                    </div>
                    <div class="hof-trophy-info">
                        <div class="hof-trophy-label">🏆 Campeón</div>
                        <div class="hof-trophy-name" style="text-shadow:0 3px 0 ${champColor}">${escapeHTML(champion.name)}</div>
                        <div class="hof-trophy-sub">${champion.points} pts • ${champion.wins || 0} victorias • ${escapeHTML(champion.team || '')}</div>
                    </div>
                </div>` : ''}
                ${st.length ? `
                <div class="grid grid-cols-3 gap-2 text-xs">
                    ${st.slice(0, 3).map((d, i) => `
                    <div class="mini-podium mini-podium-${i + 1}">
                        <span class="font-racing text-lg font-black">${i + 1}º</span>
                        <span class="font-bold text-white truncate">${escapeHTML(d.name)}</span>
                        <span class="font-mono text-gray-300">${d.points} pts</span>
                    </div>`).join('')}
                </div>` : ''}
                <div class="overflow-x-auto custom-scrollbar border border-f1-border rounded-xl">
                    <p class="text-[11px] text-gray-500 px-3 pt-2">Tocá un piloto para ver su ficha y su carta de esa temporada.</p>
                    <table class="w-full text-left border-collapse">
                        <thead><tr class="table-head">
                            <th class="py-2 px-3 w-10">Pos</th><th class="py-2 px-3">Piloto</th><th class="py-2 px-3 text-right">Pts</th>
                            <th class="py-2 px-3 text-center">Vic</th><th class="py-2 px-3 text-center hidden sm:table-cell">Pod</th>
                            <th class="py-2 px-3 text-center hidden sm:table-cell">Pole</th><th class="py-2 px-3 text-center">VR</th>
                        </tr></thead>
                        <tbody>${rows}</tbody>
                    </table>
                </div>
                ${raceChips ? `<div><h4 class="section-label">Circuitos disputados</h4><div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">${raceChips}</div></div>` : ''}
            </div>
        </details>`;
    }

    function render(state, derived, isAdmin) {
        const seasons = state.pastSeasons || [];
        App.ui.setText('seasons-count-badge', seasons.length);
        if (!seasons.length) {
            App.ui.setHTML('past-seasons-container', C.emptyState(
                'Sin temporadas archivadas',
                'Cuando termine la temporada, el admin usa <strong class="text-amber-300">Nueva temporada</strong> y el campeón queda guardado acá para siempre.',
                'star'));
            return;
        }
        App.ui.setHTML('past-seasons-container', seasons.map((s, i) => seasonCard(s, isAdmin, i === 0)).join(''));
    }

    App.ui.on('season-delete', async (el, e) => {
        e.preventDefault(); // que no abra/cierre el <details>
        const season = App.store.state.pastSeasons.find(s => s.id === el.dataset.id);
        if (!season) return;
        const ok = await App.ui.confirm({
            title: 'Eliminar temporada',
            message: `¿Borrar "${season.title}" del Salón de la Fama? No se puede deshacer (salvo que tengas un backup JSON).`,
            confirmText: 'Eliminar'
        });
        if (ok) App.ui.report(App.store.deletePastSeason(season.id), 'Temporada eliminada del historial.', 'info');
    });

    /**
     * Una temporada archivada armada como si fuera la actual, para reusar la ficha y la carta:
     * { state, standings, titles, season }. Los números van solo hasta su última carrera.
     */
    const ctxCache = new Map();
    function ctx(seasonId) {
        const all = App.store.state.pastSeasons || [];
        const idx = all.findIndex(s => s.id === seasonId);
        if (idx < 0) return null;
        const season = all[idx];
        if (ctxCache.has(season)) return ctxCache.get(season);
        const max = App.config.LICENSE_MAX;
        const state = {
            ...App.store.state,
            title: season.title,
            season: season.season,
            pointsSystem: season.pointsSystem || App.store.state.pointsSystem,
            races: season.races || [],
            drivers: (season.drivers || []).map(d => ({ guids: [], adjustments: [], active: true, ...d,
                licensePoints: d.licensePoints ?? max, team: d.team || 'Privado' })),
            pastSeasons: all.slice(idx + 1),          // las anteriores (se guardan de la más nueva a la más vieja)
            pendingRounds: [], calendar: [], totalRounds: null
        };
        const out = {
            state, season, past: true,
            standings: App.scoring.calculateStandings(state),
            titles: App.stats.championships({ pastSeasons: all.slice(idx) })   // incluye el título de esta temporada
        };
        ctxCache.set(season, out);
        return out;
    }

    App.views = App.views || {};
    App.views.seasons = { render, ctx };
})(window.App = window.App || {});
