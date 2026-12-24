/**
 * Pestaña "Estadísticas": récords de pista, remontadas y cara a cara.
 */
(function (App) {
    'use strict';

    const { escapeHTML, formatLapTime, formatDate, safeColor, hexToRgba, signed } = App.utils;
    const C = App.components;
    let h2h = { a: null, b: null };
    let manualRemaining = null; // si no hay "fechas totales" configuradas, lo elige el usuario

    const noData = text => `<div class="card-inset p-6 text-center text-sm text-gray-400">${text}</div>`;

    function driverChip(d) {
        if (!d) return '<span class="text-gray-500">—</span>';
        return `<span class="inline-flex items-center gap-1.5 min-w-0">${C.teamStripe(d.color, 'w-1 h-4')}<span class="font-semibold text-white truncate">${escapeHTML(d.name)}</span>${App.me.is(d.id) ? App.me.tag() : ''}</span>`;
    }

    // ------------------------------------------------------------------
    // ¿Quién puede ser campeón?
    // ------------------------------------------------------------------
    function remainingRounds(state) {
        if (Number(state.totalRounds) > 0) return Math.max(0, state.totalRounds - new Set(state.races.map(r => r.round)).size);
        if (manualRemaining !== null) return manualRemaining;
        return Math.max(1, (state.pendingRounds || []).length);
    }

    const STATUS = {
        champion: { chip: 'chip-amber', label: '🏆 Campeón' },
        leader: { chip: 'chip-amber', label: 'Líder' },
        tied: { chip: 'chip-amber', label: 'Empate' },
        own: { chip: 'chip-green', label: 'Depende de él' },
        needs: { chip: 'chip-sky', label: 'Necesita ayuda' },
        'tie-only': { chip: 'chip-gray', label: 'Solo empata' },
        out: { chip: 'chip-gray', label: 'Sin chances' }
    };

    function championPhrase(d, sc, leaderName) {
        const R = sc.remaining;
        const fechas = R === 1 ? 'la última fecha' : `las ${R} fechas que quedan`;
        switch (d.status) {
            case 'champion': return R === 0 ? 'Campeón de la temporada.' : '¡Campeón matemático! Nadie lo puede alcanzar.';
            case 'tied': return 'Terminó empatado en puntos: define el desempate (victorias, segundos puestos…).';
            case 'leader': {
                const c = d.clinchNext;
                if (!c) return 'Lidera el campeonato.';
                const when = R === 1 ? 'Es campeón' : 'Se consagra en la próxima fecha';
                if (!c.possible) return `Todavía no puede consagrarse en la próxima fecha: necesitaría sacarle ${c.need} puntos a ${escapeHTML(c.name)}.`;
                if (c.need > 0) return `${when} si le saca al menos ${c.need} ${c.need === 1 ? 'punto' : 'puntos'} a ${escapeHTML(c.name)}.`;
                return `${when} si ${escapeHTML(c.name)} no le descuenta más de ${Math.abs(c.need)} puntos.`;
            }
            case 'own': return `Si gana ${fechas} con pole y vuelta rápida, es campeón pase lo que pase.`;
            case 'needs': return `Aun ganando ${fechas} con pole y VR (+${R * sc.maxPerRace}), ${escapeHTML(leaderName)} no puede sumar más de ${d.leaderMax} ${d.leaderMax === 1 ? 'punto' : 'puntos'}.`;
            case 'tie-only': return `Como mucho puede empatar a ${escapeHTML(leaderName)} en puntos.`;
            default: return R === 0 ? '' : `Aunque gane todo (${d.maxPossible} pts) no alcanza a ${escapeHTML(leaderName)}.`;
        }
    }

    /** "llegar 5º o mejor, o 6º con pole o vuelta rápida" */
    function optionsText(o) {
        const parts = [];
        if (o.noBonus) parts.push(o.noBonus === 1 ? 'ganar' : `llegar ${o.noBonus}º o mejor`);
        if (o.oneBonus && (!o.noBonus || o.oneBonus > o.noBonus)) parts.push(`${o.oneBonus === 1 ? 'ganar' : `llegar ${o.oneBonus}º`} con pole o vuelta rápida`);
        if (o.twoBonus && o.twoBonus > (o.oneBonus || 0) && o.twoBonus > (o.noBonus || 0)) parts.push(`${o.twoBonus === 1 ? 'ganar' : `llegar ${o.twoBonus}º`} con pole y vuelta rápida`);
        if (o.poleAlone) parts.push('hacer la pole (suma aunque abandone)');
        return parts.join(', o ');
    }

    /** Primer puesto (desde el 2º) que da como mucho y puntos sin bonus. */
    function positionForMax(y, pointsSystem) {
        for (let k = 2; k <= pointsSystem.length + 1; k++) if ((pointsSystem[k - 1] || 0) <= y) return k;
        return null;
    }

    function goalLines(g, R, state, isLeader) {
        if (!g || R === 0) return '';
        const lines = [];
        const fecha = R === 1 ? 'en la última fecha' : 'ya en la próxima fecha';
        if (g.secured && !isLeader) {
            lines.push(`🔒 Tiene asegurado el <strong>${g.position}º puesto</strong>.`);
        } else if (!isLeader) {
            lines.push(`Puede terminar entre el <strong>${g.bestPos}º</strong> y el <strong>${g.worstPos}º</strong>.`);
            if (g.keep && g.keep.possible) {
                lines.push(`🎯 Para asegurar el ${g.position}º ${fecha} necesita <strong>${g.keep.points} ${g.keep.points === 1 ? 'punto' : 'puntos'}</strong>: ${optionsText(g.keep)}.`);
            } else if (g.keep) {
                lines.push(`🎯 Todavía no puede asegurar el ${g.position}º ${fecha}: le saca ${g.keep.mainThreat.gap} a ${escapeHTML(g.keep.mainThreat.name)}.`);
            }
        }
        if (g.climb && g.climb.possible && !isLeader) {
            const c = g.climb;
            let txt = `⬆ Para pasar a ${escapeHTML(c.name)} (${c.position}º) necesita sacarle <strong>${c.gain}</strong> ${c.gain === 1 ? 'punto' : 'puntos'}${R > 1 ? ` en ${R} fechas` : ''}`;
            if (R === 1 && c.rivalMax !== null && c.rivalMax < (state.pointsSystem[1] || 0)) {
                const k = positionForMax(c.rivalMax, state.pointsSystem);
                txt += `: por ejemplo, ganar con pole y vuelta rápida y que ${escapeHTML(c.name)} sume ${c.rivalMax} o menos${k ? ` (llegar ${k}º o más atrás)` : ''}`;
            }
            lines.push(txt + '.');
        }
        return lines.length ? `<div class="mt-1.5 space-y-0.5 text-xs text-gray-400">${lines.map(l => `<p>${l}</p>`).join('')}</div>` : '';
    }

    function championHTML(state) {
        if (!state.races.length) return noData('Los escenarios aparecen después de la primera fecha.');
        const R = remainingRounds(state);
        const sc = App.stats.championScenarios(state, R);
        const byId = Object.fromEntries(state.drivers.map(d => [d.id, d]));
        const leaderName = sc.drivers[0] ? sc.drivers[0].name : '';
        const configured = Number(state.totalRounds) > 0;
        const visible = sc.drivers.filter(d => d.status !== 'out' || sc.drivers.length <= 8);
        const goals = Object.fromEntries(App.stats.positionGoals(state, R).map(g => [g.id, g]));
        const titleDecided = sc.drivers[0] && sc.drivers[0].status === 'champion';

        return `
        <div class="space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-3">
                ${configured
                    ? `<p class="text-xs text-gray-400">Campeonato de <strong class="text-white">${state.totalRounds} fechas</strong> • ${R === 0 ? 'terminado' : `quedan <strong class="text-white">${R}</strong>`}${(state.pendingRounds || []).length ? ' (incluye las pendientes)' : ''}</p>`
                    : `<label class="flex items-center gap-2 text-xs text-gray-300">Fechas que faltan
                        <input type="number" min="0" max="30" value="${R}" data-input="champ-remaining" class="input input-sm w-20 text-center font-mono"></label>`}
                ${R === 0 ? '' : `<span class="text-[11px] text-gray-500">Máximo por fecha: ${sc.maxPerRace} pts • quien gana le descuenta hasta ${sc.maxGain} al 2º</span>`}
            </div>
            <div id="champ-list" class="space-y-1.5">
                ${visible.map(d => `
                <div class="flex items-start gap-3 py-2.5 px-3 rounded-xl ${d.status === 'champion' || d.status === 'leader' ? 'race-row-win' : 'bg-f1-bg/60'} ${App.me.is(d.id) ? 'row-me' : ''}">
                    ${C.positionBadge(d.position, 'sm')}
                    <div class="flex-1 min-w-0">
                        <div class="flex flex-wrap items-center gap-2">
                            ${driverChip(byId[d.id])}
                            <span class="font-mono text-xs text-gray-400">${d.points} pts${d.gap ? ` (-${d.gap})` : ''}</span>
                            ${(() => {
                                // Con el título definido, el chip muestra la pelea por su puesto
                                const g = goals[d.id];
                                if (titleDecided && d.status === 'out' && g) {
                                    const label = g.secured ? `${g.position}º asegurado` : `Pelea ${g.bestPos}º-${g.worstPos}º`;
                                    return `<span class="chip ${g.secured ? 'chip-green' : 'chip-sky'}" style="font-family:Inter,sans-serif">${label}</span>`;
                                }
                                return `<span class="chip ${STATUS[d.status].chip}" style="font-family:Inter,sans-serif">${STATUS[d.status].label}</span>`;
                            })()}
                        </div>
                        ${titleDecided && d.status === 'out' ? '' : `<p class="text-xs text-gray-300 mt-1">${championPhrase(d, sc, leaderName)}</p>`}
                        ${goalLines(goals[d.id], R, state, d.position === 1)}
                    </div>
                </div>`).join('')}
            </div>
            ${titleDecided ? `<div class="banner banner-gold flex flex-wrap items-center justify-between gap-2"><span>🏆 <strong>${escapeHTML(leaderName)}</strong> ya es campeón.</span><button type="button" data-action="champ-img-current" class="btn btn-gold btn-sm">Imágenes del campeón</button></div>` : ''}
            ${configured ? '' : '<p class="text-[11px] text-gray-500">Tip: cargá la cantidad total de fechas en Admin → Torneo y esto se calcula solo.</p>'}
            <p class="text-[11px] text-gray-500">Si dos pilotos terminan empatados en puntos, define el desempate: victorias, después segundos puestos, y así.</p>
        </div>`;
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
                <div class="text-[11px] font-bold uppercase tracking-wider text-gray-500">${label}</div>
                <div class="font-mono text-lg font-bold ${cls}">${formatLapTime(rec.time)}</div>
                <div class="text-xs text-gray-300 truncate">${escapeHTML(rec.name)}</div>
                <div class="text-[11px] text-gray-500 truncate">${formatDate(rec.date)}${rec.current ? '' : ` • ${escapeHTML(rec.seasonLabel || rec.season)}`}</div>
            </div>` : `<div><div class="text-[11px] font-bold uppercase tracking-wider text-gray-500">${label}</div><div class="text-gray-600">—</div></div>`;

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
        // Con "Soy yo" elegido, el cara a cara arranca con vos contra el rival más cercano
        const me = App.me.id;
        if (!h2h.a && !h2h.b && me && ids.includes(me) && ids.length > 1) {
            const i = ids.indexOf(me);
            h2h.a = me;
            h2h.b = ids[i === 0 ? 1 : i - 1];
        }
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
                        <span class="text-center text-gray-400 truncate">R${d.round} ${escapeHTML(App.utils.shortCircuit(d.circuit))}${d.a.grid && d.b.grid ? `<span class="block text-[11px] text-gray-600">largaron ${d.a.grid}º y ${d.b.grid}º</span>` : ''}</span>
                        <span class="text-right font-racing text-sm ${mark(d.raceWinner, 'b')}">${pos(d.b)}</span>
                    </div>`).join('')}
                </div>
            </div>` : noData('Estos dos pilotos todavía no corrieron juntos esta temporada.')}
        </div>`;
    }

    function awardsHTML(state) {
        const awards = App.stats.seasonAwards(state);
        if (!awards.length) return noData('Los premios aparecen cuando hay carreras con datos de Assetto Corsa.');
        const byId = Object.fromEntries(state.drivers.map(d => [d.id, d]));
        return `<div class="grid grid-cols-2 xl:grid-cols-4 gap-2 sm:gap-3">${awards.map(a => `
            <div class="card-inset p-3 award-card">
                <span class="award-medal">${a.emoji}</span>
                <div class="min-w-0">
                    <div class="text-[11px] font-bold uppercase tracking-wider text-gray-500">${escapeHTML(a.title)}${a.winners.length > 1 ? ' · compartido' : ''}</div>
                    <div class="flex flex-wrap gap-x-2">${a.winners.map(w => driverChip(byId[w.id])).join('')}</div>
                    <div class="text-[11px] text-gray-400">${escapeHTML(a.winners[0].text)}</div>
                </div>
            </div>`).join('')}</div>`;
    }

    function render(state, derived) {
        const box = document.getElementById('stats-awards-card');
        if (box) box.classList.toggle('hidden', !App.scoring.seasonFinished(state));
        // Lo que depende de carreras de esta temporada no se muestra vacío
        const none = !state.races.length;
        document.getElementById('view-stats')?.classList.toggle('no-races', none);
        App.ui.setHTML('stats-awards', awardsHTML(state));
        App.ui.setHTML('stats-champion', championHTML(state));
        App.ui.setHTML('stats-records', recordsHTML(state));
        App.ui.setHTML('stats-comebacks', comebacksHTML(state));
        if (App.views.overtakes) App.ui.setHTML('stats-overtakes', App.views.overtakes.rankingHTML(state));
        App.ui.setHTML('stats-h2h', h2hHTML(state, derived));
    }

    App.ui.onInput('champ-remaining', el => {
        const n = parseInt(el.value, 10);
        if (Number.isNaN(n) || n < 0) return;
        manualRemaining = Math.min(30, n);
        // Se redibuja la tarjeta y se devuelve el foco a la casilla
        App.ui.setHTML('stats-champion', championHTML(App.store.state));
        const input = document.querySelector('[data-input="champ-remaining"]');
        if (input) input.focus();
    });

    App.ui.onChange('h2h-pick', el => {
        h2h[el.name] = el.value;
        // Si eligen el mismo piloto de los dos lados, se intercambian
        const other = el.name === 'a' ? 'b' : 'a';
        if (h2h[other] === el.value) h2h[other] = null;
        App.ui.setHTML('stats-h2h', h2hHTML(App.store.state, App.app.derived()));
    });

    App.views = App.views || {};
    App.views.stats = {
        resetH2H() { h2h = { a: null, b: null }; }, render, gainBadge };
})(window.App = window.App || {});
