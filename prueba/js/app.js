/**
 * Punto de entrada: inicializa el store, conecta las vistas y maneja las pestañas.
 * Flujo: acción -> App.store (valida, guarda) -> notifica -> App.app.render() -> vistas.
 */
(function (App) {
    'use strict';

    const cfg = App.config;
    let currentTab = 'standings';
    let derivedCache = null;

    /** Datos calculados una sola vez por render y compartidos por todas las vistas. */
    function derived() {
        if (!derivedCache) {
            const standings = App.scoring.calculateStandings(App.store.state);
            derivedCache = { standings, constructors: App.scoring.calculateConstructors(standings) };
        }
        return derivedCache;
    }

    function renderHeader(state) {
        // "CAMPEONATO X - TEMPORADA 2026": el nombre va grande y la temporada en la línea de arriba
        const [champName, seasonName] = String(state.title || '').split(/\s+-\s+/);
        App.ui.setText('championship-title', champName || state.title);
        const finished = App.scoring.seasonFinished(state);
        const badge = document.getElementById('live-badge');
        if (badge) badge.classList.toggle('is-final', finished || !!state.testSeason);
        if (badge) badge.classList.toggle('is-quiet', !finished && !state.testSeason);
        App.ui.setText('live-badge-text', state.demo ? 'DEMO' : state.testSeason ? 'PRUEBA' : finished ? 'FINAL' : state.races.length ? 'EN CURSO' : 'POR ARRANCAR');
        App.ui.setText('season-subtitle-short', String(seasonName || '').replace(/^temporada\s+(?=\D)/i, ''));
        document.title = `${state.testSeason && !state.demo ? 'PRUEBA • ' : ''}${state.title} • Clasificación en vivo`;
        const store = App.store;
        const label = {
            local: 'Datos guardados en este navegador',
            official: `${store.isPipeline ? 'Resultados oficiales de Assetto Corsa' : 'Resultados oficiales'} • Actualizado ${App.utils.formatDateTime(store.officialMeta && store.officialMeta.generatedAt)}`,
            'official-draft': store.hasUnsavedDrivers === false && store.isPipeline ? 'Cambios guardados en GitHub, publicando…' : 'Borrador local sin publicar'
        }[store.mode];
        App.ui.setText('data-source-label', label);
        const dot = document.getElementById('data-source-dot');
        if (dot) dot.className = `w-2 h-2 rounded-full ${store.mode === 'official' ? 'bg-emerald-500' : store.mode === 'official-draft' ? 'bg-amber-400' : 'bg-sky-400'}`;
        App.ui.setText('season-subtitle', [seasonName, App.utils.plural(state.races.length, 'carrera'), App.utils.plural(state.drivers.filter(d => d.active).length, 'piloto')].filter(Boolean).join(' • '));
    }

    function render() {
        derivedCache = null;
        const state = App.store.state;
        const d = derived();
        const isAdmin = App.admin.isAdmin;

        renderHeader(state);
        if (App.unsaved) App.unsaved.update();
        App.views.standings.render(state, d);
        App.views.history.render(state, d, isAdmin);
        App.views.seasons.render(state, d, isAdmin);
        App.views.stats.render(state, d);
        App.views.garage.renderGrid(state, d);
        if (App.views.rules) App.views.rules.render(state);
        App.admin.render(state);
        if (currentTab === 'chart') App.views.chart.render(state, d);
    }

    // ------------------------------------------------------------------
    // Pestañas con hash en la URL (#clasificacion, #carreras, ...) para compartir links
    // ------------------------------------------------------------------
    function goToTab(tabId, { updateHash = true, push = false } = {}) {
        const tab = cfg.TABS.find(t => t.id === tabId) || cfg.TABS[0];
        currentTab = tab.id;
        document.body.dataset.tab = tab.id;      // el banner, los números y el calendario van solo en Clasificación

        cfg.TABS.forEach(t => {
            const view = document.getElementById(`view-${t.id}`);
            const btn = document.getElementById(`tab-btn-${t.id}`);
            const active = t.id === tab.id;
            if (view) view.classList.toggle('hidden', !active);
            if (btn) {
                btn.classList.toggle('tab-active', active);
                btn.setAttribute('aria-selected', active);
            }
        });

        if (tab.id === 'chart') App.views.chart.render(App.store.state, derived());
        else App.views.chart.destroy();

        if (updateHash && location.hash !== `#${tab.hash}`) {
            // Al tocar una pestaña queda en el historial, así "atrás" vuelve a la anterior
            if (push) history.pushState(null, '', `#${tab.hash}`);
            else history.replaceState(null, '', `#${tab.hash}`);
        }
        if (App.nav) App.nav.update();
    }

    function tabFromHash() {
        const hash = location.hash.replace('#', '');
        const tab = cfg.TABS.find(t => t.hash === hash);
        return tab ? tab.id : 'standings';
    }

    App.ui.on('tab', el => {
        if (el.dataset.tab !== currentTab) {
            goToTab(el.dataset.tab, { push: true });
            window.scrollTo({ top: 0, behavior: 'instant' });
            el.scrollIntoView({ block: 'nearest', inline: 'center' });
            if (App.nav) App.nav.pushed();
        }
    });

    // Acciones de carreras desde el historial
    App.ui.on('race-delete', async el => {
        const race = App.store.state.races.find(r => r.id === el.dataset.id);
        if (!race) return;
        const ok = await App.ui.confirm({
            title: 'Eliminar carrera',
            message: `¿Borrar "${race.circuit}" (R${race.round})? La tabla se recalcula sola.`,
            confirmText: 'Eliminar'
        });
        if (ok) App.ui.report(App.store.deleteRace(race.id), 'Carrera eliminada y tabla recalculada.', 'info');
    });
    App.ui.on('race-move', el => App.ui.report(App.store.moveRace(el.dataset.id, Number(el.dataset.delta))));

    /** Si algo falla, se muestra en pantalla (en el celular no hay consola). */
    function showErrorsOnScreen() {
        const report = msg => { try { App.ui.toast(`Error: ${msg}`, 'error'); } catch (e) { /* nada */ } };
        window.addEventListener('error', e => report(e.message || 'desconocido'));
        window.addEventListener('unhandledrejection', e => report((e.reason && e.reason.message) || String(e.reason)));
    }

    function boot() {
        showErrorsOnScreen();
        App.store.init();
        App.admin.restoreSession();
        App.ui.bindDelegation();
        App.store.subscribe(render);
        window.addEventListener('hashchange', () => {
            if (App.nav) App.nav.popped();
            goToTab(tabFromHash(), { updateHash: false });
        });
        App.ui.setText('app-version', `v${cfg.APP_VERSION}`);
        if (App.fx) App.fx.start();
        render();
        goToTab(tabFromHash(), { updateHash: false });
        document.documentElement.classList.add('app-ready');
        if (App.fx) App.fx.afterRender();
        if (App.updates) App.updates.start();
        if (App.nav) App.nav.start();
        if (App.steward) App.steward.start();
    }

    App.app = { render, derived, goToTab, get currentTab() { return currentTab; } };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})(window.App = window.App || {});
