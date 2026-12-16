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

test('campeonato: con 0 fechas por correr, el líder es campeón', () => {
    const r = stats.championScenarios(T, 0);
    assert.equal(r.drivers[0].status, 'champion');
    assert.ok(r.drivers.slice(1).every(d => d.status === 'out'));
});

test('campeonato: con 1 fecha, Antsaws (109) depende de que Gaspar (93) no le descuente más de 15', () => {
    const r = stats.championScenarios(T, 1);
    assert.equal(r.maxPerRace, 27);   // 25 + pole + VR
    assert.equal(r.maxGain, 9);       // 27 - 18
    const lead = r.drivers[0];
    assert.equal(lead.name, 'Antsaws');
    assert.equal(lead.status, 'leader');
    assert.equal(lead.clinchNext.name, 'Gaspar');
    assert.equal(lead.clinchNext.need, -15);
    const gaspar = r.drivers.find(d => d.name === 'Gaspar');
    assert.equal(gaspar.status, 'needs');
    assert.equal(gaspar.leaderMax, 10); // 93 + 27 = 120 -> Antsaws no puede sumar más de 10
    assert.equal(r.drivers.find(d => d.name === 'MarKE').status, 'out'); // 76 + 27 < 109
});

test('campeonato: con 3 fechas, Gaspar depende de sí mismo (16 de diferencia < 3 x 9)', () => {
    const r = stats.championScenarios(T, 3);
    assert.equal(r.drivers.find(d => d.name === 'Gaspar').status, 'own');
    // Antsaws necesitaría sacarle 2 x 27 + 1 - 16 = 39 a Gaspar en una fecha: imposible (máximo 27)
    assert.equal(r.drivers[0].clinchNext.need, 39);
    assert.equal(r.drivers[0].clinchNext.possible, false);
    // nadie "sin chances" puede alcanzar al líder ni ganando todo
    r.drivers.filter(d => d.status === 'out').forEach(d => assert.ok(d.maxPossible < r.drivers[0].points));
});

test('resultados para sumar x puntos en una fecha', () => {
    const P = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
    const nine = stats.resultsForPoints(9, P);
    assert.equal(nine.noBonus, 5);   // 5º = 10
    assert.equal(nine.oneBonus, 6);  // 6º = 8 + 1
    assert.equal(nine.twoBonus, 6);  // 7º = 6 + 2 no alcanza
    assert.equal(nine.possible, true);
    const one = stats.resultsForPoints(1, P);
    assert.equal(one.noBonus, 10);
    assert.equal(one.poleAlone, true);
    assert.equal(stats.resultsForPoints(28, P).possible, false);
    assert.equal(stats.resultsForPoints(26, P).noBonus, null);
    assert.equal(stats.resultsForPoints(26, P).oneBonus, 1);
});

test('objetivos por puesto: MarKE 3º con 1 fecha por correr', () => {
    const g = stats.positionGoals(T, 1).find(x => x.name === 'MarKE');
    assert.equal(g.position, 3);
    assert.equal(g.bestPos, 2);          // a Antsaws (109) no lo alcanza: 76 + 27 = 103
    assert.equal(g.worstPos, 5);         // Kiwi (57) y Bagna (55) lo pueden pasar
    assert.deepEqual(g.threats.map(t => t.name), ['Kiwi', 'Bagna']);
    assert.equal(g.keep.points, 9);      // Kiwi puede llegar a 84: necesita 85 - 76
    assert.equal(g.keep.noBonus, 5);
    assert.equal(g.keep.oneBonus, 6);
    assert.equal(g.climb.name, 'Gaspar');
    assert.equal(g.climb.gain, 18);      // 93 - 76 + 1
    assert.equal(g.climb.rivalMax, 9);   // si gana con todo (27), Gaspar tiene que sumar 9 o menos
});

