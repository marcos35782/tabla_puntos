/**
 * Modal "Ritmo de carrera": tiempos vuelta a vuelta y posiciones por vuelta.
 */
(function (App) {
    'use strict';

    const { escapeHTML, formatLapTime, safeColor, hexToRgba, formatDate } = App.utils;
    const C = App.components;
    let chart = null;
    let mode = 'times'; // 'times' | 'positions'
    let currentRaceId = null;

    const fmtGap = ms => (ms === null || ms === undefined ? '—' : `±${(ms / 1000).toFixed(2)} s`);

    function driversOf(state) {
        return Object.fromEntries(state.drivers.map(d => [d.id, d]));
    }

    function destroyChart() {
        if (chart) { chart.destroy(); chart = null; }
    }

    function drawChart(race, pace) {
        destroyChart();
        const canvas = document.getElementById('pace-chart');
        const note = document.getElementById('pace-chart-note');
        if (!canvas) return;
        if (typeof window.Chart === 'undefined') {
            canvas.parentElement.classList.add('hidden');
            if (note) note.textContent = 'El gráfico necesita internet para cargarse. La tabla de abajo tiene todos los datos.';
            return;
        }
        const byId = driversOf(App.store.state);
        const labels = Array.from({ length: pace.maxLaps }, (_, i) => `V${i + 1}`);
        const isPos = mode === 'positions';
        const bestOverall = Math.min(...pace.drivers.map(d => d.best));

        const datasets = pace.drivers.map(d => {
            const color = safeColor((byId[d.driverId] || {}).color);
            return {
                label: (byId[d.driverId] || {}).name || d.driverId,
                data: isPos ? pace.positions[d.driverId] : d.laps.map(t => t / 1000),
                borderColor: color,
                backgroundColor: hexToRgba(color, 0.9),
                pointBackgroundColor: '#0d0f14',
                pointBorderColor: color,
                pointBorderWidth: 2,
                pointRadius: 3,
                pointHoverRadius: 6,
                borderWidth: 2.5,
                tension: isPos ? 0 : 0.25,
                spanGaps: false
            };
        });

        chart = new window.Chart(canvas.getContext('2d'), {
            type: 'line',
            data: { labels, datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    legend: { position: 'bottom', labels: { color: '#d1d5db', usePointStyle: true, boxWidth: 8, padding: 12, font: { family: 'Inter', size: 11, weight: '600' } } },
                    tooltip: {
                        backgroundColor: 'rgba(22,26,35,0.96)', borderColor: '#262c3a', borderWidth: 1, padding: 10,
                        itemSort: (a, b) => a.raw - b.raw,
                        callbacks: { label: c => isPos ? ` ${c.raw}º  ${c.dataset.label}` : ` ${formatLapTime(Math.round(c.raw * 1000))}  ${c.dataset.label}` }
                    }
                },
                scales: {
                    x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#9ca3af' } },
                    y: isPos
                        ? { reverse: true, min: 1, max: pace.drivers.length, ticks: { stepSize: 1, color: '#9ca3af', callback: v => `${v}º` }, grid: { color: 'rgba(255,255,255,0.05)' } }
                        : {
                            // Se recorta arriba para que un trompo no aplaste el resto del gráfico
                            min: Math.floor(bestOverall / 1000 - 1),
                            max: Math.ceil((bestOverall * 1.1) / 1000),
                            ticks: { color: '#9ca3af', callback: v => formatLapTime(v * 1000).replace(/\.\d+$/, '') },
                            grid: { color: 'rgba(255,255,255,0.05)' }
                        }
                }
            }
        });
        if (note) note.textContent = isPos
            ? 'Posición al cerrar cada vuelta, según el tiempo acumulado.'
            : 'Vueltas más lentas que el 110% de la mejor quedan fuera de escala (trompos, toques).';
    }

    function tableHTML(race, pace) {
        const byId = driversOf(App.store.state);
        const bestOverall = Math.min(...pace.drivers.map(d => d.best));
        return `
        <div class="overflow-x-auto custom-scrollbar border border-f1-border rounded-xl">
            <table class="w-full text-left border-collapse text-xs sm:text-sm">
                <thead><tr class="table-head">
                    <th class="py-2 px-3">Pos</th><th class="py-2 px-3">Piloto</th>
                    <th class="py-2 px-3 text-right">Mejor vuelta</th>
                    <th class="py-2 px-3 text-right" title="Promedio sin la largada ni vueltas con problemas">Ritmo</th>
                    <th class="py-2 px-3 text-right" title="Cuánto varían sus vueltas: menos es más constante">Constancia</th>
                    <th class="py-2 px-3 text-center hidden sm:table-cell">Vueltas</th>
                </tr></thead>
                <tbody>
                ${pace.drivers.map(d => {
                    const drv = byId[d.driverId] || { name: d.driverId, color: '#6b7280' };
                    const isBest = d.best === bestOverall;
                    const isConsistent = pace.mostConsistent && pace.mostConsistent.driverId === d.driverId;
                    const isPace = pace.fastestAvg && pace.fastestAvg.driverId === d.driverId;
                    return `
                    <tr class="border-b border-f1-border/50 last:border-0">
                        <td class="py-2 px-3 font-racing font-bold ${d.dnf ? 'text-red-400' : 'text-white'}">${d.dnf ? 'DNF' : (d.position || '—') + 'º'}</td>
                        <td class="py-2 px-3"><div class="flex items-center gap-2">${C.teamStripe(drv.color, 'w-1 h-4')}<span class="font-semibold text-white">${escapeHTML(drv.name)}</span></div></td>
                        <td class="py-2 px-3 text-right font-mono ${isBest ? 'text-purple-300 font-bold' : 'text-gray-200'}">${formatLapTime(d.best)} <span class="text-gray-500 text-[10px]">V${d.bestLapNumber}</span></td>
                        <td class="py-2 px-3 text-right font-mono ${isPace ? 'text-emerald-300 font-bold' : 'text-gray-300'}">${d.avg ? formatLapTime(Math.round(d.avg)) : '—'}</td>
                        <td class="py-2 px-3 text-right font-mono ${isConsistent ? 'text-sky-300 font-bold' : 'text-gray-400'}">${fmtGap(d.consistency)}</td>
                        <td class="py-2 px-3 text-center text-gray-400 hidden sm:table-cell">${d.laps.length}</td>
                    </tr>`;
                }).join('')}
                </tbody>
            </table>
        </div>`;
    }

    function highlights(pace) {
        const byId = driversOf(App.store.state);
        const name = id => escapeHTML((byId[id] || {}).name || id);
        const bestLapDriver = pace.drivers.reduce((a, b) => (b.best < a.best ? b : a));
        const items = [
            { label: 'Vuelta más rápida', cls: 'chip-purple', value: `${name(bestLapDriver.driverId)} • ${formatLapTime(bestLapDriver.best)}` },
            pace.fastestAvg && { label: 'Mejor ritmo', cls: 'chip-green', value: `${name(pace.fastestAvg.driverId)} • ${formatLapTime(Math.round(pace.fastestAvg.avg))}` },
            pace.mostConsistent && { label: 'Más constante', cls: 'chip-sky', value: `${name(pace.mostConsistent.driverId)} • ${fmtGap(pace.mostConsistent.consistency)}` }
        ].filter(Boolean);
        return `<div class="grid grid-cols-1 sm:grid-cols-3 gap-2">${items.map(i => `
            <div class="stat-box"><div class="text-[10px] font-bold uppercase tracking-wider text-gray-400">${i.label}</div>
            <div class="mt-1"><span class="chip-lg ${i.cls}">${i.value}</span></div></div>`).join('')}</div>`;
    }

    function open(raceId) {
        const race = App.store.state.races.find(r => r.id === raceId);
        if (!race || !race.lapTimes) return;
        currentRaceId = raceId;
        const pace = App.stats.racePace(race);
        if (!pace.drivers.length) return App.ui.toast('Esta carrera no tiene tiempos por vuelta.', 'info');

        App.ui.openModal({
            id: 'pace',
            title: `Ritmo • R${race.round} ${App.scoring.raceLabel(race)}`,
            size: 'xl',
            accent: 'bg-purple-500',
            onClose: () => { destroyChart(); currentRaceId = null; },
            body: `
            <div class="space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="text-xs text-gray-400">${formatDate(race.date)} • ${race.raceLaps || pace.maxLaps} vueltas${race.car ? ` • ${escapeHTML(App.stats.prettyCar(race.car))}` : ''}</span>
                    <div class="seg" role="group" aria-label="Tipo de gráfico">
                        <button type="button" data-action="pace-mode" data-mode="times" class="seg-btn ${mode === 'times' ? 'seg-active' : ''}">Tiempos</button>
                        <button type="button" data-action="pace-mode" data-mode="positions" class="seg-btn ${mode === 'positions' ? 'seg-active' : ''}">Posiciones</button>
                    </div>
                </div>
                ${highlights(pace)}
                <div class="relative w-full h-[300px] sm:h-[360px]"><canvas id="pace-chart"></canvas></div>
                <p id="pace-chart-note" class="text-[11px] text-gray-500"></p>
                ${tableHTML(race, pace)}
            </div>`
        });
        drawChart(race, pace);
    }

    App.ui.on('race-pace', el => open(el.dataset.id));
    App.ui.on('pace-mode', el => {
        mode = el.dataset.mode;
        document.querySelectorAll('[data-action="pace-mode"]').forEach(b => b.classList.toggle('seg-active', b.dataset.mode === mode));
        const race = App.store.state.races.find(r => r.id === currentRaceId);
        if (race) drawChart(race, App.stats.racePace(race));
    });

    App.views = App.views || {};
    App.views.pace = { open };
})(window.App = window.App || {});
