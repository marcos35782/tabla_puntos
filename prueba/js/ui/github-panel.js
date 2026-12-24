/**
 * Panel conectado a GitHub: el admin guarda cambios directo en el repo.
 *  - Conectar / desconectar el token
 *  - Guardar pilotos (sanciones, licencias, equipos)  -> config/drivers.json
 *  - Subir una fecha (JSON de Assetto Corsa)          -> data/raw/<temporada>/<carpeta>/
 *  - Editar reglamento (nombre, puntos, bonus)        -> config/championship.json
 *  - Cerrar temporada                                 -> config/championship.json + snapshot de pilotos
 * Cada acción es un commit; GitHub Actions recalcula y publica en 1-2 minutos.
 */
(function (App) {
    'use strict';

    const { escapeHTML, todayISO, formatDate, plural } = App.utils;
    const cfg = App.config;
    const ui = App.ui;

    let busy = false;
    let uploadFiles = [];      // [{ name, base64, meta, trackId, drivers, error }]
    let uploadSuggest = { folder: '', circuit: '' };
    let watcher = null;

    // ------------------------------------------------------------------
    // Token y cliente
    // ------------------------------------------------------------------
    function readToken() {
        try { return localStorage.getItem(cfg.GITHUB_TOKEN_KEY) || ''; } catch (e) { return ''; }
    }

    function isConnected() { return !!readToken(); }

    function client() {
        // La temporada de prueba se arma aparte: desde su página no se sube nada al repo
        if (App.store.state.testSeason) throw new Error('Esta es la temporada de prueba: los cambios no se guardan. Pasale los archivos al admin.');
        const c = App.github.createClient({ repo: cfg.GITHUB_REPO, branch: cfg.GITHUB_BRANCH, token: readToken() });
        // Cada cambio queda firmado con el admin que lo hizo (se ve en el registro de cambios)
        const sign = msg => (App.admin && App.admin.who ? `${msg}\n\nHecho por: ${App.admin.who}` : msg);
        return { ...c,
            commitFiles: (files, msg, opts) => c.commitFiles(files, sign(msg), opts),
            revertCommit: (sha, msg) => c.revertCommit(sha, sign(msg)) };
    }

    /** Quién hizo un cambio: el admin firmado, o si lo hizo Claude/GitHub, eso. */
    function whoDid(c) {
        const m = /\nHecho por: (.+)\s*$/m.exec(c.message || '');
        if (m) return m[1].trim();
        if (/Co-Authored-By: Claude|^Claude$/m.test(c.message || '') || c.author === 'Claude') return 'Claude (actualización de la página)';
        return c.author || '—';
    }

    function rerender() { App.app.render(); }

    async function run(label, task) {
        if (busy) return null;
        busy = true;
        rerender();
        ui.toast(`${label}…`, 'info');
        try {
            const result = await task();
            return result;
        } catch (e) {
            ui.toast(e.message || 'No se pudo guardar en GitHub.', 'error');
            return null;
        } finally {
            busy = false;
            rerender();
        }
    }

    // ------------------------------------------------------------------
    // Aviso de publicación (espera a que el sitio muestre la versión nueva)
    // ------------------------------------------------------------------
    function readPending() {
        try { return JSON.parse(localStorage.getItem(cfg.PUBLISH_KEY)) || null; } catch (e) { return null; }
    }

    function writePending(value) {
        try {
            if (value) localStorage.setItem(cfg.PUBLISH_KEY, JSON.stringify(value));
            else localStorage.removeItem(cfg.PUBLISH_KEY);
        } catch (e) { /* ignorar */ }
    }

    function markPublishing(kind, commit) {
        writePending({ kind, at: new Date().toISOString(), commitUrl: commit.url });
        startWatcher();
        rerender();
    }

    function startWatcher() {
        if (watcher) return;
        const pending = readPending();
        if (!pending) return;
        const started = Date.now();
        const tick = async () => {
            const p = readPending();
            if (!p) return stopWatcher();
            if (Date.now() - started > 10 * 60 * 1000) {
                stopWatcher();
                ui.toast('La publicación está tardando. Fijate en GitHub → Actions.', 'info');
                return;
            }
            try {
                const res = await fetch(`${cfg.SITE_URL}data/tournament.json?t=${Date.now()}`, { cache: 'no-store' });
                if (!res.ok) return;
                const data = await res.json();
                if (data.generatedAt && data.generatedAt > p.at) {
                    writePending(null);
                    stopWatcher();
                    rerender();
                    ui.toast('¡Publicado! Recargá la página para ver la versión nueva.', 'success');
                }
            } catch (e) { /* el sitio todavía no responde: se reintenta */ }
        };
        watcher = setInterval(tick, 15000);
        setTimeout(tick, 4000);
    }

    function stopWatcher() {
        clearInterval(watcher);
        watcher = null;
    }

    function publishingBanner() {
        const p = readPending();
        if (!p) return '';
        const mins = Math.max(0, Math.round((Date.now() - new Date(p.at)) / 60000));
        return `<div class="banner banner-green flex flex-wrap items-center justify-between gap-2">
            <span><strong>Guardado en GitHub</strong> (${escapeHTML(p.kind)}, hace ${mins} min). Publicando en el sitio… suele tardar 1-2 minutos.</span>
            <span class="flex gap-2">
                <a href="https://github.com/${cfg.GITHUB_REPO}/actions" target="_blank" rel="noopener" class="btn btn-ghost btn-sm">Ver progreso ↗</a>
                <button type="button" data-action="gh-pending-clear" class="btn btn-ghost btn-sm">Ocultar</button>
            </span>
        </div>`;
    }

    ui.on('gh-pending-clear', () => { writePending(null); stopWatcher(); rerender(); });

    // ------------------------------------------------------------------
    // Conexión
    // ------------------------------------------------------------------
    function connectionCard() {
        if (isConnected()) {
            return `
            <div class="card-inset p-4 space-y-2 lg:col-span-2 border-emerald-500/40">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <h3 class="section-title flex items-center gap-2"><span class="w-2 h-2 rounded-full bg-emerald-400"></span>Conectado a GitHub</h3>
                    <button type="button" data-action="gh-disconnect" class="btn btn-ghost btn-sm">Desconectar</button>
                </div>
                <p class="text-xs text-gray-400">Los botones del panel guardan directo en <span class="font-mono">${escapeHTML(cfg.GITHUB_REPO)}</span> y la página se publica sola.</p>
            </div>`;
        }
        return `
        <form data-submit="gh-connect" class="card-inset p-4 space-y-3 lg:col-span-2 border-sky-500/40">
            <h3 class="section-title">Conectar con GitHub</h3>
            <p class="text-xs text-gray-300">Una sola vez por navegador. Después guardás, subís fechas y cerrás temporadas con un botón.</p>
            <ol class="text-xs text-gray-400 space-y-1 list-decimal pl-4">
                <li>Abrí <a class="underline text-sky-300" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">GitHub → Fine-grained token nuevo</a>.</li>
                <li>Nombre: <em>Panel tabla</em>. Expiración: la que quieras (ej: 1 año).</li>
                <li><strong>Repository access</strong> → <em>Only select repositories</em> → <span class="font-mono">villa-elite</span>.</li>
                <li><strong>Permissions</strong> → <em>Contents</em> → <strong>Read and write</strong>.</li>
                <li><strong>Generate token</strong>, copialo y pegalo acá.</li>
            </ol>
            <div class="flex gap-2">
                <input name="token" type="password" autocomplete="off" placeholder="github_pat_…" required class="input input-sm font-mono flex-1">
                <button type="submit" class="btn btn-primary btn-sm" ${busy ? 'disabled' : ''}>Conectar</button>
            </div>
            <p class="text-[11px] text-gray-500">El token queda guardado solo en este navegador. Si lo perdés o te roban el equipo, lo borrás desde GitHub y deja de funcionar.</p>
        </form>`;
    }

    ui.onSubmit('gh-connect', async form => {
        const token = form.token.value.trim();
        if (!token) return;
        await run('Verificando el token', async () => {
            const gh = App.github.createClient({ repo: cfg.GITHUB_REPO, branch: cfg.GITHUB_BRANCH, token });
            const info = await gh.verify();
            if (!info.canPush) throw new Error('El token puede leer el repo pero no escribir. Dale permiso Contents: Read and write.');
            localStorage.setItem(cfg.GITHUB_TOKEN_KEY, token);
            ui.toast(`Conectado${info.login ? ` como ${info.login}` : ''}.`, 'success');
        });
    });

    ui.on('gh-disconnect', async () => {
        const ok = await ui.confirm({ title: 'Desconectar GitHub', message: 'Se borra el token de este navegador. Para volver a guardar desde el panel vas a tener que pegarlo de nuevo.', confirmText: 'Desconectar', danger: false });
        if (!ok) return;
        try { localStorage.removeItem(cfg.GITHUB_TOKEN_KEY); } catch (e) { /* ignorar */ }
        rerender();
        ui.toast('Token borrado de este navegador.', 'info');
    });

    // ------------------------------------------------------------------
    // Guardar pilotos
    // ------------------------------------------------------------------
    async function saveDrivers() {
        if (!isConnected()) return App.admin.openDriversConfigModal();
        const commit = await run('Guardando pilotos en GitHub', () =>
            client().commitFiles([{ path: 'config/drivers.json', text: App.store.exportDriversConfig() }], 'Panel: actualizar pilotos, sanciones y licencias'));
        if (commit) {
            ui.closeModal('drivers-config');
            App.store.markDraftCommitted();
            ui.toast('Pilotos guardados en GitHub.', 'success');
            markPublishing('pilotos', commit);
        }
    }

    ui.on('gh-save-drivers', saveDrivers);

    // ------------------------------------------------------------------
    // Subir una fecha (JSON de Assetto Corsa)
    // ------------------------------------------------------------------
    const SESSION_RE = /^(\d{4})_(\d{1,2})_(\d{1,2})_(\d{1,2})_(\d{1,2})_([A-Z]+)\.json$/i;
    const PLUGIN_RE = /^(\d{4})_(\d{1,2})_(\d{1,2})_(\d{1,2})_(\d{1,2})_RACE_CHOQUES\.json$/i;
    const REC_RE = /^(\d{4})_(\d{1,2})_(\d{1,2})_(\d{1,2})_(\d{1,2})_RACE_RECORRIDO\.json$/i;

    function trackIdFrom(trackName) {
        const parts = String(trackName || '').split('/').filter(Boolean);
        return parts[parts.length - 1] || '';
    }

    async function readUpload(file) {
        const buf = new Uint8Array(await file.arrayBuffer());
        const item = { name: file.name, base64: App.github.bytesToBase64(buf), meta: null, trackId: '', drivers: 0, error: '', check: null };
        // Archivo del plugin de choques (ej: 2026_12_20_22_15_RACE_CHOQUES.json): hace exacta la vuelta de cada choque
        const pc = PLUGIN_RE.exec(file.name);
        if (pc) {
            const pad = n => String(n).padStart(2, '0');
            item.meta = { type: 'CHOQUES', date: `${pc[1]}-${pad(pc[2])}-${pad(pc[3])}`, time: `${pad(pc[4])}:${pad(pc[5])}` };
            try {
                const json = JSON.parse(new TextDecoder().decode(buf).replace(/^\uFEFF/, ''));
                if (!Array.isArray(json.collisions)) item.error = 'No es un archivo del plugin de choques.';
                item.trackId = json.track ? trackIdFrom(json.track) : '';
                item.collisions = (json.collisions || []).length;
            } catch (e) {
                item.error = 'No es un JSON válido.';
            }
            return item;
        }
        // Recorrido del plugin (ej: 2026_12_20_22_15_RACE_RECORRIDO.json): para "Ver carrera"
        const pr = REC_RE.exec(file.name);
        if (pr) {
            const pad = n => String(n).padStart(2, '0');
            item.meta = { type: 'RECORRIDO', date: `${pr[1]}-${pad(pr[2])}-${pad(pr[3])}`, time: `${pad(pr[4])}:${pad(pr[5])}` };
            try {
                const json = JSON.parse(new TextDecoder().decode(buf).replace(/^\uFEFF/, ''));
                if (!json.samples) item.error = 'No es un recorrido del plugin.';
                item.trackId = json.track ? trackIdFrom(json.track) : '';
                item.cars = Object.keys(json.samples || {}).length;
            } catch (e) {
                item.error = 'No es un JSON válido.';
            }
            return item;
        }
        const m = SESSION_RE.exec(file.name);
        if (!m) {
            item.error = 'El nombre no tiene el formato de Assetto Corsa (AAAA_M_D_H_m_TIPO.json).';
            return item;
        }
        const pad = n => String(n).padStart(2, '0');
        item.meta = { type: m[6].toUpperCase(), date: `${m[1]}-${pad(m[2])}-${pad(m[3])}`, time: `${pad(m[4])}:${pad(m[5])}` };
        try {
            const json = JSON.parse(new TextDecoder().decode(buf).replace(/^﻿/, ''));
            item.trackId = trackIdFrom(json.TrackName);
            const entrants = (json.Result || []).filter(r => r.DriverName && r.DriverName.trim());
            item.drivers = entrants.length;
            if (json.Type && String(json.Type).toUpperCase() !== item.meta.type) {
                item.error = `El archivo dice ${item.meta.type} en el nombre pero adentro es una sesión ${String(json.Type).toUpperCase()}.`;
            }
            item.check = sessionCheck(json, entrants);
        } catch (e) {
            item.error = 'No es un JSON válido.';
        }
        return item;
    }

    /**
     * Revisión de un archivo antes de publicarlo: pilotos, vueltas y cortes.
     * Devuelve { entrants: [{ guid, name }], noLaps: [nombres], fast: [{ name, time, pct }], cuts: [{ name, cuts }] }.
     */
    function sessionCheck(json, entrants) {
        const laps = {};
        for (const l of json.Laps || []) (laps[l.DriverGuid] = laps[l.DriverGuid] || []).push(l);
        const nameOf = g => { const r = entrants.find(e => e.DriverGuid === g); return r ? r.DriverName.trim() : g; };
        const noLaps = entrants.filter(r => !(laps[r.DriverGuid] || []).length).map(r => r.DriverName.trim());
        // Mejor vuelta limpia (sin cortes) de cada uno
        const best = Object.entries(laps)
            .map(([g, list]) => ({ g, t: Math.min(...list.filter(l => !l.Cuts && l.LapTime > 0).map(l => l.LapTime)) }))
            .filter(x => Number.isFinite(x.t))
            .sort((a, b) => a.t - b.t);
        // Vuelta sospechosa: la mejor de alguien es 3% (o más) más rápida que la de cualquier otro
        const fast = best.length >= 3 && best[0].t < best[1].t * 0.97
            ? [{ name: nameOf(best[0].g), time: best[0].t, pct: Math.round((1 - best[0].t / best[1].t) * 1000) / 10 }] : [];
        const cuts = Object.entries(laps)
            .map(([g, list]) => ({ name: nameOf(g), cuts: list.reduce((n, l) => n + (l.Cuts || 0), 0) }))
            .filter(x => x.cuts >= 5);
        return { entrants: entrants.map(r => ({ guid: r.DriverGuid, name: r.DriverName.trim() })), noLaps, fast, cuts };
    }

    const lapClock = ms => `${Math.floor(ms / 60000)}:${((ms % 60000) / 1000).toFixed(3).padStart(6, '0')}`;

    /** Si la pista ya existe en el campeonato (ej: una fecha pendiente), reutiliza su carpeta y nombre. */
    function suggestFor(trackId) {
        const state = App.store.state;
        const known = [...(state.pendingRounds || []), ...state.races].find(r => r.trackId === trackId && r.folder);
        if (known) return { folder: known.folder, circuit: known.circuit, existing: true };
        const pretty = trackId.replace(/^(rt|ks|lilski|csp|acu|vrc)_/i, '').replace(/_/g, ' ').trim();
        return { folder: pretty, circuit: pretty ? `GP de ${pretty.replace(/\b\w/g, c => c.toUpperCase())}` : '', existing: false };
    }

    async function addUploadFiles(fileList) {
        const jsons = [...fileList].filter(f => /\.json$/i.test(f.name));
        if (!jsons.length) return ui.toast('Elegí los archivos .json de la fecha.', 'error');
        const items = await Promise.all(jsons.map(readUpload));
        const byName = new Map(uploadFiles.map(f => [f.name, f]));
        items.forEach(i => byName.set(i.name, i));
        uploadFiles = [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
        const trackId = (uploadFiles.find(f => f.trackId) || {}).trackId || '';
        uploadSuggest = suggestFor(trackId);
        rerender();
    }

    function uploadValidation() {
        const errors = uploadFiles.filter(f => f.error).map(f => `${f.name}: ${f.error}`);
        const tracks = [...new Set(uploadFiles.map(f => f.trackId).filter(Boolean))];
        if (tracks.length > 1) errors.push(`Los archivos son de pistas distintas (${tracks.join(', ')}). Subí una fecha por vez.`);
        const types = new Set(uploadFiles.map(f => f.meta && f.meta.type));
        const warnings = [];
        if (uploadFiles.length && !types.has('RACE')) warnings.push('No hay archivo RACE: la fecha va a quedar pendiente hasta que lo subas.');
        if (uploadFiles.length && !types.has('QUALIFY') && !uploadSuggest.existing) warnings.push('No hay archivo QUALIFY: no se va a poder calcular la pole.');

        // Revisión del contenido
        const state = App.store.state;
        const known = new Set(state.drivers.flatMap(d => d.guids || []));
        const unknown = new Map();
        for (const f of uploadFiles) for (const e of (f.check ? f.check.entrants : [])) if (e.guid && !known.has(e.guid)) unknown.set(e.guid, e.name);
        if (unknown.size) {
            warnings.push(`Pilotos que no están inscriptos: ${[...unknown.values()].join(', ')}. Se van a sumar como pilotos nuevos (después los podés editar en Pilotos).`);
        }
        const trackId = (uploadFiles.find(f => f.trackId) || {}).trackId;
        const raceFiles = uploadFiles.filter(f => f.meta && f.meta.type === 'RACE' && !f.error);
        const raceFile = raceFiles[0];
        const two = state.rules && state.rules.racesPerRound === 2;
        if (two && raceFiles.length === 1) warnings.push('El campeonato es de dos carreras por fecha y hay un solo archivo RACE: la Carrera 2 va a quedar faltando.');
        if (!two && raceFiles.length > 1) warnings.push(`Hay ${raceFiles.length} archivos RACE y el campeonato es de una carrera por fecha: se va a usar el último. Si ahora corren dos carreras, cambialo en Admin → Torneo.`);
        if (raceFile && trackId) {
            const dup = state.races.find(r => r.trackId === trackId && r.date === raceFile.meta.date);
            if (dup) warnings.push(`Parece repetida: ya hay una carrera en ${dup.circuit} el ${formatDate(dup.date)}. Si es la misma, no la subas de nuevo.`);
        }
        for (const [i, rf] of raceFiles.entries()) {
            if (!rf.check) continue;
            const c = rf.check;
            const tag = raceFiles.length > 1 ? `Carrera ${i + 1}: ` : '';
            const say = text => warnings.push(tag ? tag + text : text.charAt(0).toUpperCase() + text.slice(1));
            if (c.noLaps.length) say(`sin ninguna vuelta (no largó o se desconectó): ${c.noLaps.join(', ')}.`);
            for (const x of c.fast) say(`vuelta sospechosa de ${x.name}: ${lapClock(x.time)}, ${x.pct}% más rápida que la mejor de cualquier otro. Revisala por si hubo un atajo.`);
            for (const x of c.cuts) say(`${x.name} tuvo ${x.cuts} cortes de pista.`);
        }
        return { errors, warnings, reviewed: uploadFiles.some(f => f.check) };
    }

    function uploadCard(state) {
        const season = state.season || 's1';
        if (!isConnected()) {
            return `<div class="card-inset p-4 space-y-2 border-sky-500/40">
                <h3 class="section-title">Subir una fecha desde acá</h3>
                <p class="text-xs text-gray-400">Conectá GitHub (Admin → Datos) y vas a poder arrastrar los JSON acá, sin entrar a GitHub.</p>
                <button type="button" data-action="admin-section" data-id="data" class="btn btn-ghost btn-sm">Ir a conectar</button>
            </div>`;
        }
        const { errors, warnings, reviewed } = uploadValidation();
        const rows = uploadFiles.map(f => `
            <div class="flex items-center justify-between gap-2 text-xs bg-f1-bg/70 rounded-lg px-3 py-2">
                <div class="min-w-0">
                    <div class="font-mono text-gray-200 truncate">${escapeHTML(f.name)}</div>
                    <div class="${f.error ? 'text-red-400' : 'text-gray-500'}">${f.error ? escapeHTML(f.error) : f.meta.type === 'CHOQUES' ? `💥 Choques del plugin • ${formatDate(f.meta.date)} ${f.meta.time} • ${f.collisions} ${f.collisions === 1 ? 'choque' : 'choques'}` : f.meta.type === 'RECORRIDO' ? `▶ Recorrido para "Ver carrera" • ${formatDate(f.meta.date)} ${f.meta.time} • ${f.cars} autos` : `${f.meta.type} • ${formatDate(f.meta.date)} ${f.meta.time} • ${escapeHTML(f.trackId)} • ${plural(f.drivers, 'piloto')}`}</div>
                </div>
                <button type="button" data-action="gh-upload-remove" data-name="${escapeHTML(f.name)}" class="text-gray-500 hover:text-red-400 shrink-0" aria-label="Quitar">✕</button>
            </div>`).join('');

        return `
        <div class="card-inset p-4 space-y-3 border-f1-red/40">
            <h3 class="section-title flex items-center gap-2"><span class="w-1.5 h-5 bg-f1-red rounded-full"></span>Subir una fecha</h3>
            <label id="gh-dropzone" class="dropzone" data-drop="gh-upload">
                <input type="file" accept=".json,application/json" multiple data-change="gh-upload-files" class="hidden">
                ${ui.icon('upload', 'w-7 h-7')}
                <span class="text-sm font-semibold text-white">Arrastrá acá los JSON de la fecha</span>
                <span class="text-xs text-gray-400">o tocá para elegirlos (QUALIFY y RACE; el de PRACTICE y el de choques son opcionales)</span>
            </label>
            ${uploadFiles.length ? `
            <form data-submit="gh-upload" class="space-y-3">
                <div class="space-y-1.5">${rows}</div>
                ${errors.map(e => `<div class="banner banner-red text-xs">${escapeHTML(e)}</div>`).join('')}
                ${warnings.map(w => `<div class="banner banner-amber text-xs">${escapeHTML(w)}</div>`).join('')}
                ${reviewed && !errors.length && !warnings.length ? '<div class="banner banner-green text-xs">✓ Revisado: los pilotos están inscriptos, no está repetida y las vueltas son normales.</div>' : ''}
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                        <label class="field-label">Carpeta</label>
                        <div class="flex items-center gap-1 text-xs"><span class="font-mono text-gray-500 shrink-0">data/raw/${escapeHTML(season)}/</span>
                        <input name="folder" required value="${escapeHTML(uploadSuggest.folder)}" class="input input-sm font-mono"></div>
                    </div>
                    <div>
                        <label class="field-label">Nombre del GP</label>
                        <input name="circuit" value="${escapeHTML(uploadSuggest.circuit)}" placeholder="GP de …" class="input input-sm" ${uploadSuggest.existing ? 'readonly' : ''}>
                    </div>
                </div>
                ${uploadSuggest.existing ? `<p class="text-[11px] text-emerald-300">Esta pista ya está en el campeonato: se agregan los archivos a su carpeta.</p>` : ''}
                <div class="flex gap-2">
                    <button type="button" data-action="gh-upload-clear" class="btn btn-ghost btn-sm">Cancelar</button>
                    <button type="submit" class="btn btn-primary btn-sm flex-1" ${errors.length || busy ? 'disabled' : ''}>${ui.icon('upload')} Subir y publicar</button>
                </div>
            </form>` : ''}
        </div>`;
    }

    ui.onChange('gh-upload-files', el => { addUploadFiles(el.files || []); el.value = ''; });
    ui.on('gh-upload-remove', el => { uploadFiles = uploadFiles.filter(f => f.name !== el.dataset.name); rerender(); });
    ui.on('gh-upload-clear', () => { uploadFiles = []; rerender(); });

    // Arrastrar y soltar (archivos o una carpeta entera)
    async function filesFromDrop(dataTransfer) {
        const items = [...(dataTransfer.items || [])];
        const entries = items.map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
        if (!entries.length) return [...(dataTransfer.files || [])];
        const out = [];
        const walk = entry => new Promise(resolve => {
            if (entry.isFile) return entry.file(f => { out.push(f); resolve(); }, () => resolve());
            if (!entry.isDirectory) return resolve();
            const reader = entry.createReader();
            reader.readEntries(async list => { await Promise.all(list.map(walk)); resolve(); }, () => resolve());
        });
        await Promise.all(entries.map(walk));
        return out;
    }

    document.addEventListener('dragover', e => {
        const zone = e.target.closest && e.target.closest('[data-drop="gh-upload"]');
        if (!zone) return;
        e.preventDefault();
        zone.classList.add('dropzone-over');
    });
    document.addEventListener('dragleave', e => {
        const zone = e.target.closest && e.target.closest('[data-drop="gh-upload"]');
        if (zone) zone.classList.remove('dropzone-over');
    });
    document.addEventListener('drop', async e => {
        const zone = e.target.closest && e.target.closest('[data-drop="gh-upload"]');
        if (!zone) return;
        e.preventDefault();
        zone.classList.remove('dropzone-over');
        addUploadFiles(await filesFromDrop(e.dataTransfer));
    });

    ui.onSubmit('gh-upload', async form => {
        const state = App.store.state;
        const season = state.season || 's1';
        const folder = form.folder.value.trim().replace(/[\\/]+/g, ' ').trim();
        const circuitName = form.circuit.value.trim();
        if (!folder) return ui.toast('Poné un nombre de carpeta.', 'error');
        const trackId = (uploadFiles.find(f => f.trackId) || {}).trackId;

        const commit = await run('Subiendo la fecha a GitHub', async () => {
            const gh = client();
            const files = uploadFiles.map(f => ({ path: `data/raw/${season}/${folder}/${f.name}`, base64: f.base64 }));
            // Pista nueva: se registra su nombre lindo en championship.json en el mismo commit
            if (trackId && circuitName && !uploadSuggest.existing) {
                const raw = await gh.readText('config/championship.json');
                if (raw) {
                    const champ = JSON.parse(raw);
                    champ.trackNames = champ.trackNames || {};
                    if (!champ.trackNames[trackId]) {
                        champ.trackNames[trackId] = circuitName;
                        files.push({ path: 'config/championship.json', text: JSON.stringify(champ, null, 2) + '\n' });
                    }
                }
            }
            return gh.commitFiles(files, `Resultados: ${circuitName || folder} (${uploadFiles.map(f => f.meta && f.meta.type).filter(Boolean).join(', ')})`);
        });
        if (commit) {
            uploadFiles = [];
            ui.toast('Fecha subida. GitHub está calculando la tabla.', 'success');
            markPublishing(`fecha ${circuitName || folder}`, commit);
        }
    });

    // ------------------------------------------------------------------
    // Reglamento (config/championship.json)
    // ------------------------------------------------------------------
    function championshipForm(state) {
        if (!isConnected()) return '';
        const rules = state.rules || {};
        const two = rules.racesPerRound === 2;
        const r2 = rules.race2 || {};
        return `
        <form data-submit="gh-champ-save" class="card-inset p-4 space-y-3 lg:col-span-2">
            <h3 class="section-title">Editar reglamento</h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><label class="field-label">Nombre del campeonato</label><input name="title" required value="${escapeHTML(state.title)}" class="input input-sm"></div>
                <div><label class="field-label">Puntos (1º en adelante)</label><input name="points" required value="${state.pointsSystem.join(', ')}" class="input input-sm font-mono"></div>
                <div><label class="field-label">Fechas totales del campeonato</label><input name="totalRounds" type="number" min="0" max="50" value="${state.totalRounds || ''}" placeholder="Ej: 10" class="input input-sm"></div>
            </div>
            <div class="flex flex-wrap gap-1.5">${cfg.POINTS_PRESETS.map(p => `<button type="button" data-action="points-preset" data-id="${p.id}" class="chip-lg chip-gray hover:text-white">${p.label}</button>`).join('')}</div>
            <div class="flex flex-wrap gap-x-5 gap-y-2">
                <label class="toggle-line"><input type="checkbox" name="fastestLapBonus" ${rules.fastestLapBonus !== false ? 'checked' : ''}> <span>+1 por vuelta rápida (Top 10)</span></label>
                <label class="toggle-line"><input type="checkbox" name="poleBonus" ${rules.poleBonus !== false ? 'checked' : ''}> <span>+1 por pole</span></label>
            </div>
            <div class="border-t border-f1-border/60 pt-3 space-y-3">
                <div><label class="field-label">Formato de cada fecha</label>
                    <select name="racesPerRound" class="input input-sm">
                        <option value="1" ${two ? '' : 'selected'}>Una carrera por fecha</option>
                        <option value="2" ${two ? 'selected' : ''}>Dos carreras: la 2ª con la grilla invertida</option>
                    </select></div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div><label class="field-label">Puntos de la Carrera 2 (vacío = los mismos)</label>
                        <input name="points2" value="${r2.pointsSystem ? r2.pointsSystem.join(', ') : ''}" placeholder="Ej: 10, 8, 6, 5, 4, 3, 2, 1" class="input input-sm font-mono"></div>
                    <div><label class="field-label">Invertir en la Carrera 2</label>
                        <input name="reverse" value="${r2.reverseGrid && r2.reverseGrid !== 'all' ? r2.reverseGrid : ''}" placeholder="Vacío = todos; o cuántos (ej: 4)" class="input input-sm"></div>
                </div>
                <label class="toggle-line"><input type="checkbox" name="fastestLapBonus2" ${r2.fastestLapBonus !== false ? 'checked' : ''}> <span>+1 por vuelta rápida también en la Carrera 2</span></label>
                <p class="text-[11px] text-gray-500">Con dos carreras, en cada fecha se suben los dos archivos RACE: el primero es la Carrera 1 (grilla de la clasificación)
                y el segundo la Carrera 2 (grilla invertida según cómo terminó la 1). La pole cuenta solo en la Carrera 1.</p>
            </div>
            <p class="text-[11px] text-gray-500">Se aplica a toda la temporada (se recalculan todas las fechas).</p>
            <button type="submit" class="btn btn-gold btn-sm" ${busy ? 'disabled' : ''}>Guardar y publicar</button>
        </form>`;
    }

    ui.onSubmit('gh-champ-save', async form => {
        const points = form.points.value.split(',').map(n => parseInt(n, 10)).filter(n => !Number.isNaN(n) && n >= 0);
        if (!points.length) return ui.toast('Ingresá los puntos separados por coma.', 'error');
        const title = form.title.value.trim();
        const fl = form.fastestLapBonus.checked;
        const pole = form.poleBonus.checked;
        const totalRounds = parseInt(form.totalRounds.value, 10);
        const two = form.racesPerRound.value === '2';
        const points2 = form.points2.value.split(',').map(n => parseInt(n, 10)).filter(n => !Number.isNaN(n) && n >= 0);
        const reverse = parseInt(form.reverse.value, 10);
        const commit = await run('Guardando el reglamento', async () => {
            const gh = client();
            const champ = JSON.parse(await gh.readText('config/championship.json'));
            Object.assign(champ, { title, pointsSystem: points, fastestLapBonus: fl, poleBonus: pole });
            if (totalRounds > 0) champ.totalRounds = totalRounds;
            else delete champ.totalRounds;
            if (two) {
                champ.racesPerRound = 2;
                champ.race2 = { fastestLapBonus: form.fastestLapBonus2.checked };
                if (points2.length) champ.race2.pointsSystem = points2;
                if (reverse > 0) champ.race2.reverseGrid = reverse;
            } else {
                delete champ.racesPerRound;
                delete champ.race2;
            }
            return gh.commitFiles([{ path: 'config/championship.json', text: JSON.stringify(champ, null, 2) + '\n' }], 'Panel: actualizar reglamento');
        });
        if (commit) markPublishing('reglamento', commit);
    });

    // ------------------------------------------------------------------
    // Cerrar temporada
    // ------------------------------------------------------------------
    function nextSeasonId(id) {
        const m = /^(.*?)(\d+)$/.exec(id || 's1');
        return m ? `${m[1]}${Number(m[2]) + 1}` : `${id}_2`;
    }

    function openNewSeason() {
        if (!isConnected()) return App.admin.showSection('data');
        const state = App.store.state;
        const leader = App.app.derived().standings[0];
        const m = state.title.match(/(\d+)\s*$/);
        const suggested = m ? state.title.replace(/(\d+)\s*$/, String(Number(m[1]) + 1)) : `${state.title} - Temporada 2`;
        ui.openModal({
            id: 'gh-season',
            title: 'Cerrar temporada',
            accent: 'bg-f1-gold',
            body: `
            <form data-submit="gh-season-start" class="space-y-4">
                <div class="banner banner-gold text-xs">
                    <strong>${escapeHTML(state.title)}</strong> pasa al Salón de la Fama${leader && state.races.length ? ` con <strong>${escapeHTML(leader.name)}</strong> campeón (${leader.points} pts)` : ''}.
                    Sus resultados quedan guardados tal cual, sanciones incluidas.
                </div>
                <div>
                    <label class="field-label" for="ghs-title">Nombre de la nueva temporada *</label>
                    <input id="ghs-title" name="title" required value="${escapeHTML(suggested)}" class="input">
                    <p class="text-[11px] text-gray-500 mt-1">Las fechas nuevas se guardan en <span class="font-mono">data/raw/${escapeHTML(nextSeasonId(state.season))}/</span>.</p>
                </div>
                <div class="card-inset p-3 space-y-2">
                    <label class="toggle-line"><input type="checkbox" name="resetLicense" checked> <span>Restaurar Super Licencia a ${cfg.LICENSE_MAX}/${cfg.LICENSE_MAX}</span></label>
                    <label class="toggle-line"><input type="checkbox" name="clearAdjustments" checked> <span>Arrancar sin sanciones ni bonificaciones</span></label>
                </div>
                ${App.store.hasUnsavedDrivers ? '<div class="banner banner-amber text-xs">Tenés cambios de pilotos sin guardar: se incluyen en el cierre.</div>' : ''}
                <div class="flex gap-3">
                    <button type="button" data-action="modal-close" data-id="gh-season" class="btn btn-ghost flex-1">Cancelar</button>
                    <button type="submit" class="btn btn-gold flex-1" ${busy ? 'disabled' : ''}>Cerrar y empezar</button>
                </div>
            </form>`
        });
    }

    ui.on('gh-season-new', openNewSeason);

    ui.onSubmit('gh-season-start', async form => {
        const state = App.store.state;
        const newTitle = form.title.value.trim();
        if (!newTitle) return;
        const resetLicense = form.resetLicense.checked;
        const clearAdjustments = form.clearAdjustments.checked;
        const current = state.season || 's1';
        const next = nextSeasonId(current);
        // Foto de la temporada que se cierra, para la imagen del campeón
        const closing = App.views.seasonImage.currentSeason(state);

        const commit = await run('Cerrando la temporada', async () => {
            const gh = client();
            const champ = JSON.parse(await gh.readText('config/championship.json'));
            champ.archivedSeasons = champ.archivedSeasons || [];
            if (champ.archivedSeasons.some(a => a.season === current)) throw new Error(`La temporada ${current} ya estaba archivada.`);
            champ.archivedSeasons.push({ season: current, title: champ.title, archivedAt: todayISO() });
            champ.season = next;
            champ.title = newTitle;

            const snapshot = App.store.exportDriversConfig();
            const fresh = JSON.parse(snapshot).filter(d => d.active !== false).map(d => ({
                ...d,
                licensePoints: resetLicense ? cfg.LICENSE_MAX : d.licensePoints,
                adjustments: clearAdjustments ? [] : d.adjustments
            }));
            const driversText = '[\n' + fresh.map(d => '  ' + JSON.stringify(d).replace(/":/g, '": ').replace(/,"/g, ', "')).join(',\n') + '\n]\n';

            return gh.commitFiles([
                { path: 'config/championship.json', text: JSON.stringify(champ, null, 2) + '\n' },
                { path: `config/seasons/${current}.drivers.json`, text: snapshot },
                { path: 'config/drivers.json', text: driversText },
                { path: `data/raw/${next}/.gitkeep`, text: '' }
            ], `Cerrar temporada ${current} y empezar ${next}: ${newTitle}`);
        });
        if (commit) {
            ui.closeModal('gh-season');
            ui.toast('¡Temporada cerrada! En 1-2 minutos aparece en el Salón de la Fama.', 'success');
            markPublishing('cierre de temporada', commit);
            App.views.seasonImage.open(closing);
        }
    });

    /**
     * Commit genérico para otros módulos (ej: fotos de autos).
     * buildFiles(gh) devuelve los archivos; kind se muestra en el aviso de publicación.
     */
    async function commitWith(label, buildFiles, message, kind) {
        const commit = await run(label, async () => {
            const gh = client();
            return gh.commitFiles(await buildFiles(gh), message);
        });
        if (commit) markPublishing(kind, commit);
        return commit;
    }

    // ------------------------------------------------------------------
    // Deshacer una publicación hecha desde el panel
    // ------------------------------------------------------------------
    const UNDOABLE = /^(Resultados:|Panel:|Foto del auto|Quitar foto del auto|Cerrar temporada)/;
    let history = null;          // null = sin cargar; [] = cargado
    let historyError = '';

    function historyCard() {
        const rows = (history || []).map(c => {
            const title = c.message.split('\n')[0];
            const canUndo = UNDOABLE.test(title);
            const when = c.date ? new Date(c.date).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
            return `
            <div class="flex items-center gap-2 text-xs bg-f1-bg/70 rounded-lg px-3 py-2">
                <div class="min-w-0 flex-1">
                    <div class="text-gray-200 truncate" title="${escapeHTML(title)}">${escapeHTML(title)}</div>
                    <div class="text-gray-500"><span class="log-who">${escapeHTML(whoDid(c))}</span> · ${escapeHTML(when)}</div>
                </div>
                ${canUndo && isConnected() ? `<button type="button" data-action="gh-undo" data-sha="${c.sha}" data-title="${escapeHTML(title)}" class="btn btn-ghost btn-sm shrink-0" ${busy ? 'disabled' : ''}>Deshacer</button>` : ''}
            </div>`;
        }).join('');
        return `
        <div class="card-inset p-4 space-y-3 lg:col-span-2">
            <div class="flex items-center justify-between gap-2">
                <h3 class="section-title">Registro de cambios</h3>
                <button type="button" data-action="gh-history" class="btn btn-ghost btn-sm">${history ? 'Actualizar' : 'Ver'}</button>
            </div>
            <p class="text-xs text-gray-400">Quién cambió qué y cuándo. ${isConnected() ? 'Lo que se publicó desde el panel se puede deshacer: la página vuelve a como estaba antes.' : 'Para verlo y deshacer cambios hay que conectar GitHub en este navegador.'}</p>
            ${historyError ? `<div class="banner banner-red text-xs">${escapeHTML(historyError)}</div>` : ''}
            ${history ? (rows || '<p class="text-xs text-gray-500">No hay publicaciones.</p>') : ''}
        </div>`;
    }

    ui.on('gh-history', async () => {
        historyError = '';
        // El código está en un repo privado: para leer el registro hay que conectar GitHub
        if (!isConnected()) {
            historyError = 'Para ver el registro hay que conectar GitHub en este navegador (el código es privado).';
            rerender();
            return;
        }
        const reader = client();
        const list = await run('Leyendo el registro', () => reader.listCommits(25));
        if (list) history = list;
        rerender();
    });

    ui.on('gh-undo', async el => {
        const title = el.dataset.title;
        const ok = await ui.confirm({
            title: 'Deshacer publicación',
            message: `¿Deshacer "${title}"? Los archivos de esa publicación vuelven a como estaban antes y la tabla se recalcula sola.`,
            confirmText: 'Deshacer'
        });
        if (!ok) return;
        const commit = await run('Deshaciendo', () => client().revertCommit(el.dataset.sha, `Deshacer: ${title}`));
        if (commit) {
            history = null;
            ui.toast('Listo: en 1-2 minutos la página vuelve a como estaba.', 'success');
            markPublishing('deshacer', commit);
        }
    });

    App.ghPanel = {
        get busy() { return busy; },
        isConnected, connectionCard, uploadCard, championshipForm, publishingBanner, startWatcher, saveDrivers, commitWith, historyCard
    };

    // Si había una publicación en curso al recargar, se sigue esperando
    if (readPending()) startWatcher();
})(window.App = window.App || {});
