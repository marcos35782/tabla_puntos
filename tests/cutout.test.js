/**
 * Recorte automático (js/core/cutout.js) sobre una "captura" sintética:
 * fondo negro, carrocería clara, ruedas oscuras abajo y piso gris tenue.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { computeAlpha } = require('../js/core/cutout');

// Misma escala que una captura real (1022x575): los parámetros del recorte están ajustados a ese tamaño
const K = 1022 / 400;
function fakeShowroom(w = 1022, h = 575) {
    const data = new Uint8ClampedArray(w * h * 4);
    const setRaw = (x, y, v) => { const i = (y * w + x) * 4; data[i] = v[0]; data[i + 1] = v[1]; data[i + 2] = v[2]; data[i + 3] = 255; };
    // pinta un rectángulo definido en coordenadas de 400x230
    const rect = (x0, y0, x1, y1, v, test = () => true) => {
        for (let y = Math.round(y0 * K); y < Math.round(y1 * K); y++) for (let x = Math.round(x0 * K); x < Math.round(x1 * K); x++) if (test(x / K, y / K)) setRaw(x, y, v);
    };
    // piso: elipse gris muy oscura
    rect(60, 120, 340, 200, [18, 18, 18], (x, y) => ((x - 200) / 140) ** 2 + ((y - 160) / 40) ** 2 < 1);
    // carrocería (clara) con una "ventana" oscura adentro
    rect(120, 80, 290, 150, [200, 30, 30]);
    rect(180, 90, 240, 105, [12, 12, 12]);
    // ruedas oscuras dentro del guardabarros, asomando abajo (como en una captura real)
    rect(136, 128, 164, 158, [24, 24, 24]);
    rect(246, 128, 274, 158, [24, 24, 24]);
    // llantas con brillo (como en las capturas reales: rayos, caliper, letras del neumático)
    rect(143, 135, 157, 152, [110, 110, 110]);
    rect(253, 135, 267, 152, [110, 110, 110]);
    return { data, width: w, height: h };
}

test('recorte: carrocería, ventana y ruedas sólidas; fondo transparente', () => {
    const img = fakeShowroom();
    const { alpha, bbox, carFraction } = computeAlpha(img);
    const a = (x, y) => alpha[Math.round(y * K) * img.width + Math.round(x * K)];
    assert.equal(a(200, 120), 255);            // carrocería
    assert.equal(a(210, 97), 255);             // ventana oscura dentro del auto
    assert.ok(a(150, 155) > 200, `rueda ${a(150, 155)}`);  // parte de la rueda que asoma
    assert.equal(a(5, 5), 0);                  // esquina
    assert.equal(a(395, 20), 0);               // fondo arriba a la derecha
    assert.ok(a(200, 60) < 30, `sobre el techo ${a(200, 60)}`); // sin halo arriba
    assert.ok(bbox.x / K > 60 && bbox.x / K < 130 && bbox.y / K > 50 && bbox.y / K < 85, JSON.stringify(bbox));
    assert.ok(carFraction > 0.1 && carFraction < 0.5);
});

test('recorte: imagen sin nada claro no rompe (devuelve todo visible)', () => {
    const w = 50, h = 30;
    const { alpha, carFraction } = computeAlpha({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
    assert.equal(carFraction, 0);
    assert.equal(alpha[0], 255);
});
