#!/usr/bin/env node
/**
 * Aviso automático en Discord cuando se publica una fecha nueva.
 *
 *   node scripts/discord.js prepare <sitio> <salida>
 *       Compara los resultados nuevos (data/tournament.json) con los que hoy están publicados.
 *       Si hay fechas nuevas, arma el mensaje y las imágenes (podio y tabla) en <salida>.
 *   node scripts/discord.js send <salida>
 *       Manda lo preparado al webhook de DISCORD_WEBHOOK_URL. Sin webhook, no hace nada.
 *
 * Las imágenes son las mismas de la página: se dibujan con Chrome sin ventana.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const { execFileSync, execFile } = require('child_process');
const scoring = require('../js/core/scoring.js');
const stats = require('../js/core/stats.js');

const ROOT = path.resolve(__dirname, '..');
const SITE_URL = (fs.readFileSync(path.join(ROOT, 'js/core/config.js'), 'utf8').match(/SITE_URL:\s*'([^']+)'/) || [])[1]
    || 'https://marcos35782.github.io/tabla_puntos/';
const MAX_POSTS = 3;   // si entran muchas fechas juntas, se avisan solo las últimas

const readJSON = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const name = (t, id) => { const d = t.drivers.find(x => x.id === id); return d ? d.name : id; };

/** Resultados publicados hoy (null si no se pueden leer: en ese caso no se avisa nada). */
async function published() {
    try {
        const res = await fetch(`${SITE_URL}data/tournament.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return null;
        return await res.json();
    } catch (e) {
        return null;
    }
}

/** Fechas que están en los resultados nuevos y no en los publicados. */
function newRaces(current, live) {
    // Se compara por circuito (no por id): si se intercala una fecha vieja, las demás se renumeran
    const key = r => `${r.folder || r.trackId}|${r.heat || 1}`;
    const known = new Set((live.races || []).map(key));
    // Las fechas cargadas a mano son carreras viejas: no se anuncian
    const fresh = (current.races || []).filter(r => !r.manual && !known.has(key(r))).sort(scoring.raceOrder);
    // Se avisa por fecha: las dos carreras de una fecha van en el mismo mensaje
    const rounds = [...new Set(fresh.map(r => r.round))].slice(-MAX_POSTS);
    return fresh.filter(r => rounds.includes(r.round));
}

/** Agrupa las carreras por fecha: [[C1, C2], [carrera única], ...]. */
function byRound(races) {
    const map = new Map();
    for (const r of races) (map.get(r.round) || map.set(r.round, []).get(r.round)).push(r);
    return [...map.values()];
}

/** Texto del mensaje (formato de Discord). Recibe una carrera o las carreras de una fecha. */
function message(t, raceOrRaces) {
    const day = (Array.isArray(raceOrRaces) ? raceOrRaces : [raceOrRaces]).slice().sort(scoring.raceOrder);
    const race = day[day.length - 1];
    const upTo = { ...t, races: t.races.filter(r => r.round <= race.round) };
    const table = scoring.calculateStandings(upTo);
    const medals = ['🥇', '🥈', '🥉'];
    const total = Number(t.totalRounds) || 0;
    const podiumOf = r => r.results.filter(x => !x.dnf && x.position <= 3).sort((a, b) => a.position - b.position)
        .map(x => `${medals[x.position - 1]} ${name(t, x.driverId)}`).join('   ');
    const lines = [`🏁 **Resultados · ${race.circuit}** (fecha ${race.round}${total ? ` de ${total}` : ''})`];
    if (day.length > 1 || race.heat) {
        for (const r of day) lines.push(`**Carrera ${r.heat}${r.gridType === 'reversed' ? ' (grilla invertida)' : ''}:** ${podiumOf(r)}`);
    } else {
        lines.push(podiumOf(race));
    }
    const extra = [];
    const pole = day.find(r => r.poleDriverId);
    if (pole) extra.push(`⏱️ Pole: ${name(t, pole.poleDriverId)}`);
    for (const r of day) {
        if (r.fastestLapDriverId) extra.push(`⚡ Vuelta rápida${day.length > 1 ? ` C${r.heat}` : ''}: ${name(t, r.fastestLapDriverId)}`);
    }
    if (extra.length) lines.push(extra.join('   ·   '));
    const potd = stats.raceOfTheDay(upTo, race.id);
    if (potd) lines.push(`🏅 Piloto de la fecha: ${name(t, potd.driverId)} (${potd.rating.overall})`);
    if (table.length) {
        const [a, b] = table;
        lines.push(`🏆 Líder: **${a.name}** con ${a.points} pts${b ? ` (+${a.points - b.points} sobre ${b.name})` : ''}`);
    }
    lines.push(`📊 Tabla completa: ${SITE_URL}`);
    return lines.join('\n');
}

/** Servidor local del sitio, con una página extra que dibuja las imágenes y las deja en el HTML. */
function serve(siteDir, renderPage) {
    const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
    const server = http.createServer((req, res) => {
        const url = decodeURIComponent(req.url.split('?')[0]);
        if (url === '/__discord.html') {
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            return res.end(renderPage);
        }
        const file = path.join(siteDir, url === '/' ? 'index.html' : url);
        if (!file.startsWith(siteDir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
            res.writeHead(404);
            return res.end();
        }
        res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
        fs.createReadStream(file).pipe(res);
    });
    return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

/** Dibuja el podio de cada fecha y la tabla con la propia página, usando Chrome sin ventana. */
async function renderImages(siteDir, raceIds) {
    const index = fs.readFileSync(path.join(siteDir, 'index.html'), 'utf8');
    const script = `
    <script>
    (async () => {
        const out = document.createElement('pre');
        out.id = 'discord-out';
        try {
            // Esperar a que la app termine de arrancar
            for (let i = 0; i < 200 && !document.documentElement.classList.contains('app-ready'); i++) await new Promise(r => setTimeout(r, 50));
            const ids = ${JSON.stringify(raceIds)};
            const data = { podium: {}, table: null };
            for (const id of ids) {
                const race = App.store.state.races.find(r => r.id === id);
                if (race) data.podium[id] = (await App.views.share.render(race)).toDataURL('image/png');
            }
            data.table = (await App.views.standingsImage.render()).toDataURL('image/png');
            out.textContent = JSON.stringify(data);
        } catch (e) {
            out.textContent = JSON.stringify({ error: String(e && e.message || e) });
        }
        document.body.appendChild(out);
    })();
    </script>`;
    const page = index.replace('</body>', `${script}\n</body>`);
    const server = await serve(path.resolve(siteDir), page);
    try {
        const chrome = ['google-chrome', 'chromium', 'chromium-browser'].find(bin => {
            try { execFileSync('which', [bin], { stdio: 'ignore' }); return true; } catch (e) { return false; }
        });
        if (!chrome) throw new Error('No hay Chrome para dibujar las imágenes.');
        // Asíncrono: mientras Chrome dibuja, este mismo proceso tiene que seguir sirviendo la página
        const dom = await new Promise((resolve, reject) => execFile(chrome, ['--headless=new', '--no-sandbox', '--disable-gpu',
            '--virtual-time-budget=15000', '--dump-dom', `http://127.0.0.1:${server.address().port}/__discord.html`],
            { maxBuffer: 64 * 1024 * 1024, encoding: 'utf8', timeout: 120000 }, (err, out) => (err ? reject(err) : resolve(out))));
        const m = /<pre id="discord-out">([\s\S]*?)<\/pre>/.exec(dom);
        if (!m) throw new Error('La página no terminó de dibujar las imágenes.');
        const data = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
        if (data.error) throw new Error(data.error);
        return data;
    } finally {
        server.close();
    }
}

