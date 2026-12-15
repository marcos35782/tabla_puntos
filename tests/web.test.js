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
    assert.equal(els['championship-title'].textContent, OFFICIAL.title.split(' - ')[0]);
    assert.match(els['season-subtitle'].textContent, /^TEMPORADA 2026 • /);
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

test('"Soy yo": resalta al piloto elegido y arma el cara a cara contra su rival más cercano', () => {
    const storage = memoryStorage();
    const first = loadPage({ tournament: OFFICIAL, localStorage: storage });
    assert.equal(first.App.me.id, null);
    assert.match(strip(first.els['standings-content'].innerHTML), /Soy yo/);   // pista en la leyenda

    first.App.me.set('d_marke');
    const { els, App } = loadPage({ tournament: OFFICIAL, localStorage: storage });  // "recarga"
    assert.equal(App.me.id, 'd_marke');
    const rows = els['standings-content'].innerHTML.split('<tr').filter(r => r.includes('standings-row'));
    const mine = rows.filter(r => r.includes('row-me'));
    assert.equal(mine.length, 1);
    assert.match(strip(mine[0]), /MarKE .*VOS/);
    assert.match(els['grid-container'].innerHTML, /garage-me/);

    const standings = calculateStandings(OFFICIAL);
    const i = standings.findIndex(d => d.id === 'd_marke');
    const rival = standings[i === 0 ? 1 : i - 1].id;
    const selected = html => [...html.matchAll(/<select[^>]*name="([ab])"[^>]*>([\s\S]*?)<\/select>/g)]
        .map(([, side, opts]) => [side, (opts.match(/value="([^"]+)" selected/) || [])[1]]);
    assert.deepEqual(selected(els['stats-h2h'].innerHTML), [['a', 'd_marke'], ['b', rival]]);

    // Elegir "Soy yo" sin recargar también reacomoda el cara a cara
    const live = loadPage({ tournament: OFFICIAL });
    assert.deepEqual(selected(live.els['stats-h2h'].innerHTML).map(x => x[1]), [standings[0].id, standings[1].id]);
    live.App.me.set('d_marke');
    live.App.views.stats.resetH2H();
    live.App.app.render();
    assert.deepEqual(selected(live.els['stats-h2h'].innerHTML), [['a', 'd_marke'], ['b', rival]]);
});

test('"Soy yo": si el piloto guardado ya no existe, se ignora', () => {
    const storage = memoryStorage();
    storage.setItem('villa_elite_me', 'd_no_existe');
    const { App, els } = loadPage({ tournament: OFFICIAL, localStorage: storage });
    assert.equal(App.me.id, null);
    assert.doesNotMatch(els['standings-content'].innerHTML, /row-me/);
});

test('aviso de resultados nuevos: aparece solo si hay una versión más nueva publicada', async () => {
    let served = OFFICIAL;
    const fetch = async () => ({ ok: true, json: async () => served });
    const { App, ctx } = loadPage({ tournament: OFFICIAL, globals: { fetch, location: { hash: '', protocol: 'https:' }, setInterval: () => 1 } });
    ctx.document.hidden = false;

    await App.updates.check(true);
    assert.ok(!ctx.document.body.children.some(c => c.id === 'update-notice'), 'con la misma versión no hay aviso');

    const extra = { ...OFFICIAL.races[0], id: 'nueva', round: 99, circuit: 'Monza' };
    served = { ...OFFICIAL, generatedAt: '2999-01-01T00:00:00.000Z', races: [...OFFICIAL.races, extra] };
    await App.updates.check(true);
    const notice = ctx.document.body.children.find(c => c.id === 'update-notice');
    assert.ok(notice, 'debería mostrarse el aviso');
    assert.match(strip(notice.innerHTML), /Hay resultados nuevos Nueva carrera: Monza Actualizar/);
});

test('aviso de resultados nuevos: apagado al abrir el archivo suelto (sin servidor)', async () => {
    let called = false;
    const fetch = async () => { called = true; return { ok: false }; };
    const { App } = loadPage({ tournament: OFFICIAL, globals: { fetch, location: { hash: '', protocol: 'file:' } } });
    await App.updates.check(true);
    assert.equal(called, false);
});

test('sponsor: tarjeta de El Mango debajo de la tabla, con link a Play Store', () => {
    const { els, App } = loadPage({ tournament: OFFICIAL });
    const html = els['standings-content'].innerHTML;
    assert.match(html, /class="sponsor-card"/);
    assert.match(html, /href="https:\/\/play\.google\.com\/store\/apps\/details\?id=com\.elmango\.app"/);
    assert.match(html, /rel="noopener sponsored"/);
    App.config.SPONSOR = null;
    App.app.render();
    assert.doesNotMatch(els['standings-content'].innerHTML, /sponsor-card/);
});

test('cartas de piloto: botón en la Parrilla y en la ficha', () => {
    const { els, App } = loadPage({ tournament: OFFICIAL });
    assert.match(els['grid-toolbar'].innerHTML, /data-mode="cards"/);
    App.views.cards.renderList(els['grid-container'], App.store.state, App.app.derived());
    const html = els['grid-container'].innerHTML;
    const order = [...html.matchAll(/data-action="card-open" data-id="([^"]+)"/g)].map(m => m[1]);
    // ordenadas por puntaje de carta
    assert.deepEqual(order, ['d_antsaws', 'd_gaspar', 'd_bagna', 'd_marke', 'd_kiwi', 'd_peluca', 'd_nauta']);
    assert.match(strip(html), /86 = 3º 35 MarKE El Mango 94 RIT 89 CLA 81 CON 86 LIM 75 REM/);
    // la primera es la carta dorada del piloto de la última fecha
    assert.match(html, /^\s*<button type="button" data-action="card-open-race" data-race="[^"]+" class="pcard pcard-gold/);
    assert.match(strip(html), /Tsukuba 91 Piloto de la fecha .*Antsaws 1º · Pole · V\. rápida · 2 toques/);
    assert.match(strip(html), /87 ▼2 5º Bagna/);
    assert.match(strip(html), /71 ▲2 7º 03 Peluca/);
});

test('ficha y carreras: logros y piloto de la fecha', () => {
    const { els, App, ctx } = loadPage({ tournament: OFFICIAL });
    const hist = strip(els['races-history-container'].innerHTML);
    assert.match(hist, /Piloto de la fecha: Antsaws 91/);
    assert.match(hist, /Piloto de la fecha: Bagna 90/);
    const root = ctx.document.getElementById('modal-root');
    App.views.driverModal.open('d_gaspar');
    const modal = strip(root.children[root.children.length - 1].innerHTML);
    assert.match(modal, /89 ▼1 Ver su carta de piloto/);
    assert.match(modal, /🏅 Logros 2 ✨ Carrera limpia Terminó sin ningún toque · Road America 🔥 Racha Victorias seguidas · 2 seguidas: Magione, Virginia/);
    App.views.driverModal.open('d_bagna');
    assert.match(strip(root.children[root.children.length - 1].innerHTML), /Remontada Ganó 3 puestos o más desde la largada · Oulton Park \(del 4º al 1º\)/);
});

test('navegación rápida: Atrás, Inicio y Arriba aparecen solo cuando sirven', () => {
    const { App, ctx } = loadPage({ tournament: OFFICIAL });
    const nav = ctx.document.body.children.find(c => c.id === 'quick-nav');
    assert.ok(nav, 'la barrita existe');
    assert.match(nav.innerHTML, /data-action="nav-back"[\s\S]*data-action="nav-home"[\s\S]*data-action="nav-top"/);
    assert.equal(App.app.currentTab, 'standings');
    App.app.goToTab('history', { push: true });
    App.nav.pushed();
    assert.equal(App.app.currentTab, 'history');
});

test('comisario: su PIN solo abre el panel de incidentes, y la propuesta viaja por link', () => {
    const { App, els } = loadPage({ tournament: OFFICIAL });
    const sha = require('crypto').createHash('sha256');
    assert.equal(App.config.STEWARD_PIN_HASH, sha.update('123578').digest('hex'));
    // Panel con los incidentes reales de Tsukuba
    const html = App.steward.render(App.store.state, { admin: false });
    const text = strip(html);
    assert.match(text, /18 toques entre autos 8 contra el muro 4 para revisar/);
    assert.match(text, /91 km\/h Bagna, Kiwi y MarKE Múltiple 6 contactos en el mismo lugar\. 🕒 Vuelta 1 · minuto 0:00 a 1:20/);
    assert.match(text, /70 km\/h Nauta contra el muro Golpe solo, sin otro auto\. 🕒 Vuelta 2 · minuto 1:18 a 2:37/);
    assert.match(text, /90 km\/h Peluca contra el muro Golpe solo, sin otro auto\. 🕒 Entre la vuelta 2 y la 10/);
    assert.match(text, /90 km\/h Peluca contra el muro/);
    assert.match(text, /proponé sanciones/);
    // Ida y vuelta del link de la propuesta (con acentos)
    const p = { v: 1, driverId: 'd_bagna', points: -3, license: -1, note: 'Toque en la curva 1 — Tsukuba', raceId: 'x' };
    assert.deepEqual(JSON.parse(JSON.stringify(App.steward._codec.fromCode(App.steward._codec.toCode(p)))), p);
    void els;
});

test('reglamento: puntos armados con la configuración real y texto escrito', () => {
    const { els, App } = loadPage({ tournament: OFFICIAL });
    const text = strip(els['rules-container'].innerHTML);
    assert.match(text, /1º 25 2º 18 3º 15/);
    assert.match(text, /\+1 por la pole position/);
    assert.match(text, /entre los 10 primeros/);
    assert.match(text, /al menos el 50%/);
    assert.match(text, /5 puntos de licencia/);
    assert.match(text, /Conducta en pista/);
    // Markdown mínimo y sin HTML inyectado
    const html = App.views.rules.markdown('## Título\n- uno **fuerte**\n- dos\n\nTexto <script>x</script>');
    assert.match(html, /<h3 class="rules-h">Título<\/h3><ul><li>uno <strong class="text-white">fuerte<\/strong><\/li><li>dos<\/li><\/ul><p>Texto &lt;script&gt;/);
});

test('campeón de temporadas anteriores: aparece en su carta y en sus logros', () => {
    const past = (champ, season, title) => ({ id: `season_${season}`, season, title, standings: [
        { id: champ, name: 'x', points: 100, racesCount: 5 }, { id: 'd_otro', name: 'y', points: 50, racesCount: 5 }] });
    const data = { ...OFFICIAL, pastSeasons: [
        past('d_marke', 's2', 'CAMPEONATO DE VILLA ELITE - TEMPORADA 2027'),
        past('d_marke', 's1', 'CAMPEONATO DE VILLA ELITE - TEMPORADA 2026')
    ] };
    const { App, els, ctx } = loadPage({ tournament: data });
    const titles = App.stats.championships(App.store.state);
    assert.deepEqual(JSON.parse(JSON.stringify(titles.d_marke)).map(t => t.label), ['Temporada 2026', 'Temporada 2027']);
    App.views.cards.renderList(els['grid-container'], App.store.state, App.app.derived());
    const html = els['grid-container'].innerHTML;
    assert.match(html, /pcard-champ[\s\S]*?title="Campeón ×2 · 2026, 2027">🏆 Campeón ×2</);
    assert.equal((html.match(/pcard-champ/g) || []).length, 1);
    App.views.driverModal.open('d_marke');
    const root = ctx.document.getElementById('modal-root');
    assert.match(strip(root.children[root.children.length - 1].innerHTML), /Logros \d+ 🏆 Campeón ×2 Ganó el campeonato · Temporada 2026, Temporada 2027/);
});

test('temporada terminada: el inicio dice Campeón en vez de Líder', () => {
    const { els } = loadPage({ tournament: { ...OFFICIAL, totalRounds: 5 } });
    assert.equal(els['kpi-leader-label'].textContent, 'Campeón');
    assert.match(strip(els['podium'].innerHTML), /Campeón/);
});

test('calculadora de posiciones: botón con la temporada en juego y ventana con vos contra el de adelante', () => {
    const { App, els } = loadPage({ tournament: OFFICIAL });
    assert.match(els['share-last'].innerHTML, /Calculadora de posiciones/);
    const body = strip(App.views.calculator.body(App.store.state));
    assert.match(body, /Quiero pasar a/);
    assert.match(body, /Salís 1º/);
    const fin = loadPage({ tournament: { ...OFFICIAL, totalRounds: 5 } });
    assert.doesNotMatch(fin.els['share-last'].innerHTML, /Calculadora de posiciones/);
});

test('temporada terminada: cartel del campeón arriba de la clasificación', () => {
    const fin = loadPage({ tournament: { ...OFFICIAL, totalRounds: 5 } });
    const html = fin.els['champion-banner'].innerHTML;
    assert.match(strip(html), /Campeón · TEMPORADA 2026/i);
    assert.match(strip(html), /Antsaws/);
    const live = loadPage({ tournament: OFFICIAL });
    assert.equal(live.els['champion-banner'].innerHTML, '');
});

test('admins con nombre: cada PIN entra con su nombre y los cambios quedan firmados', () => {
    const { App } = loadPage({ tournament: OFFICIAL });
    const cfg = App.config;
    assert.ok(cfg.ADMINS.length >= 2);
    assert.equal(cfg.ADMINS.map((a) => a.name).join(','), 'MarKE,Brian');
    assert.equal(App.sha256('35782'), cfg.ADMINS[0].pinHash);
    assert.equal(App.sha256('91359'), cfg.ADMINS[1].pinHash);
    assert.ok(!cfg.ADMINS.some((a) => a.pinHash === App.sha256('1234')));
});

test('números de auto: no se puede repetir uno ocupado (al agregar ni al editar)', async () => {
    const { App } = loadPage({ tournament: OFFICIAL });
    const st = App.store.state;
    const owner = st.drivers.find(d => d.active !== false && d.number);
    const other = st.drivers.find(d => d.active !== false && d.id !== owner.id);
    let r = App.store.addDriver({ name: 'Nuevo Test', number: String(Number(owner.number)) });
    assert.equal(r.ok, false); assert.match(r.error, /ocupado: lo usa/); assert.match(r.error, new RegExp(owner.name));
    r = App.store.updateDriver(other.id, { number: owner.number });
    assert.equal(r.ok, false); assert.match(r.error, /Elegí otro número/);
    assert.equal(App.store.numberOwner('999'), null);
    assert.equal(App.store.addDriver({ name: 'Nuevo Test', number: '999' }).ok, true);
    assert.equal(App.store.updateDriver(owner.id, { number: owner.number }).ok, true);  // su propio número no cuenta
});
