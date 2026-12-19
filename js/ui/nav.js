/**
 * Navegación cómoda: barrita flotante con Atrás (pestaña anterior), Inicio (Clasificación)
 * y Arriba (vuelve al principio de la página). Cada botón aparece solo cuando sirve.
 * Tocar el título del campeonato también lleva al inicio.
 */
(function (App) {
    'use strict';

    let depth = 0;          // pestañas abiertas en esta visita a las que se puede volver
    let el = null;

    const ICONS = {
        back: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4" d="M15 19l-7-7 7-7"/>',
        home: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M3 11l9-8 9 8M5 9.5V21h5v-6h4v6h5V9.5"/>',
        top: '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4" d="M5 15l7-7 7 7"/>'
    };
    const svg = d => `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">${ICONS[d]}</svg>`;

    function build() {
        el = document.createElement('nav');
        el.id = 'quick-nav';
        el.className = 'quick-nav';
        el.setAttribute('aria-label', 'Navegación rápida');
        el.innerHTML = `
            <button type="button" data-action="nav-back" class="quick-nav-btn" data-btn="back" aria-label="Atrás">${svg('back')}<span>Atrás</span></button>
            <button type="button" data-action="nav-home" class="quick-nav-btn" data-btn="home" aria-label="Inicio">${svg('home')}<span>Inicio</span></button>
            <button type="button" data-action="nav-top" class="quick-nav-btn" data-btn="top" aria-label="Volver arriba">${svg('top')}<span>Arriba</span></button>`;
        document.body.appendChild(el);
    }

    function update() {
        if (!el) return;
        const scrolled = (window.scrollY || 0) > 500;
        const onHome = App.app.currentTab === 'standings';
        const show = { back: depth > 0, home: !onHome, top: scrolled };
        let any = false;
        el.querySelectorAll('[data-btn]').forEach(b => {
            const on = !!show[b.dataset.btn];
            b.hidden = !on;
            any = any || on;
        });
        el.classList.toggle('is-in', any);
        el.classList.toggle('above-notice', !!document.getElementById('update-notice'));
    }

    function goHome() {
        if (App.app.currentTab !== 'standings') {
            App.app.goToTab('standings', { push: true });
            depth++;
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
        update();
    }

    App.ui.on('nav-back', () => {
        if (depth > 0) history.back();
        else goHome();
    });
    App.ui.on('nav-home', goHome);
    App.ui.on('nav-top', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    function start() {
        if (el) return;
        build();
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
