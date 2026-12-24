/**
 * Aviso de cambios sin mandar a GitHub (pilotos, sanciones, licencias…).
 * - Una barra fija arriba en toda la página, aunque el panel de Admin esté cerrado.
 * - Al salir del modo Admin, pregunta si querés guardarlos.
 * - Si cerrás o recargás la pestaña, el navegador avisa antes.
 */
(function (App) {
    'use strict';

    function dirty() {
        return !!(App.store && App.store.isPipeline && App.store.hasUnsavedDrivers);
    }

    function update() {
        let bar = document.getElementById('unsaved-bar');
        const show = dirty();
        if (!show) { if (bar) bar.remove(); return; }
        if (!bar) {
            bar = document.createElement('div');
            bar.id = 'unsaved-bar';
            bar.className = 'unsaved-bar';
            bar.setAttribute('role', 'alert');
            const header = document.querySelector('.site-header');
            if (header) header.appendChild(bar); else document.body.prepend(bar);
        }
        const busy = App.ghPanel && App.ghPanel.busy;
        bar.innerHTML = `
            <span class="unsaved-text">⚠️ <b>Tenés cambios sin mandar a GitHub.</b> <span class="unsaved-sub">Solo se ven en este navegador.</span></span>
            <span class="flex gap-2 shrink-0">
                <button type="button" data-action="gh-save-drivers" class="btn btn-gold btn-sm" ${busy ? 'disabled' : ''}>${busy ? 'Guardando…' : 'Guardar ahora'}</button>
                <button type="button" data-action="data-discard-draft" class="btn btn-ghost btn-sm">Descartar</button>
            </span>`;
    }

    // Cerrar o recargar la pestaña con cambios pendientes
    window.addEventListener('beforeunload', e => {
        if (!dirty()) return;
        e.preventDefault();
        e.returnValue = '';
    });

    /** Al salir del modo Admin: ¿guardar antes? Devuelve true si se puede salir. */
    async function confirmLeaveAdmin() {
        if (!dirty()) return true;
        const save = await App.ui.confirm({
            title: 'Cambios sin guardar',
            message: 'Tenés cambios de pilotos que todavía no mandaste a GitHub (solo se ven en este navegador). ¿Los guardás ahora?',
            confirmText: 'Guardar en GitHub',
            cancelText: 'Salir igual',
            danger: false
        });
        if (save) document.querySelector('[data-action="gh-save-drivers"]')?.click();
        return true;
    }

    App.unsaved = { update, dirty, confirmLeaveAdmin };
})(window.App = window.App || {});
