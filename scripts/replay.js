#!/usr/bin/env node
'use strict';
/**
 * Saca los datos de una repetición de Assetto Corsa para una fecha sin archivos del servidor.
 *
 *   node scripts/replay.js <archivo.acreplay> <carpeta de la fecha>
 *   ej: node scripts/replay.js "AC_011226-233209_R_...lime_rock_park_chicane.acreplay" "data/raw/s1/lime rock park"
 *
 * Deja <carpeta>/replay.json (chico: tiempos de vuelta, salidas de pista) y el build lo usa
 * para completar la fecha cargada a mano. La repetición en sí no se sube al repo (pesa mucho).
 */
const fs = require('fs');
const path = require('path');
const { parseReplay, analyzeReplay } = require('./lib/acreplay');

const [file, folder] = process.argv.slice(2);
if (!file || !folder) {
    console.error('Uso: node scripts/replay.js <archivo.acreplay> <carpeta de la fecha>');
    process.exit(1);
}
const rep = parseReplay(fs.readFileSync(file));
const data = analyzeReplay(rep);
data.source = path.basename(file);
fs.mkdirSync(folder, { recursive: true });
fs.writeFileSync(path.join(folder, 'replay.json'), JSON.stringify(data, null, 1) + '\n');
const order = data.cars.slice().sort((a, b) => (b.laps.length - a.laps.length) || ((a.finishTime || 1e12) - (b.finishTime || 1e12)));
console.log(`${data.track}${data.config ? ' (' + data.config + ')' : ''}: ${data.laps} vueltas, grabada por ${data.recordedBy}`);
order.forEach((c, i) => {
    const best = c.laps.length ? Math.min(...c.laps) : null;
    console.log(`${String(i + 1).padStart(2)}. ${c.name.padEnd(16)} ${String(c.laps.length).padStart(2)} v.  mejor ${best ? (best / 1000).toFixed(3) : '—'}  salidas ${c.offs.length}`);
});