const savePNG = (dataURL, file) => fs.writeFileSync(file, Buffer.from(dataURL.split(',')[1], 'base64'));

async function prepare(siteDir, outDir) {
    const current = readJSON(path.join(ROOT, 'data', 'tournament.json'));
    // Prueba manual (Actions → Run workflow → probar Discord): se avisa la última fecha aunque ya esté publicada
    const test = !!process.env.DISCORD_TEST;
    const live = test ? { races: current.races.slice(0, -1) } : await published();
    if (!live) return console.log('Discord: no se pudieron leer los resultados publicados; no se avisa nada.');
    const sorted = current.races.slice().sort(scoring.raceOrder);
    const races = test ? sorted.filter(r => r.round === sorted[sorted.length - 1].round) : newRaces(current, live);
    if (!races.length) return console.log('Discord: no hay fechas nuevas.');
    console.log(`Discord: carreras nuevas → ${races.map(r => scoring.raceLabel(r)).join(', ')}`);
    const images = await renderImages(siteDir, races.map(r => r.id));
    fs.mkdirSync(outDir, { recursive: true });
    const days = byRound(races);
    const posts = days.map((day, i) => {
        const race = day[day.length - 1];
        const files = [];
        for (const r of day) {
            if (!images.podium[r.id]) continue;
            const f = `podio-fecha-${r.round}${r.heat ? `-c${r.heat}` : ''}.png`;
            savePNG(images.podium[r.id], path.join(outDir, f));
            files.push(f);
        }
        // La tabla va solo con la última fecha (es la que está al día)
        if (i === days.length - 1 && images.table) {
            const f = `tabla-fecha-${race.round}.png`;
            savePNG(images.table, path.join(outDir, f));
            files.push(f);
        }
        return { title: `🏁 Resultados · ${race.circuit} (fecha ${race.round})`, content: message(current, day), files };
    });
    fs.writeFileSync(path.join(outDir, 'posts.json'), JSON.stringify(posts, null, 2));
    console.log(`Discord: ${posts.length} aviso(s) preparado(s).`);
}

