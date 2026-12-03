/**
 * Test de integración: ejecuta el <script> REAL de la página con un DOM simulado
 * y verifica lo que se termina mostrando en pantalla (tabla e historial).
 * Correr con:  node --test
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const HTML = fs.readFileSync(path.join(ROOT, 'campeonato_de_pilotos_live_standings.html'), 'utf8');
const { calculateStandings } = require('../js/scoring');
const OFFICIAL = (() => {
    const src = fs.readFileSync(path.join(ROOT, 'data/tournament.js'), 'utf8');
    return JSON.parse(src.slice(src.indexOf('{'), src.lastIndexOf('}') + 1));
})();

// --- DOM mínimo -------------------------------------------------------------
class FakeEl {
    constructor(id = '') {
        this.id = id; this.children = []; this.dataset = {}; this.style = {};
        this._html = ''; this.textContent = ''; this.value = ''; this.className = '';
        const set = new Set();
        this.classList = { add: (...c) => c.forEach((x) => set.add(x)), remove: (...c) => c.forEach((x) => set.delete(x)), contains: (c) => set.has(c) };
    }
    set innerHTML(v) { this._html = v; if (v === '') this.children = []; }
    get innerHTML() { return this._html + this.children.map((c) => c.innerHTML).join(''); }
    appendChild(c) { this.children.push(c); return c; }
    insertBefore(c, ref) { const i = ref ? this.children.indexOf(ref) : -1; i < 0 ? this.children.push(c) : this.children.splice(i, 0, c); return c; }
    addEventListener() {} focus() {} getContext() { return {}; } querySelectorAll() { return []; }
    set valueAsDate(_) {}
}

function renderPage() {
    const els = {};
    const document = {
        getElementById: (id) => (els[id] = els[id] || new FakeEl(id)),
        createElement: () => new FakeEl(),
        querySelectorAll: () => [],
    };
    const listeners = {};
    const window = { addEventListener: (ev, fn) => (listeners[ev] = fn) };
    const ctx = vm.createContext({
        window, document, console, setTimeout, requestAnimationFrame: () => {},
        localStorage: { getItem: () => null, setItem: () => {} },
        Chart: function () { this.destroy = () => {}; },
    });
    window.self = ctx;

    // Mismo orden de carga que en el HTML
    const scripts = [...HTML.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)]
        .map(([, attrs, inline]) => [null, (attrs.match(/src="([^"]+)"/) || [])[1], inline]);
    for (const [, src, inline] of scripts) {
        if (src && src.startsWith('http')) continue;                     // CDNs (Tailwind, Chart.js)
        if (!src && inline.includes('tailwind.config')) continue;
        const code = src ? fs.readFileSync(path.join(ROOT, src), 'utf8') : inline;
        vm.runInContext(code.replace(/window\.(\w+)\s*=/g, 'globalThis.$1 = window.$1 ='), ctx);
    }
    ctx.renderedStandings = null;
    listeners.DOMContentLoaded();
    els.__standings = vm.runInContext('calculateStandings().map(d => d.name + ":" + d.points)', ctx);
    return els;
}

const strip = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

test('la página carga los datos oficiales (no los de demo/localStorage)', () => {
    const els = renderPage();
    assert.match(els['data-source-label'].textContent, /Resultados oficiales de Assetto Corsa/);
    assert.equal(els['races-count-badge'].textContent, OFFICIAL.races.length);
});

test('historial: tarjeta de la Ronda 1 - Road America muestra lo esperado', () => {
    const els = renderPage();
    const cards = els['races-history-container'].children;
    const r1 = cards.find((c) => /Ronda 1 •/.test(strip(c.innerHTML)));
    const text = strip(r1.innerHTML);
    assert.match(text, /Ronda 1 • 2026-12-01/);
    assert.match(text, /GP de Road America/);
    assert.match(text, /VR: Antsaws/);
    assert.match(text, /Pole: Antsaws/);
    assert.match(text, /1º Antsaws VR P \+27 pts 2º Gaspar \+18 pts 3º Kiwi \+15 pts 4º MarKE \+12 pts 5º Nauta \+10 pts/);
});

test('historial: tarjetas de la más reciente a la primera', () => {
    const els = renderPage();
    const cards = els['races-history-container'].children;
    const shown = cards.map((c) => Number((strip(c.innerHTML).match(/Ronda (\d+)/) || [])[1]));
    assert.deepEqual(shown, OFFICIAL.races.map((r) => r.round).reverse());
});

test('la tabla de la web coincide con el motor de puntos del build (js/scoring.js)', () => {
    const els = renderPage();
    const expected = calculateStandings(OFFICIAL).map((d) => `${d.name}:${d.points}`);
    assert.deepEqual([...els.__standings], expected);
});

test('tabla general renderizada en el orden correcto', () => {
    const els = renderPage();
    const text = strip(els['standings-tbody'].innerHTML);
    const names = calculateStandings(OFFICIAL).map((d) => d.name);
    const order = names.map((n) => text.indexOf(n));
    assert.ok(order.every((v, i) => v >= 0 && (i === 0 || v > order[i - 1])), `orden incorrecto: ${text.slice(0, 300)}`);
    assert.equal(els['kpi-leader-name'].textContent, names[0]);
});
