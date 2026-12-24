/**
 * Registro de pilotos: cada piloto se anota solo con la clave de la liga.
 * Lo recibe el Worker de Cloudflare (worker/registro.js), que revisa clave, cupos y número
 * y lo agrega a config/drivers.json. La clave y los cupos se manejan desde Admin.
 */
(function (App) {
    'use strict';
    const { escapeHTML } = App.utils;
    const cfg = App.config;
    const DONE_KEY = 'registro:hecho';

    const url = () => (cfg.REGISTER_URL || '').replace(/\/+$/, '');
    const available = () => !!url();
    let estado = null;     // { abierto, cupos, usados, numeros }
    let photo = null;      // { file, cut, result } foto del auto elegida en el formulario

    function done() {
        try { return JSON.parse(localStorage.getItem(DONE_KEY) || 'null'); } catch (e) { return null; }
    }

    function button() {
        if (!available() || App.store.state.demo) return '';
        const d = done();
        return d
            ? `<span class="flex items-center gap-2 flex-wrap"><span class="text-xs text-emerald-300">✓ Te registraste como <b>${escapeHTML(d.nombre)}</b></span>${d.llave ? `<button type="button" data-action="register-photo-open" class="btn btn-ghost btn-sm">📷 ${hasPhoto(d.id) ? 'Cambiar' : 'Subir'} foto de mi auto</button>` : ''}</span>`
            : `<button type="button" data-action="register-open" class="btn btn-gold btn-sm">🏁 Registrarme</button>`;
    }

    // ------------------------------------------------------------------
    // Mostrarlo al toque: GitHub tarda 1-2 minutos en publicar, así que mientras tanto el que se
    // registró (o cambió la foto) ya se ve en ESTE navegador. Se limpia solo cuando sale publicado.
    // ------------------------------------------------------------------
    const PENDING_KEY = 'registro:pendiente';
    const PENDING_MAX = 30 * 60 * 1000;

    function savePending(p) {
        try { localStorage.setItem(PENDING_KEY, JSON.stringify({ ...p, at: Date.now() })); } catch (e) {
            try { localStorage.setItem(PENDING_KEY, JSON.stringify({ ...p, photo: null, at: Date.now() })); } catch (e2) { /* sin lugar */ }
        }
    }

    function applyPending() {
        let p;
        try { p = JSON.parse(localStorage.getItem(PENDING_KEY) || 'null'); } catch (e) { p = null; }
        if (!p || !App.store || !App.store.state) return false;
        const drivers = App.store.state.drivers;
        const pub = drivers.find(d => d.id === p.id);
        // Publicado = ya viene en los datos de la página (no lo agregamos nosotros) con la foto nueva
        const published = pub && !pub._pending && (!p.carImage || p.carImage.startsWith('pendiente:') || pub.carImage === p.carImage);
        if (published || Date.now() - p.at > PENDING_MAX) { try { localStorage.removeItem(PENDING_KEY); } catch (e) { /* nada */ } return false; }
        if (p.photo && p.carImage && App.views.garage) App.views.garage.setPreview(p.carImage, p.photo);
        if (pub) pub.carImage = p.carImage;
        else if (p.driver) drivers.push({ adjustments: [], licensePoints: 5, active: true, guids: [], ...p.driver, carImage: p.carImage || null, _pending: true });
        return true;
    }

    function blobToDataURL(blob) {
        return new Promise(resolve => { const fr = new FileReader(); fr.onload = () => resolve(String(fr.result)); fr.onerror = () => resolve(null); fr.readAsDataURL(blob); });
    }

    if (typeof document !== 'undefined' && document.addEventListener) {
        // Después de que arranca la página (app.js), y cada vez que llegan datos nuevos
        document.addEventListener('DOMContentLoaded', () => setTimeout(() => {
            if (applyPending() && App.app) App.app.render();
            if (App.store && App.store.subscribe) App.store.subscribe(() => { if (applyPending() && App.app) setTimeout(App.app.render, 0); });
        }, 0));
    }

    function hasPhoto(id) {
        const d = (App.store.state.drivers || []).find(x => x.id === id);
        return !!(d && d.carImage);
    }

    /** Campo de la foto (opcional): elegir, recortar el fondo y ver cómo queda. */
    function photoField(later = false) {
        const r = photo && photo.result;
        return `
            <div class="reg-photo" data-later="${later ? 1 : ''}">
                <span class="label">Foto de tu auto${later ? '' : ' <span class="text-gray-500 font-normal normal-case">(opcional, la podés subir después)</span>'}</span>
                ${r ? `
                <div class="reg-photo-preview"><img src="${r.url}" alt="Tu auto"></div>
                <label class="toggle-line text-xs"><input type="checkbox" data-change="register-photo-cut" ${photo.cut ? 'checked' : ''}> <span>Recortar el fondo negro (captura del showroom)</span></label>
                <div class="flex gap-2">
                    <label class="btn btn-ghost btn-sm flex-1 cursor-pointer">Cambiar<input type="file" accept="image/*" data-change="register-photo-file" class="hidden"></label>
                    <button type="button" data-action="register-photo-clear" class="btn btn-ghost btn-sm flex-1">Quitar</button>
                </div>` : `
                <label class="reg-photo-drop cursor-pointer">📷 <span>Elegir foto</span><input type="file" accept="image/*" data-change="register-photo-file" class="hidden"></label>
                <div class="reg-help mt-2 text-xs">
                    <b>¿De dónde la saco?</b> Usá la imagen <b>preview.jpg</b> de tu skin:
                    <ol class="list-decimal pl-4 mt-1 space-y-0.5">
                        <li>En <b>Content Manager</b> andá a <b>Content → Cars → Toyota GR86</b>.</li>
                        <li>Elegí tu skin y abrí su carpeta (clic derecho → <b>Folder</b>).</li>
                        <li>Subí el archivo <b>preview.jpg</b>.</li>
                    </ol>
                    <p class="mt-1 text-gray-400">La ruta es <span class="font-mono">assettocorsa/content/cars/&lt;GR86&gt;/skins/&lt;tu skin&gt;/preview.jpg</span>. Si te registrás desde el celu, mandátela por WhatsApp primero.</p>
                </div>`}
            </div>`;
    }

    function refreshPhoto() {
        const box = document.querySelector('.reg-photo');
        if (box) box.outerHTML = photoField(!!box.dataset.later);
    }

    async function processPhoto() {
        const old = photo.result;
        photo.result = await App.cutout.processFile(photo.file, { removeBackground: photo.cut });
        if (old) URL.revokeObjectURL(old.url);
    }

    function blobToBase64(blob) {
        return new Promise((resolve, reject) => {
            const fr = new FileReader();
            fr.onload = () => resolve(String(fr.result).split(',')[1]);
            fr.onerror = () => reject(new Error('No se pudo leer la foto.'));
            fr.readAsDataURL(blob);
        });
    }

    function taken() {
        const nums = new Set();
        for (const d of App.store.state.drivers || []) if (d.active !== false && d.number) nums.add(Number(d.number));
        for (const n of (estado && estado.numeros) || []) nums.add(Number(n));
        return nums;
    }

    function formHTML() {
        if (!estado) return '<p class="text-sm text-gray-400 text-center py-6">Cargando…</p>';
        if (!estado.abierto) return '<p class="text-sm text-gray-300 text-center py-6">El registro está cerrado por ahora. Avisale al admin de la liga.</p>';
        const libres = Math.max(0, estado.cupos - estado.usados);
        if (!libres) return `<p class="text-sm text-gray-300 text-center py-6">No quedan cupos libres (${estado.usados} de ${estado.cupos}). Pedile al admin que agregue más.</p>`;
        return `
        <form data-submit="register-send" class="space-y-3" autocomplete="off">
            <p class="text-xs text-gray-400">Quedan <b class="text-white">${libres}</b> ${libres === 1 ? 'cupo' : 'cupos'}. La clave te la pasan en el grupo de la liga.</p>
            <label class="block"><span class="label">Clave de la liga</span>
                <input name="clave" required class="input w-full uppercase" placeholder="La del grupo"></label>
            <label class="block"><span class="label">Tu nombre de piloto</span>
                <input name="nombre" required maxlength="24" class="input w-full" placeholder="Como querés aparecer en la tabla"></label>
            <label class="block"><span class="label">Tu nombre en Assetto Corsa <span class="text-red-400">*</span></span>
                <input name="nombreAC" required minlength="2" maxlength="40" class="input w-full" placeholder="Exactamente como aparece en el server"></label>
            <div class="reg-help">
                <b>¿Dónde lo veo?</b> Es el nombre con el que aparecés en la lista de pilotos del server.
                En <b>Content Manager</b>: <b>Settings → Drive</b>, campo <b>Name</b> (si tenés <b>Online name</b>, es ese).
                Copialo igual, con mayúsculas y símbolos: sirve para unir tus carreras con tu perfil.
            </div>
            <label class="block"><span class="label">Equipo</span>
                <input name="equipo" maxlength="30" class="input w-full" placeholder="Escribí el nombre de tu equipo"></label>
            <label class="block"><span class="label">Color</span>
                <span class="reg-color-pick">
                    <input name="color" type="color" value="#e11d48" data-input="register-color" aria-label="Elegí tu color">
                    <span class="reg-color-hex font-mono text-sm text-gray-300">#E11D48</span>
                    <span class="text-[11px] text-gray-500">Tocá el cuadrado para elegir el color exacto</span>
                </span></label>
            <div>
                <label class="block"><span class="label">Número del auto <span class="text-red-400">*</span></span>
                    <input name="numero" required inputmode="numeric" pattern="[0-9]{1,3}" maxlength="3" data-input="register-num" class="input w-full" placeholder="Ej: 12"></label>
            </div>
            <p class="reg-num-hint text-[11px] text-gray-500">Ocupados: ${[...taken()].sort((a, b) => a - b).map(n => String(n).padStart(2, '0')).join(', ') || 'ninguno'}</p>
            ${photoField()}
            <p class="reg-error text-sm text-red-400 hidden"></p>
            <button type="submit" class="btn btn-gold w-full">Registrarme</button>
        </form>`;
    }

    function render() {
        const box = document.querySelector('[data-modal="register"] .reg-root');
        if (box) box.innerHTML = formHTML();
    }

    async function open() {
        estado = null;
        photo = null;
        App.ui.openModal({ id: 'register', size: 'sm', title: 'Registro de pilotos', accent: 'bg-f1-gold', body: '<div class="reg-root"></div>' });
        render();
        try {
            const r = await fetch(`${url()}/estado`, { cache: 'no-store' });
            estado = await r.json();
        } catch (e) {
            estado = { abierto: false, cupos: 0, usados: 0, numeros: [] };
        }
        render();
    }

    App.ui.on('register-open', () => open());

    App.ui.onChange('register-photo-file', async el => {
        const file = el.files && el.files[0];
        el.value = '';
        if (!file) return;
        if (!/^image\//.test(file.type)) return App.ui.toast('Elegí una imagen (JPG, PNG o WebP).', 'error');
        const prev = photo;
        photo = { file, cut: true, result: null };
        try {
            await processPhoto();
            if (photo.result.carFraction < 0.03) { photo.cut = false; await processPhoto(); }   // no era del showroom
            if (prev && prev.result) URL.revokeObjectURL(prev.result.url);
        } catch (e) { photo = prev; App.ui.toast('No se pudo leer la foto.', 'error'); }
        refreshPhoto();
    });

    App.ui.onChange('register-photo-cut', async el => {
        if (!photo) return;
        photo.cut = el.checked;
        await processPhoto();
        refreshPhoto();
    });

    App.ui.on('register-photo-clear', () => {
        if (photo && photo.result) URL.revokeObjectURL(photo.result.url);
        photo = null;
        refreshPhoto();
    });

    // Subir o cambiar la foto más tarde (con la llave que quedó en este navegador)
    function openPhotoLater() {
        photo = null;
        App.ui.openModal({ id: 'register-photo', size: 'sm', title: 'Foto de mi auto', accent: 'bg-f1-gold',
            body: `<form data-submit="register-photo-send" class="space-y-3">${photoField(true)}
                <p class="reg-error text-sm text-red-400 hidden"></p>
                <button type="submit" class="btn btn-gold w-full">Subir foto</button></form>` });
    }
    App.ui.on('register-photo-open', () => openPhotoLater());

    App.ui.onSubmit('register-photo-send', async form => {
        const d = done();
        const err = form.querySelector('.reg-error');
        const btn = form.querySelector('button[type="submit"]');
        if (!photo || !photo.result) { err.textContent = 'Elegí una foto primero.'; err.classList.remove('hidden'); return; }
        btn.disabled = true; btn.textContent = 'Subiendo…';
        err.classList.add('hidden');
        try {
            const body = { id: d.id, llave: d.llave, foto: await blobToBase64(photo.result.blob) };
            const r = await fetch(`${url()}/foto`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
            const j = await r.json().catch(() => ({}));
            if (!r.ok || !j.ok) throw new Error(j.error || 'No se pudo subir. Probá de nuevo.');
            App.views.garage.setPreview && App.views.garage.setPreview(j.carImage, photo.result.url);
            savePending({ id: d.id, carImage: j.carImage, photo: await blobToDataURL(photo.result.blob) });
            applyPending();
            photo = null;
            const box = form.parentElement;
            box.innerHTML = '<div class="text-center space-y-2 py-4"><div class="text-4xl">📷</div><p class="text-white font-bold">¡Foto subida!</p><p class="text-sm text-gray-400">En un par de minutos se ve para todos.</p></div>';
            App.app.render();
        } catch (e) {
            err.textContent = e.message; err.classList.remove('hidden');
            btn.disabled = false; btn.textContent = 'Subir foto';
        }
    });

    App.ui.onInput('register-color', el => {
        const hex = el.closest('.reg-color-pick').querySelector('.reg-color-hex');
        if (hex) hex.textContent = el.value.toUpperCase();
    });

    App.ui.onInput('register-num', el => {
        const hint = el.closest('form').querySelector('.reg-num-hint');
        const v = el.value.trim();
        const busy = /^\d{1,3}$/.test(v) && taken().has(Number(v));
        el.setCustomValidity(busy ? `El ${v} está ocupado. Elegí otro número.` : '');
        if (hint) {
            hint.textContent = !v ? hint.textContent : busy ? `⚠️ El ${v} está ocupado. Elegí otro número.` : /^\d{1,3}$/.test(v) ? `✓ El ${v} está libre.` : 'De 1 a 3 cifras (ej: 09).';
            hint.className = `reg-num-hint text-[11px] ${busy ? 'text-red-400 font-semibold' : 'text-gray-400'}`;
        }
    });

    App.ui.onSubmit('register-send', async form => {
        const data = Object.fromEntries(new FormData(form));
        delete data['']; // inputs de archivo sin nombre
        if (photo && photo.result) data.foto = await blobToBase64(photo.result.blob);
        const err = form.querySelector('.reg-error');
        const btn = form.querySelector('button[type="submit"]');
        btn.disabled = true; btn.textContent = 'Registrando…';
        err.classList.add('hidden');
        try {
            const r = await fetch(`${url()}/registro`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
            const j = await r.json().catch(() => ({}));
            if (!r.ok || !j.ok) throw new Error(j.error || 'No se pudo registrar. Probá de nuevo.');
            try { localStorage.setItem(DONE_KEY, JSON.stringify({ id: j.id, nombre: j.nombre, at: Date.now(), llave: j.llave || null })); } catch (e) { /* sin almacenamiento */ }
            savePending({
                id: j.id,
                driver: { id: j.id, name: j.nombre, acName: data.nombreAC, team: (data.equipo || '').trim() || 'Privado', color: data.color, number: j.numero, selfRegistered: true },
                // El Worker devuelve la ruta de la foto (si es una versión vieja, se usa una provisoria)
                carImage: j.foto ? (j.carImage || `pendiente:${j.id}`) : null,
                photo: j.foto && photo && photo.result ? await blobToDataURL(photo.result.blob) : null
            });
            applyPending();
            headButton();
            try { App.me.set && App.me.set(j.id); } catch (e) { /* se elige después */ }
            const box = document.querySelector('[data-modal="register"] .reg-root');
            if (box) box.innerHTML = `
                <div class="text-center space-y-3 py-4">
                    <div class="text-4xl">🏁</div>
                    <p class="text-white font-bold">¡Listo, ${escapeHTML(j.nombre)}! Ya estás anotado con el #${escapeHTML(j.numero)}.</p>
                    <p class="text-sm text-gray-400">En un par de minutos aparecés en la Parrilla. Cuando corras en el server, tus carreras se unen solas con tu perfil.</p>
                    ${j.foto ? '<p class="text-sm text-emerald-300">📷 Tu foto del auto también se subió.</p>' : '<p class="text-sm text-gray-400">📷 La foto del auto la podés subir cuando quieras desde la <b>Parrilla</b>, en este mismo celular o compu.</p>'}
                </div>`;
            App.app.render();
        } catch (e) {
            err.textContent = e.message; err.classList.remove('hidden');
            btn.disabled = false; btn.textContent = 'Registrarme';
        }
    });

    // ------------------------------------------------------------------
    // Admin: abrir/cerrar el registro, cupos y clave (config/registro.json)
    // ------------------------------------------------------------------
    let adminCfg = null, adminErr = '', adminLoading = false;

    async function loadAdmin() {
        if (adminLoading || !App.ghPanel.isConnected()) return;
        adminLoading = true;
        try {
            const gh = App.github.createClient({ repo: cfg.GITHUB_REPO, branch: cfg.GITHUB_BRANCH, token: localStorage.getItem(cfg.GITHUB_TOKEN_KEY) || '' });
            const text = await gh.readText('config/registro.json');
            adminCfg = text ? JSON.parse(text) : { abierto: false, cupos: 10, claveHash: null };
            adminErr = '';
        } catch (e) { adminErr = 'No se pudo leer la configuración del registro.'; }
        adminLoading = false;
        App.app.render();
    }

    function adminCard(state) {
        const used = (state.drivers || []).filter(d => d.active !== false).length;
        const selfReg = (state.drivers || []).filter(d => d.selfRegistered);
        if (!App.ghPanel.isConnected()) {
            return `<div class="card-inset p-4 space-y-2"><h3 class="section-title">Registro de pilotos</h3>
                <p class="text-xs text-gray-400">Conectá GitHub para abrir o cerrar el registro, cambiar la clave y los cupos.</p></div>`;
        }
        if (!adminCfg && !adminErr) setTimeout(loadAdmin, 0);
        const c = adminCfg || {};
        return `
        <div class="card-inset p-4 space-y-3">
            <div class="flex items-center justify-between gap-2">
                <h3 class="section-title">Registro de pilotos</h3>
                ${adminCfg ? `<span class="text-[11px] font-bold px-2 py-0.5 rounded ${c.abierto && c.claveHash ? 'bg-emerald-500/20 text-emerald-300' : 'bg-gray-500/20 text-gray-300'}">${c.abierto && c.claveHash ? 'ABIERTO' : 'CERRADO'}</span>` : ''}
            </div>
            ${adminErr ? `<p class="text-xs text-red-400">${escapeHTML(adminErr)}</p>` : ''}
            ${!available() ? '<p class="text-xs text-amber-300">Falta conectar el servidor de registro (Cloudflare). Hasta entonces el botón "Registrarme" no aparece en la página.</p>' : ''}
            ${!adminCfg ? '<p class="text-xs text-gray-400">Cargando…</p>' : `
            <form data-submit="register-admin-save" class="space-y-3">
                <p class="text-xs text-gray-300">Pilotos activos: <b class="text-white">${used}</b> de <b class="text-white">${Number(c.cupos) || 0}</b> cupos.
                    ${selfReg.length ? `Se registraron solos: ${selfReg.map(d => escapeHTML(d.name)).join(', ')}.` : ''}</p>
                <label class="flex items-center gap-2 text-sm text-gray-200"><input type="checkbox" name="abierto" ${c.abierto ? 'checked' : ''}> Registro abierto</label>
                <div class="flex items-end gap-2">
                    <label class="flex-1"><span class="label">Cupos (total de pilotos)</span>
                        <input name="cupos" type="number" min="1" max="60" value="${Number(c.cupos) || 10}" class="input w-full"></label>
                    <button type="button" data-action="register-admin-plus" class="btn btn-ghost btn-sm">+1</button>
                    <button type="button" data-action="register-admin-plus" data-n="5" class="btn btn-ghost btn-sm">+5</button>
                </div>
                <label class="block"><span class="label">${c.claveHash ? 'Cambiar la clave de la liga (dejalo vacío para mantenerla)' : 'Clave de la liga'}</span>
                    <input name="clave" ${c.claveHash ? '' : 'required'} minlength="4" class="input w-full uppercase" placeholder="Ej: VILLA2027"></label>
                <p class="text-[11px] text-gray-500">La clave se guarda cifrada: pasala en el grupo de la liga. Para sacar a alguien que se anotó de más, borralo o retiralo en Pilotos y se libera el cupo.</p>
                <button type="submit" class="btn btn-gold btn-sm" ${App.ghPanel.busy ? 'disabled' : ''}>Guardar</button>
            </form>`}
        </div>`;
    }

    App.ui.on('register-admin-plus', el => {
        const input = el.closest('form').querySelector('input[name="cupos"]');
        input.value = Math.min(60, (Number(input.value) || 0) + (Number(el.dataset.n) || 1));
    });

    App.ui.onSubmit('register-admin-save', async form => {
        const data = Object.fromEntries(new FormData(form));
        const clave = String(data.clave || '').trim().toUpperCase();
        const next = {
            abierto: !!data.abierto,
            cupos: Math.max(1, Math.min(60, Number(data.cupos) || 10)),
            claveHash: clave ? App.sha256(clave) : (adminCfg && adminCfg.claveHash) || null
        };
        if (next.abierto && !next.claveHash) { App.ui.toast('Poné una clave para abrir el registro.', 'error'); return; }
        const commit = await App.ghPanel.commitWith('Guardando el registro…',
            async () => [{ path: 'config/registro.json', text: JSON.stringify(next, null, 2) + '\n' }],
            `Panel: registro ${next.abierto ? 'abierto' : 'cerrado'} (${next.cupos} cupos${clave ? ', clave nueva' : ''})`);
        if (commit) { adminCfg = next; App.ui.toast('Registro actualizado.', 'success'); App.app.render(); }
    });

    /** Botón dorado al lado de Admin, arriba: solo mientras el registro esté abierto y haya cupos. */
    function headButton() {
        const b = document.getElementById('register-head-btn');
        if (b) b.classList.toggle('hidden', !canRegister());
    }

    // Estado del registro al cargar la página: el botón grande de Clasificación solo aparece si hay lugar
    let live = null;
    function canRegister() {
        return !App.store.state.demo && available() && !done() && !!live && live.abierto && live.usados < live.cupos;
    }
    if (available() && !done() && typeof fetch === 'function' && /^https?:$/.test(location.protocol) && !navigator.webdriver) {
        fetch(`${url()}/estado`, { cache: 'no-store' }).then(r => r.json()).then(j => {
            live = j;
            headButton();
        }).catch(() => { /* sin registro */ });
    }

    App.views = App.views || {};
    App.views.register = { open, button, available, adminCard, canRegister, get libres() { return live ? Math.max(0, live.cupos - live.usados) : 0; } };
})(window.App = window.App || {});
