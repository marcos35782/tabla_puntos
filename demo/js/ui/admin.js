/**
 * Panel de Dirección de Carrera: acceso por PIN y secciones de gestión.
 * Ojo: el PIN protege la interfaz, no los datos. Cualquiera puede ver el código
 * de una página estática. La seguridad real llega con un backend (Firebase/Supabase).
 */
(function (App) {
    'use strict';

    const { escapeHTML, safeColor, signed, formatDateTime, todayISO, downloadText, plural } = App.utils;
    const C = App.components;
    const cfg = App.config;

    let isAdmin = false;
    let isSteward = false;      // comisario: solo incidentes y propuestas de sanción
    let section = 'race';           // 'race' | 'drivers' | 'tournament' | 'data'
    let editingDriverId = null;
    let failedAttempts = 0;
    let lockedUntil = 0;

    // ------------------------------------------------------------------
    // Ajustes locales del admin (no forman parte del campeonato)
    // ------------------------------------------------------------------
    function settings() {
        let s = {};
        try { s = JSON.parse(localStorage.getItem(cfg.SETTINGS_KEY)) || {}; } catch (e) { s = {}; }
        return {
            pinHash: s.pinHash || cfg.DEFAULT_PIN_HASH,
            flBonusDefault: s.flBonusDefault !== false,
            poleBonusDefault: s.poleBonusDefault !== false
        };
    }

    function saveSettings(patch) {
        const next = { ...settings(), ...patch };
        try { localStorage.setItem(cfg.SETTINGS_KEY, JSON.stringify(next)); return true; } catch (e) { return false; }
    }

    // ------------------------------------------------------------------
    // Sesión
    // ------------------------------------------------------------------
    /** Admins con nombre: los de config, más el PIN cambiado en este navegador (queda a nombre de MarKE). */
    function admins() {
        const list = (cfg.ADMINS || []).slice();
        const local = settings().pinHash;
        if (local && !list.some(a => a.pinHash === local)) list.push({ name: (list[0] && list[0].name) || 'Admin', pinHash: local });
        if (!list.length) list.push({ name: 'Admin', pinHash: cfg.DEFAULT_PIN_HASH });
        return list;
    }
    let adminName = '';
    function restoreSession() {
        try {
            const v = sessionStorage.getItem(cfg.SESSION_KEY) || '';
            const m = /^admin:(.+)$/.exec(v);
            const who = m && admins().find(a => a.pinHash === m[1]);
            isAdmin = !!who;
            adminName = who ? who.name : '';
            isSteward = !isAdmin && !!cfg.STEWARD_PIN_HASH && v === `steward:${cfg.STEWARD_PIN_HASH}`;
        } catch (e) { isAdmin = false; isSteward = false; }
    }

    /** role: 'admin', 'steward' o null (salir). */
    function setRole(role, name) {
        isAdmin = role === 'admin';
        adminName = isAdmin ? (name || adminName || (admins()[0] || {}).name || 'Admin') : '';
        isSteward = role === 'steward';
        try {
            const who = admins().find(a => a.name === adminName);
            if (isAdmin && who) sessionStorage.setItem(cfg.SESSION_KEY, `admin:${who.pinHash}`);
            else if (isSteward) sessionStorage.setItem(cfg.SESSION_KEY, `steward:${cfg.STEWARD_PIN_HASH}`);
            else sessionStorage.removeItem(cfg.SESSION_KEY);
        } catch (e) { /* ignorar */ }
        App.app.render();
    }
    const setAdmin = value => setRole(value ? 'admin' : null);

    function openPinModal() {
        App.ui.openModal({
            id: 'pin',
            title: 'Dirección de Carrera',
            size: 'sm',
            center: true,
            body: `
            <form data-submit="pin-verify" class="space-y-4">
                <p class="text-sm text-gray-400">Ingresá el PIN de admin para gestionar el campeonato, o el de comisario para revisar incidentes.</p>
                <input type="password" name="pin" data-input="pin-live" inputmode="numeric" autocomplete="off" maxlength="12" placeholder="••••" required autofocus
                    class="input text-center font-mono text-2xl tracking-[0.5em] py-3">
                <p id="pin-error" class="hidden text-sm font-semibold text-red-400 text-center" role="alert"></p>
                <div class="flex gap-3">
                    <button type="button" data-action="modal-close" data-id="pin" class="btn btn-ghost flex-1">Cancelar</button>
                    <button type="submit" class="btn btn-primary flex-1">${App.ui.icon('unlock')} Entrar</button>
                </div>
            </form>`
        });
        const input = document.querySelector('[data-modal="pin"] input[name="pin"]');
        if (input) setTimeout(() => input.focus(), 80);
    }

    App.ui.on('admin-toggle', async () => {
        if (isAdmin || isSteward) {
            if (isAdmin && App.unsaved) await App.unsaved.confirmLeaveAdmin();
            const was = isSteward ? 'Comisario' : 'Admin';
            setRole(null);
            App.ui.toast(`Saliste del modo ${was}.`, 'info');
        } else {
            openPinModal();
        }
    });

    /** Mensaje de error dentro del propio modal (un toast puede quedar tapado por el teclado). */
    function pinError(msg) {
        const el = document.getElementById('pin-error');
        if (!el) return App.ui.toast(msg, 'error');
        el.textContent = msg;
        el.classList.toggle('hidden', !msg);
    }

    /** Qué rol abre el PIN: 'admin', 'steward' o null. */
    function pinRole(pin) {
        const h = App.sha256(String(pin).trim());
        if (admins().some(a => a.pinHash === h)) return 'admin';
        if (cfg.STEWARD_PIN_HASH && h === cfg.STEWARD_PIN_HASH) return 'steward';
        return null;
    }
    const pinMatches = pin => !!pinRole(pin);

    /** Nombre del admin del PIN (para el registro de cambios). */
    function adminOfPin(pin) {
        const h = App.sha256(String(pin).trim());
        const a = admins().find(x => x.pinHash === h);
        return a ? a.name : '';
    }

    function enterAdmin(role = 'admin', name = '') {
        failedAttempts = 0;
        App.ui.closeModal('pin');
        setRole(role, name);
        if (role === 'steward') section = 'steward';
        App.ui.toast(role === 'steward' ? 'Modo Comisario: revisá los incidentes de cada carrera.' : `Modo Admin activado. Hola, ${adminName}.`, 'success');
        if (App.steward) App.steward.afterLogin();
        const panel = document.getElementById('admin-panel');
        if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // Entra solo apenas el PIN es correcto (sin depender del botón ni del teclado)
    App.ui.onInput('pin-live', el => {
        pinError('');
        try {
            if (el.value.trim().length >= 4 && Date.now() >= lockedUntil && pinMatches(el.value)) enterAdmin(pinRole(el.value), adminOfPin(el.value));
        } catch (e) {
            pinError(`Error: ${e.message}`);
        }
    });

    App.ui.onSubmit('pin-verify', form => {
        try {
            const now = Date.now();
            if (now < lockedUntil) return pinError(`Demasiados intentos. Esperá ${Math.ceil((lockedUntil - now) / 1000)} s.`);
            if (pinMatches(form.pin.value)) return enterAdmin(pinRole(form.pin.value), adminOfPin(form.pin.value));
            failedAttempts += 1;
            if (failedAttempts >= 5) {
                lockedUntil = now + 30000;
                failedAttempts = 0;
                pinError('PIN incorrecto 5 veces. Esperá 30 segundos.');
            } else {
                pinError('PIN incorrecto.');
            }
            form.pin.value = '';
            form.pin.focus();
        } catch (e) {
            pinError(`Error: ${e.message}`);
        }
    });

    // ------------------------------------------------------------------
    // GitHub (modo pipeline)
    // ------------------------------------------------------------------
    const gh = {
        tree: path => `https://github.com/${cfg.GITHUB_REPO}/tree/${cfg.GITHUB_BRANCH}/${path}`,
        edit: path => `https://github.com/${cfg.GITHUB_REPO}/edit/${cfg.GITHUB_BRANCH}/${path}`,
        actions: () => `https://github.com/${cfg.GITHUB_REPO}/actions`
    };

    function extLink(href, label, cls = 'btn btn-ghost btn-sm') {
        return `<a href="${escapeHTML(href)}" target="_blank" rel="noopener" class="${cls}">${label} ↗</a>`;
    }

    async function copyText(text) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch (e) {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand('copy');
            ta.remove();
            return ok;
        }
    }

    function openDriversConfigModal() {
        const content = App.store.exportDriversConfig();
        App.ui.openModal({
            id: 'drivers-config',
            title: 'Guardar pilotos en el repo',
            size: 'lg',
            accent: 'bg-emerald-500',
            body: `
            <div class="space-y-4 text-sm">
                <ol class="space-y-2 text-gray-300 list-decimal pl-5">
                    <li><strong class="text-white">Copiá</strong> el contenido nuevo de <code class="text-emerald-300">config/drivers.json</code>.</li>
                    <li><strong class="text-white">Abrí el archivo en GitHub</strong>, borrá todo (Ctrl+A) y pegá.</li>
                    <li>Tocá <strong class="text-white">Commit changes</strong>. En 1-2 minutos la tabla se recalcula y se publica sola.</li>
                </ol>
                <div class="flex flex-wrap gap-2">
                    <button type="button" data-action="drivers-config-copy" class="btn btn-green btn-sm">Copiar contenido</button>
                    ${extLink(gh.edit('config/drivers.json'), 'Abrir en GitHub', 'btn btn-primary btn-sm')}
                    <button type="button" data-action="drivers-config-download" class="btn btn-ghost btn-sm">${App.ui.icon('download')} Descargar</button>
                </div>
                <textarea readonly rows="10" class="input font-mono text-[11px] leading-relaxed custom-scrollbar">${escapeHTML(content)}</textarea>
                <p class="text-xs text-gray-500">Cuando la versión nueva esté publicada, este borrador se borra solo. También podés pedirle a Claude que lo suba por vos.</p>
            </div>`
        });
    }

    App.ui.on('drivers-config-open', openDriversConfigModal);
    App.ui.on('drivers-config-copy', async () => {
        const ok = await copyText(App.store.exportDriversConfig());
        App.ui.toast(ok ? 'Copiado. Ahora pegalo en GitHub.' : 'No se pudo copiar: usá Descargar.', ok ? 'success' : 'error');
    });
    App.ui.on('drivers-config-download', () => {
        downloadText('drivers.json', App.store.exportDriversConfig());
        App.ui.toast('drivers.json descargado.', 'success');
    });

    // ------------------------------------------------------------------
    // Render general del panel
    // ------------------------------------------------------------------
    const SECTIONS = [
        { id: 'race', label: 'Carrera', icon: 'flag' },
        { id: 'drivers', label: 'Pilotos', icon: 'user' },
        { id: 'tournament', label: 'Torneo', icon: 'cog' },
        { id: 'data', label: 'Datos', icon: 'database' },
        { id: 'steward', label: 'Comisario', icon: 'shield' }
    ];

    function showSection(id) {
        section = id;
        render(App.store.state);
    }

    function modeBanner() {
        const store = App.store;
        const publishing = App.ghPanel.publishingBanner();
        if (publishing) return publishing;
        if (store.isPipeline && store.mode === 'official-draft' && !store.hasUnsavedDrivers) {
            return `<div class="banner banner-green text-xs">Los cambios de pilotos ya están guardados en GitHub. Se ven en la página pública cuando termine de publicarse (1-2 min) y recargues.</div>`;
        }
        if (store.isPipeline && store.mode === 'official-draft') {
            return `<div class="banner banner-amber flex flex-wrap items-center justify-between gap-2">
                <span><strong>Cambios sin guardar en el repo.</strong> Las sanciones, licencias o pilotos que editaste solo se ven en este navegador.</span>
                <button type="button" data-action="gh-save-drivers" class="btn btn-gold btn-sm" ${App.ghPanel.busy ? 'disabled' : ''}>Guardar en GitHub</button>
            </div>`;
        }
        if (store.mode === 'official-draft') {
            return `<div class="banner banner-amber">
                <strong>Borrador sin publicar.</strong> Tus cambios están guardados solo en este navegador.
                Para que los vean todos: <button type="button" data-action="data-export-js" class="underline font-semibold">descargá tournament.js</button> y subilo al sitio.
            </div>`;
        }
        if (store.mode === 'official' && store.hasStaleDraft) {
            return `<div class="banner banner-amber">
                Hay un borrador tuyo basado en una versión anterior de los datos oficiales.
                <button type="button" data-action="data-restore-draft" class="underline font-semibold">Restaurarlo</button> o
                <button type="button" data-action="data-discard-draft" class="underline font-semibold">descartarlo</button>.
            </div>`;
        }
        return '';
    }

    function render(state) {
        const panel = document.getElementById('admin-panel');
        const btn = document.getElementById('admin-toggle-btn');
        if (!panel || !btn) return;

        const inside = isAdmin || isSteward;
        btn.classList.toggle('admin-on', inside);
        btn.setAttribute('aria-pressed', inside);
        App.ui.setText('admin-btn-text', inside ? 'Salir' : 'Admin');
        document.getElementById('admin-lock-icon').innerHTML = App.ui.icon(inside ? 'unlock' : 'lock');
        panel.classList.toggle('hidden', !inside);
        if (!inside) {
            panel.innerHTML = '';
            return;
        }
        // El comisario solo ve su panel: nada de carreras, pilotos ni torneo
        if (isSteward) {
            panel.innerHTML = `
            <div class="admin-header">
                <div class="flex items-center gap-2">
                    <span class="px-2 py-0.5 rounded bg-amber-500 text-black text-[11px] font-black uppercase tracking-wider">Comisario</span>
                    <h2 class="font-racing text-base sm:text-lg font-bold uppercase text-white">Incidentes</h2>
                </div>
            </div>
            <div class="p-4 sm:p-5" id="admin-section-body">${App.steward.render(state, { admin: false })}</div>`;
            return;
        }

        const nav = SECTIONS.map(s => ({ ...s, label: s.id === 'race' && App.store.isPipeline ? 'Carreras' : s.label })).map(s => `
            <button type="button" data-action="admin-section" data-id="${s.id}" class="admin-tab ${section === s.id ? 'admin-tab-active' : ''}" aria-pressed="${section === s.id}">
                ${App.ui.icon(s.icon)}<span>${s.label}</span>
            </button>`).join('');

        panel.innerHTML = `
            <div class="admin-header">
                <div class="flex items-center gap-2">
                    <span class="px-2 py-0.5 rounded bg-f1-red text-white text-[11px] font-black uppercase tracking-wider">Admin</span>
                    <h2 class="font-racing text-base sm:text-lg font-bold uppercase text-white">Dirección de Carrera</h2>
                </div>
                <nav class="admin-tabs" aria-label="Secciones del panel">${nav}</nav>
            </div>
            <div class="p-4 sm:p-5 space-y-4">
                ${modeBanner()}
                <div id="admin-section-body"></div>
            </div>`;

        const body = document.getElementById('admin-section-body');
        if (section === 'race' && App.store.isPipeline) {
            body.innerHTML = pipelineRaceSection(state);
        } else if (section === 'race') {
            body.innerHTML = '<div id="race-form-root"></div>';
            App.raceForm.render(state);
        } else if (section === 'drivers') {
            body.innerHTML = driversSection(state);
        } else if (section === 'tournament') {
            body.innerHTML = tournamentSection(state);
        } else if (section === 'steward') {
            body.innerHTML = App.steward.render(state, { admin: true });
        } else {
            body.innerHTML = dataSection(state);
        }
    }

    App.ui.on('admin-section', el => showSection(el.dataset.id));

    // ------------------------------------------------------------------
    // Sección: Carreras (modo pipeline = automáticas desde Assetto Corsa)
    // ------------------------------------------------------------------
    function pipelineRaceSection(state) {
        const season = state.season || 's1';
        const pending = state.pendingRounds || [];
        const warnings = state.warnings || [];
        return `
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div class="space-y-4">
            ${App.ghPanel.uploadCard(state)}
            <details class="card-inset p-4 space-y-3" ${App.ghPanel.isConnected() ? '' : 'open'}>
                <summary class="section-title cursor-pointer select-none">${App.ghPanel.isConnected() ? 'Otra forma: subirlos en GitHub' : 'Cargar una fecha desde GitHub'}</summary>
                <p class="text-xs text-gray-400">Los resultados salen solos de los archivos del servidor de Assetto Corsa: posiciones, DNF, pole y vuelta rápida.</p>
                <ol class="space-y-2 text-sm text-gray-300 list-decimal pl-5">
                    <li>Después de correr, buscá en el servidor los JSON de la fecha (<span class="font-mono text-xs">…_QUALIFY.json</span> y <span class="font-mono text-xs">…_RACE.json</span>).</li>
                    <li>En GitHub entrá a <span class="font-mono text-xs text-white">data/raw/${escapeHTML(season)}/</span>, tocá <strong class="text-white">Add file → Upload files</strong> y arrastrá la carpeta del circuito con los archivos adentro.</li>
                    <li>Tocá <strong class="text-white">Commit changes</strong>. En 1-2 minutos la tabla se actualiza para todos.</li>
                </ol>
                <div class="flex flex-wrap gap-2">
                    ${extLink(gh.tree(`data/raw/${season}`), 'Abrir carpeta de resultados', 'btn btn-primary btn-sm')}
                    ${extLink(gh.actions(), 'Ver publicaciones')}
                </div>
                <p class="text-[11px] text-gray-500">Circuito nuevo: agregá su nombre lindo en <span class="font-mono">trackNames</span> de <a class="underline" target="_blank" rel="noopener" href="${gh.edit('config/championship.json')}">config/championship.json</a>. Si no, se usa el nombre de la carpeta.</p>
            </details>
            </div>

            <div class="space-y-4">
                <div class="card-inset p-4 space-y-2">
                    <h3 class="section-title">Fechas pendientes</h3>
                    ${pending.length ? pending.map(p => `
                        <div class="flex items-center justify-between gap-2 text-xs bg-f1-bg/70 rounded-lg px-3 py-2">
                            <span class="text-white font-semibold">R${p.round} • ${escapeHTML(p.circuit)}</span>
                            <span class="text-amber-300 text-right">${escapeHTML(p.reason || '')}</span>
                        </div>`).join('') : '<p class="text-xs text-gray-500">No hay fechas pendientes.</p>'}
                </div>
                <div class="card-inset p-4 space-y-2">
                    <h3 class="section-title">Avisos del último cálculo</h3>
                    ${warnings.length ? warnings.map(w => `<div class="text-xs text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2">${escapeHTML(w)}</div>`).join('')
                        : '<p class="text-xs text-gray-500">Todo en orden.</p>'}
                </div>
            </div>
        </div>`;
    }

    // ------------------------------------------------------------------
    // Sección: Pilotos
    // ------------------------------------------------------------------
    function colorPicker(name, value) {
        const swatches = cfg.TEAM_COLOR_PRESETS.map(c => `
            <button type="button" data-action="color-preset" data-color="${c}" data-target="${name}" class="swatch" style="background:${c}" aria-label="Color ${c}"></button>`).join('');
        return `<div class="flex items-center gap-2 flex-wrap">
            <input type="color" name="${name}" value="${safeColor(value)}" class="color-input" aria-label="Color del equipo">
            <div class="flex gap-1.5 flex-wrap">${swatches}</div>
        </div>`;
    }

    App.ui.on('color-preset', el => {
        const form = el.closest('form');
        const input = form && form.querySelector(`input[name="${el.dataset.target}"]`);
        if (input) input.value = el.dataset.color;
    });

    function teamsDatalist(state) {
        const teams = [...new Set(state.drivers.map(d => d.team).filter(Boolean))].sort();
        return `<datalist id="teams-list">${teams.map(t => `<option value="${escapeHTML(t)}">`).join('')}</datalist>`;
    }

    /** Números que ya usan los pilotos activos, para elegir uno libre. */
    function numbersTaken(exceptId) {
        const used = App.store.state.drivers.filter(x => x.active !== false && x.id !== exceptId && x.number !== null && x.number !== undefined && x.number !== '')
            .sort((a, b) => Number(a.number) - Number(b.number)).map(x => `${escapeHTML(x.number)} (${escapeHTML(x.name)})`);
        return used.length ? `Números ocupados: ${used.join(', ')}` : 'Elegí el número del auto (1 a 3 cifras).';
    }

    App.ui.onInput('car-number', el => {
        const hint = el.closest('form') && el.closest('form').querySelector('.num-hint');
        if (!hint) return;
        const v = el.value.trim();
        const owner = v ? App.store.numberOwner(v, el.dataset.id || null) : null;
        if (owner) {
            hint.innerHTML = `⚠️ El ${escapeHTML(v)} está ocupado: lo usa <b>${escapeHTML(owner.name)}</b>. Elegí otro número.`;
            hint.className = 'num-hint col-span-12 text-[11px] text-red-400 font-semibold';
            el.setCustomValidity(`El número ${v} está ocupado (lo usa ${owner.name}). Elegí otro.`);
        } else {
            hint.innerHTML = v && /^\d{1,3}$/.test(v) ? `✓ El ${escapeHTML(v)} está libre.` : numbersTaken(el.dataset.id || null);
            hint.className = `num-hint col-span-12 text-[11px] ${v && /^\d{1,3}$/.test(v) ? 'text-emerald-400' : 'text-gray-500'}`;
            el.setCustomValidity('');
        }
    });

    function driverEditForm(d) {
        return `
        <form data-submit="driver-edit" data-id="${d.id}" class="space-y-2.5">
            <div class="grid grid-cols-12 gap-2">
                <input name="name" value="${escapeHTML(d.name)}" required placeholder="Nombre" class="input col-span-7">
                <input name="number" inputmode="numeric" pattern="[0-9]{1,3}" maxlength="3" value="${d.number ?? ''}" placeholder="Nº *" required title="Número del auto (1 a 3 cifras)" data-input="car-number" data-id="${d.id}" class="input col-span-5">
                <p class="num-hint col-span-12 text-[11px] text-gray-500">${numbersTaken(d.id)}</p>
                <input name="team" list="teams-list" value="${escapeHTML(d.team)}" placeholder="Escudería" class="input col-span-12">
            </div>
            ${colorPicker('color', d.color)}
            <div class="flex gap-2">
                <button type="button" data-action="driver-edit-cancel" class="btn btn-ghost btn-sm flex-1">Cancelar</button>
                <button type="submit" class="btn btn-primary btn-sm flex-1">Guardar</button>
            </div>
        </form>`;
    }

    function driverCard(d, state, idx, total) {
        if (editingDriverId === d.id) {
            return `<div class="driver-admin-card border-f1-gold/50">${driverEditForm(d)}</div>`;
        }
        const adjTotal = App.scoring.adjustmentTotal(d);
        const hasRaces = App.store.driverHasRaces(d.id);
        const adjList = d.adjustments.length ? `
            <details class="text-xs">
                <summary class="cursor-pointer text-gray-400 hover:text-white select-none">${plural(d.adjustments.length, 'ajuste')} (total ${signed(adjTotal)} pts)</summary>
                <div class="mt-2 space-y-1">
                    ${d.adjustments.map(a => `
                    <div class="flex items-center justify-between gap-2 bg-f1-bg/70 rounded-lg px-2.5 py-1.5">
                        <span class="truncate text-gray-300">${escapeHTML(a.note)}</span>
                        <div class="flex items-center gap-2 shrink-0">
                            <span class="font-mono font-bold ${a.points > 0 ? 'text-cyan-300' : 'text-red-300'}">${signed(a.points)}</span>
                            <button type="button" data-action="adj-remove" data-id="${d.id}" data-adj="${a.id}" class="text-gray-500 hover:text-red-400" aria-label="Quitar ajuste">✕</button>
                        </div>
                    </div>`).join('')}
                </div>
            </details>` : '';

        return `
        <div class="driver-admin-card ${d.active ? '' : 'opacity-60'}">
            <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                    ${C.teamStripe(d.color, 'w-1 h-8')}
                    ${C.carNumber(d, 'sm')}
                    <div class="min-w-0">
                        <div class="font-semibold text-white text-sm truncate">${escapeHTML(d.name)} ${d.active ? '' : '<span class="chip chip-gray">Retirado</span>'}</div>
                        <div class="text-[11px] text-gray-400 truncate">${escapeHTML(d.team || 'Privado')}${App.store.isPipeline && !(d.guids || []).length ? ' • <span class="text-amber-400">sin Steam GUID</span>' : ''}</div>
                    </div>
                </div>
                <div class="flex items-center gap-0.5 shrink-0">
                    <button type="button" data-action="driver-move" data-id="${d.id}" data-delta="-1" ${idx === 0 ? 'disabled' : ''} class="icon-btn icon-btn-sm" aria-label="Subir en la parrilla">${App.ui.icon('up')}</button>
                    <button type="button" data-action="driver-move" data-id="${d.id}" data-delta="1" ${idx === total - 1 ? 'disabled' : ''} class="icon-btn icon-btn-sm" aria-label="Bajar en la parrilla">${App.ui.icon('down')}</button>
                    <button type="button" data-action="driver-edit-open" data-id="${d.id}" class="icon-btn icon-btn-sm" aria-label="Editar">${App.ui.icon('edit')}</button>
                    ${d.active
                        ? `<button type="button" data-action="driver-retire" data-id="${d.id}" class="icon-btn icon-btn-sm" title="Retirar (conserva historial)" aria-label="Retirar">${App.ui.icon('archive')}</button>`
                        : `<button type="button" data-action="driver-reactivate" data-id="${d.id}" class="icon-btn icon-btn-sm" title="Reactivar" aria-label="Reactivar">${App.ui.icon('plus')}</button>`}
                    ${hasRaces ? '' : `<button type="button" data-action="driver-delete" data-id="${d.id}" class="icon-btn icon-btn-sm icon-btn-danger" title="Eliminar" aria-label="Eliminar">${App.ui.icon('trash')}</button>`}
                </div>
            </div>

            <div class="flex items-center justify-between gap-2 pt-2 border-t border-f1-border/60">
                <span class="text-[11px] font-semibold text-amber-400">Super Licencia</span>
                <div class="flex items-center gap-1.5">
                    <button type="button" data-action="license" data-id="${d.id}" data-delta="-1" ${d.licensePoints <= 0 ? 'disabled' : ''} class="mini-btn mini-red">−1</button>
                    ${C.licenseBadge(d.licensePoints)}
                    <button type="button" data-action="license" data-id="${d.id}" data-delta="1" ${d.licensePoints >= cfg.LICENSE_MAX ? 'disabled' : ''} class="mini-btn mini-green">+1</button>
                </div>
            </div>

            <div class="flex items-center justify-between gap-2 pt-2 border-t border-f1-border/60">
                <span class="text-[11px] font-semibold text-sky-300">Foto del auto</span>
                <div class="flex items-center gap-1.5">
                    ${App.views.garage.carImageOf(d) ? `<img src="${escapeHTML(App.views.garage.carImageOf(d))}" alt="" class="h-8 w-14 object-contain rounded bg-black/50">` : '<span class="text-[11px] text-gray-500">Sin foto</span>'}
                    <label class="mini-btn mini-green cursor-pointer">${d.carImage ? 'Cambiar' : 'Subir'}<input type="file" accept="image/*" data-change="car-file" data-id="${d.id}" class="hidden"></label>
                    ${d.carImage ? `<button type="button" data-action="car-remove" data-id="${d.id}" class="mini-btn mini-red">Quitar</button>` : ''}
                </div>
            </div>

            <form data-submit="adj-add" data-id="${d.id}" class="pt-2 border-t border-f1-border/60 space-y-2">
                <div class="flex items-center justify-between gap-2">
                    <span class="text-[11px] font-semibold text-cyan-300">Puntos extra / sanción ${adjTotal ? `<span class="font-mono text-gray-400">(${signed(adjTotal)})</span>` : ''}</span>
                    <div class="flex gap-1">
                        ${[-5, -1, 1, 5].map(n => `<button type="button" data-action="adj-quick" data-id="${d.id}" data-points="${n}" class="mini-btn ${n < 0 ? 'mini-red' : 'mini-green'}">${signed(n)}</button>`).join('')}
                    </div>
                </div>
                <div class="grid grid-cols-12 gap-1.5">
                    <input name="points" type="number" placeholder="± pts" class="input input-sm col-span-3">
                    <input name="note" placeholder="Motivo (ej: choque en T1)" class="input input-sm col-span-6">
                    <button type="submit" class="btn btn-cyan btn-sm col-span-3">Aplicar</button>
                </div>
                ${adjList}
            </form>
        </div>`;
    }

    function driversSection(state) {
        const ordered = [...state.drivers.filter(d => d.active), ...state.drivers.filter(d => !d.active)];
        return `
        ${teamsDatalist(state)}
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form data-submit="driver-add" class="lg:col-span-5 card-inset p-4 space-y-3 self-start">
                <h3 class="font-racing text-base font-bold uppercase text-white flex items-center gap-2"><span class="w-1.5 h-5 bg-emerald-500 rounded-full"></span>Nuevo piloto</h3>
                <div class="grid grid-cols-12 gap-2">
                    <input name="name" required placeholder="Nombre / Nick *" class="input col-span-8">
                    <input name="number" inputmode="numeric" pattern="[0-9]{1,3}" maxlength="3" placeholder="Nº *" required title="Número del auto (1 a 3 cifras)" data-input="car-number" class="input col-span-4">
                    <p class="num-hint col-span-12 text-[11px] text-gray-500">${numbersTaken(null)}</p>
                    <input name="team" list="teams-list" placeholder="Escudería" class="input col-span-12">
                    ${App.store.isPipeline ? '<input name="guid" inputmode="numeric" placeholder="Steam GUID (7656119…)" class="input input-sm col-span-12 font-mono">' : ''}
                </div>
                ${colorPicker('color', '#e10600')}
                <div class="grid grid-cols-12 gap-2">
                    <input name="initialPoints" type="number" placeholder="Pts iniciales" class="input input-sm col-span-5">
                    <input name="note" placeholder="Motivo (ej: Bienvenida)" class="input input-sm col-span-7">
                </div>
                <button type="submit" class="btn btn-green w-full">${App.ui.icon('plus')} Agregar a la parrilla</button>
                <p class="text-[11px] text-gray-500 leading-relaxed">${App.store.isPipeline
                    ? 'El Steam GUID es lo que une al piloto con los resultados del servidor. Los cambios de esta sección se guardan en <span class="font-mono">config/drivers.json</span> (Datos → Guardar en GitHub).'
                    : 'El orden de la lista es el orden en que aparecen en el formulario de carrera.'} "Retirar" saca al piloto de la parrilla pero conserva sus resultados.</p>
            </form>
            <div class="lg:col-span-7 space-y-2">
                ${ordered.length ? ordered.map(d => driverCard(d, state, state.drivers.indexOf(d), state.drivers.length)).join('')
                    : C.emptyState('Parrilla vacía', 'Agregá el primer piloto con el formulario.', 'user')}
            </div>
        </div>`;
    }

    App.ui.onSubmit('driver-add', form => {
        const data = Object.fromEntries(new FormData(form));
        const ok = App.ui.report(App.store.addDriver(data), `${data.name.trim()} se sumó a la parrilla.`);
        if (ok) setTimeout(() => {
            const input = document.querySelector('form[data-submit="driver-add"] input[name="name"]');
            if (input) input.focus();
        }, 50);
    });

    App.ui.on('driver-edit-open', el => { editingDriverId = el.dataset.id; render(App.store.state); });
    App.ui.on('driver-edit-cancel', () => { editingDriverId = null; render(App.store.state); });
    App.ui.onSubmit('driver-edit', form => {
        const data = Object.fromEntries(new FormData(form));
        const prev = editingDriverId;
        editingDriverId = null;
        // Si hay un error (ej: número ocupado) el formulario queda abierto para corregir
        if (!App.ui.report(App.store.updateDriver(form.dataset.id, data), 'Piloto actualizado.')) editingDriverId = prev;
    });

    App.ui.on('driver-move', el => App.store.moveDriver(el.dataset.id, Number(el.dataset.delta)));
    App.ui.on('driver-retire', async el => {
        const d = App.store.state.drivers.find(x => x.id === el.dataset.id);
        const ok = await App.ui.confirm({
            title: 'Retirar piloto',
            message: `${d.name} deja de aparecer en la parrilla y en el formulario de carrera. Sus resultados y puntos se conservan. Podés reactivarlo cuando quieras.`,
            confirmText: 'Retirar', danger: false
        });
        if (ok) App.ui.report(App.store.setDriverActive(d.id, false), `${d.name} retirado.`, 'info');
    });
    App.ui.on('driver-reactivate', el => App.ui.report(App.store.setDriverActive(el.dataset.id, true), 'Piloto reactivado.'));
    App.ui.on('driver-delete', async el => {
        const d = App.store.state.drivers.find(x => x.id === el.dataset.id);
        const ok = await App.ui.confirm({ title: 'Eliminar piloto', message: `¿Eliminar a "${d.name}"? No corrió ninguna carrera, así que no se pierde historial.`, confirmText: 'Eliminar' });
        if (ok) App.ui.report(App.store.deleteDriver(d.id), 'Piloto eliminado.', 'info');
    });

    App.ui.on('license', el => {
        const delta = Number(el.dataset.delta);
        const res = App.store.changeLicense(el.dataset.id, delta);
        if (!App.ui.report(res)) return;
        const d = App.store.state.drivers.find(x => x.id === el.dataset.id);
        App.ui.toast(d.licensePoints === 0 ? `¡${d.name} se quedó sin Super Licencia (0/${cfg.LICENSE_MAX})!` : `Licencia de ${d.name}: ${d.licensePoints}/${cfg.LICENSE_MAX}`, delta < 0 ? 'error' : 'success');
    });

    App.ui.on('adj-quick', el => {
        const form = el.closest('form');
        const note = form ? form.note.value : '';
        const pts = Number(el.dataset.points);
        const d = App.store.state.drivers.find(x => x.id === el.dataset.id);
        App.ui.report(App.store.addAdjustment(el.dataset.id, pts, note), `${signed(pts)} pts a ${d.name}.`, pts < 0 ? 'info' : 'success');
    });

    App.ui.onSubmit('adj-add', form => {
        const pts = Number(form.points.value);
        const d = App.store.state.drivers.find(x => x.id === form.dataset.id);
        App.ui.report(App.store.addAdjustment(form.dataset.id, pts, form.note.value), `${signed(pts)} pts a ${d.name}.`);
    });

    App.ui.on('adj-remove', el => App.ui.report(App.store.removeAdjustment(el.dataset.id, el.dataset.adj), 'Ajuste eliminado.', 'info'));

    // ------------------------------------------------------------------
    // Sección: Torneo
    // ------------------------------------------------------------------
    function pinForm() {
        return `
            <form data-submit="pin-change" class="card-inset p-4 space-y-3">
                <h3 class="section-title">Cambiar PIN</h3>
                <p class="text-xs text-gray-400">Se guarda cifrado en este navegador. Si publicás el sitio, cambiá también el PIN por defecto en <code class="text-gray-300">js/core/config.js</code>.</p>
                <div class="grid grid-cols-3 gap-2">
                    <input name="current" type="password" inputmode="numeric" placeholder="Actual" required class="input input-sm">
                    <input name="next" type="password" inputmode="numeric" placeholder="Nuevo" required minlength="4" class="input input-sm">
                    <input name="confirm" type="password" inputmode="numeric" placeholder="Repetir" required class="input input-sm">
                </div>
                <button type="submit" class="btn btn-ghost btn-sm">Cambiar PIN</button>
            </form>`;
    }

    function pipelineTournamentInfo(state) {
        return `
            <div class="card-inset p-4 space-y-3 lg:col-span-2">
                <h3 class="section-title">Reglamento del campeonato</h3>
                <dl class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div class="bg-f1-bg/70 rounded-lg px-3 py-2"><dt class="text-gray-500">Nombre</dt><dd class="text-white font-semibold">${escapeHTML(state.title)}</dd></div>
                    <div class="bg-f1-bg/70 rounded-lg px-3 py-2"><dt class="text-gray-500">Puntos</dt><dd class="text-white font-mono">${state.pointsSystem.join('-')}</dd></div>
                    <div class="bg-f1-bg/70 rounded-lg px-3 py-2"><dt class="text-gray-500">Fechas totales</dt><dd class="text-white">${state.totalRounds || 'Sin definir'}</dd></div>
                </dl>
                <p class="text-xs text-gray-400">Nombre, puntos, bonus de pole/VR, % de vueltas para DNF y nombres de circuitos se cambian en <span class="font-mono">config/championship.json</span>.</p>
                ${extLink(gh.edit('config/championship.json'), 'Editar en GitHub')}
            </div>`;
    }

    function tournamentSection(state) {
        if (App.store.isPipeline) {
            const rules = App.ghPanel.isConnected() ? App.ghPanel.championshipForm(state) : pipelineTournamentInfo(state);
            return `<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">${rules}${pinForm()}${rulesTextForm(state)}</div>`;
        }
        const s = settings();
        const presets = cfg.POINTS_PRESETS.map(p => `<button type="button" data-action="points-preset" data-id="${p.id}" class="chip-lg chip-gray hover:text-white">${p.label}</button>`).join('');
        return `
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <form data-submit="title-save" class="card-inset p-4 space-y-3">
                <h3 class="section-title">Nombre del campeonato</h3>
                <input name="title" value="${escapeHTML(state.title)}" required class="input">
                <button type="submit" class="btn btn-primary btn-sm">Guardar nombre</button>
            </form>

            <form data-submit="points-save" class="card-inset p-4 space-y-3">
                <h3 class="section-title">Sistema de puntos</h3>
                <p class="text-xs text-gray-400">Puntos del 1º en adelante, separados por coma. Cambiarlo recalcula toda la temporada.</p>
                <input name="points" value="${state.pointsSystem.join(', ')}" class="input font-mono text-sm">
                <div class="flex flex-wrap gap-1.5">${presets}</div>
                <button type="submit" class="btn btn-gold btn-sm">Guardar sistema</button>
            </form>

            <div class="card-inset p-4 space-y-3">
                <h3 class="section-title">Puntos extra por defecto</h3>
                <p class="text-xs text-gray-400">Valor inicial de los casilleros al cargar una carrera nueva.</p>
                <label class="toggle-line"><input type="checkbox" data-change="setting-toggle" name="flBonusDefault" ${s.flBonusDefault ? 'checked' : ''}> <span>+1 por vuelta rápida (Top ${cfg.FASTEST_LAP_TOP_N})</span></label>
                <label class="toggle-line"><input type="checkbox" data-change="setting-toggle" name="poleBonusDefault" ${s.poleBonusDefault ? 'checked' : ''}> <span>+1 por pole position</span></label>
            </div>

            ${pinForm()}
            ${rulesTextForm(state)}
        </div>`;
    }

    /** Reglamento escrito (pestaña Reglamento). En modo automático se guarda en config/rules.md. */
    function rulesTextForm(state) {
        const pipeline = App.store.isPipeline;
        const can = !pipeline || App.ghPanel.isConnected();
        return `
        <form data-submit="rules-text-save" class="card-inset p-4 space-y-3 lg:col-span-2">
            <h3 class="section-title">Reglamento escrito</h3>
            <p class="text-xs text-gray-400">Lo que se ve en la pestaña Reglamento (los puntos y desempates se arman solos).
            Formato: <code>## Título</code> para secciones, <code>- </code> para listas y <code>**texto**</code> para negrita.</p>
            <textarea name="text" rows="14" class="input font-mono text-xs leading-relaxed" ${can ? '' : 'readonly'}>${escapeHTML((state.rules && state.rules.text) || '')}</textarea>
            ${can ? `<button type="submit" class="btn btn-primary btn-sm">${pipeline ? 'Guardar en GitHub' : 'Guardar reglamento'}</button>`
                  : '<p class="text-xs text-amber-300">Conectá GitHub en Admin → Datos para poder editarlo.</p>'}
        </form>`;
    }

    App.ui.onSubmit('rules-text-save', async form => {
        const text = form.text.value.replace(/\r\n/g, '\n').trimEnd() + '\n';
        if (!App.store.isPipeline) return App.ui.report(App.store.setRulesText(text), 'Reglamento guardado.');
        await App.ghPanel.commitWith('Guardando el reglamento', async () => [{ path: 'config/rules.md', text }],
            'Panel: actualizar reglamento escrito', 'el reglamento');
    });

    App.ui.onSubmit('title-save', form => App.ui.report(App.store.setTitle(form.title.value), 'Nombre actualizado.'));
    App.ui.onSubmit('points-save', form => App.ui.report(App.store.setPointsSystem(form.points.value.split(',')), 'Sistema de puntos actualizado y tabla recalculada.'));
    App.ui.on('points-preset', el => {
        const preset = cfg.POINTS_PRESETS.find(p => p.id === el.dataset.id);
        const input = el.closest('form').points;
        if (preset && input) input.value = preset.points.join(', ');
    });
    App.ui.onChange('setting-toggle', el => {
        saveSettings({ [el.name]: el.checked });
        App.ui.toast('Preferencia guardada.', 'success');
    });
    App.ui.onSubmit('pin-change', form => {
        const s = settings();
        if (App.sha256(form.current.value) !== s.pinHash) return App.ui.toast('El PIN actual no es correcto.', 'error');
        if (form.next.value.length < 4) return App.ui.toast('El PIN nuevo necesita al menos 4 caracteres.', 'error');
        if (form.next.value !== form.confirm.value) return App.ui.toast('Los PIN nuevos no coinciden.', 'error');
        const hash = App.sha256(form.next.value);
        if (!saveSettings({ pinHash: hash })) return App.ui.toast('No se pudo guardar el PIN.', 'error');
        try { sessionStorage.setItem(cfg.SESSION_KEY, hash); } catch (e) { /* ignorar */ }
        form.reset();
        App.ui.toast('PIN actualizado.', 'success');
        console.info('Hash del nuevo PIN (para DEFAULT_PIN_HASH en config.js):', hash);
    });

    // ------------------------------------------------------------------
    // Sección: Datos y temporadas
    // ------------------------------------------------------------------
    function pipelineDataSection(state) {
        const store = App.store;
        const dirty = store.isPipeline ? store.hasUnsavedDrivers : store.mode === 'official-draft';
        const connected = App.ghPanel.isConnected();
        return `
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            ${App.ghPanel.connectionCard()}
            ${App.ghPanel.historyCard()}
            ${App.views.register ? `<div class="lg:col-span-2">${App.views.register.adminCard(state)}</div>` : ''}
            <div class="card-inset p-4 space-y-3 lg:col-span-2 ${dirty ? 'border-amber-500/50' : ''}">
                <h3 class="section-title">Guardar cambios de pilotos</h3>
                <p class="text-xs text-gray-300 leading-relaxed">
                    Los resultados vienen de Assetto Corsa (actualizado ${formatDateTime(store.officialMeta && store.officialMeta.generatedAt)}).
                    Sanciones, licencias, números y escuderías se guardan en <span class="font-mono">config/drivers.json</span>.
                    ${dirty ? '<strong class="text-amber-300">Tenés cambios sin guardar.</strong>' : 'No hay cambios pendientes.'}
                </p>
                <div class="flex flex-wrap gap-2">
                    <button type="button" data-action="gh-save-drivers" class="btn ${dirty ? 'btn-gold' : 'btn-ghost'} btn-sm" ${App.ghPanel.busy ? 'disabled' : ''}>Guardar en GitHub</button>
                    ${dirty ? '<button type="button" data-action="data-discard-draft" class="btn btn-ghost btn-sm">Descartar cambios</button>' : ''}
                </div>
            </div>

            <div class="card-inset p-4 space-y-3">
                <h3 class="section-title">Backup</h3>
                <p class="text-xs text-gray-400">Copia completa de lo que ves (temporada + Salón de la Fama) en JSON.</p>
                <button type="button" data-action="data-export-json" class="btn btn-ghost btn-sm">${App.ui.icon('download')} Exportar JSON</button>
            </div>

            <div class="card-inset p-4 space-y-3 border-f1-gold/40">
                <h3 class="section-title text-f1-gold">Cerrar temporada</h3>
                ${connected ? `
                <p class="text-xs text-gray-400">Pasa "${escapeHTML(state.title)}" al Salón de la Fama y arranca la siguiente, todo con un botón.</p>
                <button type="button" data-action="gh-season-new" class="btn btn-gold btn-sm">${App.ui.icon('star')} Cerrar temporada</button>
                ` : `
                <ol class="text-xs text-gray-300 space-y-1.5 list-decimal pl-4">
                    <li>En <span class="font-mono">config/championship.json</span> agregá la temporada actual a <span class="font-mono">archivedSeasons</span> (ej: <span class="font-mono">{ "season": "${escapeHTML(state.season || 's1')}", "title": "…" }</span>).</li>
                    <li>Cambiá <span class="font-mono">season</span> a la siguiente (ej: <span class="font-mono">s2</span>) y el <span class="font-mono">title</span>.</li>
                    <li>Las carreras nuevas van en <span class="font-mono">data/raw/s2/</span>. La anterior queda en el Salón de la Fama.</li>
                </ol>
                <p class="text-[11px] text-sky-300">Más fácil: conectá GitHub arriba y se hace con un botón.</p>
                ${extLink(gh.edit('config/championship.json'), 'Editar en GitHub')}`}
            </div>
        </div>`;
    }

    function dataSection(state) {
        if (App.store.isPipeline) return pipelineDataSection(state);
        const store = App.store;
        const modeText = {
            local: 'Los datos se guardan en este navegador. Para que los vean todos, descargá <strong>tournament.js</strong> y subilo junto al index.html.',
            official: `Mostrando datos oficiales de <code>data/tournament.js</code> (actualizado ${formatDateTime(store.officialMeta && store.officialMeta.generatedAt)}). Cualquier cambio se guarda como borrador hasta que publiques.`,
            'official-draft': `Estás editando un borrador local sobre los datos oficiales. Guardado ${formatDateTime(store.draftMeta && store.draftMeta.savedAt)}.`
        }[store.mode];

        return `
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div class="card-inset p-4 space-y-3 lg:col-span-2">
                <h3 class="section-title">Publicar para todos</h3>
                <p class="text-xs text-gray-300 leading-relaxed">${modeText}</p>
                <div class="flex flex-wrap gap-2">
                    <button type="button" data-action="data-export-js" class="btn btn-primary btn-sm">${App.ui.icon('download')} Descargar tournament.js</button>
                    ${store.mode === 'official-draft' ? `<button type="button" data-action="data-discard-draft" class="btn btn-ghost btn-sm">Descartar borrador</button>` : ''}
                </div>
            </div>

            <div class="card-inset p-4 space-y-3">
                <h3 class="section-title">Backup</h3>
                <p class="text-xs text-gray-400">Guardá una copia completa (temporada actual + Salón de la Fama).</p>
                <div class="flex flex-wrap gap-2">
                    <button type="button" data-action="data-export-json" class="btn btn-ghost btn-sm">${App.ui.icon('download')} Exportar JSON</button>
                    <label class="btn btn-ghost btn-sm cursor-pointer">${App.ui.icon('upload')} Importar JSON
                        <input type="file" accept=".json,application/json" data-change="data-import" class="hidden">
                    </label>
                </div>
            </div>

            <div class="card-inset p-4 space-y-3 border-f1-gold/40">
                <h3 class="section-title text-f1-gold">Cerrar temporada</h3>
                <p class="text-xs text-gray-400">Archiva "${escapeHTML(state.title)}" (${plural(state.races.length, 'carrera')}) en el Salón de la Fama y arranca una nueva.</p>
                <button type="button" data-action="season-new" class="btn btn-gold btn-sm" ${state.races.length ? '' : 'disabled'}>${App.ui.icon('star')} Nueva temporada</button>
                ${state.races.length ? '' : '<p class="text-[11px] text-gray-500">Necesitás al menos una carrera cargada.</p>'}
            </div>

            <div class="card-inset p-4 space-y-3 border-red-900/60 lg:col-span-2">
                <h3 class="section-title text-red-400">Zona de riesgo</h3>
                <p class="text-xs text-gray-400">Borra todo y vuelve a los datos de demostración. Hacé un backup antes.</p>
                <button type="button" data-action="data-reset" class="btn btn-danger btn-sm">Reiniciar a datos demo</button>
            </div>
        </div>`;
    }

    App.ui.on('data-export-json', () => {
        downloadText(`campeonato_backup_${todayISO()}.json`, App.store.exportJSON());
        App.ui.toast('Backup descargado.', 'success');
    });

    App.ui.on('data-export-js', () => {
        downloadText('tournament.js', App.store.exportTournamentJS(), 'text/javascript');
        App.ui.toast('tournament.js descargado. Subilo a la carpeta data/ del sitio.', 'success');
    });

    App.ui.onChange('data-import', async el => {
        const file = el.files && el.files[0];
        el.value = '';
        if (!file) return;
        let parsed;
        try { parsed = JSON.parse(await file.text()); } catch (e) { return App.ui.toast('El archivo no es un JSON válido.', 'error'); }
        const ok = await App.ui.confirm({ title: 'Importar datos', message: `Se reemplaza todo el campeonato actual por el contenido de "${file.name}". ¿Continuar?`, confirmText: 'Importar' });
        if (ok) App.ui.report(App.store.importState(parsed), 'Datos importados correctamente.');
    });

    App.ui.on('data-discard-draft', async () => {
        const ok = await App.ui.confirm({ title: 'Descartar borrador', message: 'Se pierden los cambios locales que no publicaste y se vuelve a los datos oficiales.', confirmText: 'Descartar' });
        if (ok) { App.store.discardDraft(); App.ui.toast('Borrador descartado.', 'info'); }
    });

    App.ui.on('data-restore-draft', () => App.ui.report(App.store.restoreStaleDraft(), 'Borrador restaurado.'));

    App.ui.on('data-reset', async () => {
        const ok = await App.ui.confirm({ title: 'Reiniciar campeonato', message: 'Se borran pilotos, carreras y temporadas archivadas, y vuelven los datos de demostración. ¿Seguro?', confirmText: 'Borrar todo' });
        if (ok) App.ui.report(App.store.resetDemo(), 'Campeonato reiniciado con datos demo.', 'info');
    });

    // Nueva temporada
    App.ui.on('season-new', () => {
        const state = App.store.state;
        const match = state.title.match(/(\d+)\s*$/);
        const suggested = match
            ? state.title.replace(/(\d+)\s*$/, String(Number(match[1]) + 1))
            : `${state.title} - Temporada ${state.pastSeasons.length + 2}`;
        const leader = App.app.derived().standings[0];
        App.ui.openModal({
            id: 'new-season',
            title: 'Nueva temporada',
            accent: 'bg-f1-gold',
            body: `
            <form data-submit="season-start" class="space-y-4">
                <div class="banner banner-gold text-xs">
                    Se archiva <strong>${escapeHTML(state.title)}</strong>${leader ? ` con <strong>${escapeHTML(leader.name)}</strong> como campeón (${leader.points} pts)` : ''}.
                </div>
                <div>
                    <label class="field-label" for="ns-title">Nombre de la nueva temporada *</label>
                    <input id="ns-title" name="title" required value="${escapeHTML(suggested)}" class="input">
                </div>
                <div class="card-inset p-3 space-y-2">
                    <label class="toggle-line"><input type="checkbox" name="keepDrivers" checked> <span>Mantener pilotos activos y escuderías (arrancan en 0)</span></label>
                    <label class="toggle-line"><input type="checkbox" name="resetLicense" checked> <span>Restaurar Super Licencia a ${cfg.LICENSE_MAX}/${cfg.LICENSE_MAX}</span></label>
                </div>
                <div class="flex gap-3">
                    <button type="button" data-action="modal-close" data-id="new-season" class="btn btn-ghost flex-1">Cancelar</button>
                    <button type="submit" class="btn btn-gold flex-1">Archivar y empezar</button>
                </div>
            </form>`
        });
    });

    App.ui.onSubmit('season-start', form => {
        const title = form.title.value;
        const res = App.store.startNewSeason({ title, keepDrivers: form.keepDrivers.checked, resetLicense: form.resetLicense.checked });
        if (!App.ui.report(res, `¡Temporada archivada! Arrancó "${title.trim()}".`)) return;
        App.ui.closeModal('new-season');
        section = 'race';
        App.app.render();
        App.app.goToTab('seasons');
        const archived = App.store.state.pastSeasons[0];
        if (archived) App.views.seasonImage.open(App.views.seasonImage.archivedSeason(archived));
    });

    App.admin = {
        get isAdmin() { return isAdmin; },
        get isSteward() { return isSteward; },
        get who() { return isAdmin ? adminName : (isSteward ? 'Comisario' : ''); },
        openPinModal: () => openPinModal(),
        settings, restoreSession, render, showSection, openDriversConfigModal
    };
})(window.App = window.App || {});
