/**
 * Tests de lectura de archivos de Assetto Corsa y cálculo de puntos.
 * Correr con:  node --test
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const { parseSessionFilename, trackIdFrom, parseRace, findPole } = require('../scripts/lib/ac-parser');
const { buildTournament, readJson } = require('../scripts/lib/build-tournament');
const { computeRacePoints, calculateStandings } = require('../js/core/scoring');

const ROOT = path.resolve(__dirname, '..');
const championship = readJson(path.join(ROOT, 'config/championship.json'));
const drivers = readJson(path.join(ROOT, 'config/drivers.json'));
const RAW = path.join(ROOT, 'data/raw', championship.season);

const BUILD = { rawDir: RAW, championship, drivers, rawRoot: path.join(ROOT, 'data/raw'), configDir: path.join(ROOT, 'config') };
// Casos de control: solo las fechas con archivos del juego (las cargadas a mano se prueban aparte)
const tournament = buildTournament({ ...BUILD, includeManual: false });
const full = buildTournament(BUILD);
const nameOf = (id) => tournament.drivers.find((d) => d.id === id).name;
const raceByRound = (n) => tournament.races.find((r) => r.round === n);

/** Resumen legible de una carrera: [{ pos, name, pts }] */
function summary(race) {
    const pts = computeRacePoints(race, tournament.pointsSystem);
    return race.results.map((r) => ({ pos: r.position, name: nameOf(r.driverId), pts: pts[r.driverId], dnf: r.dnf }));
}

// ---------------------------------------------------------------------------
// Parser: patrones de los archivos
// ---------------------------------------------------------------------------
test('parsea el nombre de archivo de sesión (sin ceros a la izquierda)', () => {
    assert.deepEqual(parseSessionFilename('2026_12_1_3_9_RACE.json'), {
        date: '2026-12-01', time: '03:09', type: 'RACE', sortKey: 202612010309,
    });
    assert.equal(parseSessionFilename('2026_12_2_1_0_QUALIFY.json').type, 'QUALIFY');
    assert.equal(parseSessionFilename('README.md'), null);
});

test('extrae el id de pista del TrackName de CSP', () => {
    assert.equal(trackIdFrom('csp/0/../lilski_road_america'), 'lilski_road_america');
    assert.equal(trackIdFrom('magione'), 'magione');
});

test('todos los JSON crudos se leen sin errores y tienen la estructura esperada', () => {
    for (const folder of fs.readdirSync(RAW)) {
        for (const file of fs.readdirSync(path.join(RAW, folder))) {
            if (file === 'resultados.json' || file === 'replay.json' || /_CHOQUES\.json$/i.test(file)) continue; // fecha a mano, repetición, plugin
            const meta = parseSessionFilename(file);
            assert.ok(meta, `nombre inesperado: ${folder}/${file}`);
            const data = readJson(path.join(RAW, folder, file));
            assert.equal(data.Type, meta.type, `${file}: el Type interno no coincide con el nombre`);
            assert.ok(Array.isArray(data.Result) && Array.isArray(data.Laps) && Array.isArray(data.Cars));
        }
    }
});

test('todos los pilotos reales están registrados en config/drivers.json', () => {
    assert.deepEqual(tournament.warnings.filter((w) => w.includes('sin registrar')), []);
});

// ---------------------------------------------------------------------------
// Ronda 1 - GP de Road America (caso de control dado por el usuario)
// ---------------------------------------------------------------------------
test('Ronda 1 Road America: fecha, VR y Pole', () => {
    const r1 = raceByRound(1);
    assert.equal(r1.circuit, 'GP de Road America');
    assert.equal(r1.date, '2026-12-01');
    assert.equal(nameOf(r1.fastestLapDriverId), 'Antsaws');
    assert.equal(nameOf(r1.poleDriverId), 'Antsaws');
});

