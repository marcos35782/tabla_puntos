/**
 * "Soy yo": cada visitante elige su piloto (se guarda solo en su navegador)
 * y la página lo resalta en la tabla, la parrilla y las estadísticas.
 */
(function (App) {
    'use strict';

    const KEY = App.config.ME_KEY;

    function read() {
        try { return localStorage.getItem(KEY) || null; } catch (e) { return null; }
    }

    let current = read();

    /** Id del piloto elegido, solo si sigue existiendo en el campeonato. */
    function id() {
        if (!current) return null;
        return (App.store.state.drivers || []).some(d => d.id === current) ? current : null;
    }

    function set(driverId) {
        current = driverId || null;
        try {
            if (current) localStorage.setItem(KEY, current);
            else localStorage.removeItem(KEY);
        } catch (e) { /* modo privado: queda solo por esta visita */ }
    }

    const is = driverId => !!driverId && driverId === id();
    const tag = (extra = '') => `<span class="me-tag ${extra}" title="Sos vos">VOS</span>`;

    // El cara a cara se vuelve a armar: vos contra tu rival más cercano
    const resetDuel = () => App.views.stats && App.views.stats.resetH2H && App.views.stats.resetH2H();

    App.ui.on('me-set', el => {
        set(el.dataset.id);
        resetDuel();
        const d = App.store.state.drivers.find(x => x.id === el.dataset.id);
        App.ui.toast(`Listo, ${d ? d.name : 'tu piloto'} queda resaltado en toda la página.`, 'success');
        App.app.render();
        App.views.driverModal.open(el.dataset.id);
    });

    App.ui.on('me-clear', el => {
        set(null);
        resetDuel();
        App.app.render();
        if (el.dataset.id) App.views.driverModal.open(el.dataset.id);
    });

    // ------------------------------------------------------------------
    // Los que ya corrían (los cargó el admin, no se registraron): la primera vez que entran,
    // un cartel les pregunta quién son, para resaltarlos en toda la página.
    // ------------------------------------------------------------------
    const ASK_KEY = `${KEY}:pregunta`;       // 'nunca' o la fecha (ms) de "ahora no"
    const ASK_AGAIN = 7 * 24 * 3600 * 1000;

    function veterans() {
        return (App.store.state.drivers || []).filter(d => d.active !== false && !d.selfRegistered && !d._pending);
    }

    function shouldAsk() {
        if (App.store.state.demo || id() || !veterans().length) return false;
        try {
            if (localStorage.getItem('registro:hecho')) return false;
            const a = localStorage.getItem(ASK_KEY);
            if (a === 'nunca') return false;
            if (a && Date.now() - Number(a) < ASK_AGAIN) return false;
        } catch (e) { return false; }
        return !document.querySelector('.modal-wrap, [data-modal]');
    }

    function ask() {
        const { escapeHTML } = App.utils;
        const C = App.components;
        const items = veterans().slice().sort((a, b) => a.name.localeCompare(b.name)).map(d => `
            <button type="button" data-action="me-pick" data-id="${escapeHTML(d.id)}" class="me-pick" style="--team:${App.utils.safeColor(d.color)}">
                ${C.carNumber(d, 'sm') || ''}
                <span class="min-w-0 text-left"><span class="block font-bold text-white truncate">${escapeHTML(d.name)}</span><span class="block text-[11px] text-gray-400 truncate">${escapeHTML(d.team || 'Privado')}</span></span>
            </button>`).join('');
        App.ui.openModal({
            id: 'me-ask',
            size: 'sm',
            accent: 'bg-f1-gold',
            title: '¿Sos uno de los pilotos?',
            onClose: () => { try { if (!id() && !localStorage.getItem(ASK_KEY)) localStorage.setItem(ASK_KEY, String(Date.now())); } catch (e) { /* nada */ } },
            body: `
            <div class="space-y-3">
                <p class="text-sm text-gray-300">Si corriste la <b class="text-white">Temporada 1</b>, ya estás anotado: no hace falta registrarte. Tocá tu nombre y te resaltamos en la tabla, la parrilla y las estadísticas.</p>
                <div class="grid grid-cols-2 gap-2">${items}</div>
                <div class="flex flex-col gap-2 pt-1">
                    <button type="button" data-action="me-ask-register" class="btn btn-gold w-full">🏁 No soy ninguno: registrarme</button>
                    <button type="button" data-action="me-ask-later" class="btn btn-ghost btn-sm w-full">Ahora no</button>
                </div>
                <p class="text-[11px] text-gray-500 text-center">Se guarda solo en este celular o compu. Lo podés cambiar desde tu ficha.</p>
            </div>`
        });
    }

    App.ui.on('me-pick', el => {
        set(el.dataset.id);
        resetDuel();
        App.ui.closeModal('me-ask');
        const d = App.store.state.drivers.find(x => x.id === el.dataset.id);
        App.ui.toast(`¡Hola ${d ? d.name : ''}! Te resaltamos en toda la página.`, 'success');
        App.app.render();
    });
    App.ui.on('me-ask-later', () => {
        try { localStorage.setItem(ASK_KEY, String(Date.now())); } catch (e) { /* nada */ }
        App.ui.closeModal('me-ask');
    });
    App.ui.on('me-ask-never', () => {
        try { localStorage.setItem(ASK_KEY, 'nunca'); } catch (e) { /* nada */ }
        App.ui.closeModal('me-ask');
    });
    App.ui.on('me-ask-register', () => {
        try { localStorage.setItem(ASK_KEY, String(Date.now())); } catch (e) { /* nada */ }
        App.ui.closeModal('me-ask');
        App.views.register.open();
    });

    if (typeof document !== 'undefined' && document.addEventListener && !navigator.webdriver) {
        document.addEventListener('DOMContentLoaded', () => setTimeout(() => { if (shouldAsk()) ask(); }, 1800));
    }

    App.me = { get id() { return id(); }, set, is, tag, ask };
})(window.App = window.App || {});
