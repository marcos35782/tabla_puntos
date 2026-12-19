/**
 * Formulario de carga/edición de carreras.
 * Guarda su propio borrador (en memoria + sessionStorage), así lo que vas cargando
 * no se pierde si tocás otra cosa del panel o recargás la página.
 */
(function (App) {
    'use strict';

    const { escapeHTML, todayISO, safeColor } = App.utils;
    const C = App.components;
    const STATUS = {
        finished: { label: 'Terminó', short: 'OK' },
        dnf: { label: 'Abandonó', short: 'DNF' },
        dns: { label: 'No corrió', short: 'NC' }
    };

    let draft = null;

    function blankDraft() {
        const s = App.admin.settings();
        return {
            editingId: null,
            circuit: '',
            date: todayISO(),
            fastestLapDriverId: '',
            poleDriverId: '',
            flBonus: s.flBonusDefault,
            poleBonus: s.poleBonusDefault,
            entries: []
        };
    }

    function persistDraft() {
        try { sessionStorage.setItem(App.config.RACE_FORM_KEY, JSON.stringify(draft)); } catch (e) { /* ignorar */ }
    }

    function loadDraft() {
        try {
            const raw = sessionStorage.getItem(App.config.RACE_FORM_KEY);
            draft = raw ? JSON.parse(raw) : blankDraft();
        } catch (e) {
            draft = blankDraft();
        }
    }

    /** Finalizados primero, después DNF, después los que no corrieron (manteniendo el orden relativo). */
    function regroup() {
        const order = { finished: 0, dnf: 1, dns: 2 };
        draft.entries = draft.entries
            .map((e, i) => ({ e, i }))
            .sort((a, b) => order[a.e.status] - order[b.e.status] || a.i - b.i)
            .map(x => x.e);
    }

    /** Alinea el borrador con la parrilla actual (altas/bajas de pilotos). */
    function syncWithGrid(state) {
        if (!draft) loadDraft();
        const editingRace = draft.editingId ? state.races.find(r => r.id === draft.editingId) : null;
        if (draft.editingId && !editingRace) Object.assign(draft, blankDraft());

        const inRace = new Set(editingRace ? editingRace.results.map(r => r.driverId) : []);
        const allowed = state.drivers.filter(d => d.active || inRace.has(d.id));
        const allowedIds = new Set(allowed.map(d => d.id));

        draft.entries = draft.entries.filter(e => allowedIds.has(e.driverId));
        const present = new Set(draft.entries.map(e => e.driverId));
        allowed.forEach(d => {
            if (!present.has(d.id)) draft.entries.push({ driverId: d.id, status: editingRace ? 'dns' : 'finished' });
        });
        const participants = new Set(draft.entries.filter(e => e.status !== 'dns').map(e => e.driverId));
        if (!participants.has(draft.fastestLapDriverId)) draft.fastestLapDriverId = '';
        if (!participants.has(draft.poleDriverId)) draft.poleDriverId = '';
        regroup();
    }

    function previewPoints() {
        const fake = {
            results: App.store._buildResults(draft.entries.filter(e => e.status !== 'dns')),
            fastestLapDriverId: draft.fastestLapDriverId,
            poleDriverId: draft.poleDriverId,
            flBonus: draft.flBonus,
            poleBonus: draft.poleBonus
        };
        return App.scoring.computeRacePoints(fake, App.store.state.pointsSystem);
    }

    // ------------------------------------------------------------------
    // Render
    // ------------------------------------------------------------------
    function entriesHTML(state) {
        const byId = id => state.drivers.find(d => d.id === id);
        const pts = previewPoints();
        let pos = 0;
        return draft.entries.map((e, idx) => {
            const d = byId(e.driverId);
            if (!d) return '';
            if (e.status === 'finished') pos += 1;
            const posLabel = e.status === 'finished' ? `${pos}º` : STATUS[e.status].short;
            const prev = draft.entries[idx - 1];
            const next = draft.entries[idx + 1];
            const canUp = prev && prev.status === e.status;
            const canDown = next && next.status === e.status;
            const statusBtns = Object.keys(STATUS).map(st => `
                <button type="button" data-action="rf-status" data-id="${d.id}" data-status="${st}"
                    class="seg-btn seg-${st} ${e.status === st ? 'seg-active' : ''}" aria-pressed="${e.status === st}" title="${STATUS[st].label}">${STATUS[st].short}</button>`).join('');
            return `
            <div class="entry-row entry-${e.status}">
                <span class="w-7 sm:w-9 shrink-0 text-center font-racing font-bold text-sm ${e.status === 'finished' ? (pos <= 3 ? 'text-white' : 'text-gray-300') : e.status === 'dnf' ? 'text-red-400 text-[11px]' : 'text-gray-600 text-[11px]'}">${posLabel}</span>
                ${C.teamStripe(d.color, 'w-1 h-6')}
                <div class="flex-1 min-w-0">
                    <div class="font-semibold text-white text-sm truncate">${escapeHTML(d.name)}</div>
                    <div class="text-[10px] text-gray-500 truncate hidden sm:block">${escapeHTML(d.team || '')}</div>
                </div>
                <span class="font-mono text-[11px] w-7 shrink-0 text-right ${e.status === 'dns' ? 'text-transparent' : (pts[d.id] ? 'text-emerald-400' : 'text-gray-600')}">+${pts[d.id] || 0}</span>
                <div class="seg seg-sm" role="group" aria-label="Estado de ${escapeHTML(d.name)}">${statusBtns}</div>
                <div class="flex flex-col">
                    <button type="button" data-action="rf-move" data-id="${d.id}" data-delta="-1" ${canUp ? '' : 'disabled'} class="move-btn" aria-label="Subir">${App.ui.icon('up', 'w-3.5 h-3.5')}</button>
                    <button type="button" data-action="rf-move" data-id="${d.id}" data-delta="1" ${canDown ? '' : 'disabled'} class="move-btn" aria-label="Bajar">${App.ui.icon('down', 'w-3.5 h-3.5')}</button>
                </div>
            </div>`;
        }).join('');
    }

    function selectsHTML(state) {
        const participants = draft.entries.filter(e => e.status !== 'dns')
            .map(e => state.drivers.find(d => d.id === e.driverId)).filter(Boolean);
        const opts = selected => `<option value="">— Ninguno —</option>` + participants
            .map(d => `<option value="${d.id}" ${d.id === selected ? 'selected' : ''}>${escapeHTML(d.name)}</option>`).join('');
        return `
            <div>
                <label class="field-label text-purple-400" for="rf-fl">Vuelta rápida</label>
                <select id="rf-fl" name="fastestLapDriverId" data-change="rf-field" class="input focus:border-purple-500">${opts(draft.fastestLapDriverId)}</select>
                <label class="toggle-line mt-2"><input type="checkbox" name="flBonus" data-change="rf-field" ${draft.flBonus ? 'checked' : ''}> <span>+${App.config.BONUS_POINT_VALUE} pt si termina en el Top ${App.config.FASTEST_LAP_TOP_N}</span></label>
            </div>
            <div>
                <label class="field-label text-amber-400" for="rf-pole">Pole position</label>
                <select id="rf-pole" name="poleDriverId" data-change="rf-field" class="input focus:border-amber-500">${opts(draft.poleDriverId)}</select>
                <label class="toggle-line mt-2"><input type="checkbox" name="poleBonus" data-change="rf-field" ${draft.poleBonus ? 'checked' : ''}> <span>+${App.config.BONUS_POINT_VALUE} pt por la pole</span></label>
            </div>`;
    }

    function knownCircuits(state) {
        const names = new Set();
        state.races.forEach(r => names.add(r.circuit));
        (state.pastSeasons || []).forEach(s => (s.races || []).forEach(r => names.add(r.circuit)));
        return [...names].sort();
    }

    function render(state) {
        const root = document.getElementById('race-form-root');
        if (!root) return;
        syncWithGrid(state);
        persistDraft();
        const editing = draft.editingId ? state.races.find(r => r.id === draft.editingId) : null;

        if (!state.drivers.some(d => d.active) && !editing) {
            root.innerHTML = C.emptyState('No hay pilotos activos', 'Primero sumá pilotos en la pestaña <strong>Pilotos</strong>.', 'user');
            return;
        }

        root.innerHTML = `
        <form data-submit="rf-submit" class="space-y-4" novalidate>
            <div class="flex flex-wrap items-center justify-between gap-2">
                <h3 class="font-racing text-lg font-bold uppercase text-white flex items-center gap-2">
                    <span class="w-1.5 h-5 ${editing ? 'bg-f1-gold' : 'bg-f1-red'} rounded-full"></span>
                    ${editing ? `Editando R${editing.round}` : `Cargar ronda #${state.races.length + 1}`}
                </h3>
                ${editing ? '<button type="button" data-action="rf-cancel-edit" class="btn btn-ghost btn-sm">Cancelar edición</button>'
                    : '<button type="button" data-action="rf-reset" class="text-xs text-gray-400 hover:text-white underline">Limpiar formulario</button>'}
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                    <label class="field-label" for="rf-circuit">Circuito / GP *</label>
                    <input id="rf-circuit" name="circuit" data-input="rf-field" list="rf-circuits" value="${escapeHTML(draft.circuit)}" placeholder="Ej: GP DE SUZUKA" autocomplete="off" class="input">
                    <datalist id="rf-circuits">${knownCircuits(state).map(c => `<option value="${escapeHTML(c)}">`).join('')}</datalist>
                </div>
                <div>
                    <label class="field-label" for="rf-date">Fecha</label>
                    <input id="rf-date" type="date" name="date" data-input="rf-field" value="${escapeHTML(draft.date)}" class="input">
                </div>
            </div>

            <div id="rf-selects" class="grid grid-cols-1 sm:grid-cols-2 gap-3">${selectsHTML(state)}</div>

            <div>
                <div class="flex items-end justify-between gap-2 mb-2">
                    <span class="field-label !mb-0">Orden de llegada</span>
                    <span class="text-[11px] text-gray-500 text-right">OK = terminó • DNF = abandonó • NC = no corrió</span>
                </div>
                <div id="rf-entries" class="space-y-1.5">${entriesHTML(state)}</div>
            </div>

            <button type="submit" class="btn ${editing ? 'btn-gold' : 'btn-primary'} w-full py-3 font-racing text-base uppercase tracking-wider">
                ${App.ui.icon('flag', 'w-5 h-5')} ${editing ? 'Guardar cambios' : 'Publicar resultados'}
            </button>
        </form>`;
    }

    /** Re-render parcial (sin tocar los inputs de texto para no perder el foco). */
    function refreshDynamic() {
        const state = App.store.state;
        App.ui.setHTML('rf-entries', entriesHTML(state));
        App.ui.setHTML('rf-selects', selectsHTML(state));
        persistDraft();
    }

    // ------------------------------------------------------------------
    // Eventos
    // ------------------------------------------------------------------
    function updateField(el) {
        const name = el.name;
        if (!name || !(name in draft)) return;
        draft[name] = el.type === 'checkbox' ? el.checked : el.value;
        if (el.tagName === 'SELECT' || el.type === 'checkbox') refreshDynamic();
        else persistDraft();
    }

    App.ui.onInput('rf-field', updateField);
    App.ui.onChange('rf-field', updateField);

    App.ui.on('rf-status', el => {
        const entry = draft.entries.find(e => e.driverId === el.dataset.id);
        if (!entry) return;
        entry.status = el.dataset.status;
        // Al cambiar de grupo, el piloto queda al final de su nuevo grupo
        draft.entries = draft.entries.filter(e => e !== entry);
        draft.entries.push(entry);
        regroup();
        syncWithGrid(App.store.state);
        refreshDynamic();
    });

    App.ui.on('rf-move', el => {
        const idx = draft.entries.findIndex(e => e.driverId === el.dataset.id);
        const target = idx + Number(el.dataset.delta);
        if (idx < 0 || target < 0 || target >= draft.entries.length) return;
        if (draft.entries[target].status !== draft.entries[idx].status) return;
        [draft.entries[idx], draft.entries[target]] = [draft.entries[target], draft.entries[idx]];
        refreshDynamic();
    });

    App.ui.on('rf-reset', () => {
        draft = blankDraft();
        render(App.store.state);
    });

    App.ui.on('rf-cancel-edit', () => {
        draft = blankDraft();
        render(App.store.state);
        App.ui.toast('Edición cancelada.', 'info');
    });

    App.ui.onSubmit('rf-submit', () => {
        const wasEditing = !!draft.editingId;
        const circuit = draft.circuit.trim();
        const result = App.store.saveRace({ ...draft, circuit });
        if (!App.ui.report(result, wasEditing ? `"${circuit}" actualizado y tabla recalculada.` : `¡Resultados de "${circuit}" publicados!`)) return;
        draft = blankDraft();
        render(App.store.state);
        App.app.goToTab(wasEditing ? 'history' : 'standings');
    });

    /** Carga una carrera existente en el formulario para editarla. */
    function editRace(raceId) {
        const state = App.store.state;
        const race = state.races.find(r => r.id === raceId);
        if (!race) return;
        draft = {
            editingId: race.id,
            circuit: race.circuit,
            date: race.date || todayISO(),
            fastestLapDriverId: race.fastestLapDriverId || '',
            poleDriverId: race.poleDriverId || '',
            flBonus: race.flBonus,
            poleBonus: race.poleBonus,
            entries: [...race.results].sort((a, b) => a.position - b.position)
                .map(r => ({ driverId: r.driverId, status: r.dnf ? 'dnf' : 'finished' }))
        };
        App.admin.showSection('race');
        render(state);
        document.getElementById('admin-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    App.raceForm = { render, editRace };
    App.ui.on('race-edit', el => editRace(el.dataset.id));
})(window.App = window.App || {});