test('Ronda 1 Road America: posiciones y puntos', () => {
    assert.deepEqual(summary(raceByRound(1)).map(({ pos, name, pts }) => ({ pos, name, pts })), [
        { pos: 1, name: 'Antsaws', pts: 27 },
        { pos: 2, name: 'Gaspar', pts: 18 },
        { pos: 3, name: 'Kiwi', pts: 15 },
        { pos: 4, name: 'MarKE', pts: 12 },
        { pos: 5, name: 'Nauta', pts: 10 },
    ]);
});

test('Ronda 1: los doblados (9 y 8 vueltas de 10) siguen clasificados, no son DNF', () => {
    const r1 = raceByRound(1);
    assert.deepEqual(r1.results.map((r) => r.laps), [10, 10, 9, 9, 8]);
    assert.ok(r1.results.every((r) => !r.dnf));
});

// ---------------------------------------------------------------------------
// Resto de la temporada
// ---------------------------------------------------------------------------
test('Ronda 2 Magione: Gaspar gana, Pole Antsaws, VR MarKE', () => {
    const r2 = raceByRound(2);
    assert.equal(r2.circuit, 'GP de Magione');
    assert.equal(nameOf(r2.poleDriverId), 'Antsaws');
    assert.equal(nameOf(r2.fastestLapDriverId), 'MarKE');
    assert.deepEqual(summary(r2).map((s) => `${s.pos}.${s.name}:${s.pts}`),
        ['1.Gaspar:25', '2.Antsaws:19', '3.MarKE:16', '4.Kiwi:12', '5.Nauta:10']);
});

test('sin fechas pendientes (Lime Rock se quitó del campeonato)', () => {
    assert.deepEqual(tournament.pendingRounds, []);
});

test('Ronda 3 Virginia: ignora el slot vacío (Nauta sin conectarse) e incluye a Bagna', () => {
    const r4 = raceByRound(3);
    assert.equal(r4.date, '2026-12-02');
    assert.equal(nameOf(r4.poleDriverId), 'Gaspar');
    assert.equal(nameOf(r4.fastestLapDriverId), 'Antsaws');
    assert.deepEqual(summary(r4).map((s) => `${s.pos}.${s.name}:${s.pts}`),
        ['1.Gaspar:26', '2.Antsaws:19', '3.Bagna:15', '4.MarKE:12', '5.Kiwi:10']);
});

test('el orden de rondas sigue la cronología de los archivos', () => {
    const rounds = tournament.races.map((r) => r.round);
    assert.deepEqual(rounds, rounds.map((_, i) => i + 1)); // 1, 2, 3, ... sin huecos
    rounds.forEach((r, i) => i && assert.ok(r > rounds[i - 1], `rondas desordenadas: ${rounds}`));
    const dates = tournament.races.map((r) => r.date);
    assert.deepEqual([...dates].sort(), dates);
});

test('clasificación acumulada tras las primeras 3 rondas (fija, no cambia con carreras nuevas)', () => {
    const firstRounds = { ...tournament, races: tournament.races.filter((r) => r.round <= 3) };
    const table = calculateStandings(firstRounds).filter((d) => d.racesCount > 0).map((d) => `${d.name}:${d.points}`);
    assert.deepEqual(table, ['Gaspar:69', 'Antsaws:65', 'MarKE:40', 'Kiwi:37', 'Nauta:20', 'Bagna:15']);
});

test('cada carrera tiene ganador, posiciones consecutivas y nombres de GP configurados', () => {
    for (const r of tournament.races) {
        assert.deepEqual(r.results.map((x) => x.position), r.results.map((_, i) => i + 1), `Ronda ${r.round}`);
        assert.ok(r.results.length > 0 && !r.results[0].dnf, `Ronda ${r.round} sin ganador`);
        assert.ok(championship.trackNames[r.trackId], `Falta el nombre de "${r.trackId}" en config/championship.json > trackNames`);
    }
});

