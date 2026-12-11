#!/usr/bin/env node
/**
 * Arma el index.html que se publica en GitHub Pages:
 *   - saca el Tailwind del CDN y usa css/tailwind.css (generado con scripts/tailwind.js)
 *   - agrega la vista previa para compartir el link (WhatsApp, Discord, etc.)
 *   - escribe dist/og.html, que el deploy fotografía como og.png (1200×630)
 *
 * Uso: node scripts/site.js <carpeta de salida>   (por defecto _site)
 */
'use strict';

const fs = require('fs');
const path = require('path');
const scoring = require('../js/core/scoring.js');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(ROOT, process.argv[2] || '_site');
const SITE_URL = (fs.readFileSync(path.join(ROOT, 'js/core/config.js'), 'utf8').match(/SITE_URL:\s*'([^']+)'/) || [])[1]
    || 'https://marcos35782.github.io/tabla_puntos/';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function readTournament() {
    const file = path.join(ROOT, 'data', 'tournament.json');
    return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
}

/** Texto e info para la vista previa, a partir de los datos oficiales. */
function previewInfo(t) {
    const title = (t && t.title) || 'Campeonato de Pilotos';
    const [name, season] = title.split(/\s+-\s+/);
    if (!t || !(t.races || []).length) {
        return { title, name, season, races: 0, top: [], description: 'Clasificación, resultados y estadísticas del campeonato de SimRacing.' };
    }
    const standings = scoring.calculateStandings(t).filter(d => d.points > 0 || d.races > 0);
    const top = standings.slice(0, 3);
    const races = t.races.length;
    const total = Number(t.totalRounds) || 0;
    const finished = scoring.seasonFinished(t);
    const progress = finished ? 'Temporada terminada' : total ? `Fecha ${races} de ${total}` : `${races} ${races === 1 ? 'carrera' : 'carreras'}`;
    const lead = top[0];
    const gap = top[1] ? ` (+${lead.points - top[1].points})` : '';
    const rest = top.slice(1).map((d, i) => `${i + 2}º ${d.name} ${d.points}`).join(' · ');
    const description = `${finished ? '🏆 Campeón' : 'Líder'}: ${lead.name} con ${lead.points} pts${gap}${rest ? ` · ${rest}` : ''} — ${progress}.`;
    const drivers = new Map((t.drivers || []).map(d => [d.id, d]));
    return { title, name, season, races, progress, description, finished, top: top.map(d => ({ ...d, carImage: (drivers.get(d.id) || {}).carImage || null })) };
}

function metaTags(info, version) {
    const image = `${SITE_URL}og.png?v=${version}`;
    return [
        ['property', 'og:type', 'website'],
        ['property', 'og:site_name', info.name || info.title],
        ['property', 'og:locale', 'es_AR'],
        ['property', 'og:url', SITE_URL],
        ['property', 'og:title', info.title],
        ['property', 'og:description', info.description],
        ['property', 'og:image', image],
        ['property', 'og:image:width', '1200'],
        ['property', 'og:image:height', '630'],
        ['property', 'og:image:alt', `Tabla de posiciones — ${info.title}`],
        ['name', 'twitter:card', 'summary_large_image'],
        ['name', 'twitter:title', info.title],
        ['name', 'twitter:description', info.description],
        ['name', 'twitter:image', image]
    ].map(([attr, key, value]) => `    <meta ${attr}="${key}" content="${esc(value)}">`).join('\n');
}

