#!/usr/bin/env node
/**
 * Uso:  node scripts/bundle.js
 * Genera dist/campeonato.html: UN SOLO ARCHIVO con todo el CSS, el JS y los datos
 * oficiales (data/tournament.js) adentro. Sirve para abrirlo en el celular sin internet
 * de por medio para los archivos locales, o mandarlo por WhatsApp/Drive.
 * (Tailwind, Chart.js y las fuentes siguen viniendo de sus CDN.)
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const inlineScript = (file) => `<script>\n// ${file}\n${read(file).replace(/<\/script/gi, '<\\/script')}\n</script>`;

let html = read('index.html');

// Si ya se generó css/tailwind.css (en el deploy), se usa ese en vez del CDN: anda sin internet
if (fs.existsSync(path.join(ROOT, 'css', 'tailwind.css'))) {
    html = html.replace(/<!-- tw:cdn[\s\S]*?<!-- \/tw:cdn -->/, '')
        .replace('<link rel="stylesheet" href="css/styles.css">', '<link rel="stylesheet" href="css/tailwind.css">');
}
html = html.replace(/<link rel="stylesheet" href="(css\/[^"]+)">/g, (_, file) => `<style>\n/* ${file} */\n${read(file)}\n</style>`);
html = html.replace(/<script src="(js\/[^"]+)"><\/script>/g, (_, file) => inlineScript(file));
// Datos oficiales con las fotos de los autos incrustadas (el archivo único no puede leer assets/)
const MIME = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' };
html = html.replace(/<script src="data\/tournament\.js"[^>]*><\/script>/, () => {
    if (!fs.existsSync(path.join(ROOT, 'data/tournament.js'))) return '';
    const data = read('data/tournament.js').replace(/"carImage": "(assets\/[^"]+)"/g, (m, rel) => {
        const file = path.join(ROOT, rel);
        if (!fs.existsSync(file)) return m;
        const mime = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
        return `"carImage": "data:${mime};base64,${fs.readFileSync(file).toString('base64')}"`;
    });
    return `<script>\n// data/tournament.js (con imágenes incrustadas)\n${data.replace(/<\/script/gi, '<\\/script')}\n</script>`;
});

// Logos de sponsors (config.js) incrustados también
html = html.replace(/'(assets\/sponsors\/[^']+)'/g, (m, rel) => {
    const file = path.join(ROOT, rel);
    if (!fs.existsSync(file)) return m;
    const mime = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    return `'data:${mime};base64,${fs.readFileSync(file).toString('base64')}'`;
});

const out = path.join(ROOT, 'dist', 'campeonato.html');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log(`Generado: dist/campeonato.html (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`);