// ---------------------------------------------------------------------------
// Reglas puntuales con datos sintéticos
// ---------------------------------------------------------------------------
test('DNF: quien hace menos del 50% de las vueltas del ganador no puntúa', () => {
    const lap = (guid, cuts = 0, t = 60000) => ({ DriverGuid: guid, LapTime: t, Cuts: cuts });
    const session = {
        RaceLaps: 4,
        Result: [
            { DriverName: 'A', DriverGuid: 'a', BestLap: 60000, TotalTime: 1 },
            { DriverName: 'B', DriverGuid: 'b', BestLap: 59000, TotalTime: 1 },
            { DriverName: '', DriverGuid: 'ghost', BestLap: 999999999, TotalTime: 0 },
        ],
        Laps: [lap('a'), lap('a'), lap('a'), lap('a'), lap('b', 1, 50000)],
    };
    const { classification, fastestLap } = parseRace(session);
    assert.deepEqual(classification.map((c) => [c.guid, c.dnf]), [['a', false], ['b', true]]);
    // la vuelta de 50s de B tuvo cortes, no cuenta y además B es DNF
    assert.equal(fastestLap.guid, 'a');
});

test('Pole ignora vueltas inválidas (999999999)', () => {
    const pole = findPole({ Result: [
        { DriverGuid: 'x', BestLap: 999999999 },
        { DriverGuid: 'y', BestLap: 70000 },
        { DriverGuid: 'z', BestLap: 65000 },
    ] });
    assert.equal(pole.guid, 'z');
});

// ---------------------------------------------------------------------------
// Datos publicados para la web
// ---------------------------------------------------------------------------
test('data/tournament.js está actualizado (correr "node scripts/build.js" si falla)', () => {
    const src = fs.readFileSync(path.join(ROOT, 'data/tournament.js'), 'utf8');
    const published = JSON.parse(src.slice(src.indexOf('{'), src.lastIndexOf('}') + 1));
    delete published.generatedAt;
    assert.deepEqual(published, JSON.parse(JSON.stringify(full)));
});

// ---------------------------------------------------------------------------
// Temporadas
// ---------------------------------------------------------------------------
test('temporada nueva sin carpeta de resultados: arranca vacía sin romper el build', () => {
    const t = buildTournament({ rawDir: path.join(ROOT, 'data/raw/no-existe'), championship: { ...championship, season: 'no-existe' }, drivers });
    assert.equal(t.races.length, 0);
    assert.equal(t.pendingRounds.length, 0);
});

test('temporada archivada: usa los pilotos guardados al cerrarla y queda en el Salón de la Fama', () => {
    const os = require('os');
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cfg-'));
    fs.mkdirSync(path.join(tmp, 'seasons'));
    const sanctioned = drivers.map((d) => (d.id === 'd_antsaws' ? { ...d, adjustments: [{ id: 'x', points: -100, note: 'test', date: null }] } : d));
    fs.writeFileSync(path.join(tmp, 'seasons', 's1.drivers.json'), JSON.stringify(sanctioned));
    const t = buildTournament({
        rawDir: path.join(ROOT, 'data/raw/s2'),
        championship: { ...championship, season: 's2', archivedSeasons: [{ season: 's1', title: 'Temporada 1', archivedAt: '2026-12-20' }] },
        drivers,
        rawRoot: path.join(ROOT, 'data/raw'),
        configDir: tmp,
    });
    assert.equal(t.races.length, 0);
    assert.equal(t.pastSeasons.length, 1);
    const past = t.pastSeasons[0];
    assert.equal(past.title, 'Temporada 1');
    assert.equal(past.races.length, 8);
    assert.equal(past.standings[0].name, 'Gaspar'); // Antsaws pierde 100 por la sanción guardada
});

