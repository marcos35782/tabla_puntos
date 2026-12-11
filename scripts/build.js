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
// Otra temporada (ej: la de prueba): BUILD_CONFIG=config/prueba BUILD_OUT=data/prueba node scripts/build.js
const CONFIG = path.resolve(ROOT, process.env.BUILD_CONFIG || 'config');
const OUT = path.resolve(ROOT, process.env.BUILD_OUT || 'data');
const championship = readJson(path.join(CONFIG, 'championship.json'));
const ownDrivers = path.join(CONFIG, 'drivers.json');
const drivers = readJson(fs.existsSync(ownDrivers) ? ownDrivers : path.join(ROOT, 'config', 'drivers.json'));
const rawDir = path.join(ROOT, 'data', 'raw', championship.season);

const tournament = buildTournament({
    rawDir,
    championship,
    drivers,
    rawRoot: path.join(ROOT, 'data', 'raw'),
    configDir: CONFIG,
});
tournament.generatedAt = new Date().toISOString();

const json = JSON.stringify(tournament, null, 2);
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'tournament.json'), json + '\n');
fs.writeFileSync(
    path.join(OUT, 'tournament.js'),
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
console.log(`\nGenerado: ${path.relative(ROOT, OUT)}/tournament.json y tournament.js\n`);
