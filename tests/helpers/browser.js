/**
 * Navegador mínimo para tests: ejecuta los <script> REALES de index.html, en el mismo
 * orden, dentro de un contexto con un DOM simulado. Permite verificar lo que se
 * termina dibujando sin instalar dependencias (jsdom, playwright, etc.).
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');

class FakeEl {
    constructor(id = '', tag = 'div') {
        this.id = id;
        this.tagName = tag.toUpperCase();
        this.innerHTML = '';
        this.textContent = '';
        this.className = '';
        this.dataset = {};
        this.style = {};
        this.attrs = {};
        this.children = [];
        const set = new Set();
        this.classList = {
            add: (...c) => c.forEach(x => set.add(x)),
            remove: (...c) => c.forEach(x => set.delete(x)),
            toggle: (c, force) => {
                const on = force === undefined ? !set.has(c) : !!force;
                on ? set.add(c) : set.delete(c);
                return on;
            },
            contains: c => set.has(c)
        };
    }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return this.attrs[k]; }
    appendChild(c) { this.children.push(c); return c; }
    remove() {}
    get firstElementChild() { return this.children[0] || null; }
    addEventListener() {}
    querySelector() { return null; }
    querySelectorAll() { return []; }
    scrollIntoView() {}
    focus() {}
    getContext() { return {}; }
}

function memoryStorage(initial = {}) {
    const data = { ...initial };
    return {
        _data: data,
        getItem: k => (k in data ? data[k] : null),
        setItem: (k, v) => { data[k] = String(v); },
        removeItem: k => { delete data[k]; }
    };
}

/**
 * Carga la página. Opciones:
 *   tournament: objeto para window.TOURNAMENT_DATA (null = sin datos oficiales)
 *   localStorage: storage a reutilizar (para simular recargas)
 *   globals: variables extra del navegador (fetch, location, etc.)
 */
function loadPage({ tournament = null, localStorage = memoryStorage(), hash = '', globals = {} } = {}) {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const els = {};
    const getEl = id => (els[id] = els[id] || new FakeEl(id));

    const document = {
        readyState: 'complete',
        title: '',
        body: new FakeEl('body', 'body'),
        documentElement: new FakeEl('html', 'html'),
        getElementById: getEl,
        createElement: tag => new FakeEl('', tag),
        querySelector: () => null,
        querySelectorAll: () => [],
        addEventListener: () => {}
    };

    const ctx = {
        document,
        console,
        setTimeout, clearTimeout,
        structuredClone,
        TextEncoder,
        localStorage,
        sessionStorage: memoryStorage(),
        location: { hash },
        history: { state: null, replaceState: () => {}, pushState() {}, back() {} },
        btoa, atob,
        navigator: {},
        requestAnimationFrame: () => 0,
        matchMedia: () => ({ matches: false }),
        addEventListener: () => {},
        Chart: function () { this.destroy = () => {}; },
        TOURNAMENT_DATA: tournament ? JSON.parse(JSON.stringify(tournament)) : undefined,
        ...globals
    };
    ctx.window = ctx;
    ctx.self = ctx;
    vm.createContext(ctx);

    const scripts = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
    for (const [, attrs, inline] of scripts) {
        const src = (attrs.match(/src="([^"]+)"/) || [])[1];
        if (src && /^https?:/.test(src)) continue;           // CDNs
        if (src === 'data/tournament.js') continue;           // se inyecta arriba
        if (!src && inline.includes('tailwind.config')) continue;
        const code = src ? fs.readFileSync(path.join(ROOT, src), 'utf8') : inline;
        vm.runInContext(code, ctx, { filename: src || 'inline' });
    }
    return { ctx, els, App: ctx.App };
}

/** HTML -> texto plano para hacer asserts legibles. */
const strip = html => String(html).replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim();

/** Datos oficiales de control: las fechas con archivos del juego (sin las cargadas a mano),
 *  así los casos de prueba no cambian cuando se agrega una fecha vieja. */
function readOfficial() {
    const { buildTournament, readJson } = require('../../scripts/lib/build-tournament');
    const championship = readJson(path.join(ROOT, 'config/championship.json'));
    const t = buildTournament({
        rawDir: path.join(ROOT, 'data/raw', championship.season),
        championship,
        drivers: readJson(path.join(ROOT, 'config/drivers.json')),
        rawRoot: path.join(ROOT, 'data/raw'),
        configDir: path.join(ROOT, 'config'),
        includeManual: false,
    });
    t.generatedAt = '2026-12-04T00:00:00.000Z';
    t.totalRounds = null; // los casos de control se escribieron con la temporada en curso
    return JSON.parse(JSON.stringify(t));
}

module.exports = { loadPage, strip, memoryStorage, readOfficial, ROOT };
