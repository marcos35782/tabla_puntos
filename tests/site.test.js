/**
 * Armado del sitio publicado: estilos generados y vista previa para compartir el link.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { previewInfo, metaTags } = require('../scripts/site.js');
const { readOfficial, ROOT } = require('./helpers/browser');

const OFFICIAL = readOfficial();

test('vista previa: título y descripción con el líder y los puntos', () => {
    const info = previewInfo(OFFICIAL);
    assert.equal(info.title, OFFICIAL.title);
    assert.equal(info.top.length, 3);
    assert.match(info.description, /^Líder: Antsaws con 109 pts \(\+16\) · 2º Gaspar 93 · 3º MarKE 76 — 5 carreras\.$/);
    assert.equal(info.top[0].carImage, 'assets/cars/d_antsaws.webp');
});

test('vista previa: sin carreras no se rompe', () => {
    const info = previewInfo({ ...OFFICIAL, races: [] });
    assert.equal(info.top.length, 0);
    assert.match(info.description, /SimRacing/);
});

test('meta tags: imagen absoluta con versión y texto escapado', () => {
    const tags = metaTags({ title: 'A & "B"', name: 'A', description: '<x>' }, '123');
    assert.match(tags, /property="og:image" content="https:\/\/[^"]+\/og\.png\?v=123"/);
    assert.match(tags, /name="twitter:card" content="summary_large_image"/);
    assert.match(tags, /content="A &amp; &quot;B&quot;"/);
    assert.match(tags, /content="&lt;x&gt;"/);
});

test('index.html publicado: sin el Tailwind del CDN si existen los estilos generados', () => {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'site-'));
    const css = path.join(ROOT, 'css', 'tailwind.css');
    const hadCss = fs.existsSync(css);
    if (!hadCss) fs.writeFileSync(css, '/* test */');
    try {
        execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'site.js'), out], { stdio: 'pipe' });
        const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
        assert.doesNotMatch(html, /cdn\.tailwindcss\.com|tailwind\.config|tw:cdn/);
        assert.match(html, /<link rel="stylesheet" href="css\/tailwind\.css\?v=[\w]+">/);
        assert.match(html, /src="js\/app\.js\?v=[\w]+"/);
        assert.match(html, /src="data\/tournament\.js\?v=[\w]+"/);
        assert.doesNotMatch(html, /href="css\/styles\.css"/);
        assert.match(html, /<meta property="og:title"/);
        assert.doesNotMatch(html, /og:meta -->/);
        // los scripts de la app siguen ahí
        assert.match(html, /js\/ui\/updates\.js\?v=/);
        assert.match(html, /js\/ui\/me\.js/);
    } finally {
        if (!hadCss) fs.unlinkSync(css);
        fs.rmSync(out, { recursive: true, force: true });
    }
});

test('Discord: detecta solo las fechas nuevas y arma el mensaje de resultados', () => {
    const { newRaces, message } = require('../scripts/discord.js');
    const live = { ...OFFICIAL, races: OFFICIAL.races.slice(0, 4) };
    const nuevas = newRaces(OFFICIAL, live);
    assert.deepEqual(nuevas.map(r => r.round), [5]);
    assert.deepEqual(newRaces(OFFICIAL, OFFICIAL), [], 'sin fechas nuevas no se avisa');
    const msg = message(OFFICIAL, nuevas[0]);
    assert.match(msg, /^🏁 \*\*Resultados · GP de Tsukuba\*\* \(fecha 5\)/);
    assert.match(msg, /🥇 Antsaws {3}🥈 MarKE {3}🥉 Bagna/);
    assert.match(msg, /⏱️ Pole: Antsaws/);
    assert.match(msg, /🏅 Piloto de la fecha: Antsaws \(91\)/);
    assert.match(msg, /🏆 Líder: \*\*Antsaws\*\* con 109 pts \(\+16 sobre Gaspar\)/);
});

