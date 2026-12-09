/**
 * Recorte automático del auto en capturas del showroom de Assetto Corsa (fondo negro).
 * Trabaja sobre píxeles RGBA (como ImageData), sin depender del DOM: se puede testear en Node.
 *
 * Idea:
 *  1. Silueta sólida: píxeles claros (carrocería), cerrando huecos (dilatar + erosionar)
 *     y rellenando agujeros (parabrisas, jaula).
 *  2. Zona cercana al auto: dilatación grande + desenfoque. Abajo (ruedas) queda sólida,
 *     y más lejos se convierte en una sombra suave que se desvanece.
 *  3. El negro puro conectado al borde siempre es transparente.
 *  4. Se recorta al contenido con un pequeño margen.
 */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else {
        root.App = root.App || {};
        root.App.cutout = api;
    }
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // Máximo/mínimo en ventana deslizante (O(n) por fila/columna)
    function slide(src, w, h, radius, horizontal, isMax) {
        const out = new Float32Array(w * h);
        const len = horizontal ? w : h;
        const lines = horizontal ? h : w;
        const dq = new Int32Array(len);
        for (let l = 0; l < lines; l++) {
            const at = i => (horizontal ? l * w + i : i * w + l);
            let head = 0;
            let tail = 0;
            for (let i = 0; i < len + radius; i++) {
                if (i < len) {
                    const v = src[at(i)];
                    while (tail > head && (isMax ? src[at(dq[tail - 1])] <= v : src[at(dq[tail - 1])] >= v)) tail--;
                    dq[tail++] = i;
                }
                const c = i - radius;
                if (c >= 0) {
                    while (dq[head] < c - radius) head++;
                    out[at(c)] = src[at(dq[head])];
                }
            }
        }
        return out;
    }

    function filter2d(src, w, h, radius, isMax) {
        return slide(slide(src, w, h, radius, true, isMax), w, h, radius, false, isMax);
    }

    // Desenfoque por cajas (3 pasadas ~ gaussiano)
    function boxBlur1d(src, w, h, r, horizontal) {
        const out = new Float32Array(w * h);
        const len = horizontal ? w : h;
        const lines = horizontal ? h : w;
        for (let l = 0; l < lines; l++) {
            const at = i => (horizontal ? l * w + i : i * w + l);
            let acc = 0;
            for (let i = -r; i <= r; i++) acc += src[at(Math.min(len - 1, Math.max(0, i)))];
            for (let i = 0; i < len; i++) {
                out[at(i)] = acc / (2 * r + 1);
                acc += src[at(Math.min(len - 1, i + r + 1))] - src[at(Math.max(0, i - r))];
            }
        }
        return out;
    }

    function blur(src, w, h, sigma) {
        // 3 cajas de radio r equivalen a un gaussiano de sigma ≈ sqrt(((2r+1)^2 - 1) / 4)
        const r = Math.max(1, Math.round((Math.sqrt(4 * sigma * sigma + 1) - 1) / 2));
        let a = src;
        for (let k = 0; k < 3; k++) a = boxBlur1d(boxBlur1d(a, w, h, r, true), w, h, r, false);
        return a;
    }

    /** Marca lo alcanzable desde el borde pasando solo por píxeles "passable". */
    function floodFromBorder(passable, w, h) {
        const seen = new Uint8Array(w * h);
        const stack = new Int32Array(w * h);
        let sp = 0;
        const push = i => { if (passable[i] && !seen[i]) { seen[i] = 1; stack[sp++] = i; } };
        for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
        for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
        while (sp) {
            const i = stack[--sp];
            const x = i % w;
            if (x > 0) push(i - 1);
            if (x < w - 1) push(i + 1);
            if (i >= w) push(i - w);
            if (i < w * (h - 1)) push(i + w);
        }
        return seen;
    }

    /**
     * @param {{ data: Uint8ClampedArray|Uint8Array, width: number, height: number }} img RGBA
     * @returns {{ alpha: Uint8ClampedArray, bbox: {x,y,w,h} | null, carFraction: number }}
     */
    function computeAlpha(img, opts = {}) {
        const { data, width: w, height: h } = img;
        const scale = Math.max(w, h) / 1022; // los parámetros están ajustados para ~1022 px
        const R = v => Math.max(1, Math.round(v * scale));
        const n = w * h;
        const mx = new Float32Array(n);
        for (let i = 0; i < n; i++) mx[i] = Math.max(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);

        // 1) Silueta sólida
        const bright = new Float32Array(n);
        for (let i = 0; i < n; i++) bright[i] = mx[i] > (opts.brightThreshold || 38) ? 1 : 0;
        const closed = filter2d(filter2d(bright, w, h, R(10), true), w, h, R(10), false);
        const notBody = new Uint8Array(n);
        for (let i = 0; i < n; i++) notBody[i] = closed[i] < 0.5 ? 1 : 0;
        const outside = floodFromBorder(notBody, w, h);
        const body = new Float32Array(n);
        let y0 = h, y1 = -1, count = 0;
        for (let i = 0; i < n; i++) {
            if (!outside[i]) {
                body[i] = 1;
                count++;
                const y = (i / w) | 0;
                if (y < y0) y0 = y;
                if (y > y1) y1 = y;
            }
        }
        if (!count) return { alpha: new Uint8ClampedArray(n).fill(255), bbox: { x: 0, y: 0, w, h }, carFraction: 0 };

        // 2) Zona cercana (ruedas y sombra)
        const near = blur(filter2d(body, w, h, R(30), true), w, h, 22 * scale);
        const bh = Math.max(1, y1 - y0);

        // 3) Negro puro conectado al borde
        const dark = new Uint8Array(n);
        for (let i = 0; i < n; i++) dark[i] = mx[i] <= 10 ? 1 : 0;
        const black = floodFromBorder(dark, w, h);

        let alpha = new Float32Array(n);
        for (let i = 0; i < n; i++) {
            const y = (i / w) | 0;
            const lower = Math.min(1, Math.max(0, (y - (y0 + 0.5 * bh)) / (0.15 * bh)));
            const lum = Math.min(1, Math.max(0, (mx[i] - 6) / 40));
            const solid = Math.min(1, Math.max(0, (near[i] - 0.55) / 0.3)) * lower;
            const shadow = near[i] * lower * (0.35 + 0.65 * lum);
            let a = Math.max(body[i] ? 1 : solid, shadow);
            if (black[i] && near[i] < 0.5) a = 0;
            alpha[i] = a;
        }
        alpha = blur(alpha, w, h, 1.2 * scale);

        // 4) Recuadro del contenido
        const out = new Uint8ClampedArray(n);
        let bx0 = w, by0 = h, bx1 = -1, by1 = -1;
        for (let i = 0; i < n; i++) {
            const v = Math.round(Math.min(1, Math.max(0, alpha[i])) * 255);
            out[i] = v;
            if (v > 12) {
                const x = i % w;
                const y = (i / w) | 0;
                if (x < bx0) bx0 = x;
                if (x > bx1) bx1 = x;
                if (y < by0) by0 = y;
                if (y > by1) by1 = y;
            }
        }
        const m = R(10);
        const bbox = bx1 < 0 ? null : {
            x: Math.max(0, bx0 - m), y: Math.max(0, by0 - m),
            w: Math.min(w, bx1 + m + 1) - Math.max(0, bx0 - m),
            h: Math.min(h, by1 + m + 1) - Math.max(0, by0 - m)
        };
        return { alpha: out, bbox, carFraction: count / n };
    }

    /**
     * En el navegador: recibe un File/Blob y devuelve { blob, url, width, height, ext }.
     * removeBackground=false solo achica la imagen (para fotos que no son del showroom).
     */
    async function processFile(file, { removeBackground = true, maxWidth = 900 } = {}) {
        const bitmap = await new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error('No se pudo leer la imagen.'));
            img.src = URL.createObjectURL(file);
        });
        const sw = bitmap.naturalWidth;
        const sh = bitmap.naturalHeight;
        // Se trabaja a ~1022 px de ancho (para que el recorte sea rápido y estable)
        const work = Math.min(1, 1022 / sw);
        const w = Math.round(sw * work);
        const h = Math.round(sh * work);
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        ctx.drawImage(bitmap, 0, 0, w, h);
        URL.revokeObjectURL(bitmap.src);

        let crop = { x: 0, y: 0, w, h };
        let fraction = 1;
        if (removeBackground) {
            const imgData = ctx.getImageData(0, 0, w, h);
            const { alpha, bbox, carFraction } = computeAlpha(imgData);
            for (let i = 0; i < w * h; i++) imgData.data[i * 4 + 3] = alpha[i];
            ctx.putImageData(imgData, 0, 0);
            if (bbox) crop = bbox;
            fraction = carFraction;
        }

        const outW = Math.min(maxWidth, crop.w);
        const outH = Math.round(crop.h * (outW / crop.w));
        const o = document.createElement('canvas');
        o.width = outW;
        o.height = outH;
        o.getContext('2d').drawImage(c, crop.x, crop.y, crop.w, crop.h, 0, 0, outW, outH);
        let blob = await new Promise(res => o.toBlob(res, 'image/webp', 0.86));
        if (!blob || blob.type !== 'image/webp') blob = await new Promise(res => o.toBlob(res, 'image/png'));
        return { blob, url: URL.createObjectURL(blob), width: outW, height: outH, ext: blob.type === 'image/webp' ? 'webp' : 'png', carFraction: fraction };
    }

    return { computeAlpha, processFile, _filter2d: filter2d, _floodFromBorder: floodFromBorder };
});
