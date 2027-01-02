/**
 * Store: única fuente de verdad del estado.
 * - Carga desde data/tournament.js (oficial) o localStorage (local).
 * - Migra formatos viejos al esquema actual.
 * - Expone acciones que validan, modifican, persisten y notifican.
 *
 * Modos:
 *   'local'           -> sin tournament.js. Guarda en localStorage.
 *   'official'        -> con tournament.js y sin cambios locales.
 *   'official-draft'  -> con tournament.js y cambios del admin guardados como borrador local.
 */
(function (App) {
    'use strict';

    const { utils } = App;
    const cfg = App.config;

    const listeners = new Set();
    let state = null;
    let mode = 'local';
    let officialMeta = null;   // { generatedAt }
    let draftMeta = null;      // { baseGeneratedAt, publishedAs, savedAt }
    let staleDraft = null;     // borrador basado en otra versión de tournament.js

    // ------------------------------------------------------------------
    // Lectura / escritura segura de localStorage
    // ------------------------------------------------------------------
    function readJSON(key) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            console.warn(`No se pudo leer ${key}:`, e);
            return null;
        }
    }

    function writeJSON(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (e) {
            console.error(`No se pudo guardar ${key}:`, e);
            return false;
        }
    }

    function removeKey(key) {
        try { localStorage.removeItem(key); } catch (e) { /* ignorar */ }
    }

    // ------------------------------------------------------------------
    // Migración y normalización
    // ------------------------------------------------------------------
    function isValidShape(raw) {
        return raw && typeof raw === 'object' && Array.isArray(raw.drivers) && Array.isArray(raw.races);
    }

    /** Número de auto como texto ("09" conserva el cero). Hasta 3 dígitos; si no, null. */
    function carNumber(v) {
        if (v === null || v === undefined) return null;
        const s = String(v).trim();
        return /^\d{1,3}$/.test(s) ? s : null;
    }

    /** Piloto activo que ya usa ese número (09 y 9 cuentan como el mismo). */
    function numberOwner(s, number, exceptId) {
        const n = carNumber(number);
        if (n === null) return null;
        return s.drivers.find(d => d.active !== false && d.id !== exceptId && carNumber(d.number) !== null && Number(d.number) === Number(n)) || null;
    }
    function checkNumberFree(s, number, exceptId) {
        const owner = numberOwner(s, number, exceptId);
        if (owner) fail(`El número ${carNumber(number)} está ocupado: lo usa ${owner.name}. Elegí otro número.`);
    }

    function normalizeDriver(d) {
        const { bonusPoints, bonusNote, ...rest } = d;
        const out = {
            ...rest,
            id: String(d.id || utils.uid('d')),
            name: String(d.name || 'Sin nombre').trim(),
            team: String(d.team || '').trim(),
            color: utils.safeColor(d.color),
            number: carNumber(d.number),
            carImage: typeof d.carImage === 'string' && d.carImage.trim() ? d.carImage.trim() : null,
            active: d.active !== false,
            licensePoints: utils.clamp(Number(d.licensePoints ?? cfg.LICENSE_MAX), 0, cfg.LICENSE_MAX),
            adjustments: Array.isArray(d.adjustments) ? d.adjustments.map((a, i) => ({
                id: String(a.id || `adj_${d.id}_${i}`),
                points: Number(a.points) || 0,
                note: String(a.note || ''),
                date: a.date || null
            })) : []
        };
        // v1: bonusPoints/bonusNote -> un ajuste
        const legacyBonus = Number(d.bonusPoints) || 0;
        if (legacyBonus !== 0 && !Array.isArray(d.adjustments)) {
            out.adjustments.push({ id: `adj_${out.id}_legacy`, points: legacyBonus, note: d.bonusNote || 'Ajuste manual', date: null });
        }
        return out;
    }

    function normalizeRace(r, idx) {
        const results = (Array.isArray(r.results) ? r.results : [])
            .filter(res => res && res.driverId)
            .map(res => ({ ...res, driverId: String(res.driverId), position: Number(res.position) || 0, dnf: !!res.dnf }))
            .sort((a, b) => a.position - b.position);
        return {
            ...r,
            id: String(r.id || utils.uid('r')),
            round: Number(r.round) || idx + 1,
            circuit: String(r.circuit || 'GP sin nombre').trim(),
            date: r.date || '',
            fastestLapDriverId: r.fastestLapDriverId || '',
            poleDriverId: r.poleDriverId || '',
            flBonus: r.flBonus !== false,
            poleBonus: r.poleBonus !== false,
            results
        };
    }

    function migrate(raw) {
        const s = utils.clone(raw);
        const pointsSystem = (Array.isArray(s.pointsSystem) ? s.pointsSystem : cfg.DEFAULT_STATE.pointsSystem)
            .map(Number).filter(n => !Number.isNaN(n) && n >= 0);

        const out = {
            schemaVersion: cfg.SCHEMA_VERSION,
            title: String(s.title || 'Campeonato').trim(),
            pointsSystem: pointsSystem.length ? pointsSystem : [...cfg.DEFAULT_STATE.pointsSystem],
            drivers: s.drivers.map(normalizeDriver),
            races: s.races.map(normalizeRace).sort(App.scoring.raceOrder),
            pastSeasons: Array.isArray(s.pastSeasons) ? s.pastSeasons : []
        };
        // Metadatos que genera el pipeline de Assetto Corsa (scripts/build.js)
        if (s.season) out.season = s.season;
        if (s.testSeason) out.testSeason = true;
        if (s.demo) out.demo = true;
        if (s.brand && typeof s.brand === 'object') out.brand = { name: String(s.brand.name || ''), short: String(s.brand.short || '') };
        if (s.trackMaps && typeof s.trackMaps === 'object') out.trackMaps = s.trackMaps;
        if (Number(s.totalRounds) > 0) out.totalRounds = Number(s.totalRounds);
        if (Array.isArray(s.pendingRounds)) out.pendingRounds = s.pendingRounds;
        if (Array.isArray(s.calendar)) out.calendar = s.calendar;
        if (Array.isArray(s.warnings)) out.warnings = s.warnings;
        if (s.rules && typeof s.rules === 'object') out.rules = { ...s.rules, text: String(s.rules.text || '') };
        return out;
    }

    // ------------------------------------------------------------------
    // Carga inicial
    // ------------------------------------------------------------------
    /** Datos generados por scripts/build.js a partir de los JSON de Assetto Corsa. */
    function isPipelineData(raw) {
        return !!(raw && (raw.season || (raw.races || []).some(r => r.sourceFile)));
    }

    /** Representación estable de los pilotos (independiente del orden de las claves). */
    const canonicalDrivers = drivers => JSON.stringify(drivers.map(raw => {
        const d = normalizeDriver(raw);
        return [d.id, (d.guids || []).join(','), d.name, d.team, d.color, d.number, d.carImage, d.active, d.licensePoints,
            d.adjustments.map(x => [x.id, x.points, x.note, x.date])];
    }));

    /**
     * En modo pipeline el borrador guarda SOLO los pilotos (sanciones, licencias, equipos):
     * las carreras siempre vienen frescas del archivo oficial.
     */
    function mergePipelineDrivers(officialDrivers, draft) {
        const known = new Set(draft.knownIds || []);
        const inDraft = new Set(draft.drivers.map(d => d.id));
        const officialById = Object.fromEntries(officialDrivers.map(d => [d.id, d]));
        const merged = draft.drivers.map(d => officialById[d.id] ? { ...d, guids: officialById[d.id].guids || d.guids } : d);
        // Pilotos que aparecieron en el oficial después del borrador (ej: auto-agregados por el build)
        officialDrivers.forEach(d => { if (!inDraft.has(d.id) && !known.has(d.id)) merged.push(d); });
        return merged;
    }

    function init() {
        const official = typeof window !== 'undefined' ? window.TOURNAMENT_DATA : null;
        draftMeta = null;
        staleDraft = null;

        if (isValidShape(official)) {
            officialMeta = { generatedAt: official.generatedAt || null, pipeline: isPipelineData(official) };
            const draft = readJSON(cfg.DRAFT_KEY);
            const base = migrate(official);

            if (officialMeta.pipeline) {
                if (draft && draft.pipeline && Array.isArray(draft.drivers)) {
                    const drivers = mergePipelineDrivers(base.drivers, draft).map(normalizeDriver);
                    if (canonicalDrivers(drivers) === canonicalDrivers(base.drivers)) {
                        // Lo que estaba en borrador ya está publicado en el repo
                        removeKey(cfg.DRAFT_KEY);
                    } else {
                        state = { ...base, drivers };
                        draftMeta = { savedAt: draft.savedAt, pipeline: true, committed: !!draft.committed };
                        mode = 'official-draft';
                        return;
                    }
                }
                state = base;
                mode = 'official';
                return;
            }

            if (draft && draft.publishedAs && draft.publishedAs === officialMeta.generatedAt) {
                // El borrador ya fue publicado: el archivo oficial lo reemplaza
                removeKey(cfg.DRAFT_KEY);
                state = base;
                mode = 'official';
            } else if (draft && isValidShape(draft.state) && draft.baseGeneratedAt === officialMeta.generatedAt) {
                state = migrate(draft.state);
                draftMeta = { baseGeneratedAt: draft.baseGeneratedAt, publishedAs: draft.publishedAs || null, savedAt: draft.savedAt };
                mode = 'official-draft';
            } else {
                if (draft && isValidShape(draft.state)) staleDraft = draft;
                state = base;
                mode = 'official';
            }
            return;
        }

        officialMeta = null;
        const saved = readJSON(cfg.STORAGE_KEY);
        state = isValidShape(saved) ? migrate(saved) : utils.clone(cfg.DEFAULT_STATE);
        mode = 'local';
    }

    // ------------------------------------------------------------------
    // Persistencia + notificación
    // ------------------------------------------------------------------
    function persist() {
        if (mode === 'local') return writeJSON(cfg.STORAGE_KEY, state);

        if (officialMeta.pipeline) {
            const savedAt = new Date().toISOString();
            const knownIds = (window.TOURNAMENT_DATA.drivers || []).map(d => d.id);
            const drivers = state.drivers;
            if (canonicalDrivers(drivers) === canonicalDrivers(migrate(window.TOURNAMENT_DATA).drivers)) {
                removeKey(cfg.DRAFT_KEY);
                draftMeta = null;
                mode = 'official';
                return true;
            }
            draftMeta = { savedAt, pipeline: true, committed: false };
            mode = 'official-draft';
            return writeJSON(cfg.DRAFT_KEY, { pipeline: true, savedAt, knownIds, drivers, committed: false });
        }

        draftMeta = {
            baseGeneratedAt: officialMeta.generatedAt,
            publishedAs: null,
            savedAt: new Date().toISOString()
        };
        mode = 'official-draft';
        staleDraft = null;
        return writeJSON(cfg.DRAFT_KEY, { ...draftMeta, state });
    }

    function notify() {
        listeners.forEach(fn => {
            try { fn(state); } catch (e) { console.error('Error en listener:', e); }
        });
    }

    /**
     * Aplica un cambio. El mutador recibe una copia del estado; si lanza un Error
     * con mensaje, el cambio se descarta y se devuelve { ok:false, error }.
     */
    function commit(mutator) {
        const draft = utils.clone(state);
        try {
            mutator(draft);
        } catch (e) {
            return { ok: false, error: e.message || 'Operación inválida' };
        }
        state = draft;
        const saved = persist();
        notify();
        return saved ? { ok: true } : { ok: false, error: 'No se pudo guardar en este navegador (¿almacenamiento lleno o modo privado?).' };
    }

    function fail(msg) {
        throw new Error(msg);
    }

    function findDriver(s, id) {
        return s.drivers.find(d => d.id === id) || fail('Piloto no encontrado.');
    }

    // ------------------------------------------------------------------
    // Acciones: carreras
    // ------------------------------------------------------------------

    /**
     * entries: [{ driverId, status: 'finished' | 'dnf' | 'dns' }] en orden de llegada.
     * Los DNF quedan detrás de los que terminaron, en el orden indicado.
     */
    function buildResults(entries) {
        const finished = entries.filter(e => e.status === 'finished');
        const dnf = entries.filter(e => e.status === 'dnf');
        return [...finished, ...dnf].map((e, i) => ({ driverId: e.driverId, position: i + 1, dnf: e.status === 'dnf' }));
    }

    function validateRaceInput(input) {
        if (!input.circuit || !input.circuit.trim()) fail('Poné el nombre del circuito.');
        const ids = input.entries.map(e => e.driverId);
        if (new Set(ids).size !== ids.length) fail('Hay un piloto repetido en el orden de llegada.');
        const participants = input.entries.filter(e => e.status !== 'dns');
        if (participants.length === 0) fail('Tiene que haber al menos un piloto que corrió.');
        const ok = new Set(participants.map(e => e.driverId));
        if (input.fastestLapDriverId && !ok.has(input.fastestLapDriverId)) fail('El piloto de la vuelta rápida no figura como participante.');
        if (input.poleDriverId && !ok.has(input.poleDriverId)) fail('El piloto de la pole no figura como participante.');
    }

    function saveRace(input) {
        return commit(s => {
            validateRaceInput(input);
            const data = {
                circuit: input.circuit.trim(),
                date: input.date || '',
                fastestLapDriverId: input.fastestLapDriverId || '',
                poleDriverId: input.poleDriverId || '',
                flBonus: !!input.flBonus,
                poleBonus: !!input.poleBonus,
                results: buildResults(input.entries)
            };
            if (input.editingId) {
                const race = s.races.find(r => r.id === input.editingId) || fail('La carrera que editabas ya no existe.');
                Object.assign(race, data);
            } else {
                s.races.push({ id: utils.uid('r'), round: s.races.reduce((m, r) => Math.max(m, r.round), 0) + 1, ...data });
            }
        });
    }

    function deleteRace(raceId) {
        return commit(s => {
            s.races = s.races.filter(r => r.id !== raceId);
            s.races.forEach((r, i) => { r.round = i + 1; });
        });
    }

    function moveRace(raceId, delta) {
        return commit(s => {
            const idx = s.races.findIndex(r => r.id === raceId);
            const target = idx + delta;
            if (idx < 0 || target < 0 || target >= s.races.length) return;
            [s.races[idx], s.races[target]] = [s.races[target], s.races[idx]];
            s.races.forEach((r, i) => { r.round = i + 1; });
        });
    }

    // ------------------------------------------------------------------
    // Acciones: pilotos
    // ------------------------------------------------------------------
    function driverHasRaces(s, driverId) {
        return s.races.some(r => r.results.some(res => res.driverId === driverId)
            || r.poleDriverId === driverId || r.fastestLapDriverId === driverId);
    }

    function addDriver({ name, team, color, number, initialPoints, note, guid }) {
        return commit(s => {
            const clean = String(name || '').trim();
            if (!clean) fail('El piloto necesita un nombre.');
            if (s.drivers.some(d => d.active && d.name.toLowerCase() === clean.toLowerCase())) fail(`Ya hay un piloto activo llamado "${clean}".`);
            const cleanGuid = String(guid || '').trim();
            if (cleanGuid && !/^\d{5,25}$/.test(cleanGuid)) fail('El Steam GUID son solo números (ej: 7656119...).');
            if (cleanGuid && s.drivers.some(d => (d.guids || []).includes(cleanGuid))) fail('Ese Steam GUID ya está asignado a otro piloto.');
            if (String(number ?? '').trim() && carNumber(number) === null) fail('El número del auto tiene que ser de 1 a 3 cifras (ej: 09).');
            checkNumberFree(s, number, null);
            const driver = normalizeDriver({ id: utils.uid('d'), guids: cleanGuid ? [cleanGuid] : [], name: clean, team, color, number, adjustments: [] });
            const pts = Number(initialPoints) || 0;
            if (pts !== 0) driver.adjustments.push({ id: utils.uid('adj'), points: pts, note: note || 'Puntos iniciales', date: utils.todayISO() });
            s.drivers.push(driver);
        });
    }

    function updateDriver(driverId, patch) {
        return commit(s => {
            const d = findDriver(s, driverId);
            if (patch.name !== undefined) {
                const name = String(patch.name).trim();
                if (!name) fail('El nombre no puede quedar vacío.');
                d.name = name;
            }
            if (patch.team !== undefined) d.team = String(patch.team).trim();
            if (patch.color !== undefined) d.color = utils.safeColor(patch.color, d.color);
            if (patch.number !== undefined) {
                if (String(patch.number).trim() && carNumber(patch.number) === null) fail('El número del auto tiene que ser de 1 a 3 cifras (ej: 09).');
                checkNumberFree(s, patch.number, d.id);
                d.number = carNumber(patch.number);
            }
        });
    }

    /** Retirar: deja de aparecer en la parrilla pero conserva su historial. */
    function setDriverActive(driverId, active) {
        return commit(s => {
            const d = findDriver(s, driverId);
            // Al volver de retirado, su número no puede estar tomado por otro
            if (active && !d.active) checkNumberFree(s, d.number, d.id);
            d.active = !!active;
        });
    }

    /** Borrado definitivo: solo si no tiene carreras (para no romper el historial). */
    function deleteDriver(driverId) {
        return commit(s => {
            if (driverHasRaces(s, driverId)) fail('Este piloto ya corrió: usá "Retirar" para conservar su historial.');
            s.drivers = s.drivers.filter(d => d.id !== driverId);
        });
    }

    /** Foto del auto: ruta del repo (assets/cars/...), data URL (modo local) o null para quitarla. */
    function setCarImage(driverId, value) {
        return commit(s => {
            const d = findDriver(s, driverId);
            d.carImage = typeof value === 'string' && value.trim() ? value.trim() : null;
        });
    }

    function moveDriver(driverId, delta) {
        return commit(s => {
            const idx = s.drivers.findIndex(d => d.id === driverId);
            const target = idx + delta;
            if (idx < 0 || target < 0 || target >= s.drivers.length) return;
            [s.drivers[idx], s.drivers[target]] = [s.drivers[target], s.drivers[idx]];
        });
    }

    function addAdjustment(driverId, points, note) {
        return commit(s => {
            const pts = Number(points);
            if (!pts) fail('Indicá una cantidad de puntos distinta de 0.');
            findDriver(s, driverId).adjustments.push({
                id: utils.uid('adj'), points: pts, note: String(note || '').trim() || (pts < 0 ? 'Sanción' : 'Bonificación'), date: utils.todayISO()
            });
        });
    }

    function removeAdjustment(driverId, adjId) {
        return commit(s => {
            const d = findDriver(s, driverId);
            d.adjustments = d.adjustments.filter(a => a.id !== adjId);
        });
    }

    function changeLicense(driverId, delta) {
        return commit(s => {
            const d = findDriver(s, driverId);
            const next = utils.clamp(d.licensePoints + delta, 0, cfg.LICENSE_MAX);
            if (next === d.licensePoints) fail(delta < 0 ? 'La licencia ya está en 0.' : 'La licencia ya está completa.');
            d.licensePoints = next;
        });
    }

    // ------------------------------------------------------------------
    // Acciones: torneo
    // ------------------------------------------------------------------
    function setRulesText(text) {
        return commit(s => {
            s.rules = { ...(s.rules || {}), text: String(text || '').slice(0, 20000) };
        });
    }

    function setTitle(title) {
        return commit(s => {
            const t = String(title || '').trim();
            if (!t) fail('El título no puede quedar vacío.');
            s.title = t;
        });
    }

    function setPointsSystem(points) {
        return commit(s => {
            const parsed = (points || []).map(n => parseInt(n, 10)).filter(n => !Number.isNaN(n) && n >= 0);
            if (!parsed.length) fail('Ingresá números válidos separados por coma.');
            s.pointsSystem = parsed;
        });
    }

    function startNewSeason({ title, keepDrivers, resetLicense }) {
        return commit(s => {
            const newTitle = String(title || '').trim();
            if (!newTitle) fail('Poné un nombre para la nueva temporada.');
            s.pastSeasons.unshift(App.scoring.snapshotSeason(s, { id: utils.uid('season'), archivedAt: utils.todayISO() }));
            s.title = newTitle;
            s.races = [];
            delete s.pendingRounds;
            delete s.warnings;
            s.drivers = keepDrivers
                ? s.drivers.filter(d => d.active).map(d => ({
                    ...d,
                    adjustments: [],
                    licensePoints: resetLicense ? cfg.LICENSE_MAX : d.licensePoints
                }))
                : [];
        });
    }

    function deletePastSeason(seasonId) {
        return commit(s => { s.pastSeasons = s.pastSeasons.filter(p => p.id !== seasonId); });
    }

    // ------------------------------------------------------------------
    // Datos: importar / exportar / reiniciar
    // ------------------------------------------------------------------
    function importState(raw) {
        if (!isValidShape(raw)) return { ok: false, error: 'El archivo no tiene el formato del campeonato (faltan pilotos o carreras).' };
        let migrated;
        try { migrated = migrate(raw); } catch (e) { return { ok: false, error: 'El archivo está dañado.' }; }
        return commit(s => {
            Object.keys(s).forEach(k => delete s[k]);
            Object.assign(s, migrated);
        });
    }

    function resetDemo() {
        return commit(s => {
            Object.keys(s).forEach(k => delete s[k]);
            Object.assign(s, utils.clone(cfg.DEFAULT_STATE));
        });
    }

    function exportJSON() {
        return JSON.stringify(state, null, 2);
    }

    /**
     * Genera el contenido de data/tournament.js para publicar.
     * Marca el borrador como publicado: cuando el archivo nuevo esté subido,
     * el borrador local se descarta solo.
     */
    function exportTournamentJS() {
        const generatedAt = new Date().toISOString();
        const payload = { ...state, generatedAt };
        if (mode === 'official-draft' && draftMeta) {
            draftMeta.publishedAs = generatedAt;
            writeJSON(cfg.DRAFT_KEY, { ...draftMeta, state });
        }
        return `// Generado por Campeonato de Pilotos v${cfg.APP_VERSION} el ${generatedAt}\n`
            + `// Subí este archivo como data/tournament.js junto al index.html\n`
            + `window.TOURNAMENT_DATA = ${JSON.stringify(payload, null, 2)};\n`;
    }

    /** Contenido de config/drivers.json con los pilotos actuales (para guardar en el repo). */
    function exportDriversConfig() {
        // Los que se acaban de registrar desde este navegador (todavía sin publicar) ya están en el repo
        const drivers = state.drivers.filter(d => !d._pending).map(d => {
            const out = {
                id: d.id,
                guids: d.guids || [],
                name: d.name,
                team: d.team,
                color: d.color,
                number: d.number,
                active: d.active,
                licensePoints: d.licensePoints,
                adjustments: d.adjustments,
                ...(d.carImage && !d.carImage.startsWith('data:') && !d.carImage.startsWith('blob:') ? { carImage: d.carImage } : {}),
                // Datos del registro de la página (se conservan al guardar desde el panel)
                ...(d.acName ? { acName: d.acName } : {}),
                ...(d.selfRegistered ? { selfRegistered: true, registeredAt: d.registeredAt || null } : {})
            };
            return out;
        });
        // Una línea por piloto: fácil de leer y de revisar en GitHub
        return '[\n' + drivers.map(d => '  ' + JSON.stringify(d).replace(/":/g, '": ').replace(/,"/g, ', "')).join(',\n') + '\n]\n';
    }

    /** Los cambios de pilotos ya se guardaron en el repo: solo falta que se publiquen. */
    function markDraftCommitted() {
        const draft = readJSON(cfg.DRAFT_KEY);
        if (!draft || !draft.pipeline) return;
        draft.committed = true;
        writeJSON(cfg.DRAFT_KEY, draft);
        if (draftMeta) draftMeta.committed = true;
        notify();
    }

    function discardDraft() {
        removeKey(cfg.DRAFT_KEY);
        staleDraft = null;
        draftMeta = null;
        if (officialMeta) {
            state = migrate(window.TOURNAMENT_DATA);
            mode = 'official';
        }
        notify();
    }

    function restoreStaleDraft() {
        if (!staleDraft) return { ok: false, error: 'No hay borrador para restaurar.' };
        const restored = migrate(staleDraft.state);
        staleDraft = null;
        return commit(s => {
            Object.keys(s).forEach(k => delete s[k]);
            Object.assign(s, restored);
        });
    }

    App.store = {
        init,
        get state() { return state; },
        get mode() { return mode; },
        get officialMeta() { return officialMeta; },
        get draftMeta() { return draftMeta; },
        get hasStaleDraft() { return !!staleDraft; },
        /** true si los datos vienen del pipeline de Assetto Corsa (carreras automáticas). */
        get isPipeline() { return !!(officialMeta && officialMeta.pipeline); },
        /** Hay cambios locales de pilotos que todavía NO se guardaron en el repo. */
        get hasUnsavedDrivers() { return mode === 'official-draft' && !!draftMeta && draftMeta.pipeline && !draftMeta.committed; },
        subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
        driverHasRaces: id => driverHasRaces(state, id),
        // acciones
        saveRace, deleteRace, moveRace,
        addDriver, updateDriver, numberOwner: (n, exceptId) => numberOwner(state, n, exceptId), setDriverActive, deleteDriver, moveDriver, setCarImage,
        addAdjustment, removeAdjustment, changeLicense,
        setTitle, setRulesText, setPointsSystem, startNewSeason, deletePastSeason,
        importState, resetDemo, exportJSON, exportTournamentJS, exportDriversConfig, markDraftCommitted, discardDraft, restoreStaleDraft,
        // expuesto para tests
        _migrate: migrate, _buildResults: buildResults
    };
})(window.App = window.App || {});
