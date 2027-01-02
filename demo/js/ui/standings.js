/**
 * Vista principal: KPIs, podio, tabla de pilotos y de constructores.
 */
(function (App) {
    'use strict';

    const { escapeHTML, plural, hexToRgba, safeColor } = App.utils;
    const C = App.components;
    let tableMode = 'drivers'; // 'drivers' | 'constructors'

    // ------------------------------------------------------------------
    // KPIs
    // ------------------------------------------------------------------

    /** Quién lidera una estadística, mostrando los empates (ej: "Antsaws y Gaspar"). */
    function leadersBy(standings, key) {
        const value = Math.max(0, ...standings.map(d => d[key] || 0));
        if (!value) return { label: '-', value: 0, tied: false };
        const names = standings.filter(d => d[key] === value).map(d => d.name);
        const label = names.length === 1 ? names[0]
            : names.length === 2 ? `${names[0]} y ${names[1]}`
            : `${names.length} pilotos`;
        return { label, value, tied: names.length > 1, names };
    }
    function renderKPIs(state, standings) {
        const hasRaces = state.races.length > 0;
        // Sin carreras no hay nada que mostrar: en su lugar va la próxima fecha (calendar.js)
        document.getElementById('kpis')?.classList.toggle('is-empty', !hasRaces);
        const leader = standings[0];
        const second = standings[1];

        const finished = hasRaces && App.scoring.seasonFinished(state);
        App.ui.setText('kpi-leader-label', finished ? 'Campeón' : 'Líder');
        App.ui.setText('kpi-leader-name', hasRaces && leader ? leader.name : 'Sin datos');
        App.ui.setText('kpi-leader-sub', hasRaces && leader
            ? `${leader.points} PTS${second ? ` • +${leader.points - second.points} sobre ${second.name}` : ''}`
            : 'Esperando la primera fecha');

        const fl = leadersBy(standings, 'fastestLaps');
        App.ui.setText('kpi-fl-name', fl.label);
        App.ui.setText('kpi-fl-sub', fl.value ? plural(fl.value, 'vuelta rápida', 'vueltas rápidas') + (fl.tied ? ' c/u' : '') : 'Sin vueltas rápidas');

        const wins = leadersBy(standings, 'wins');
        App.ui.setText('kpi-wins-name', wins.label);
        App.ui.setText('kpi-wins-sub', wins.value ? plural(wins.value, 'victoria') + (wins.tied ? ' c/u' : '') : 'Sin victorias');

        if (hasRaces) {
            const last = state.races[state.races.length - 1];
            const winnerId = App.scoring.raceWinnerId(last);
            const winner = state.drivers.find(d => d.id === winnerId);
            App.ui.setText('kpi-last-circuit', App.scoring.raceLabel(last));
            App.ui.setText('kpi-last-winner', `R${last.round} • Ganó ${winner ? winner.name : 'N/A'}`);
        } else {
            const first = (state.calendar || []).find(c => c.round === 1);
            App.ui.setText('kpi-last-circuit', 'Sin carreras');
            App.ui.setText('kpi-last-winner', first ? `Próxima: ${first.circuit}` : 'Esperando la fecha 1');
        }
    }

    // ------------------------------------------------------------------
    // Podio destacado
    // ------------------------------------------------------------------
    function podiumCard(d, place) {
        const color = safeColor(d.color);
        const heights = { 1: 'pt-6 sm:pt-8', 2: 'pt-4 sm:pt-5', 3: 'pt-3 sm:pt-4' };
        const medal = place === 1 ? 'text-f1-gold' : place === 2 ? 'text-f1-silver' : 'text-f1-bronze';
        return `
        <button type="button" data-action="open-driver" data-id="${d.id}"
            class="podium-card podium-${place} ${heights[place]} text-left"
            style="--team:${color};--team-glow:${hexToRgba(color, 0.35)}">
            <span class="podium-place font-racing ${medal}">${place}</span>
            <div class="relative">
                <div class="flex items-center gap-1.5 mb-1">${C.carNumber(d, 'sm')}<span class="text-[12px] sm:text-xs text-gray-400 truncate">${escapeHTML(d.team || 'Privado')}</span></div>
                <div class="font-racing text-base sm:text-2xl font-black text-white uppercase leading-tight truncate">${escapeHTML(d.name)}</div>
                <div class="mt-1.5 sm:mt-2 flex items-baseline gap-1">
                    <span class="font-racing text-2xl sm:text-4xl font-bold text-white" data-count="${d.points}">${d.points}</span>
                    <span class="text-[12px] sm:text-xs font-bold text-gray-400">PTS</span>
                </div>
                <div class="text-[12px] sm:text-xs text-gray-400 mt-0.5">${place === 1 ? (App.scoring.seasonFinished(App.store.state) ? 'Campeón' : 'Líder') : `-${d.gap} del ${App.scoring.seasonFinished(App.store.state) ? 'campeón' : 'líder'}`}</div>
            </div>
        </button>`;
    }

    // ------------------------------------------------------------------
    // Cartel del campeón (cuando termina la temporada)
    // ------------------------------------------------------------------
    let championKey = null;
    function renderChampion(state, standings) {
        const el = document.getElementById('champion-banner');
        if (!el) return;
        const champ = standings[0];
        if (!state.races.length || !champ || !App.scoring.seasonFinished(state)) {
            el.innerHTML = ''; championKey = null; return;
        }
        const second = standings[1];
        const key = `${champ.id}|${champ.points}|${state.title}|${(App.me && App.me.id) || ''}`;
        if (key === championKey && el.innerHTML) return;      // ya está: no reiniciar los fuegos
        championKey = key;
        const driver = (state.drivers || []).find(d => d.id === champ.id) || champ;
        const car = App.views.garage && App.views.garage.carImageOf(driver);
        const season = String(state.title || '').split(/\s+-\s+/)[1] || 'la temporada';
        const color = safeColor(champ.color);
        const stat = (v, l) => `<div class="champ-stat"><span>${v}</span><small>${l}</small></div>`;
        el.innerHTML = `
        <section class="champ-banner" style="--team:${color};--team-glow:${hexToRgba(color, 0.45)}" data-action="champ-celebrate" aria-label="Campeón de ${escapeHTML(season)}: ${escapeHTML(champ.name)}">
            <canvas class="champ-fx" aria-hidden="true"></canvas>
            <div class="champ-body">
                <div class="champ-kicker">🏆 Campeón · ${escapeHTML(season)}</div>
                <div class="champ-name font-racing">${escapeHTML(champ.name)}</div>
                <div class="champ-team">${C.carNumber(champ, 'sm')}<span>${escapeHTML(champ.team || 'Privado')}</span></div>
                <div class="champ-stats">
                    ${stat(champ.points, 'puntos')}
                    ${stat(champ.wins, champ.wins === 1 ? 'victoria' : 'victorias')}
                    ${stat(champ.podiums, champ.podiums === 1 ? 'podio' : 'podios')}
                    ${second ? stat(`+${champ.points - second.points}`, `sobre ${escapeHTML(second.name)}`) : ''}
                </div>
                <div class="champ-actions">
                    <button type="button" data-action="card-open" data-id="${champ.id}" class="btn btn-sm champ-btn">Ver su carta</button>
                    <button type="button" data-action="open-driver" data-id="${champ.id}" class="btn btn-ghost btn-sm">Ficha</button>
                </div>
            </div>
            ${car ? `<img class="champ-car" src="${escapeHTML(car)}" alt="" loading="lazy">` : ''}
        </section>
        ${App.me && App.me.id && standings.some(x => x.id === App.me.id) ? `<button type="button" data-action="wrapped-open" data-id="${escapeHTML(App.me.id)}" class="wrapped-strip">
            <span>🎬</span><span class="flex-1 text-left"><b>Tu ${escapeHTML(season.toLowerCase())} está lista</b><small>Mirá tu resumen y compartilo en historias</small></span><span class="wrapped-go">Ver</span></button>` : ''}`;
        if (App.fx && App.fx.fireworks) App.fx.fireworks(el.querySelector('.champ-fx'), { color, seconds: 7 });
    }

    function renderPodium(state, standings) {
        const el = document.getElementById('podium');
        if (!el) return;
        if (!state.races.length || standings.length < 1) {
            el.innerHTML = '';
            el.classList.add('hidden');
            return;
        }
        el.classList.remove('hidden');
        const [p1, p2, p3] = standings;
        // En pantalla se ordena 2-1-3 como un podio real
        el.innerHTML = `
            <div class="grid grid-cols-3 gap-2 sm:gap-4 items-end">
                ${p2 ? podiumCard(p2, 2) : '<div></div>'}
                ${podiumCard(p1, 1)}
                ${p3 ? podiumCard(p3, 3) : '<div></div>'}
            </div>`;
    }

    // ------------------------------------------------------------------
    // Tabla de pilotos
    // ------------------------------------------------------------------
    function driverRow(d, hasRaces) {
        const muted = v => v > 0 ? 'text-white font-semibold' : 'text-gray-600';
        return `
        <tr data-action="open-driver" data-id="${d.id}" class="standings-row ${d.position === 1 && hasRaces ? 'row-leader' : ''} ${App.me.is(d.id) ? 'row-me' : ''}" tabindex="0">
            <td class="py-3 pl-3 pr-1 sm:px-4">
                <div class="flex items-center gap-1.5">
                    ${C.positionBadge(d.position, 'md', !hasRaces)}
                    ${hasRaces ? `<span class="hidden sm:inline-flex">${C.movementArrow(d.movement)}</span>` : ''}
                </div>
            </td>
            <td class="py-3 px-2 sm:px-4">
                <div class="flex items-center gap-2.5 min-w-0">
                    ${C.teamStripe(d.color)}
                    <div class="min-w-0">
                        <div class="flex items-center gap-1.5">
                            <span class="font-bold text-white text-sm sm:text-base leading-tight truncate">${escapeHTML(d.name)}</span>
                            ${C.carNumber(d, 'sm')}
                            ${d.position === 1 && hasRaces && App.scoring.seasonFinished(App.store.state) ? '<span class="champ-crown" title="Campeón">🏆</span>' : ''}
                            ${App.me.is(d.id) ? App.me.tag() : ''}
                            ${!d.active ? '<span class="chip chip-gray">Retirado</span>' : ''}
                        </div>
                        <div class="text-xs text-gray-400 truncate">${escapeHTML(d.team || 'Privado')}</div>
                    </div>
                </div>
            </td>
            <td class="py-3 px-1.5 sm:px-4 text-right">
                <div class="inline-flex flex-col items-end gap-0.5">
                    <span class="font-racing text-lg sm:text-xl font-bold text-white leading-none tabular-nums" data-count="${d.points}">${d.points}</span>
                    ${C.adjustmentChip(d.adjustmentPoints, d.adjustments)}
                </div>
            </td>
            <td class="py-3 px-3 text-right hidden sm:table-cell font-mono text-xs text-gray-400">${d.gap === 0 ? '—' : '-' + d.gap}</td>
            <td class="py-3 px-1 sm:px-2 text-center ${muted(d.wins)}">${d.wins}</td>
            <td class="py-3 px-2 text-center hidden sm:table-cell ${muted(d.podiums)}">${d.podiums}</td>
            <td class="py-3 px-2 text-center hidden md:table-cell ${d.poles ? 'text-amber-400 font-semibold' : 'text-gray-600'}">${d.poles}</td>
            <td class="py-3 px-2 text-center hidden sm:table-cell">${d.fastestLaps ? `<span class="chip chip-purple">${d.fastestLaps}</span>` : '<span class="text-gray-600">0</span>'}</td>
            <td class="py-3 px-2 sm:px-3 text-center">${C.licenseBadge(d.licensePoints)}</td>
            <td class="py-3 px-3 text-center hidden lg:table-cell text-gray-400">${d.racesCount}</td>
            <td class="py-3 px-3 text-center hidden lg:table-cell ${d.dnfs ? 'text-red-400' : 'text-gray-600'}">${d.dnfs}</td>
        </tr>`;
    }

    function driversTable(state, standings) {
        if (!standings.length) {
            return C.emptyState('Sin pilotos', 'Entrá al Modo Admin y sumá pilotos a la parrilla.', 'user');
        }
        const hasRaces = state.races.length > 0;
        return `
        <div class="card overflow-hidden">
            <div class="overflow-x-auto custom-scrollbar">
                <table class="w-full text-left border-collapse">
                    <thead>
                        <tr class="table-head">
                            <th class="py-3 pl-3 pr-1 sm:px-4 w-12 sm:w-24">Pos</th>
                            <th class="py-3 px-2 sm:px-4">Piloto</th>
                            <th class="py-3 px-1.5 sm:px-4 text-right">Pts</th>
                            <th class="py-3 px-3 text-right hidden sm:table-cell">Dif.</th>
                            <th class="py-3 px-1 sm:px-2 text-center" title="Victorias">Vic</th>
                            <th class="py-3 px-2 text-center hidden sm:table-cell" title="Podios">Pod</th>
                            <th class="py-3 px-2 text-center hidden md:table-cell" title="Poles">Pole</th>
                            <th class="py-3 px-2 text-center hidden sm:table-cell text-purple-400" title="Vueltas rápidas">VR</th>
                            <th class="py-3 px-2 sm:px-3 text-center text-amber-400" title="Super Licencia">Lic.</th>
                            <th class="py-3 px-3 text-center hidden lg:table-cell" title="Grandes Premios disputados">GP</th>
                            <th class="py-3 px-3 text-center hidden lg:table-cell" title="Abandonos">DNF</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-f1-border/60 text-sm">
                        ${standings.map(d => driverRow(d, hasRaces)).join('')}
                    </tbody>
                </table>
            </div>
            ${legend(state)}
        </div>`;
    }

    /** Los +1 que valen en esta temporada: los mismos que se explican en el Reglamento. */
    function bonusSummary(r) {
        const list = [
            r.poleBonus !== false && 'pole',
            r.fastestLapBonus !== false && `VR (top ${App.config.FASTEST_LAP_TOP_N})`,
            r.finishBonus && 'terminar',
            r.comebackBonus && 'mejor remontada',
            r.cleanBonus && 'carrera limpia'
        ].filter(Boolean);
        if (!list.length) return '';
        const txt = list.length > 1 ? `${list.slice(0, -1).join(', ')} y ${list[list.length - 1]}` : list[0];
        return ` • +${App.config.BONUS_POINT_VALUE} por ${txt}`;
    }

    function legend(state) {
        const bonusTxt = bonusSummary(state.rules || {});
        return `
        <div class="bg-f1-bg/60 px-4 py-3 border-t border-f1-border flex flex-wrap items-center justify-between gap-2 text-[12px] text-gray-400">
            <div class="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                <span class="flex items-center gap-1.5"><span class="move move-up">▲</span> Cambio vs. fecha anterior</span>
                <span class="flex items-center gap-1.5"><span class="chip chip-cyan">+/-</span> Ajuste o sanción</span>
                <span class="flex items-center gap-1.5">Tocá un piloto para ver su ficha${App.me.id ? '' : ' (y marcá "Soy yo" para resaltarte)'}</span>
            </div>
            <div class="font-mono text-gray-500">Puntos: ${state.pointsSystem.join('-')}${bonusTxt}</div>
        </div>`;
    }

    // ------------------------------------------------------------------
    // Tabla de constructores
    // ------------------------------------------------------------------
    function constructorsTable(constructors) {
        if (!constructors.length) return C.emptyState('Sin escuderías', 'Todavía no hay pilotos inscriptos.', 'flag');
        const max = Math.max(constructors[0].points, 1);
        return `
        <div class="card overflow-hidden">
            <div class="divide-y divide-f1-border/60">
                ${constructors.map(t => `
                <div class="flex items-center gap-3 px-3 sm:px-5 py-3.5">
                    ${C.positionBadge(t.position, 'md', !App.store.state.races.length)}
                    ${C.teamStripe(t.color, 'w-1 h-10')}
                    <div class="flex-1 min-w-0">
                        <div class="flex items-center justify-between gap-2">
                            <span class="font-racing text-base sm:text-lg font-bold uppercase text-white truncate">${escapeHTML(t.name)}</span>
                            <span class="font-racing text-xl font-bold text-white shrink-0 tabular-nums">${t.points}<span class="text-xs text-gray-400 font-bold ml-1">PTS</span></span>
                        </div>
                        <div class="h-1.5 rounded-full bg-f1-bg mt-1.5 overflow-hidden">
                            <div class="h-full rounded-full" style="width:${Math.max(2, (t.points / max) * 100)}%;background:${safeColor(t.color)}"></div>
                        </div>
                        <div class="flex items-center justify-between text-[12px] text-gray-400 mt-1">
                            <span class="truncate">${t.drivers.map(escapeHTML).join(' • ')}</span>
                            <span class="shrink-0 ml-2">${plural(t.wins, 'victoria')} • ${plural(t.podiums, 'podio')}</span>
                        </div>
                    </div>
                </div>`).join('')}
            </div>
        </div>`;
    }

    /** Textos del banner: liga, temporada y la próxima fecha (o la última). */
    function renderHero(state) {
        const [champ, season] = String(state.title || '').split(/\s+-\s+/);
        const cal = App.views.calendar ? App.views.calendar.rounds(state) : [];
        const next = cal.find(c => c.next);
        const last = state.races[state.races.length - 1];
        const line = next ? `Próxima: Fecha ${next.round} · ${next.circuit.replace(/^GP de\s+/i, '')}${next.date ? '' : ''}`
            : last ? `Última: Fecha ${last.round} · ${last.circuit.replace(/^GP de\s+/i, '')}` : '';
        const esc = App.utils.escapeHTML;
        App.ui.setHTML('season-hero-text', `
            <div class="season-hero-kicker">${esc(champ || '')}</div>
            <div class="season-hero-title">${esc(season || state.title || '')}</div>
            ${line ? `<div class="season-hero-line"><span class="season-hero-dot"></span>${esc(line)}</div>` : ''}`);
    }

    function render(state, derived) {
        if (App.views.calendar) App.ui.setHTML('season-calendar-strip', App.views.calendar.strip(state));
        renderHero(state);
        const last = state.races[state.races.length - 1];
        const calc = App.views.calculator && App.views.calculator.available(state);
        App.ui.setHTML('share-last', last
            ? `<div class="action-row">
                <button type="button" data-action="share-standings" class="action-tile">${App.ui.icon('table', 'w-5 h-5')}<span>Compartir tabla</span></button>
                <button type="button" data-action="share-round" data-round="${last.round}" class="action-tile">${App.ui.icon('upload', 'w-5 h-5')}<span>Última fecha</span></button>
                ${calc ? `<button type="button" data-action="calc-open" class="action-tile" aria-label="Calculadora de posiciones">${App.ui.icon('calc', 'w-5 h-5')}<span>Calculadora</span></button>` : ''}
               </div>`
            : '');
        renderKPIs(state, derived.standings);
        renderChampion(state, derived.standings);
        renderPodium(state, derived.standings);
        document.querySelectorAll('[data-action="standings-mode"]').forEach(btn => {
            btn.classList.toggle('seg-active', btn.dataset.mode === tableMode);
            btn.setAttribute('aria-pressed', btn.dataset.mode === tableMode);
        });
        App.ui.setHTML('standings-content', (tableMode === 'drivers'
            ? driversTable(state, derived.standings)
            : constructorsTable(derived.constructors)) + sponsorHTML());
    }

    function sponsorHTML() {
        const s = App.config.SPONSOR;
        if (!s || !s.url) return '';
        return `
        <a href="${escapeHTML(s.url)}" target="_blank" rel="noopener sponsored" class="sponsor-card">
            <img src="${escapeHTML(s.logo)}" alt="" width="44" height="44" loading="lazy" class="sponsor-logo">
            <span class="min-w-0 flex-1">
                <span class="sponsor-kicker">Sponsor del campeonato</span>
                <span class="sponsor-name">${escapeHTML(s.name)}</span>
                <span class="sponsor-tag">${escapeHTML(s.tagline)}</span>
            </span>
            <span class="sponsor-cta">${escapeHTML(s.cta || 'Ver')}</span>
        </a>`;
    }

    App.ui.on('standings-mode', el => {
        tableMode = el.dataset.mode;
        App.app.render();
    });

    // Enter sobre una fila de la tabla abre la ficha (accesibilidad con teclado)
    document.addEventListener('keydown', e => {
        if (e.key === 'Enter' && e.target.matches && e.target.matches('tr[data-action="open-driver"]')) e.target.click();
    });

    App.views = App.views || {};
    App.views.standings = { render };
})(window.App = window.App || {});
