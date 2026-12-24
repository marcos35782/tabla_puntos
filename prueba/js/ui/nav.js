/**
 * Navegación cómoda: botón flotante Arriba (vuelve al principio de la página), que aparece al bajar.
 * Las pestañas quedan siempre a la vista, así que no hacen falta Atrás e Inicio.
 * Tocar el título del campeonato también lleva al inicio.
 */
(function (App) {
    'use strict';

    let depth = 0;          // pestañas abiertas en esta visita a las que se puede volver
    let el = null;

    const ICONS = {
        top: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4" d="M5 15l7-7 7 7"/>'
    };
    const svg = d => `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">${ICONS[d]}</svg>`;

    function build() {
        el = document.createElement('nav');
        el.id = 'quick-nav';
        el.className = 'quick-nav';
        el.setAttribute('aria-label', 'Navegación rápida');
        el.innerHTML = `
            <button type="button" data-action="nav-top" class="quick-nav-btn" data-btn="top" aria-label="Volver arriba">${svg('top')}<span>Arriba</span></button>`;
        document.body.appendChild(el);
    }

    function update() {
        if (!el) return;
        const show = { top: (window.scrollY || 0) > 900 };
        let any = false;
        el.querySelectorAll('[data-btn]').forEach(b => {
            const on = !!show[b.dataset.btn];
            b.hidden = !on;
            any = any || on;
        });
        el.classList.toggle('is-in', any);
        el.classList.toggle('above-notice', !!document.getElementById('update-notice'));
    }

    /** En la compu el encabezado queda fijo: las pestañas se pegan justo abajo. */
    function headHeight() {
        const h = document.querySelector('.site-header');
        if (h) document.documentElement.style.setProperty('--head-h', `${h.offsetHeight}px`);
    }

    function goHome() {
        if (App.app.currentTab !== 'standings') {
            App.app.goToTab('standings', { push: true });
            depth++;
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
        update();
    }

    App.ui.on('nav-top', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    function start() {
        if (el) return;
        build();
        headHeight();
        window.addEventListener('resize', headHeight, { passive: true });
        let ticking = false;
        window.addEventListener('scroll', () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(() => { ticking = false; update(); });
        }, { passive: true });
        // Tocar el título o el logo lleva al inicio
        const title = document.getElementById('championship-title');
        const logo = document.querySelector('.logo-mark');
        [title, logo].forEach(t => {
            if (!t) return;
            t.classList.add('cursor-pointer');
            t.setAttribute('title', 'Ir al inicio');
            t.addEventListener('click', goHome);
        });
        update();
    }

    App.nav = {
        start,
        update,
        pushed() { depth++; update(); },
        popped() { if (depth > 0) depth--; update(); }
    };
})(window.App = window.App || {});