// ---------------------------------------------------------------------------
// Corroboración independiente: el orden publicado tiene que coincidir con las vueltas reales
// ---------------------------------------------------------------------------
test('cada carrera: el orden de llegada coincide con las vueltas del JSON (más vueltas y quién cerró antes)', () => {
    tournament.races.forEach((race) => {
        const session = readJson(path.join(RAW, race.sourceFile));
        const laps = {};
        (session.Laps || []).forEach((l) => { (laps[l.DriverGuid] = laps[l.DriverGuid] || []).push(l); });
        const expected = Object.keys(laps)
            .filter((g) => laps[g].length > 0)
            .sort((a, b) => (laps[b].length - laps[a].length) || (laps[a][laps[a].length - 1].Timestamp - laps[b][laps[b].length - 1].Timestamp));
        const guidOf = Object.fromEntries(drivers.flatMap((d) => (d.guids || []).map((g) => [d.id, g])));
        const published = race.results.map((r) => guidOf[r.driverId] || r.driverId.replace(/^guid_/, ''));
        assert.deepEqual(published, expected, `Ronda ${race.round} (${race.circuit}): el orden no coincide con las vueltas`);
    });
});

test('incidentes: choques espejados se cuentan una vez y los seguidos se agrupan', () => {
    const { incidentsOf } = require('../scripts/lib/ac-parser.js');
    const car = (a, b, speed, X) => ({ Type: 'COLLISION_WITH_CAR', Driver: { Guid: a }, OtherDriver: { Guid: b }, ImpactSpeed: speed, WorldPosition: { X, Z: 0 } });
    const wall = (a, speed, X) => ({ Type: 'COLLISION_WITH_ENV', Driver: { Guid: a }, OtherDriver: {}, ImpactSpeed: speed, WorldPosition: { X, Z: 0 } });
    const out = incidentsOf({ Events: [
        car('a', 'b', 20.4, 0), car('b', 'a', 19, 0.5),          // un solo toque
        wall('c', 55, 500),                                         // muro, lejos
        car('a', 'c', 80, 900), car('c', 'a', 79, 901), wall('a', 30, 905)   // múltiple
    ] });
    assert.deepEqual(out.map(x => [x.kind, x.guids.join(''), x.speed, x.contacts, x.walls]),
        [['car', 'ab', 20, 1, 0], ['wall', 'c', 55, 1, 1], ['multi', 'ac', 80, 2, 1]]);
});

test('incidentes: vuelta estimada por el tiempo perdido, y rango cuando no hay evidencia', () => {
    const { incidentsOf } = require('../scripts/lib/ac-parser.js');
    // Dos pilotos, 5 vueltas de 60 s; "a" pierde 10 s en la vuelta 3
    const lapsOf = (g, slow) => { let ts = 0; return [0, 1, 2, 3, 4].map(i => { const t = 60000 + (i === slow ? 10000 : 0); ts += t; return { DriverGuid: g, LapTime: t, Timestamp: ts }; }); };
    const ev = (a, b, X) => ({ Type: 'COLLISION_WITH_CAR', Driver: { Guid: a }, OtherDriver: { Guid: b }, ImpactSpeed: 30, WorldPosition: { X, Z: 0 } });
    const out = incidentsOf({ Laps: [...lapsOf('a', 2), ...lapsOf('b', -1), ...lapsOf('c', -1)], Events: [ev('a', 'b', 0), ev('b', 'a', 0), ev('b', 'c', 500), ev('c', 'b', 500)] });
    // El primer choque coincide con la vuelta lenta de "a"
    assert.equal(out[0].lap, 3);
    assert.equal(out[0].sure, true);
    assert.deepEqual([out[0].from, out[0].to], [120000, 190000]);
    // El segundo (b con c) no tiene pérdida: queda acotado desde la vuelta 3 hasta el final
    assert.equal(out[1].sure, false);
    assert.deepEqual([out[1].lap, out[1].lapTo], [3, 5]);
});

