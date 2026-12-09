/**
 * Tests de estadísticas (js/core/stats.js) con los datos reales de la temporada.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { readOfficial } = require('./helpers/browser');
const stats = require('../js/core/stats');

const T = readOfficial();
const race = round => T.races.find(r => r.round === round);

test('nombre lindo del auto', () => {
    assert.equal(stats.prettyCar('ks_mazda_mx5_cup'), 'Mazda MX5 Cup');
    assert.equal(stats.prettyCar(null), '');
});

test('remontadas: Road America (grilla vs. llegada)', () => {
    const gains = Object.fromEntries(stats.raceGains(race(1)).map(g => [g.driverId, g.gained]));
    assert.deepEqual(gains, { d_antsaws: 0, d_gaspar: 1, d_kiwi: 1, d_marke: -2, d_nauta: 0 });
});

test('remontadas: ranking de la temporada suma lo de cada carrera', () => {
    const { ranking, perRace } = stats.comebacks(T);
    assert.equal(perRace.length, T.races.length);
    ranking.forEach(r => {
        const sum = perRace.flatMap(p => p.gains).filter(g => g.driverId === r.driverId && g.gained !== null).reduce((s, g) => s + g.gained, 0);
        assert.equal(r.gained, sum);
    });
    // en una carrera las posiciones ganadas y perdidas se compensan (sin DNF)
    perRace.forEach(p => {
        if (p.gains.some(g => g.dnf)) return;
        assert.equal(p.gains.reduce((s, g) => s + g.gained, 0), 0, `R${p.round} no suma 0`);
    });
});

test('récords de pista: uno por circuito, con la vuelta rápida y la pole', () => {
    const recs = stats.trackRecords(T);
    assert.equal(recs.length, T.races.length); // cada carrera es en un circuito distinto
    const ra = recs.find(r => r.trackId === 'lilski_road_america');
    assert.equal(ra.raceRecord.time, 158018);
    assert.equal(ra.raceRecord.name, 'Antsaws');
    assert.equal(ra.qualiRecord.time, 158501);
    assert.equal(ra.carName, 'Mazda MX5 Cup');
});

test('récords: una vuelta más rápida en otra temporada pasa a ser el récord', () => {
    const past = JSON.parse(JSON.stringify(race(1)));
    past.id = 'old';
    past.fastestLapTime = 150000;
    past.fastestLapDriverId = 'd_kiwi';
    const state = { ...T, pastSeasons: [{ title: 'Temporada vieja', races: [past], drivers: T.drivers }] };
    const ra = stats.trackRecords(state).find(r => r.trackId === 'lilski_road_america');
    assert.equal(ra.raceRecord.time, 150000);
    assert.equal(ra.raceRecord.name, 'Kiwi');
    assert.equal(ra.raceRecord.season, 'Temporada vieja');
    assert.equal(ra.races, 2);
});

test('cara a cara: Antsaws vs Gaspar es consistente', () => {
    const h = stats.headToHead(T, 'd_antsaws', 'd_gaspar');
    assert.ok(h.shared > 0);
    assert.ok(h.a.race + h.b.race <= h.shared);
    const r1 = h.details.find(d => d.round === 1);
    assert.equal(r1.raceWinner, 'a');   // Antsaws 1º, Gaspar 2º
    assert.equal(r1.qualiWinner, 'a');  // pole de Antsaws
    const r2 = h.details.find(d => d.round === 2);
    assert.equal(r2.raceWinner, 'b');   // en Magione ganó Gaspar
    // simetría
    const inv = stats.headToHead(T, 'd_gaspar', 'd_antsaws');
    assert.equal(inv.a.race, h.b.race);
    assert.equal(inv.b.quali, h.a.quali);
});

test('ritmo: Road America vuelta a vuelta', () => {
    const p = stats.racePace(race(1));
    const ant = p.drivers.find(d => d.driverId === 'd_antsaws');
    assert.equal(ant.best, 158018);
    assert.equal(ant.laps.length, 10);
    assert.equal(p.maxLaps, 10);
    assert.equal(p.positions.d_antsaws[9], 1);       // terminó adelante
    assert.equal(p.positions.d_kiwi[9], null);       // doblado: no hizo la vuelta 10
    assert.ok(p.mostConsistent && p.fastestAvg);
    p.drivers.forEach(d => assert.equal(p.positions[d.driverId].length, p.maxLaps));
});
