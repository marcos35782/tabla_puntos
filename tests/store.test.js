/**
 * Tests del store (modo local, sin data/tournament.js): migración del formato viejo,
 * carga de carreras, validaciones, pilotos retirados y nueva temporada.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPage, memoryStorage } = require('./helpers/browser');

function freshApp(initialState) {
    const storage = memoryStorage();
    const first = loadPage({ localStorage: storage });
    if (initialState) storage.setItem(first.App.config.STORAGE_KEY, JSON.stringify(initialState));
    return loadPage({ localStorage: storage });
}

test('migra datos guardados con el formato viejo (bonusPoints/bonusNote)', () => {
    const { App: base } = loadPage();
    const v1 = JSON.parse(JSON.stringify(base.config.DEFAULT_STATE));
    v1.drivers.forEach(d => { delete d.adjustments; delete d.active; d.bonusPoints = 0; d.bonusNote = ''; });
    v1.drivers[0].bonusPoints = -5;
    v1.drivers[0].bonusNote = 'Sanción';

    const { App } = freshApp(v1);
    const d0 = App.store.state.drivers[0];
    assert.equal(App.store.mode, 'local');
    assert.equal(d0.adjustments[0].points, -5);
    assert.equal(d0.bonusPoints, undefined);
    const st = App.scoring.calculateStandings(App.store.state);
    assert.equal(st.find(d => d.id === 'd_antsaws').points, 41); // 27 + 19 - 5
});

test('carga de carrera con terminó / DNF / no corrió', () => {
    const { App } = freshApp();
    const r = App.store.saveRace({
        circuit: 'GP DE MONZA', date: '2026-12-08', fastestLapDriverId: 'd_kiwi', poleDriverId: 'd_kiwi', flBonus: true, poleBonus: true,
        entries: [
            { driverId: 'd_kiwi', status: 'finished' },
            { driverId: 'd_nauta', status: 'dnf' },
            { driverId: 'd_marke', status: 'finished' },
            { driverId: 'd_bagna', status: 'dns' }
        ]
    });
    assert.ok(r.ok, r.error);
    const race = App.store.state.races[2];
    assert.equal(race.round, 3);
    assert.deepEqual(JSON.parse(JSON.stringify(race.results.map(x => [x.driverId, x.position, x.dnf]))), [['d_kiwi', 1, false], ['d_marke', 2, false], ['d_nauta', 3, true]]);
    const st = App.scoring.calculateStandings(App.store.state);
    assert.equal(st.find(d => d.id === 'd_kiwi').points, 15 + 12 + 25 + 1 + 1);
    assert.equal(st.find(d => d.id === 'd_bagna').racesCount, 0);
});

test('validaciones: sin participantes, VR de quien no corrió, piloto repetido', () => {
    const { App } = freshApp();
    assert.ok(!App.store.saveRace({ circuit: 'X', entries: [{ driverId: 'd_kiwi', status: 'dns' }] }).ok);
    assert.ok(!App.store.saveRace({ circuit: 'X', fastestLapDriverId: 'd_bagna', entries: [{ driverId: 'd_kiwi', status: 'finished' }, { driverId: 'd_bagna', status: 'dns' }] }).ok);
    assert.ok(!App.store.saveRace({ circuit: 'X', entries: [{ driverId: 'd_kiwi', status: 'finished' }, { driverId: 'd_kiwi', status: 'dnf' }] }).ok);
    assert.ok(!App.store.saveRace({ circuit: '  ', entries: [{ driverId: 'd_kiwi', status: 'finished' }] }).ok);
    assert.equal(App.store.state.races.length, 2);
});

test('retirar conserva el historial; borrar solo si nunca corrió', () => {
    const { App } = freshApp();
    assert.ok(!App.store.deleteDriver('d_nauta').ok);
    assert.ok(App.store.setDriverActive('d_nauta', false).ok);
    assert.ok(App.scoring.calculateStandings(App.store.state).find(d => d.id === 'd_nauta'));
    assert.ok(App.store.setDriverActive('d_bagna', false).ok);
    assert.ok(!App.scoring.calculateStandings(App.store.state).find(d => d.id === 'd_bagna'));
    assert.ok(App.store.deleteDriver('d_bagna').ok);
});

test('nueva temporada: archiva campeón y arranca de cero', () => {
    const { App } = freshApp();
    const r = App.store.startNewSeason({ title: 'TEMPORADA 2027', keepDrivers: true, resetLicense: true });
    assert.ok(r.ok, r.error);
    const past = App.store.state.pastSeasons[0];
    assert.equal(past.standings[0].id, 'd_antsaws');
    assert.equal(past.standings[0].points, 46);
    assert.equal(App.store.state.races.length, 0);
    assert.equal(App.store.state.title, 'TEMPORADA 2027');
});

test('constructores suman los puntos de sus pilotos', () => {
    const { App } = freshApp();
    const cons = App.scoring.calculateConstructors(App.scoring.calculateStandings(App.store.state));
    assert.equal(cons[0].name, 'Nerv');
    assert.equal(cons[0].points, 46);
});

test('número de auto: conserva el cero adelante ("09") y rechaza valores inválidos', () => {
    const { App } = freshApp();
    assert.ok(App.store.updateDriver('d_gaspar', { number: '09' }).ok);
    assert.equal(App.store.state.drivers.find(d => d.id === 'd_gaspar').number, '09');
    assert.ok(!App.store.updateDriver('d_gaspar', { number: '1234' }).ok);
    assert.ok(App.store.updateDriver('d_gaspar', { number: '' }).ok);
    assert.equal(App.store.state.drivers.find(d => d.id === 'd_gaspar').number, null);
    assert.ok(App.store.addDriver({ name: 'Nuevo', number: '007' }).ok);
    assert.equal(App.store.state.drivers.find(d => d.name === 'Nuevo').number, '007');
});
