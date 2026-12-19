/**
 * Gráfico de evolución (Chart.js): puntos acumulados o posición en el campeonato.
 */
(function (App) {
    'use strict';

    const { shortCircuit, safeColor, hexToRgba } = App.utils;
    let instance = null;
    let mode = 'points'; // 'points' | 'position'
    let topOnly = false;

    function destroy() {
        if (instance) {
            instance.destroy();
            instance = null;
        }
    }

    function render(state, derived) {
        document.querySelectorAll('[data-action="chart-mode"]').forEach(b => b.classList.toggle('seg-active', b.dataset.mode === mode));
        const topBtn = document.getElementById('chart-top-toggle');
        if (topBtn) topBtn.classList.toggle('seg-active', topOnly);

        const wrap = document.getElementById('chart-wrap');
        const empty = document.getElementById('chart-empty');
        const hasData = state.races.length > 0 && derived.standings.length > 0;

        if (typeof window.Chart === 'undefined' || !hasData) {
            destroy();
            wrap.classList.add('hidden');
            empty.classList.remove('hidden');
            empty.innerHTML = typeof window.Chart === 'undefined'
                ? 'No se pudo cargar la librería de gráficos. Revisá la conexión a internet y recargá la página.'
                : 'El gráfico aparece después de la primera carrera.';
            return;
        }
        wrap.classList.remove('hidden');
        empty.classList.add('hidden');

        const drivers = topOnly ? derived.standings.slice(0, 5) : derived.standings;
        const isPosition = mode === 'position';
        const labels = isPosition
            ? state.races.map(r => `R${r.round}${r.heat ? `.${r.heat}` : ''} ${shortCircuit(r.circuit)}`)
            : ['Inicio', ...state.races.map(r => `R${r.round}${r.heat ? `.${r.heat}` : ''} ${shortCircuit(r.circuit)}`)];

        const datasets = drivers.map(d => {
            const color = safeColor(d.color);
            return {
                label: d.name,
                data: isPosition ? d.historyPositions : [d.adjustmentPoints, ...d.historyPoints],
                borderColor: color,
                backgroundColor: hexToRgba(color, 0.9),
                pointBackgroundColor: '#0d0f14',
                pointBorderColor: color,
                pointBorderWidth: 2,
                borderWidth: d.position <= 3 ? 3.5 : 2.5,
                pointRadius: 3.5,
                pointHoverRadius: 7,
                tension: isPosition ? 0 : 0.3,
                stepped: false,
                fill: false
            };
        });

        destroy();
        const ctx = document.getElementById('points-chart').getContext('2d');
        const maxPos = derived.standings.length;

        instance = new window.Chart(ctx, {
            type: 'line',
            data: { labels, datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? false : { duration: 500 },
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: '#d1d5db', usePointStyle: true, pointStyle: 'circle', padding: 14, boxWidth: 8, font: { family: 'Inter', size: 12, weight: '600' } }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(22,26,35,0.96)',
                        titleColor: '#fff',
                        bodyColor: '#e5e7eb',
                        borderColor: '#262c3a',
                        borderWidth: 1,
                        padding: 12,
                        titleFont: { family: '"Titillium Web"', size: 14, weight: '700' },
                        itemSort: (a, b) => isPosition ? a.raw - b.raw : b.raw - a.raw,
                        callbacks: {
                            label: c => isPosition ? ` ${c.raw}º  ${c.dataset.label}` : ` ${c.raw} pts  ${c.dataset.label}`
                        }
                    }
                },
                scales: {
                    x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#9ca3af', font: { size: 11 }, maxRotation: 45 } },
                    y: isPosition
                        ? { reverse: true, min: 1, max: maxPos, ticks: { stepSize: 1, color: '#9ca3af', callback: v => v + 'º' }, grid: { color: 'rgba(255,255,255,0.05)' } }
                        : { beginAtZero: true, ticks: { color: '#9ca3af' }, grid: { color: 'rgba(255,255,255,0.05)' } }
                }
            }
        });
    }

    App.ui.on('chart-mode', el => { mode = el.dataset.mode; App.app.render(); });
    App.ui.on('chart-top', () => { topOnly = !topOnly; App.app.render(); });

    App.views = App.views || {};
    App.views.chart = { render, destroy };
})(window.App = window.App || {});
