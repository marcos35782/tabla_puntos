/**
 * Infraestructura de UI: delegación de eventos, toasts, modales y confirmaciones.
 * En lugar de onclick="..." en el HTML, los elementos llevan data-action="nombre"
 * y cada módulo registra su handler con App.ui.on('nombre', fn).
 */
(function (App) {
    'use strict';

    const { escapeHTML } = App.utils;
    const handlers = { click: {}, submit: {}, change: {}, input: {} };

    function on(action, fn) { handlers.click[action] = fn; }
    function onSubmit(name, fn) { handlers.submit[name] = fn; }
    function onChange(name, fn) { handlers.change[name] = fn; }
    function onInput(name, fn) { handlers.input[name] = fn; }

    function bindDelegation() {
        document.addEventListener('click', e => {
            const el = e.target.closest('[data-action]');
            if (!el || el.disabled) return;
            const fn = handlers.click[el.dataset.action];
            if (!fn) return;
            if (el.tagName === 'A') e.preventDefault();
            fn(el, e);
        });
        document.addEventListener('submit', e => {
            const form = e.target.closest('form[data-submit]');
            if (!form) return;
            e.preventDefault();
            const fn = handlers.submit[form.dataset.submit];
            if (fn) fn(form, e);
        });
        document.addEventListener('change', e => {
            const el = e.target.closest('[data-change]');
            const fn = el && handlers.change[el.dataset.change];
            if (fn) fn(el, e);
        });
        document.addEventListener('input', e => {
            const el = e.target.closest('[data-input]');
            const fn = el && handlers.input[el.dataset.input];
            if (fn) fn(el, e);
        });
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape') closeTopModal();
        });
    }

    // ------------------------------------------------------------------
    // Toasts
    // ------------------------------------------------------------------
    const TOAST_STYLES = {
        success: { border: 'border-emerald-500/60', dot: 'bg-emerald-400' },
        error: { border: 'border-f1-red/80', dot: 'bg-f1-red' },
        info: { border: 'border-f1-border', dot: 'bg-sky-400' }
    };

    function toast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        if (!container) return;
        const style = TOAST_STYLES[type] || TOAST_STYLES.info;
        const el = document.createElement('div');
        el.setAttribute('role', type === 'error' ? 'alert' : 'status');
        el.className = `toast pointer-events-auto bg-f1-card/95 backdrop-blur border ${style.border} text-white pl-3 pr-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 text-sm font-medium`;
        el.innerHTML = `<span class="w-2 h-2 rounded-full shrink-0 ${style.dot}"></span><span>${escapeHTML(message)}</span>`;
        // Máximo 3 avisos a la vez: se va el más viejo
        while (container.children.length >= 3) container.firstElementChild.remove();
        container.appendChild(el);
        requestAnimationFrame(() => el.classList.add('toast-in'));
        setTimeout(() => {
            el.classList.remove('toast-in');
            setTimeout(() => el.remove(), 300);
        }, type === 'error' ? 4500 : 3200);
    }

    /** Muestra el resultado de una acción del store. Devuelve true si salió bien. */
    function report(result, successMsg, type = 'success') {
        if (!result || !result.ok) {
            toast((result && result.error) || 'No se pudo completar la acción.', 'error');
            return false;
        }
        if (successMsg) toast(successMsg, type);
        return true;
    }

    // ------------------------------------------------------------------
    // Modales (bottom sheet en celular, centrado en escritorio)
    // ------------------------------------------------------------------
    const openModals = [];

    function openModal({ id, title, body, size = 'md', accent = 'bg-f1-red', onClose, center = false }) {
        closeModal(id);
        const sizes = { sm: 'sm:max-w-sm', md: 'sm:max-w-md', lg: 'sm:max-w-2xl', xl: 'sm:max-w-4xl', player: 'rp-modal' };
        const wrap = document.createElement('div');
        wrap.dataset.modal = id;
        wrap.className = `modal fixed inset-0 z-50 flex ${center ? 'items-center p-4' : 'items-end sm:items-center sm:p-4'} justify-center bg-black/75 backdrop-blur-sm`;
        wrap.innerHTML = `
            <div class="modal-panel w-full ${sizes[size] || sizes.md} bg-f1-card border border-f1-border ${center ? 'rounded-2xl max-w-sm' : 'rounded-t-3xl sm:rounded-2xl'} shadow-2xl modal-max-h flex flex-col" role="dialog" aria-modal="true" aria-labelledby="${id}-title">
                <div class="flex items-center justify-between gap-3 px-5 pt-5 pb-3 border-b border-f1-border/60 shrink-0">
                    <div class="flex items-center gap-2.5 min-w-0">
                        <span class="w-1.5 h-6 ${accent} rounded-full shrink-0"></span>
                        <h3 id="${id}-title" class="font-racing text-lg sm:text-xl font-bold uppercase text-white truncate">${escapeHTML(title)}</h3>
                    </div>
                    <button type="button" data-action="modal-close" data-id="${id}" aria-label="Cerrar" class="icon-btn">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                    </button>
                </div>
                <div class="modal-body px-5 py-4 overflow-y-auto custom-scrollbar">${body}</div>
            </div>`;
        wrap.addEventListener('mousedown', e => { if (e.target === wrap) closeModal(id); });
        document.getElementById('modal-root').appendChild(wrap);
        document.body.classList.add('overflow-hidden');
        // Entrada en el historial: el botón "atrás" del celular cierra la ventana en vez de salir
        let pushed = false;
        try { history.pushState({ modal: id }, '', location.href); pushed = true; } catch (e) { /* sin historial */ }
        openModals.push({ id, onClose, pushed });
        requestAnimationFrame(() => wrap.classList.add('modal-in'));
        const firstInput = wrap.querySelector('[autofocus], input:not([type=hidden]):not([type=checkbox]), select, textarea');
        if (firstInput && window.matchMedia('(pointer: fine)').matches) setTimeout(() => firstInput.focus(), 50);
        return wrap;
    }

    let skipPop = 0;

    function closeModal(id, { fromHistory = false } = {}) {
        const el = document.querySelector(`[data-modal="${id}"]`);
        const idx = openModals.findIndex(m => m.id === id);
        if (idx >= 0) {
            const [m] = openModals.splice(idx, 1);
            if (m.onClose) m.onClose();
            // Cerrada con la X o tocando afuera: se saca su entrada del historial
            if (m.pushed && !fromHistory && history.state && history.state.modal === id) {
                skipPop++;
                history.back();
            }
        }
        if (el) el.remove();
        if (!openModals.length) document.body.classList.remove('overflow-hidden');
    }

    window.addEventListener('popstate', () => {
        if (skipPop) { skipPop--; return; }
        if (openModals.length) closeModal(openModals[openModals.length - 1].id, { fromHistory: true });
    });

    function closeTopModal() {
        if (openModals.length) closeModal(openModals[openModals.length - 1].id);
    }

    /** Confirmación con promesa: if (await App.ui.confirm({...})) { ... } */
    function confirm({ title = 'Confirmar', message = '¿Seguro?', confirmText = 'Confirmar', cancelText = 'Cancelar', danger = true }) {
        return new Promise(resolve => {
            let answered = false;
            const finish = value => {
                if (answered) return;
                answered = true;
                resolve(value);
            };
            openModal({
                id: 'confirm',
                title,
                size: 'sm',
                accent: danger ? 'bg-f1-red' : 'bg-f1-gold',
                onClose: () => finish(false),
                body: `
                    <p class="text-sm text-gray-300 leading-relaxed mb-5">${escapeHTML(message)}</p>
                    <div class="flex gap-3">
                        <button type="button" data-action="modal-close" data-id="confirm" class="btn btn-ghost flex-1">${escapeHTML(cancelText)}</button>
                        <button type="button" data-action="confirm-ok" class="btn ${danger ? 'btn-danger' : 'btn-gold'} flex-1">${escapeHTML(confirmText)}</button>
                    </div>`
            });
            confirmResolver = () => { finish(true); closeModal('confirm'); };
        });
    }
    let confirmResolver = null;

    on('modal-close', el => closeModal(el.dataset.id));
    on('confirm-ok', () => { if (confirmResolver) confirmResolver(); confirmResolver = null; });

    // ------------------------------------------------------------------
    // Pequeños helpers de render
    // ------------------------------------------------------------------
    function setText(id, text) {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    }

    function setHTML(id, html) {
        const el = document.getElementById(id);
        if (el) el.innerHTML = html;
    }

    const icons = {
        shield: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3l7 3v6c0 4.5-3 8-7 9-4-1-7-4.5-7-9V6l7-3z"/>',
        trophy: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 21h8m-4-4v4m-5-17h10v5a5 5 0 01-10 0V4zm10 1h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3"/>',
        clock: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>',
        flag: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9"/>',
        pin: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>',
        star: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"/>',
        edit: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/>',
        trash: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>',
        up: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 15l7-7 7 7"/>',
        down: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 9l-7 7-7-7"/>',
        lock: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>',
        unlock: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z"/>',
        download: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>',
        upload: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"/>',
        plus: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v12m6-6H6"/>',
        user: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>',
        cog: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>',
        database: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4"/>',
        chart: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z"/>',
        calc: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"/>',
        table: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"/>',
        archive: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"/>',
        eye: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>'
    };

    function icon(name, cls = 'w-4 h-4') {
        return `<svg class="${cls}" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">${icons[name] || ''}</svg>`;
    }

    App.ui = {
        on, onSubmit, onChange, onInput, bindDelegation,
        toast, report, openModal, closeModal, closeTopModal, confirm,
        setText, setHTML, icon
    };
})(window.App = window.App || {});
