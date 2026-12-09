/**
 * Test de integración de la web: corre el JS real de index.html con los datos
 * oficiales (data/tournament.js) y verifica lo que se dibuja.
 * Correr con:  node --test
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage, strip, memoryStorage, readOfficial } = require('./helpers/browser');
const { calculateStandings } = require('../js/core/scoring');

const OFFICIAL = readOfficial();
const nameOf = id => OFFICIAL.drivers.find(d => d.id === id).name;

test('la página usa los datos oficiales de Assetto Corsa (no los de demo)', () => {
    const { els, App } = loadPage({ tournament: OFFICIAL });
    assert.equal(App.store.mode, 'official');
    assert.equal(App.store.isPipeline, true);
    assert.match(els['data-source-label'].textContent, /Resultados oficiales de Assetto Corsa/);
    assert.equal(String(els['races-count-badge'].textContent), String(OFFICIAL.races.length));
    assert.equal(els['championship-title'].textContent, OFFICIAL.title);
});

test('la tabla de la web coincide con el motor de puntos del build', () => {
    const { els } = loadPage({ tournament: OFFICIAL });
    const text = strip(els['standings-content'].innerHTML);
    const expected = calculateStandings(OFFICIAL);
    let last = -1;
    expected.forEach(d => {
        const idx = text.indexOf(`${d.name} `);
        assert.ok(idx > last, `orden incorrecto para ${d.name}: ${text.slice(0, 300)}`);
        last = idx;
        assert.ok(text.includes(`${d.points}`), `faltan los puntos de ${d.name}`);
    });
    assert.equal(els['kpi-leader-name'].textContent, expected[0].name);
});

test('historial: Ronda 1 Road America con puntos, VR y tiempos', () => {
    const { els } = loadPage({ tournament: OFFICIAL });
    const html = els['races-history-container'].innerHTML;
    const cards = html.split('<article').slice(1).map(strip);
    const r1 = cards.find(c => /RONDA 1 /.test(c) && /Road America/i.test(c));
    assert.ok(r1, 'no se encontró la tarjeta de la Ronda 1');
    assert.match(r1, /VR: Antsaws 2:38\.018/);
    assert.match(r1, /Pole: Antsaws 2:38\.501/);
    assert.match(r1, /1º Antsaws VR P = 2:38\.018 \+27/);   // largó 1º y llegó 1º
    assert.match(r1, /2º Gaspar ▲1 .*\+18/);                 // largó 3º
    assert.match(r1, /4º MarKE ▼2 /);                         // largó 2º
    assert.match(r1, /Ritmo de carrera/);
});

test('historial: de la ronda más reciente a la primera, con las pendientes en su lugar', () => {
    const { els } = loadPage({ tournament: OFFICIAL });
    const rounds = [...els['races-history-container'].innerHTML.matchAll(/RONDA<\/span><span[^>]*>(\d+)</g)].map(m => Number(m[1]));
    const expected = [...OFFICIAL.races.map(r => r.round), ...OFFICIAL.pendingRounds.map(p => p.round)].sort((a, b) => b - a);
    assert.deepEqual(rounds, expected);
    OFFICIAL.pendingRounds.forEach(p => assert.match(strip(els['races-history-container'].innerHTML), new RegExp(`${p.circuit}.*Esta fecha todavía no suma puntos`, 'i')));
});

test('el PIN no aparece en la página y el panel arranca cerrado', () => {
    const { els } = loadPage({ tournament: OFFICIAL });
    assert.equal(els['admin-panel'].innerHTML, '');
    assert.ok(els['admin-panel'].classList.contains('hidden'));
});

test('modo pipeline: una sanción queda como borrador y se exporta a config/drivers.json', () => {
    const storage = memoryStorage();
    let { App } = loadPage({ tournament: OFFICIAL, localStorage: storage });
    const id = OFFICIAL.drivers[0].id;

    assert.ok(App.store.addAdjustment(id, -5, 'Choque en T1').ok);
    assert.ok(App.store.changeLicense(id, -1).ok);
    assert.equal(App.store.mode, 'official-draft');

    // Recargar: el borrador sigue y las carreras siguen viniendo del oficial
    ({ App } = loadPage({ tournament: OFFICIAL, localStorage: storage }));
    assert.equal(App.store.mode, 'official-draft');
    assert.equal(App.store.state.races.length, OFFICIAL.races.length);
    const leader = calculateStandings(OFFICIAL).find(d => d.id === id);
    const now = App.scoring.calculateStandings(App.store.state).find(d => d.id === id);
    assert.equal(now.points, leader.points - 5);

    // Se "publica" el drivers.json exportado: el borrador se descarta solo
    const exported = JSON.parse(App.store.exportDriversConfig());
    const published = { ...OFFICIAL, drivers: exported.map(({ ...d }) => d), generatedAt: '2099-01-01T00:00:00Z' };
    ({ App } = loadPage({ tournament: published, localStorage: storage }));
    assert.equal(App.store.mode, 'official');
    assert.equal(storage.getItem(App.config.DRAFT_KEY), null);
    assert.equal(App.store.state.drivers.find(d => d.id === id).licensePoints, 4);
});

test('sin data/tournament.js la página arranca en modo local con datos demo', () => {
    const { App, els } = loadPage({ tournament: null });
    assert.equal(App.store.mode, 'local');
    assert.match(els['data-source-label'].textContent, /este navegador/);
    assert.ok(nameOf(OFFICIAL.drivers[0].id));
});

test('pestaña Estadísticas: cara a cara, remontadas y récords con datos', () => {
    const { els } = loadPage({ tournament: OFFICIAL });
    assert.match(strip(els['stats-h2h'].innerHTML), /Carrera .*Clasificación .*Mejor vuelta/);
    assert.match(strip(els['stats-comebacks'].innerHTML), /Mejores remontadas/);
    const recs = strip(els['stats-records'].innerHTML);
    assert.match(recs, /GP de Road America .*Mazda MX5 Cup .*2:38\.018 Antsaws/);
});

test('KPIs: los empates se muestran (Antsaws y Gaspar con 2 victorias cada uno)', () => {
    const { els } = loadPage({ tournament: OFFICIAL });
    const standings = calculateStandings(OFFICIAL);
    const max = Math.max(...standings.map(d => d.wins));
    const leaders = standings.filter(d => d.wins === max).map(d => d.name);
    leaders.forEach(n => assert.match(els['kpi-wins-name'].textContent, new RegExp(n)));
    if (leaders.length > 1) assert.match(els['kpi-wins-sub'].textContent, /c\/u/);
});

test('¿quién puede ser campeón?: consejos por puesto (MarKE con 1 fecha pendiente)', () => {
    const { els } = loadPage({ tournament: OFFICIAL });
    const text = strip(els['stats-champion'].innerHTML);
    assert.match(text, /Para asegurar el 3º en la última fecha necesita 9 puntos : llegar 5º o mejor, o llegar 6º con pole o vuelta rápida/);
    assert.match(text, /Para pasar a Gaspar \(2º\) necesita sacarle 18 puntos/);
});
