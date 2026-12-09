#!/usr/bin/env node
/**
 * Uso:  node scripts/build.js
 * Lee config/ + data/raw/<season>/ y genera:
 *   - data/tournament.json  (datos procesados, para cualquier consumidor)
 *   - data/tournament.js    (lo mismo como window.TOURNAMENT_DATA, para que la web
 *                            funcione incluso abriendo el HTML con doble click)
 */
const fs = require('fs');
const path = require('path');
const { buildTournament, readJson } = require('./lib/build-tournament');
const { calculateStandings } = require('../js/core/scoring');

const ROOT = path.resolve(__dirname, '..');
const championship = readJson(path.join(ROOT, 'config', 'championship.json'));
const drivers = readJson(path.join(ROOT, 'config', 'drivers.json'));
const rawDir = path.join(ROOT, 'data', 'raw', championship.season);

const tournament = buildTournament({
    rawDir,
    championship,
    drivers,
    rawRoot: path.join(ROOT, 'data', 'raw'),
    configDir: path.join(ROOT, 'config'),
});
tournament.generatedAt = new Date().toISOString();

const json = JSON.stringify(tournament, null, 2);
fs.writeFileSync(path.join(ROOT, 'data', 'tournament.json'), json + '\n');
fs.writeFileSync(
    path.join(ROOT, 'data', 'tournament.js'),
    `// Archivo generado por scripts/build.js - NO editar a mano\nwindow.TOURNAMENT_DATA = ${json};\n`
);

// Resumen por consola
console.log(`\n${tournament.title}`);
tournament.races.forEach((r) => console.log(`  Ronda ${r.round} - ${r.circuit} (${r.date}) - ${r.results.length} pilotos`));
tournament.pendingRounds.forEach((r) => console.log(`  Ronda ${r.round} - ${r.circuit} - PENDIENTE: ${r.reason}`));
if (tournament.pastSeasons.length) console.log(`  Temporadas archivadas: ${tournament.pastSeasons.map((s) => s.title).join(', ')}`);
console.log('\nClasificación:');
calculateStandings(tournament).forEach((d, i) => console.log(`  ${String(i + 1).padStart(2)}. ${d.name.padEnd(10)} ${d.points} pts`));
if (tournament.warnings.length) {
    console.log('\nAvisos:');
    tournament.warnings.forEach((w) => console.log(`  ! ${w}`));
}
console.log('\nGenerado: data/tournament.json y data/tournament.js\n');
