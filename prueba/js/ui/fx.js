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

    /**
     * Fuegos artificiales en un canvas: cohetes que suben y explotan en chispas.
     * Corren `seconds` segundos; tocar el cartel lanza otra tanda.
     */
    function fireworks(canvas, { color = '#e10600', seconds = 7 } = {}) {
        if (!canvas || reduce() || !canvas.getContext) return;
        const ctx = canvas.getContext('2d');
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const palette = ['#f5c518', '#ffffff', '#ff3b30', '#ff9f0a', color];
        let rockets = [], sparks = [], until = 0, raf = 0, last = 0;
        function size() {
            const r = canvas.getBoundingClientRect();
            canvas.width = Math.max(1, r.width * dpr); canvas.height = Math.max(1, r.height * dpr);
        }
        function launch() {
            const W = canvas.width, H = canvas.height;
            rockets.push({ x: W * (0.1 + Math.random() * 0.8), y: H, vx: (Math.random() - 0.5) * 0.6 * dpr,
                vy: -(H / 52) * (0.85 + Math.random() * 0.3), top: H * (0.12 + Math.random() * 0.35),
                c: palette[Math.floor(Math.random() * palette.length)] });
        }
        function burst(x, y, c) {
            const n = 34 + Math.floor(Math.random() * 18);
            for (let i = 0; i < n; i++) {
                const a = (i / n) * Math.PI * 2, sp = (1.2 + Math.random() * 2.2) * dpr;
                sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, c: Math.random() < 0.25 ? '#ffffff' : c });
            }
        }
        function frame(t) {
            if (!canvas.isConnected) return;
            raf = requestAnimationFrame(frame);
            if (document.hidden) return;
            const dt = Math.min(2, (t - (last || t)) / 16.7); last = t;
            ctx.globalCompositeOperation = 'destination-out';
            ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.globalCompositeOperation = 'lighter';
            if (t < until && Math.random() < 0.06 * dt) launch();
            rockets = rockets.filter(r => {
                r.x += r.vx * dt; r.y += r.vy * dt; r.vy += 0.05 * dpr * dt;
                ctx.fillStyle = r.c; ctx.fillRect(r.x - dpr, r.y, 2 * dpr, 6 * dpr);
                if (r.y <= r.top || r.vy >= 0) { burst(r.x, r.y, r.c); return false; }
                return true;
            });
            sparks = sparks.filter(p => {
                p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.035 * dpr * dt; p.vx *= 0.985; p.life -= 0.016 * dt;
                if (p.life <= 0) return false;
                ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.c;
                ctx.beginPath(); ctx.arc(p.x, p.y, 1.6 * dpr, 0, Math.PI * 2); ctx.fill();
                ctx.globalAlpha = 1;
                return true;
            });
            if (t >= until && !rockets.length && !sparks.length) { cancelAnimationFrame(raf); raf = 0; ctx.clearRect(0, 0, canvas.width, canvas.height); }
        }
        function go(sec) {
            size();
            until = performanceNow() + sec * 1000;
            for (let i = 0; i < 3; i++) setTimeout(launch, i * 180);
            if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
        }
        canvas._fireworks = go;
        const delay = document.getElementById('start-lights') ? 1700 : 300;
        setTimeout(() => go(seconds), delay);
    }
    const performanceNow = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

    // Tocar el cartel del campeón: otra tanda de fuegos
    if (App.ui && App.ui.on) App.ui.on('champ-celebrate', el => {
        const c = el.querySelector && el.querySelector('.champ-fx');
        if (c && c._fireworks) c._fireworks(3);
    });

    App.fx = { start, afterRender, countUp, fireworks };
})(window.App = window.App || {});
