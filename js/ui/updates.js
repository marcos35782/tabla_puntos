/**
 * Aviso de resultados nuevos.
 * Mientras la página está abierta, cada tanto se fija si se publicó una versión nueva de
 * data/tournament.json (y también al volver a la pestaña). Si hay, muestra un aviso con
 * el botón "Actualizar".
 */
(function (App) {
    'use strict';

    const { escapeHTML } = App.utils;
    const EVERY = 3 * 60 * 1000;   // cada 3 minutos con la pestaña visible
    const MIN_GAP = 30 * 1000;     // al volver a la pestaña, como mucho cada 30 s

    let lastCheck = 0;
    let timer = null;
    let shown = null;              // generatedAt del aviso visible (o descartado)

    const enabled = () => /^https?:$/.test(location.protocol) && !!(App.store.officialMeta && App.store.officialMeta.generatedAt);

    function describe(data) {
        const current = App.store.state.races || [];
        const fresh = Array.isArray(data.races) ? data.races : [];
        if (fresh.length > current.length) {
            const added = fresh.slice(current.length);
            const last = added[added.length - 1];
            return added.length === 1 ? `Nueva carrera: ${last.circuit || 'resultados nuevos'}` : `${added.length} carreras nuevas`;
        }
        return 'Se actualizaron los datos del campeonato';
    }

    function show(data) {
        if (shown === data.generatedAt) return;
        shown = data.generatedAt;
        hide();
        const el = document.createElement('div');
        el.id = 'update-notice';
        el.className = 'update-notice';
        el.setAttribute('role', 'status');
        el.innerHTML = `
            <span class="live-dot" aria-hidden="true"></span>
            <span class="min-w-0"><strong>Hay resultados nuevos</strong><small>${escapeHTML(describe(data))}</small></span>
            <button type="button" data-action="update-reload" class="btn btn-primary btn-sm">Actualizar</button>
            <button type="button" data-action="update-dismiss" class="update-close" aria-label="Cerrar"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="2.5" d="M6 6l12 12M18 6L6 18"/></svg></button>`;
        document.body.appendChild(el);
        requestAnimationFrame(() => el.classList.add('is-in'));
        if (App.nav) App.nav.update();
    }

    function hide() {
        const el = document.getElementById('update-notice');
        if (el) el.remove();
        if (App.nav) App.nav.update();
    }

    async function check(force) {
        if (!enabled() || document.hidden) return;
        if (!force && Date.now() - lastCheck < MIN_GAP) return;
        lastCheck = Date.now();
        try {
            const res = await fetch(`data/tournament.json?t=${Date.now()}`, { cache: 'no-store' });
            if (!res.ok) return;
            const data = await res.json();
            const current = App.store.officialMeta && App.store.officialMeta.generatedAt;
            if (data && data.generatedAt && current && data.generatedAt > current) show(data);
        } catch (e) { /* sin conexión: se reintenta en el próximo ciclo */ }
    }

    App.ui.on('update-reload', async btn => {
        btn.disabled = true;
        btn.textContent = 'Cargando…';
        // GitHub Pages guarda tournament.js en caché unos minutos: se baja de nuevo antes de recargar
        try { await fetch('data/tournament.js', { cache: 'reload' }); } catch (e) { /* ignorar */ }
        location.reload();
    });
    App.ui.on('update-dismiss', hide);

    function start() {
        if (!enabled() || timer) return;
        timer = setInterval(() => check(true), EVERY);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) check(false); });
        window.addEventListener('focus', () => check(false));
        window.addEventListener('online', () => check(true));
    }

    App.updates = { start, check };
})(window.App = window.App || {});
