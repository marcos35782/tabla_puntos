/**
 * Garage: el auto de cada piloto con una ilustración del piloto parado al lado.
 *  - driverFigureSVG: piloto con buzo y casco en los colores de su escudería (SVG, sin fotos)
 *  - garageCardHTML:  tarjeta "presentación" (ficha del piloto y pestaña Parrilla)
 *  - drawGarage:      lo mismo dibujado en <canvas> (para las imágenes para compartir)
 *
 * Las capturas del showroom de Assetto Corsa tienen fondo negro: con el modo de fusión
 * "lighten" el negro desaparece sobre el fondo oscuro y el auto queda como recortado.
 */
(function (App) {
    'use strict';

    const { escapeHTML, safeColor, hexToRgba, contrastText } = App.utils;

    /** Mezcla un color con negro (amount 0..1) para sombras. */
    function shade(hex, amount) {
        let h = safeColor(hex).slice(1);
        if (h.length === 3) h = h.split('').map(c => c + c).join('');
        const n = parseInt(h, 16);
        const f = c => Math.round(c * (1 - amount)).toString(16).padStart(2, '0');
        return `#${f((n >> 16) & 255)}${f((n >> 8) & 255)}${f(n & 255)}`;
    }

    const previews = {}; // ruta del repo -> URL local, hasta que el sitio publique la imagen

    function carImageOf(driver) {
        const src = driver && typeof driver.carImage === 'string' && driver.carImage.trim() ? driver.carImage.trim() : null;
        return src && previews[src] ? previews[src] : src;
    }

    function setPreview(path, url) { previews[path] = url; }

    // ------------------------------------------------------------------
    // Ilustración del piloto (SVG)
    // ------------------------------------------------------------------
    let uid = 0;
    function driverFigureSVG(driver, { className = '' } = {}) {
        const c = safeColor(driver.color);
        const dark = shade(c, 0.35);
        const darker = shade(c, 0.6);
        const txt = contrastText(c);
        const id = `fig${++uid}`;
        const num = driver.number !== null && driver.number !== undefined && driver.number !== '' ? String(driver.number) : '';
        return `
        <svg viewBox="0 0 160 400" class="${className}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <linearGradient id="${id}v" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5b6474"/><stop offset=".45" stop-color="#0b0d12"/><stop offset="1" stop-color="#1f2937"/></linearGradient>
                <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
            </defs>
            <ellipse cx="80" cy="390" rx="62" ry="9" fill="#000" opacity=".55"/>
            <!-- Piernas y botas -->
            <path d="M50 232 L46 372 L76 372 L78 240 Z" fill="${dark}"/>
            <path d="M110 232 L114 372 L84 372 L82 240 Z" fill="${dark}"/>
            <path d="M50 232 L46 372 L76 372 L78 240 Z M110 232 L114 372 L84 372 L82 240 Z" fill="url(#${id}s)"/>
            <rect x="60" y="300" width="4" height="70" fill="#fff" opacity=".85"/>
            <rect x="96" y="300" width="4" height="70" fill="#fff" opacity=".85"/>
            <rect x="38" y="366" width="40" height="18" rx="7" fill="#0b0d12"/>
            <rect x="82" y="366" width="40" height="18" rx="7" fill="#0b0d12"/>
            <!-- Brazo izquierdo (caído) -->
            <path d="M44 126 Q30 170 32 226" stroke="${c}" stroke-width="22" stroke-linecap="round" fill="none"/>
            <circle cx="32" cy="230" r="12" fill="#0b0d12"/>
            <!-- Torso -->
            <path d="M38 120 Q80 106 122 120 L128 172 Q124 214 114 242 L46 242 Q36 214 32 172 Z" fill="${c}"/>
            <path d="M38 120 Q80 106 122 120 L128 172 Q124 214 114 242 L46 242 Q36 214 32 172 Z" fill="url(#${id}s)"/>
            <path d="M42 130 L50 240" stroke="#fff" stroke-width="5" opacity=".9"/>
            <path d="M118 130 L110 240" stroke="#fff" stroke-width="5" opacity=".9"/>
            <rect x="44" y="226" width="72" height="14" rx="4" fill="${darker}"/>
            ${num ? `<rect x="62" y="150" width="36" height="30" rx="6" fill="#fff"/><text x="80" y="172" text-anchor="middle" font-family="Titillium Web, Arial, sans-serif" font-weight="900" font-style="italic" font-size="21" fill="#111">${escapeHTML(num)}</text>` : `<circle cx="80" cy="165" r="12" fill="#fff" opacity=".9"/>`}
            <!-- Brazo derecho (mano en la cintura) -->
            <path d="M118 126 Q146 160 140 188 Q134 206 112 214" stroke="${c}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
            <circle cx="110" cy="214" r="11" fill="#0b0d12"/>
            <!-- Cuello / HANS -->
            <path d="M54 112 Q80 124 106 112 L102 124 Q80 132 58 124 Z" fill="#111827"/>
            <!-- Casco -->
            <circle cx="80" cy="70" r="42" fill="${c}"/>
            <path d="M40 66 Q42 30 80 28 Q118 30 120 66" fill="none" stroke="#fff" stroke-width="7" opacity=".9"/>
            <path d="M46 70 Q80 58 118 70 L116 92 Q80 100 48 92 Z" fill="url(#${id}v)"/>
            <path d="M54 74 Q70 68 88 70" stroke="#fff" stroke-width="3" opacity=".45" fill="none" stroke-linecap="round"/>
            <circle cx="80" cy="70" r="42" fill="url(#${id}s)"/>
            ${num ? `<text x="80" y="54" text-anchor="middle" font-family="Titillium Web, Arial, sans-serif" font-weight="900" font-style="italic" font-size="15" fill="${txt}">${escapeHTML(num)}</text>` : ''}
        </svg>`;
    }

    // ------------------------------------------------------------------
    // Tarjeta HTML (ficha del piloto / Parrilla)
    // ------------------------------------------------------------------
    function garageCardHTML(driver, { stat = '', size = 'md', me = false } = {}) {
        const c = safeColor(driver.color);
        const car = carImageOf(driver);
        const tall = size === 'lg' ? 'aspect-[16/8]' : 'aspect-[16/9]';
        return `
        <div class="garage ${tall}" style="--team:${c};--team-glow:${hexToRgba(c, 0.35)}">
            <div class="garage-floor"></div>
            ${car
                ? `<img src="${escapeHTML(car)}" alt="Auto de ${escapeHTML(driver.name)}" class="garage-car" loading="lazy">`
                : `<div class="garage-nocar">${App.ui.icon('upload', 'w-6 h-6')}<span>Sin foto del auto</span></div>`}
            ${driverFigureSVG(driver, { className: 'garage-figure' })}
            ${me ? App.me.tag('me-tag-corner') : ''}
            <div class="garage-info">
                <div class="flex items-center gap-2 min-w-0">
                    ${App.components.carNumber(driver, size === 'lg' ? 'lg' : 'md')}
                    <div class="min-w-0">
                        <div class="font-racing font-black uppercase text-white leading-none truncate ${size === 'lg' ? 'text-2xl sm:text-4xl' : 'text-xl'}">${escapeHTML(driver.name)}</div>
                        <div class="text-xs text-gray-300 truncate">${escapeHTML(driver.team || 'Privado')}</div>
                    </div>
                </div>
                ${stat ? `<div class="text-right shrink-0">${stat}</div>` : ''}
            </div>
        </div>`;
    }

    // ------------------------------------------------------------------
    // Pestaña Parrilla
    // ------------------------------------------------------------------
    function renderGrid(state, derived) {
        const el = document.getElementById('grid-container');
        if (!el) return;
        const bar = document.getElementById('grid-toolbar');
        if (bar && App.views.cards) {
            bar.className = 'flex items-center justify-between gap-3 mb-4';
            bar.innerHTML = `<div>${App.views.register ? App.views.register.button() : ''}</div>${App.views.cards.toolbar()}`;
        }
        if (App.views.cards && App.views.cards.mode === 'cards') {
            App.views.cards.renderList(el, state, derived);
            return;
        }
        el.className = 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4';
        const byId = Object.fromEntries(state.drivers.map(d => [d.id, d]));
        const list = derived.standings.filter(d => byId[d.id] && byId[d.id].active !== false);
        if (!list.length) {
            el.innerHTML = App.components.emptyState('Parrilla vacía', 'Todavía no hay pilotos inscriptos.', 'user');
            return;
        }
        el.innerHTML = list.map(s => {
            const d = { ...byId[s.id], number: byId[s.id].number };
            const stat = `<div class="font-racing text-2xl font-black text-white leading-none">${App.components.posLabel(s.position, state)}</div><div class="text-[11px] text-gray-300">${s.points} pts</div>`;
            const me = App.me.is(s.id);
            return `<button type="button" data-action="open-driver" data-id="${s.id}" class="text-left w-full ${me ? 'garage-me' : ''}">${garageCardHTML(d, { stat, me })}</button>`;
        }).join('');
    }

    // ------------------------------------------------------------------
    // Canvas (imágenes para compartir)
    // ------------------------------------------------------------------
    const imageCache = {};
    function loadImage(src) {
        if (!imageCache[src]) {
            imageCache[src] = new Promise(resolve => {
                const img = new Image();
                img.onload = () => resolve(img);
                img.onerror = () => resolve(null);
                img.src = src;
            });
        }
        return imageCache[src];
    }

    function figureImage(driver) {
        const svg = driverFigureSVG(driver).replace('<svg ', '<svg width="320" height="800" ');
        return loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
    }

    /**
     * Dibuja auto + piloto en el rectángulo (x, y, w, h). El fondo de esa zona tiene
     * que ser oscuro (el negro del showroom se "funde" con modo lighten).
     */
    async function drawGarage(ctx, driver, x, y, w, h, { figureScale = 0.9 } = {}) {
        const car = carImageOf(driver) ? await loadImage(carImageOf(driver)) : null;
        const fig = await figureImage(driver);
        // Piso común: auto y piloto apoyados en la misma línea
        const floor = y + h;
        // Sombra ovalada en el piso (sin bordes rectos)
        ctx.save();
        ctx.translate(x + w * 0.58, floor - 4);
        ctx.scale(1, 0.09);
        const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.48);
        shadow.addColorStop(0, 'rgba(0,0,0,0.55)');
        shadow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = shadow;
        ctx.beginPath();
        ctx.arc(0, 0, w * 0.48, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (car) {
            const ratio = car.width / car.height;
            let cw = w * 0.74;
            let ch = cw / ratio;
            if (ch > h * 0.86) { ch = h * 0.86; cw = ch * ratio; }
            ctx.drawImage(car, x + w - cw, floor - ch, cw, ch);
        }
        if (fig) {
            const fh = h * figureScale;
            const fw = fh * 0.4;
            ctx.drawImage(fig, x + w * 0.1, floor - fh, fw, fh);
        }
        return !!car;
    }

    App.views = App.views || {};
    App.views.garage = { driverFigureSVG, garageCardHTML, renderGrid, drawGarage, carImageOf, setPreview, loadImage, figureImage, shade };
})(window.App = window.App || {});