// ---------------------------------------------------------------------------
// Formato de dos carreras por fecha (temporada 2): Carrera 1 + Carrera 2 con grilla invertida
// ---------------------------------------------------------------------------
function twoRaceSeason({ race2 = {} } = {}) {
    const os = require('os');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 's2-'));
    const src = path.join(RAW, 'tsukuba');
    fs.mkdirSync(path.join(dir, 'tsukuba'));
    for (const f of fs.readdirSync(src)) fs.copyFileSync(path.join(src, f), path.join(dir, 'tsukuba', f));
    // Carrera 2 de mentira: mismo archivo con el resultado al revés y 20 minutos después
    const r1 = readJson(path.join(src, fs.readdirSync(src).find(f => f.includes('RACE'))));
    const r2 = { ...r1, Result: r1.Result.slice().reverse(), Events: [] };
    fs.writeFileSync(path.join(dir, 'tsukuba', '2026_12_3_1_20_RACE.json'), JSON.stringify(r2));
    const champ = { ...championship, racesPerRound: 2, race2, archivedSeasons: [] };
    const t = buildTournament({ rawDir: dir, championship: champ, drivers });
    fs.rmSync(dir, { recursive: true, force: true });
    return t;
}

test('dos carreras por fecha: Carrera 1 con la grilla de la clasificación y Carrera 2 invertida', () => {
    const t = twoRaceSeason({ race2: { pointsSystem: [10, 8, 6, 5, 4, 3, 2, 1] } });
    assert.equal(t.races.length, 2);
    const [c1, c2] = t.races;
    assert.deepEqual([c1.round, c1.heat, c2.round, c2.heat], [1, 1, 1, 2]);
    assert.equal(c2.gridType, 'reversed');
    assert.match(c1.id, /_c1$/);
    assert.match(c2.id, /_c2$/);
    // Grilla de la Carrera 2 = llegada de la Carrera 1 al revés (el ganador larga último entre los que terminaron)
    const finished = c1.results.filter(r => !r.dnf).map(r => r.driverId);
    const gridOrder = Object.entries(c2.grid).sort((a, b) => a[1] - b[1]).map(([id]) => id);
    assert.deepEqual(gridOrder.slice(0, finished.length), finished.slice().reverse());
    // Pole solo en la Carrera 1; la Carrera 2 tiene su propia tabla de puntos
    assert.ok(c1.poleDriverId);
    assert.equal(c2.poleDriverId, '');
    assert.equal(c2.poleBonus, false);
    assert.deepEqual(c2.pointsSystem, [10, 8, 6, 5, 4, 3, 2, 1]);
    const p2 = computeRacePoints(c2, t.pointsSystem);
    const w2 = c2.results.find(r => r.position === 1);
    assert.equal(p2[w2.driverId] >= 10 && p2[w2.driverId] <= 11, true);
    // La tabla suma las dos carreras
    const table = calculateStandings(t);
    const p1 = computeRacePoints(c1, t.pointsSystem);
    for (const d of table) assert.equal(d.points, (p1[d.id] || 0) + (p2[d.id] || 0) + d.adjustmentPoints);
    assert.equal(t.rules.racesPerRound, 2);
});

test('dos carreras por fecha: invertir solo los N primeros', () => {
    const { reversedGrid } = require('../scripts/lib/build-tournament');
    const cls = ['a', 'b', 'c', 'd', 'e'].map((guid, i) => ({ guid, dnf: guid === 'e' }));
    assert.deepEqual(reversedGrid(cls, 'all'), ['e', 'd', 'c', 'b', 'a']);
    assert.deepEqual(reversedGrid(cls, 3), ['c', 'b', 'a', 'd', 'e']);
});

