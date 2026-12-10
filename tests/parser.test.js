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

const tournament = buildTournament({ rawDir: RAW, championship, drivers, rawRoot: path.join(ROOT, 'data/raw'), configDir: path.join(ROOT, 'config') });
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
    assert.deepEqual(published, JSON.parse(JSON.stringify(tournament)));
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
    assert.equal(past.races.length, 5);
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