test('Discord: sin webhook configurado no manda nada', async () => {
    const os = require('os');
    const { send } = require('../scripts/discord.js');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dc-'));
    fs.writeFileSync(path.join(dir, 'posts.json'), JSON.stringify([{ content: 'x', files: [] }]));
    const realFetch = global.fetch;
    let called = false;
    global.fetch = async () => { called = true; return { ok: true }; };
    try {
        await send(dir, '');
        assert.equal(called, false);
    } finally {
        global.fetch = realFetch;
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('Discord: en un canal tipo foro reintenta abriendo un hilo con título', async () => {
    const os = require('os');
    const { send } = require('../scripts/discord.js');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dc-'));
    fs.writeFileSync(path.join(dir, 'posts.json'), JSON.stringify([{ title: '🏁 Resultados · GP de Prueba (fecha 1)', content: 'x', files: [] }]));
    const realFetch = global.fetch;
    const bodies = [];
    global.fetch = async (url, opts) => {
        const payload = JSON.parse(opts.body.get('payload_json'));
        bodies.push(payload);
        if (!payload.thread_name) {
            return { ok: false, status: 400, text: async () => '{"message": "Webhooks posted to forum channels must have a thread_name or thread_id", "code": 220001}' };
        }
        return { ok: true, status: 200, text: async () => '' };
    };
    try {
        await send(dir, 'https://discord.test/hook');
        assert.equal(bodies.length, 2);
        assert.equal(bodies[1].thread_name, '🏁 Resultados · GP de Prueba (fecha 1)');
    } finally {
        global.fetch = realFetch;
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('Discord: con ID de hilo comenta en esa publicación (sin abrir una nueva)', async () => {
    const os = require('os');
    const { send } = require('../scripts/discord.js');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dc-'));
    fs.writeFileSync(path.join(dir, 'posts.json'), JSON.stringify([{ title: 't', content: 'x', files: [] }]));
    const realFetch = global.fetch;
    const urls = [];
    global.fetch = async (url, opts) => { urls.push({ url, payload: JSON.parse(opts.body.get('payload_json')) }); return { ok: true, status: 200, text: async () => '' }; };
    try {
        await send(dir, 'https://discord.test/hook', '1234567890123');
        assert.equal(urls.length, 1);
        assert.equal(urls[0].url, 'https://discord.test/hook?thread_id=1234567890123');
        assert.equal(urls[0].payload.thread_name, undefined);
        await assert.rejects(send(dir, 'https://discord.test/hook', 'abc'), /solo números/);
    } finally {
        global.fetch = realFetch;
        fs.rmSync(dir, { recursive: true, force: true });
    }
});

test('Discord: no anuncia fechas cargadas a mano ni las renumeradas', () => {
    const { newRaces } = require('../scripts/discord.js');
    const live = { races: [{ id: 'r_s1_03_vir', round: 3, folder: 'vir', results: [] }] };
    const current = { races: [
        { id: 'r_s1_03_lime', round: 3, folder: 'lime', manual: true, results: [] },
        { id: 'r_s1_04_vir', round: 4, folder: 'vir', results: [] },
    ] };
    assert.deepEqual(newRaces(current, live), []);
});

test('temporada terminada: la vista previa muestra al campeón', () => {
    const t = { ...OFFICIAL, totalRounds: 5 };
    assert.match(previewInfo(t).description, /^🏆 Campeón: Antsaws con 109 pts .* — Temporada terminada\.$/);
    assert.equal(require('../js/core/scoring').seasonFinished({ ...OFFICIAL, totalRounds: 6 }), false);
});

test('mapa de choques: carga el map.ini y cada incidente trae su lugar', () => {
    const path = require('path');
    const { loadTrackMaps } = require('../scripts/lib/build-tournament');
    const maps = loadTrackMaps(path.join(__dirname, '..', 'assets', 'tracks'), ['magione', 'no_existe']);
    assert.deepEqual(Object.keys(maps), ['magione']);
    assert.equal(maps.magione.xOffset, 187.289);
    assert.equal(maps.magione.img, 'assets/tracks/magione/map.png');
    const { incidentsOf } = require('../scripts/lib/ac-parser');
    const fs = require('fs');
    const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data/raw/s1/magione/2026_12_1_3_55_RACE.json'), 'utf8'));
    const inc = incidentsOf(data);
    assert.equal(inc.length, 4);
    assert.ok(inc.every(i => Number.isFinite(i.x) && Number.isFinite(i.z)));
    // cae adentro del dibujo
    assert.ok(inc.every(i => i.x + 187.289 > 0 && i.x + 187.289 < 343 && i.z + 444.422 > 0 && i.z + 444.422 < 862));
});

test('plugin de choques: con el archivo _CHOQUES la vuelta es exacta (aunque el plugin se abra tarde)', () => {
    const path = require('path');
    const fs = require('fs');
    const { incidentsOf } = require('../scripts/lib/ac-parser');
    const race = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data/raw/s1/magione/2026_12_1_3_55_RACE.json'), 'utf8'));
    // Vueltas como las contaría el plugin: tiempo acumulado de cada auto. Se abre tarde: no vio la vuelta 1.
    const cum = {};
    const laps = [];
    for (const l of race.Laps) {
        cum[l.CarId] = (cum[l.CarId] || 0) + l.LapTime;
        const n = race.Laps.filter(x => x.CarId === l.CarId && x.Timestamp <= l.Timestamp).length;
        if (n >= 2) laps.push({ carId: l.CarId, lap: n - 1, lapTime: l.LapTime, ms: 5000 + cum[l.CarId] });
    }
    // Choques reales que "vio" el plugin: vuelta 1, 2, 7 y 7 (contadas desde que se abrió: 0, 1, 6, 6)
    const real = [1, 1, 2, 2, 7, 7, 7, 7];
    const collisions = race.Events.map((e, k) => ({ type: 'car', carId: e.CarId, otherCarId: e.OtherCarId, speed: e.ImpactSpeed,
        lap: real[k] - 1, ms: 5000 + real[k] * 87000 - 40000 }));
    const inc = incidentsOf(race, { collisions, laps });
    assert.deepEqual(inc.map(i => i.lap), [1, 2, 7, 7]);
    assert.ok(inc.every(i => i.exact && i.sure && i.lap === i.lapTo));
    assert.ok(inc[2].from > 6 * 80000 && inc[2].from < 7 * 95000);
    // Un archivo de otra carrera no se usa
    const other = incidentsOf(race, { collisions: [{ type: 'env', carId: 9, lap: 3, ms: 1 }], laps: [] });
    assert.ok(other.every(i => !i.exact));
});

test('repetición: las fechas cargadas a mano tienen tiempos de vuelta y coinciden con el resultado', () => {
    const t = require('../data/tournament.json');
    const lime = t.races.find(r => r.trackId === 'rt_lime_rock_park');
    assert.ok(lime.manual && lime.replay);
    assert.equal(lime.raceLaps, 10);
    assert.equal(lime.lapTimes.d_antsaws.length, 10);
    assert.equal(lime.fastestLapTime, 61077);
    assert.equal(lime.lapTimes.d_gaspar[0], 73686);   // el que grabó: tiempos exactos
    assert.deepEqual(t.warnings.filter(w => /repetición/.test(w)), []);
    const summit = t.races.find(r => r.trackId === 'summit_point_main');
    assert.equal(summit.results.find(r => r.driverId === 'd_nauta').laps, 7);   // le sacaron una vuelta
    assert.ok(summit.offs.length > 0 && summit.offs.every(o => o.driverId && Number.isFinite(o.x)));
});
