/**
 * Panel de comisario: incidentes de cada carrera (según el servidor de Assetto Corsa)
 * y sanciones.
 *  - El comisario entra con su propio PIN, ve los incidentes y PROPONE sanciones:
 *    la propuesta viaja como un link (WhatsApp) que el admin abre y confirma.
 *  - El admin ve el mismo panel dentro de Admin y aplica las sanciones directo.
 */
(function (App) {
    'use strict';

    const { escapeHTML, safeColor } = App.utils;
    const REVIEW = 40;      // km/h: desde acá el incidente queda "para revisar"
    const LIGHT = 20;       // km/h: por debajo es un roce leve

    let raceId = null;
    let pending = null;     // propuesta recibida por link, esperando al admin

    const state = () => App.store.state;
    const driverName = id => { const d = state().drivers.find(x => x.id === id); return d ? d.name : 'Piloto'; };
    const circuit = race => String(App.scoring.raceLabel(race) || '').replace(/^GP de /i, '');

    function list(names) {
        if (names.length <= 1) return names.join('');
        return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
    }

    function describe(inc) {
        const names = inc.drivers.map(driverName);
        if (inc.kind === 'wall') return { title: `${names[0]} contra el muro`, sub: 'Golpe solo, sin otro auto.' };
        if (inc.kind === 'walls') return { title: `${list(names)} contra el muro`, sub: 'Uno detrás del otro, en el mismo lugar.' };
        if (inc.kind === 'multi') {
            return { title: list(names), sub: `${inc.contacts} contactos en el mismo lugar.`, tag: 'Múltiple' };
        }
        return { title: `${names[0]} ↔ ${names[1]}`, sub: '' };
    }

    function races() {
        return (state().races || []).filter(r => Array.isArray(r.incidents)).slice().sort(App.scoring.raceOrder).reverse();
    }

    const clock = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

    /** Dónde buscarlo en la repetición: vuelta estimada y minutos de carrera. */
    function whenHTML(inc) {
        if (!inc.lap) return '';
        if (inc.exact) return `<div class="stw-when">🕒 Vuelta ${inc.lap}${inc.from != null ? ` · minuto ${clock(inc.from)}` : ''} <span class="stw-exact">exacto</span></div>`;
        const mins = inc.from != null && inc.to != null ? ` · minuto ${clock(inc.from)} a ${clock(inc.to)}` : '';
        if (inc.sure || inc.lap === inc.lapTo) {
            return `<div class="stw-when">🕒 Vuelta ${inc.lap}${mins}</div>`;
        }
        return `<div class="stw-when stw-when-vague" title="Ningún involucrado perdió tiempo claro: se acota por los incidentes de antes y de después">🕒 Entre la vuelta ${inc.lap} y la ${inc.lapTo}${mins}</div>`;
    }

    let mapSel = null, mapRace = null;   // choque marcado en el mapa del panel
    const hasMap = race => !!(App.views.crashMap && App.views.crashMap.available(state(), race));

    function incidentHTML(race, inc, idx, total) {
        const { title, sub, tag } = describe(inc);
        const sev = inc.speed >= REVIEW ? 'stw-red' : inc.speed >= LIGHT ? 'stw-amber' : 'stw-gray';
        return `
        <div class="stw-inc ${sev} ${hasMap(race) && mapSel === idx ? 'is-picked' : ''}" data-stw-idx="${idx}">
            <div class="stw-speed">${inc.speed}<small>km/h</small></div>
            <div class="min-w-0 flex-1">
                <div class="font-bold text-white">${escapeHTML(title)}${tag ? ` <span class="stw-tag">${tag}</span>` : ''}</div>
                ${sub ? `<div class="text-xs text-gray-400 mt-0.5">${escapeHTML(sub)}</div>` : ''}
                ${whenHTML(inc)}
                <div class="text-[11px] text-gray-500 mt-0.5">Incidente ${inc.order} de ${total}</div>
                ${hasMap(race) && Number.isFinite(inc.x) ? `<button type="button" data-action="stw-pick" data-idx="${idx}" class="stw-maplink">📍 ${mapSel === idx ? 'Marcado en el mapa' : 'Ver en el mapa'}</button>` : ''}
            </div>
            ${inc.speed >= LIGHT ? `<button type="button" data-action="stw-sanction" data-race="${race.id}" data-idx="${idx}" class="btn btn-ghost btn-sm shrink-0">Sanción…</button>` : ''}
        </div>`;
    }

    function render(st, { admin }) {
        const all = races();
        if (!all.length) {
            return `<p class="text-sm text-gray-400">Todavía no hay incidentes: aparecen cuando se suben carreras desde el servidor de Assetto Corsa.</p>`;
        }
        const race = all.find(r => r.id === raceId) || all[0];
        raceId = race.id;
        const incs = race.incidents.map((inc, idx) => ({ inc, idx }));
        const total = race.incidents.length;
        const car = race.incidents.reduce((n, x) => n + x.contacts - (x.walls || 0), 0);
        const wall = race.incidents.reduce((n, x) => n + (x.walls || 0), 0);
        const review = incs.filter(x => x.inc.speed >= REVIEW).sort((a, b) => b.inc.speed - a.inc.speed);
        const others = incs.filter(x => x.inc.speed < REVIEW && x.inc.speed >= LIGHT);
        const light = incs.filter(x => x.inc.speed < LIGHT);

        const options = all.map(r => `<option value="${r.id}" ${r.id === race.id ? 'selected' : ''}>R${r.round} · ${escapeHTML(App.scoring.raceLabel(r))}</option>`).join('');
        const rows = Object.entries(race.contacts || {})
            .map(([id, c]) => ({ id, car: c.car || 0, wall: c.wall || 0, total: (c.car || 0) + (c.wall || 0), ip: race.incidentPoints ? (race.incidentPoints[id] || 0) : null }))
            .sort((a, b) => b.total - a.total);
        const max = rows.length ? rows[0].total : 0;
        const min = rows.length ? rows[rows.length - 1].total : 0;
        const d = id => state().drivers.find(x => x.id === id) || {};
        const limit = (state().rules && state().rules.incidentLimit) || 12;
        const overLimit = rows.filter(r => r.ip !== null && r.ip >= limit);

        if (mapRace !== race.id) { mapRace = race.id; mapSel = hasMap(race) ? App.views.crashMap.strongestIdx(race) : null; }
        return `
        <div class="stw-layout ${hasMap(race) ? 'has-map' : ''}">
        <div class="stw-top space-y-4">
            <p class="text-sm text-gray-400">${admin
                ? 'Incidentes según el servidor. Las sanciones que cargues acá quedan para publicar en <strong class="text-white">Pilotos</strong>.'
                : 'Revisá los incidentes y proponé sanciones: se mandan por WhatsApp al admin, que las confirma.'}</p>
            <label class="block">
                <span class="field-label">Carrera</span>
                <select data-change="stw-race" class="input">${options}</select>
            </label>
            <div class="grid grid-cols-3 gap-2">
                <div class="stw-kpi"><b>${car}</b><span>toques entre autos</span></div>
                <div class="stw-kpi"><b>${wall}</b><span>contra el muro</span></div>
                <div class="stw-kpi"><b class="${review.length ? 'text-red-400' : 'text-emerald-400'}">${review.length}</b><span>para revisar</span></div>
            </div>
            ${hasMap(race) ? '' : '<p class="text-[11px] text-gray-500">Este circuito todavía no tiene mapa: se agrega con su map.png y map.ini de Assetto Corsa.</p>'}
        </div>
        ${hasMap(race) ? `<aside class="stw-map" id="stw-map">${mapHTML(race)}</aside>` : ''}
        <div class="stw-list space-y-4">
            ${review.length ? `
            <div>
                <h4 class="section-label">Para revisar (${REVIEW} km/h o más)</h4>
                <div class="space-y-1.5">${review.map(x => incidentHTML(race, x.inc, x.idx, total)).join('')}</div>
            </div>` : '<p class="text-sm text-emerald-400">Sin incidentes fuertes en esta carrera.</p>'}
            ${others.length ? `
            <div>
                <h4 class="section-label">Otros toques (en el orden en que pasaron)</h4>
                <div class="space-y-1.5">${others.map(x => incidentHTML(race, x.inc, x.idx, total)).join('')}</div>
            </div>` : ''}
            ${light.length ? `
            <details class="text-sm">
                <summary class="cursor-pointer text-gray-400 hover:text-white select-none">+ ${light.length} ${light.length === 1 ? 'roce leve' : 'roces leves'} (menos de ${LIGHT} km/h)</summary>
                <div class="space-y-1.5 mt-2">${light.map(x => incidentHTML(race, x.inc, x.idx, total)).join('')}</div>
            </details>` : ''}
            ${overLimit.length ? `<p class="text-sm text-red-400">⚠️ ${overLimit.map(r => escapeHTML(d(r.id).name || r.id)).join(', ')} ${overLimit.length === 1 ? 'llegó' : 'llegaron'} a ${limit} puntos de incidente o más: revisar.</p>` : ''}
            ${rows.length ? `
            <div class="card-inset p-3">
                <h4 class="section-label">Toques por piloto en esta carrera</h4>
                <table class="w-full text-sm">
                    <thead><tr class="text-[11px] uppercase tracking-wider text-gray-500"><th class="text-left py-1">Piloto</th><th>Autos</th><th>Muro</th><th>Total</th>${race.incidentPoints ? '<th title="Puntos de incidente: 1, 2 o 4 por golpe según la velocidad">Pts inc.</th>' : ''}</tr></thead>
                    <tbody>${rows.map(r => `
                        <tr class="border-t border-f1-border/60">
                            <td class="py-1.5"><span class="inline-block w-1.5 h-4 rounded-sm align-middle mr-2" style="background:${safeColor(d(r.id).color)}"></span>${escapeHTML(d(r.id).name || r.id)}</td>
                            <td class="text-center">${r.car}</td><td class="text-center">${r.wall}</td>
                            <td class="text-center font-bold ${r.total === max && max > min ? 'text-red-400' : r.total === min && max > min ? 'text-emerald-400' : 'text-white'}">${r.total}</td>
                            ${r.ip !== null ? `<td class="text-center font-bold ${r.ip >= limit ? 'text-red-400' : r.ip === 0 ? 'text-emerald-400' : 'text-white'}">${r.ip}${r.ip >= limit ? ' ⚠️' : ''}</td>` : ''}
                        </tr>`).join('')}</tbody>
                </table>
            </div>` : ''}
            <p class="text-[11px] text-gray-500">${race.incidents.some(i => i.exact) ? 'Vuelta y minuto exactos: esta carrera tiene el archivo del plugin de choques. ' : ''}Sin el plugin de choques, la vuelta es una estimación según el orden de los
            incidentes y el tiempo que perdieron los involucrados. Los minutos cuentan desde la largada, para buscarlo en la repetición.
            Choques seguidos en el mismo lugar se agrupan como un solo incidente.</p>
        </div>
        </div>`;
    }

    function mapHTML(race) {
        return `<h4 class="section-label">Mapa de choques</h4>${App.views.crashMap.body(state(), race, mapSel, 'stw-pick')}`;
    }

    App.ui.on('stw-pick', el => {
        const race = state().races.find(r => r.id === raceId);
        if (!race) return;
        mapSel = Number(el.dataset.idx);
        const box = document.getElementById('stw-map');
        if (box) box.innerHTML = mapHTML(race);
        document.querySelectorAll('[data-stw-idx]').forEach(n => {
            const on = Number(n.dataset.stwIdx) === mapSel;
            n.classList.toggle('is-picked', on);
            const link = n.querySelector('.stw-maplink');
            if (link) link.textContent = on ? '📍 Marcado en el mapa' : '📍 Ver en el mapa';
        });
        // Si se tocó desde la lista y el mapa no se ve (celular), se lleva el mapa a la vista
        if (box && !el.closest('#stw-map')) {
            const r = box.getBoundingClientRect();
            const head = document.querySelector('header');
            const top = head && getComputedStyle(head).position !== 'static' ? head.getBoundingClientRect().bottom : 0;
            if (r.top < top || r.top > window.innerHeight * 0.5) window.scrollTo({ top: window.scrollY + r.top - top - 8, behavior: 'smooth' });
        }
        // Y al tocar en el mapa, se abre el grupo de roces leves si el choque está ahí
        if (el.closest('#stw-map')) {
            const row = document.querySelector(`[data-stw-idx="${mapSel}"]`);
            const det = row && row.closest('details');
            if (det) det.open = true;
        }
    });

    App.ui.onChange('stw-race', el => {
        raceId = el.value;
        App.admin.render(App.store.state);
    });

    // ------------------------------------------------------------------
    // Sanción (propuesta del comisario o aplicada por el admin)
    // ------------------------------------------------------------------
    App.ui.on('stw-sanction', el => {
        const race = state().races.find(r => r.id === el.dataset.race);
        const inc = race && race.incidents[Number(el.dataset.idx)];
        if (!inc) return;
        const admin = App.admin.isAdmin;
        const { title } = describe(inc);
        const lap = inc.lap ? (inc.sure || inc.lap === inc.lapTo ? `, vuelta ${inc.lap}` : `, vueltas ${inc.lap}-${inc.lapTo}`) : '';
        const note = `${title} en ${circuit(race)}${lap} (${inc.speed} km/h)`;
        App.ui.openModal({
            id: 'stw-sanction',
            title: admin ? 'Cargar sanción' : 'Proponer sanción',
            size: 'sm',
            body: `
            <form data-submit="stw-sanction-submit" data-race="${race.id}" class="space-y-3">
                <div>
                    <span class="field-label">Piloto sancionado</span>
                    <div class="grid gap-1.5">${inc.drivers.map((id, i) => `
                        <label class="stw-pick"><input type="radio" name="driver" value="${id}" ${i === 0 ? 'checked' : ''}> ${escapeHTML(driverName(id))}</label>`).join('')}
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-2">
                    <label class="block"><span class="field-label">Puntos del campeonato</span>
                        <select name="points" class="input">${[0, -1, -2, -3, -5, -10].map(p => `<option value="${p}" ${p === -3 ? 'selected' : ''}>${p === 0 ? 'Sin quitar puntos' : p}</option>`).join('')}</select></label>
                    <label class="block"><span class="field-label">Puntos de licencia</span>
                        <select name="license" class="input">${[0, -1, -2, -3].map(p => `<option value="${p}" ${p === -1 ? 'selected' : ''}>${p === 0 ? 'Sin quitar' : p}</option>`).join('')}</select></label>
                </div>
                <label class="block"><span class="field-label">Motivo</span>
                    <input name="note" class="input" maxlength="120" value="${escapeHTML(note)}"></label>
                <div class="flex gap-2 pt-1">
                    <button type="button" data-action="modal-close" data-id="stw-sanction" class="btn btn-ghost flex-1">Cancelar</button>
                    <button type="submit" class="btn btn-primary flex-1">${admin ? 'Cargar sanción' : 'Armar propuesta'}</button>
                </div>
            </form>`
        });
    });

    function apply(p) {
        const d = state().drivers.find(x => x.id === p.driverId);
        if (!d) return App.ui.toast('Ese piloto ya no está en el campeonato.', 'error');
        let ok = true;
        if (p.points) ok = App.ui.report(App.store.addAdjustment(p.driverId, p.points, p.note), null) !== false && ok;
        if (p.license) ok = App.ui.report(App.store.changeLicense(p.driverId, p.license), null) !== false && ok;
        const parts = [p.points ? `${p.points} pts` : '', p.license ? `${p.license} de licencia` : ''].filter(Boolean).join(' y ');
        App.ui.toast(`Sanción a ${d.name}: ${parts || 'advertencia'}.${App.store.isPipeline ? ' Publicala desde Pilotos → Guardar en GitHub.' : ''}`, 'success');
        return ok;
    }

    // Propuesta → link para mandar al admin
    const toCode = obj => btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    function fromCode(code) {
        const b64 = code.replace(/-/g, '+').replace(/_/g, '/');
        return JSON.parse(decodeURIComponent(escape(atob(b64 + '==='.slice((b64.length + 3) % 4)))));
    }
    function baseURL() {
        return /^https?:$/.test(location.protocol) ? `${location.origin}${location.pathname}` : App.config.SITE_URL;
    }

    App.ui.onSubmit('stw-sanction-submit', form => {
        const race = state().races.find(r => r.id === form.dataset.race);
        const p = {
            v: 1,
            driverId: form.driver.value,
            points: Number(form.points.value) || 0,
            license: Number(form.license.value) || 0,
            note: String(form.note.value || '').trim().slice(0, 120) || 'Sanción del comisario',
            raceId: race ? race.id : null
        };
        if (!p.points && !p.license) {
            if (!window.confirm('No quitás puntos ni licencia: ¿queda como advertencia?')) return;
        }
        App.ui.closeModal('stw-sanction');
        if (App.admin.isAdmin) {
            apply(p);
            return;
        }
        const link = `${baseURL()}#propuesta=${toCode(p)}`;
        const parts = [p.points ? `${p.points} pts` : '', p.license ? `${p.license} de licencia` : ''].filter(Boolean).join(' y ') || 'advertencia';
        const text = `🛡️ Propuesta del comisario: ${driverName(p.driverId)} · ${parts}\nMotivo: ${p.note}\nPara confirmarla abrí este link y entrá como admin:\n${link}`;
        App.ui.openModal({
            id: 'stw-proposal-ready',
            title: 'Propuesta lista',
            size: 'sm',
            body: `
            <div class="space-y-3">
                <p class="text-sm text-gray-300">Mandásela al admin: cuando abra el link y entre con su PIN, la confirma con un toque.</p>
                <div class="card-inset p-3 text-sm whitespace-pre-line break-all">${escapeHTML(text)}</div>
                <div class="flex flex-wrap gap-2">
                    <a class="btn btn-green flex-1" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(text)}">Mandar por WhatsApp</a>
                    <button type="button" data-action="stw-copy" class="btn btn-ghost flex-1">Copiar</button>
                </div>
            </div>`
        });
        lastText = text;
    });

    let lastText = '';
    App.ui.on('stw-copy', async () => {
        try {
            await navigator.clipboard.writeText(lastText);
            App.ui.toast('Copiado: pegalo en el chat con el admin.', 'success');
        } catch (e) {
            App.ui.toast('No se pudo copiar: usá el botón de WhatsApp.', 'error');
        }
    });

    // ------------------------------------------------------------------
    // Propuesta recibida por link
    // ------------------------------------------------------------------
    function readIncoming() {
        const m = /^#propuesta=([A-Za-z0-9_-]+)$/.exec(location.hash || '');
        if (!m) return;
        try {
            const p = fromCode(m[1]);
            if (p && p.v === 1 && p.driverId) pending = p;
        } catch (e) { /* link roto: se ignora */ }
        try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignorar */ }
    }
    readIncoming();

    function showPending() {
        if (!pending) return;
        const p = pending;
        const d = state().drivers.find(x => x.id === p.driverId);
        const race = p.raceId && state().races.find(r => r.id === p.raceId);
        const admin = App.admin.isAdmin;
        App.ui.openModal({
            id: 'stw-incoming',
            title: 'Propuesta del comisario',
            size: 'sm',
            center: true,
            body: `
            <div class="space-y-3">
                <div class="card-inset p-3 space-y-1 text-sm">
                    <div><span class="text-gray-400">Piloto:</span> <strong class="text-white">${escapeHTML(d ? d.name : 'desconocido')}</strong></div>
                    <div><span class="text-gray-400">Puntos del campeonato:</span> <strong class="text-white">${p.points || 'ninguno'}</strong></div>
                    <div><span class="text-gray-400">Puntos de licencia:</span> <strong class="text-white">${p.license || 'ninguno'}</strong></div>
                    <div><span class="text-gray-400">Motivo:</span> ${escapeHTML(p.note || '')}</div>
                    ${race ? `<div><span class="text-gray-400">Carrera:</span> ${escapeHTML(App.scoring.raceLabel(race))}</div>` : ''}
                </div>
                ${admin ? `
                <div class="flex gap-2">
                    <button type="button" data-action="stw-reject" class="btn btn-ghost flex-1">Descartar</button>
                    <button type="button" data-action="stw-accept" class="btn btn-primary flex-1">Aplicar sanción</button>
                </div>` : `
                <p class="text-sm text-gray-400">Solo el admin puede aplicarla.</p>
                <div class="flex gap-2">
                    <button type="button" data-action="stw-reject" class="btn btn-ghost flex-1">Cerrar</button>
                    <button type="button" data-action="stw-login" class="btn btn-primary flex-1">Entrar como admin</button>
                </div>`}
            </div>`
        });
    }

    App.ui.on('stw-accept', () => {
        if (!pending || !App.admin.isAdmin) return;
        const p = pending;
        pending = null;
        App.ui.closeModal('stw-incoming');
        apply(p);
    });
    App.ui.on('stw-reject', () => {
        pending = null;
        App.ui.closeModal('stw-incoming');
    });
    App.ui.on('stw-login', () => {
        App.ui.closeModal('stw-incoming');
        App.admin.openPinModal();
    });

    App.steward = {
        render,
        start() { if (pending) setTimeout(showPending, 300); },
        afterLogin() { if (pending && App.admin.isAdmin) setTimeout(showPending, 300); },
        _codec: { toCode, fromCode }
    };
})(window.App = window.App || {});