test('objetivos por puesto: con el título definido, el 2º puede quedar asegurado', () => {
    // Estado armado: el líder ya es campeón y el 2º no puede ser alcanzado
    const state = {
        pointsSystem: [25, 18, 15],
        drivers: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }],
        races: [1, 2, 3, 4].map(n => ({
            id: `r${n}`, round: n, flBonus: true, poleBonus: true, fastestLapDriverId: 'a', poleDriverId: 'a',
            results: [{ driverId: 'a', position: 1, dnf: false }, { driverId: 'b', position: 2, dnf: false }, { driverId: 'c', position: 3, dnf: false }]
        }))
    };
    // A 108, B 72, C 60 con 1 fecha: B llega como mucho a 99 < 108 (A campeón); B 72 vs C 60+27=87 -> B no asegurado
    const goals = stats.positionGoals(state, 1);
    const b = goals.find(g => g.id === 'b');
    assert.equal(b.secured, false);
    assert.equal(b.bestPos, 2);
    assert.equal(b.keep.points, 60 + 27 - 72 + 1); // 16 -> llegar 2º (18), o 3º (15) con un bonus
    assert.equal(b.keep.noBonus, 2);
    assert.equal(b.keep.oneBonus, 3);
    assert.equal(b.climb.possible, false);
    const sc = stats.championScenarios(state, 1);
    assert.equal(sc.drivers[0].status, 'champion');
});

test('cartas de piloto: puntajes con los datos reales de la temporada', () => {
    const stats = require('../js/core/stats.js');
    const official = require('./helpers/browser').readOfficial();
    const r = stats.driverRatings(official);
    assert.deepEqual(
        Object.entries(r).sort((a, b) => b[1].overall - a[1].overall).map(([id, x]) => [id, x.overall]),
        [['d_antsaws', 90], ['d_gaspar', 89], ['d_bagna', 87], ['d_marke', 86], ['d_kiwi', 80], ['d_peluca', 71], ['d_nauta', 70]]);
    assert.deepEqual(r.d_marke, { overall: 86, races: 5, best: 'pace', pace: 94, quali: 89, consistency: 81, clean: 86, racecraft: 75 });
    // Gaspar es el más limpio (9 toques en 5 carreras)
    assert.equal(Math.max(...Object.values(r).map(x => x.clean)), r.d_gaspar.clean);
    for (const x of Object.values(r)) for (const k of stats.RATING_KEYS) assert.ok(x[k.key] >= 40 && x[k.key] <= 99);
});

test('cartas de piloto: sin datos de toques ni grilla igual calcula con lo que hay', () => {
    const stats = require('../js/core/stats.js');
    const state = { races: [{ results: [
        { driverId: 'a', position: 1, bestLap: 60000 }, { driverId: 'b', position: 2, bestLap: 61200 }] }] };
    const r = stats.driverRatings(state);
    assert.equal(r.a.pace, 99);
    assert.equal(r.b.pace, 91);
    assert.equal(r.a.clean, null);
    assert.equal(r.a.overall, 99);
});

test('piloto de la fecha, cambio de la carta y logros con los datos reales', () => {
    const stats = require('../js/core/stats.js');
    const official = require('./helpers/browser').readOfficial();
    const byRound = n => official.races.find(r => r.round === n).id;
    const potd = [1, 2, 3, 4, 5].map(n => { const x = stats.raceOfTheDay(official, byRound(n)); return [x.driverId, x.rating.overall]; });
    assert.deepEqual(potd, [['d_antsaws', 92], ['d_gaspar', 93], ['d_gaspar', 92], ['d_bagna', 90], ['d_antsaws', 91]]);

    assert.deepEqual(stats.ratingTrend(official),
        { d_antsaws: 0, d_gaspar: -1, d_kiwi: -1, d_marke: 0, d_nauta: 0, d_bagna: -2, d_peluca: 2 });

    const ach = stats.achievements(official);
    const summary = Object.fromEntries(Object.entries(ach).map(([id, l]) => [id, l.map(a => `${a.id}x${a.count}`)]));
    assert.deepEqual(summary, { d_antsaws: ['perfectx2'], d_gaspar: ['cleanx1', 'streakx1'], d_bagna: ['comebackx1'] });
    assert.equal(ach.d_gaspar[1].races[0].detail, '2 seguidas: Magione, Virginia');
});