/** Página 1200×630 que se convierte en og.png. Usa las mismas fuentes y colores que el sitio. */
function ogHTML(info) {
    const medals = ['#f5b041', '#aeb6bf', '#cd7f32'];
    const lead = info.top[0];
    const rows = info.top.map((d, i) => `
        <div class="row">
            <span class="pos" style="color:${medals[i]}">${i + 1}</span>
            <span class="bar" style="background:${esc(d.color)}"></span>
            <span class="who"><b>${esc(d.name)}</b><small>${esc(d.team || '')}</small></span>
            <span class="pts">${d.points}<small>PTS</small></span>
        </div>`).join('');
    const car = lead && lead.carImage ? `<img class="car" src="../${esc(lead.carImage)}" alt="">` : '';
    return `<!DOCTYPE html>
<html lang="es"><head><meta charset="UTF-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;700&family=Titillium+Web:wght@700;900&display=block" rel="stylesheet">
<style>
* { box-sizing: border-box; margin: 0; }
html, body { width: 1200px; height: 630px; overflow: hidden; }
body { font-family: Inter, sans-serif; color: #fff; background:
    radial-gradient(900px 420px at 85% 110%, ${esc(lead ? lead.color : '#e10600')}33, transparent 70%),
    radial-gradient(700px 400px at 0% 0%, #e1060022, transparent 70%), #0d0f14; position: relative; }
.stripe { position: absolute; inset: 0 auto 0 0; width: 14px; background: #e10600; }
.wrap { position: absolute; inset: 56px 64px 52px 78px; display: flex; flex-direction: column; }
.kicker { display: flex; align-items: center; gap: 14px; font: 700 22px Inter; letter-spacing: .18em; color: #9ca3af; text-transform: uppercase; }
.live { background: #e10600; color: #fff; padding: 6px 12px; border-radius: 8px; font-size: 18px; letter-spacing: .12em; }
h1 { font: 900 64px/1.02 'Titillium Web', sans-serif; text-transform: uppercase; margin-top: 18px; max-width: 760px; }
.main { flex: 1; display: flex; align-items: flex-end; justify-content: space-between; gap: 40px; }
.table { width: 560px; display: flex; flex-direction: column; gap: 12px; }
.row { display: flex; align-items: center; gap: 18px; background: #161a23; border: 1px solid #262c3a; border-radius: 18px; padding: 14px 24px; }
.row:first-child { border-color: #f5b04166; background: linear-gradient(90deg, #f5b0411f, #161a23 60%); }
.pos { font: 900 40px/1 'Titillium Web', sans-serif; width: 30px; text-align: center; }
.bar { width: 6px; height: 46px; border-radius: 4px; }
.who { flex: 1; display: flex; flex-direction: column; }
.who b { font: 900 34px/1.05 'Titillium Web', sans-serif; text-transform: uppercase; }
.who small { font: 500 18px Inter; color: #9ca3af; }
.pts { font: 900 40px/1 'Titillium Web', sans-serif; display: flex; align-items: baseline; gap: 6px; }
.pts small { font: 700 16px Inter; color: #9ca3af; }
.car { position: absolute; right: 40px; bottom: 120px; width: 560px; filter: drop-shadow(0 20px 30px #000a); }
.foot { position: absolute; right: 64px; bottom: 52px; text-align: right; font: 700 22px Inter; color: #9ca3af; letter-spacing: .08em; text-transform: uppercase; }
.foot b { color: #fff; }
</style></head>
<body>
<div class="stripe"></div>
${car}
<div class="wrap">
    <div class="kicker"><span class="live">${info.finished ? 'FINAL' : 'EN VIVO'}</span>${esc(info.season || 'Clasificación')}</div>
    <h1>${esc(info.name || info.title)}</h1>
    <div class="main"><div class="table">${rows}</div></div>
</div>
<div class="foot">${info.races ? `<b>${esc(info.progress)}</b><br>` : ''}Tabla de posiciones</div>
</body></html>`;
}

function main() {
    const t = readTournament();
    const info = previewInfo(t);
    const version = String((t && t.generatedAt) || Date.now()).replace(/\D/g, '').slice(0, 14) || '1';

    let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    if (fs.existsSync(path.join(ROOT, 'css', 'tailwind.css'))) {
        html = html.replace(/ *<!-- tw:cdn[\s\S]*?<!-- \/tw:cdn -->\n?/, '')
            .replace('<link rel="stylesheet" href="css/styles.css">', '<link rel="stylesheet" href="css/tailwind.css">');
    } else {
        console.warn('Aviso: falta css/tailwind.css, se publica con el Tailwind del CDN.');
    }
    // Cada publicación pide los js/css nuevos (si no, el navegador usa los guardados hasta 10 min)
    const build = (process.env.GITHUB_SHA || String(Date.now())).slice(0, 10);
    html = html.replace(/(<(?:script|link)[^>]+(?:src|href)=")((?:js|css|data)\/[^"?]+\.(?:js|css))"/g, `$1$2?v=${build}"`);
    html = html.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(info.description)}">`)
        .replace('    <!-- og:meta -->', metaTags(info, version));

    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(path.join(OUT, 'index.html'), html);
    fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
    fs.writeFileSync(path.join(ROOT, 'dist', 'og.html'), ogHTML(info));
    console.log(`Sitio: ${path.relative(ROOT, OUT)}/index.html — ${info.description}`);
}

if (require.main === module) main();
module.exports = { previewInfo, metaTags, ogHTML };