test('dos carreras por fecha: piloto de la fecha, cartas y Discord usan las dos carreras', () => {
    const stats = require('../js/core/stats');
    const { message } = require('../scripts/discord.js');
    const t = twoRaceSeason();
    const [c1, c2] = t.races;
    const potd = stats.raceOfTheDay(t, c2.id);
    assert.equal(potd.races.length, 2);
    assert.deepEqual(stats.raceOfTheDay(t, c1.id).driverId, potd.driverId);
    // La grilla invertida no cuenta para "Clasificación" ni para remontadas
    const onlyC2 = stats.driverRatings({ ...t, races: [c2] });
    for (const r of Object.values(onlyC2)) { assert.equal(r.quali, null); assert.equal(r.racecraft, null); }
    assert.ok(!Object.values(stats.achievements(t)).flat().some(a => a.id === 'comeback' && a.races.some(x => x.id === c2.id)));
    const msg = message(t, [c1, c2]);
    assert.match(msg, /\*\*Carrera 1:\*\* 🥇/);
    assert.match(msg, /\*\*Carrera 2 \(grilla invertida\):\*\* 🥇/);
    assert.match(msg, /⚡ Vuelta rápida C1: .*⚡ Vuelta rápida C2: /);
});

test('temporada 1 sin cambios: con una carrera por fecha no hay Carrera 1/2', () => {
    assert.ok(tournament.races.every(r => !r.heat && !r.gridType && !r.pointsSystem));
    assert.equal(tournament.rules.racesPerRound, 1);
});

test('dos carreras por fecha con archivos reales del servidor (prueba en Nürburgring)', () => {
    const dir = path.join(__dirname, 'fixtures', 'dos-carreras');
    const champ = { ...championship, racesPerRound: 2, race2: {}, archivedSeasons: [] };
    const t = buildTournament({ rawDir: dir, championship: champ, drivers });
    const name = id => t.drivers.find(d => d.id === id).name;
    const gridOf = r => Object.entries(r.grid).sort((a, b) => a[1] - b[1]).map(([id]) => name(id));
    assert.deepEqual(t.warnings, []);
    const [c1, c2] = t.races;
    assert.deepEqual([c1.heat, c2.heat, c2.gridType], [1, 2, 'reversed']);
    assert.deepEqual(gridOf(c1), ['Antsaws', 'Gaspar', 'Kiwi', 'Nauta', 'Bagna']);
    assert.deepEqual(c1.results.map(r => name(r.driverId)), ['Gaspar', 'Antsaws', 'Kiwi', 'Nauta', 'Bagna']);
    // Carrera 2: la llegada de la 1 al revés (Bagna, último en la 1, larga primero y cierra 1ª vuelta adelante)
    assert.deepEqual(gridOf(c2), ['Bagna', 'Nauta', 'Kiwi', 'Antsaws', 'Gaspar']);
    assert.deepEqual(c2.results.map(r => name(r.driverId)), ['Gaspar', 'Antsaws', 'Bagna', 'Kiwi', 'Nauta']);
    assert.equal(name(c1.poleDriverId), 'Antsaws');
    assert.equal(c2.poleDriverId, '');
    const table = calculateStandings(t);
    assert.deepEqual(table.slice(0, 5).map(d => [d.name, d.points]),
        [['Gaspar', 50], ['Antsaws', 39], ['Kiwi', 27], ['Bagna', 25], ['Nauta', 22]]);
});

test('fecha cargada a mano (resultados.json) entra en orden y suma puntos', () => {
    const os = require('os');
    const fs = require('fs');
    const path = require('path');
    const { buildTournament } = require('../scripts/lib/build-tournament');
    const { computeRacePoints } = require('../js/core/scoring');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'manual-'));
    fs.mkdirSync(path.join(dir, 'okayama'));
    fs.writeFileSync(path.join(dir, 'okayama', 'resultados.json'), JSON.stringify({
        date: '2026-12-03', time: '01:30', trackId: 'okayama', circuit: 'GP de Okayama',
        poleDriverId: 'a', fastestLapDriverId: 'b',
        results: [{ driverId: 'b' }, { driverId: 'a' }, { driverId: 'c', dnf: true }],
    }));
    const t = buildTournament({
        rawDir: dir,
        championship: { season: 's1', pointsSystem: [25, 18, 15], fastestLapBonus: true, poleBonus: true },
        drivers: ['a', 'b', 'c'].map((id) => ({ id, guids: [id], name: id })),
    });
    assert.equal(t.races.length, 1);
    const r = t.races[0];
    assert.equal(r.manual, true);
    assert.equal(r.round, 1);
    assert.deepEqual(JSON.parse(JSON.stringify(computeRacePoints(r, [25, 18, 15]))), { b: 26, a: 19, c: 0 });
    assert.deepEqual(t.warnings, []);
});