/**
 * Hilo donde comentar (en un canal tipo foro): DISCORD_THREAD_ID o config/discord.json { "threadId": "..." }.
 * Sin hilo, en un foro cada aviso abre una publicación nueva.
 */
function threadId() {
    if (process.env.DISCORD_THREAD_ID) return process.env.DISCORD_THREAD_ID.trim();
    const file = path.join(ROOT, 'config', 'discord.json');
    try { return String(readJSON(file).threadId || '').trim(); } catch (e) { return ''; }
}

async function send(outDir, webhook = process.env.DISCORD_WEBHOOK_URL, thread = threadId()) {
    const file = path.join(outDir, 'posts.json');
    if (!fs.existsSync(file)) return console.log('Discord: no hay avisos para mandar.');
    if (!webhook) return console.log('Discord: falta el secreto DISCORD_WEBHOOK_URL; no se manda nada.');
    if (thread && !/^\d{5,25}$/.test(thread)) throw new Error('El ID del hilo de Discord tiene que ser solo números.');
    if (thread) webhook = `${webhook}${webhook.includes('?') ? '&' : '?'}thread_id=${thread}`;
    for (const post of readJSON(file)) {
        const attempt = extra => {
            const form = new FormData();
            form.append('payload_json', JSON.stringify({ content: post.content, allowed_mentions: { parse: [] }, ...extra }));
            post.files.forEach((f, i) => form.append(`files[${i}]`, new Blob([fs.readFileSync(path.join(outDir, f))], { type: 'image/png' }), f));
            return fetch(webhook, { method: 'POST', body: form });
        };
        let res = await attempt({});
        if (!res.ok) {
            const text = await res.text();
            // Canal tipo foro: cada aviso abre su propio hilo con título
            if (res.status === 400 && /220001|thread_name/.test(text)) {
                res = await attempt({ thread_name: (post.title || 'Resultados').slice(0, 100) });
                if (!res.ok) throw new Error(`Discord respondió ${res.status}: ${await res.text()}`);
            } else {
                throw new Error(`Discord respondió ${res.status}: ${text}`);
            }
        }
        console.log('Discord: aviso enviado.');
    }
}

if (require.main === module) {
    const [cmd, a, b] = process.argv.slice(2);
    const task = cmd === 'prepare' ? prepare(path.resolve(a || '_site'), path.resolve(b || 'dist/discord'))
        : cmd === 'send' ? send(path.resolve(a || 'dist/discord'))
        : Promise.reject(new Error('Uso: node scripts/discord.js prepare|send'));
    task.catch(e => { console.error(`Discord: ${e.message}`); process.exitCode = 1; });
}

module.exports = { newRaces, byRound, message, renderImages, send };