test('cambio de la carta: un debutante en la última fecha sale como nuevo', () => {
    const stats = require('../js/core/stats.js');
    const race = (round, ids) => ({ id: 'r' + round, round, results: ids.map((id, i) => ({ driverId: id, position: i + 1, bestLap: 60000 + i * 500 })) });
    const trend = stats.ratingTrend({ races: [race(1, ['a', 'b']), race(2, ['a', 'b', 'c'])] });
    assert.equal(trend.c, 'new');
    assert.equal(typeof trend.a, 'number');
    assert.deepEqual(stats.ratingTrend({ races: [race(1, ['a'])] }), {});
});

test('resumen de temporada: MarKE (rival Bagna, víctima Nauta) y Bagna con debut', () => {
    const S = require('../js/core/scoring');
    const St = require('../js/core/stats');
    const { buildTournament, readJson } = require('../scripts/lib/build-tournament');
    const path = require('path');
    const ROOT = path.join(__dirname, '..');
    const championship = readJson(path.join(ROOT, 'config/championship.json'));
    const t = buildTournament({ rawDir: path.join(ROOT, 'data/raw', championship.season), championship,
        drivers: readJson(path.join(ROOT, 'config/drivers.json')), rawRoot: path.join(ROOT, 'data/raw'), configDir: path.join(ROOT, 'config') });
    const w = St.seasonWrapped(t, 'd_marke', S);
    assert.equal(w.position, 4); assert.equal(w.points, 117); assert.equal(w.podiums, 4);
    assert.equal(w.rival.name, 'Bagna'); assert.equal(`${w.rival.won}-${w.rival.lost}`, '1-5');
    assert.equal(w.victim.name, 'Nauta'); assert.equal(`${w.victim.won}-${w.victim.lost}`, '7-0');
    assert.equal(w.best.circuit, 'GP de Summit Point Main'); assert.equal(w.best.points, 19);
    assert.equal(`${w.finished}/${w.races}`, '8/8'); assert.equal(w.worst, 5); assert.equal(w.debut, null);
    assert.equal(w.laps, 71);     // las fechas a mano tienen las vueltas de la repetición
    const b = St.seasonWrapped(t, 'd_bagna', S);
    assert.equal(b.debut.circuit, 'GP de Lime Rock Park');
    assert.ok(St.seasonWrapped(t, 'd_antsaws', S).champion);
    assert.equal(St.seasonWrapped(t, 'nadie', S), null);
});

test('premios de la temporada: limpio, choques, muro, adelantamientos', () => {
    const St = require('../js/core/stats');
    const t = require('../data/tournament.json');
    const by = Object.fromEntries(St.seasonAwards(t).map(a => [a.key, a.winners.map(w => w.name).join(',')]));
    assert.equal(by.clean, 'Gaspar'); assert.equal(by.crash, 'Peluca'); assert.equal(by.wall, 'Nauta');
    assert.equal(by.overtakes, 'Bagna'); assert.equal(by.fl, 'Antsaws');
    // empate: premio compartido
    const tie = { drivers: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }], races: [1, 2].map(n => ({ id: 'r' + n, round: n, circuit: 'X',
        contacts: { a: { car: 1, wall: 0 }, b: { car: 1, wall: 0 }, c: { car: 4, wall: 0 } },
        results: [{ driverId: 'a', position: 1 }, { driverId: 'b', position: 2 }, { driverId: 'c', position: 3 }] })) };
    assert.equal(St.seasonAwards(tie).find(a => a.key === 'clean').winners.length, 2);
});
