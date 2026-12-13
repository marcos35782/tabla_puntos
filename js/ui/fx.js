/**
 * Detalles animados: líneas de velocidad de fondo, semáforo de largada al entrar,
 * números que cuentan, podio que sube y brillo en las cartas.
 * Respeta "reducir animaciones" del sistema y se pausa con la pestaña oculta.
 */
(function (App) {
    'use strict';
    // Sin matchMedia (entornos de prueba) no se anima nada
    const reduce = () => typeof window.matchMedia !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = document.documentElement;

    /** Líneas de velocidad: unas pocas rayas finas que cruzan el fondo en diagonal. */
    function speedLines() {
        if (reduce() || document.getElementById('bg-fx')) return;
        const fx = document.createElement('div');
        fx.id = 'bg-fx'; fx.setAttribute('aria-hidden', 'true');
        const n = window.innerWidth < 640 ? 7 : 12;
        for (let i = 0; i < n; i++) {
            const s = document.createElement('span');
            s.style.top = `${4 + (i * 92) / n + Math.random() * 4}%`;
            s.style.width = `${90 + Math.random() * 160}px`;
            s.style.animationDuration = `${2.4 + Math.random() * 3.2}s`;
            s.style.animationDelay = `${-Math.random() * 5}s`;
            s.style.opacity = (0.35 + Math.random() * 0.45).toFixed(2);
            fx.appendChild(s);
        }
        document.body.prepend(fx);
        document.addEventListener('visibilitychange', () => fx.classList.toggle('paused', document.hidden));
    }

    /** Semáforo: 5 luces rojas que se prenden y se apagan. Solo la primera vez de cada visita. */
    function startLights() {
        let seen = false;
        try { seen = sessionStorage.getItem('ve-lights') === '1'; sessionStorage.setItem('ve-lights', '1'); } catch (e) { seen = true; }
        if (seen || reduce() || navigator.webdriver) return;
        const o = document.createElement('div');
        o.id = 'start-lights'; o.setAttribute('aria-hidden', 'true');
        o.innerHTML = `<div class="sl-row">${'<span class="sl-light"></span>'.repeat(5)}</div>`;
        document.body.appendChild(o);
        const lights = o.querySelectorAll('.sl-light');
        lights.forEach((l, i) => setTimeout(() => l.classList.add('on'), 180 + i * 220));
        const out = 180 + 5 * 220 + 350;
        setTimeout(() => { lights.forEach(l => l.classList.remove('on')); o.classList.add('go'); }, out);
        setTimeout(() => o.remove(), out + 450);
        o.addEventListener('click', () => o.remove());
    }

    /** Los puntos cuentan desde 0 hasta su valor (solo en la primera pintada). */
    function countUp(scope) {
        if (reduce()) return;
        const els = (scope || document).querySelectorAll('[data-count]');
        const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
        const t0 = now(), dur = 650;
        const ease = t => 1 - Math.pow(1 - t, 3);
        els.forEach(el => { el.textContent = '0'; });
        function tick() {
            const k = Math.min(1, (now() - t0) / dur);
            els.forEach(el => { el.textContent = String(Math.round(Number(el.dataset.count) * ease(k))); });
            if (k < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    }

    let firstPaint = true;
    /** Se llama al terminar de dibujar la página. */
    function afterRender() {
        if (!firstPaint) return;
        firstPaint = false;
        if (reduce()) return;
        const delay = document.getElementById('start-lights') ? 1700 : 0;
        root.classList.add('fx-intro');
        setTimeout(() => { countUp(document.getElementById('view-standings')); root.classList.add('fx-go'); }, delay);
        setTimeout(() => root.classList.remove('fx-intro', 'fx-go'), delay + 1600);
    }

    function start() {
        speedLines();
        startLights();
    }

    App.fx = { start, afterRender, countUp };
})(window.App = window.App || {});