test('temporada 1: las 3 fechas cargadas a mano (Lime Rock, Okayama, Summit Point) entran en orden', () => {
    const manual = full.races.filter((r) => r.manual);
    assert.deepEqual(manual.map((r) => `${r.round}.${r.circuit}`), ['3.GP de Lime Rock Park', '7.GP de Okayama', '8.GP de Summit Point Main']);
    const pts = (r) => Object.entries(computeRacePoints(r, championship.pointsSystem)).map(([id, p]) => `${nameOf(id)}:${p}`);
    assert.deepEqual(pts(manual[0]), ['Antsaws:27', 'Gaspar:18', 'Bagna:15', 'MarKE:12', 'Kiwi:10', 'Nauta:0']);
    assert.deepEqual(pts(manual[1]), ['Bagna:26', 'Antsaws:19', 'Gaspar:15', 'Kiwi:12', 'MarKE:10', 'Peluca:8', 'Nauta:6']);
    assert.deepEqual(pts(manual[2]), ['Bagna:26', 'MarKE:19', 'Gaspar:15', 'Antsaws:12', 'Kiwi:10', 'Peluca:8', 'Nauta:6']);
    assert.deepEqual(calculateStandings(full).map((d) => `${d.name}:${d.points}`),
        ['Antsaws:167', 'Gaspar:141', 'Bagna:122', 'MarKE:117', 'Kiwi:89', 'Nauta:44', 'Peluca:32']);
});

test('bonus de terminar y de mejor remontada (sistema de la temporada de prueba)', () => {
    const fx = path.join(__dirname, 'fixtures/dos-carreras');
    const t = buildTournament({
        rawDir: fx,
        championship: { season: 'x', pointsSystem: [15, 12, 10, 8, 7, 6, 5, 4, 3, 2], fastestLapBonus: true, poleBonus: true,
            finishBonus: true, comebackBonus: true, racesPerRound: 2, race2: { reverseGrid: 'all' } },
        drivers,
    });
    const pts = (r) => Object.entries(computeRacePoints(r, t.pointsSystem)).map(([id, p]) => `${nameOf(id)}:${p}`);
    // C1: Gaspar larga 2º y gana (+1 terminar, +1 remontada, +1 VR); Antsaws pole
    assert.deepEqual(pts(t.races[0]), ['Gaspar:17', 'Antsaws:15', 'Kiwi:11', 'Nauta:9', 'Bagna:8']);
    // C2 grilla invertida: Gaspar larga 5º y gana (remonta 4 puestos)
    assert.deepEqual(pts(t.races[1]), ['Gaspar:17', 'Antsaws:14', 'Bagna:11', 'Kiwi:9', 'Nauta:8']);
    assert.equal(t.rules.comebackBonus, true);
});

test('calculadora de posiciones: antes de la última fecha, MarKE contra Bagna', () => {
    const { positionScenarios } = require('../js/core/scoring');
    const before = { ...full, races: full.races.filter((r) => r.round <= 7) };
    const res = positionScenarios(before, 'd_marke', 'd_bagna');
    assert.equal(res.gap, 2);
    const t = res.rows.map((r) => `${r.position}:${r.status}:${r.rivalFrom ?? '-'}:${r.tieAt ?? '-'}`);
    // Saliendo 5º (108) empatan si Bagna sale 4º (108) y gana él por victorias: hace falta que salga 6º o peor
    assert.deepEqual(t, ['1:always:-:-', '2:depends:3:-', '3:depends:4:-', '4:depends:5:-', '5:depends:6:4', '6:depends:7:5', '7:depends:dnf:6']);
    assert.equal(positionScenarios(before, 'd_marke', 'd_marke'), null);
});
