/**
 * Adelantamientos reales (salen del recorrido de cada carrera, ver scripts/lib/overtakes.js):
 *  - ranking de la temporada en Estadísticas
 *  - ventana por carrera: mapa con dónde se pasó + lista con ▶ que abre "Ver carrera" en ese momento
 */
(function (App) {
    'use strict';
    const { escapeHTML } = App.utils;

    const safeColor = c => /^#[0-9a-f]{3,8}$/i.test(String(c || '')) ? c : '#9ca3af';
    const lum = hex => {
        let h = String(hex).replace('#', '');
        if (h.length === 3) h = h.split('').map(c => c + c).join('');
        const n = parseInt(h.slice(0, 6), 16);
        return ((n >> 16) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) / 255;
    };

    const seasonLabel = s => { const m = String(s.id || s.season || '').match(/(\d+)$/); return m ? `Temporada ${m[1]}` : (s.title || 'temporada anterior'); };

    function findRace(raceId) {
        const st = App.store.state;
        const r = st.races.find(x => x.id === raceId);
        if (r) return { race: r, drivers: st.drivers, label: null };
        for (const s of st.pastSeasons || []) {
            const rr = (s.races || []).find(x => x.id === raceId);
            if (rr) return { race: rr, drivers: s.drivers || [], label: seasonLabel(s) };
        }
        return null;
    }

    function lookup(drivers) {
        const byId = Object.fromEntries(drivers.map(d => [d.id, d]));
        const now = Object.fromEntries((App.store.state.drivers || []).map(d => [d.id, d]));
        return id => {
            const d = byId[id] || now[id] || { name: id };
            const n = [d, now[id]].map(x => x && x.number != null && x.number !== '' ? String(x.number) : null).find(Boolean);
            return { id, name: d.name || id, color: safeColor(d.color), num: n || String(d.name || '?').charAt(0).toUpperCase() };
        };
    }

    function badge(d) {
        return `<span class="ot-num" style="background:${d.color};color:${lum(d.color) > 0.6 ? '#111' : '#fff'}">${escapeHTML(d.num)}</span>`;
    }

    /** Totales por piloto: pasó / lo pasaron / largada / aprovechó un error. */
    function totals(races) {
        const t = {};
        const row = id => (t[id] = t[id] || { id, made: 0, lost: 0, start: 0, err: 0 });
        races.forEach(r => (r.overtakes || []).forEach(e => {
            if (e.kind === 'pass') { row(e.by).made++; row(e.on).lost++; }
            else if (e.kind === 'start') { row(e.by).start++; row(e.on); }
            else { row(e.by).err++; row(e.on); }
        }));
        return Object.values(t).map(r => ({ ...r, bal: r.made - r.lost }))
            .sort((a, b) => b.made - a.made || b.bal - a.bal || b.start - a.start);
    }

    /** De qué temporada se muestra el ranking: la actual si ya tiene, si no la última que tenga. */
    function source(state) {
        const has = rs => (rs || []).some(r => r.overtakes && r.overtakes.length);
        if (has(state.races)) return { races: state.races, drivers: state.drivers, label: null };
        const s = (state.pastSeasons || []).find(x => has(x.races));
        return s ? { races: s.races, drivers: s.drivers || [], label: seasonLabel(s) } : null;
    }

    function rankingHTML(state) {
        const src = source(state);
        if (!src) return `<div class="card-inset p-6 text-center text-sm text-gray-400">Aparece cuando haya carreras con recorrido (las del plugin del servidor o con repetición).</div>`;
        const who = lookup(src.drivers);
        const races = src.races.filter(r => r.overtakes && r.overtakes.length);
        const rows = totals(races);
        const king = rows[0];
        const max = Math.max(1, ...rows.map(r => r.made));
        const me = id => App.me.is(id) ? App.me.tag() : '';
        const bal = b => b > 0 ? `<span class="text-green-400">▲${b}</span>` : b < 0 ? `<span class="text-red-400">▼${-b}</span>` : '<span class="text-gray-500">=</span>';
        return `
        ${src.label ? `<div class="text-[11px] font-bold uppercase tracking-wider text-amber-300">De la ${escapeHTML(src.label)} · todavía no hay carreras con recorrido en esta</div>` : ''}
        ${king && king.made ? `<div class="ot-king">${badge(who(king.id))}<div class="min-w-0"><div class="text-[11px] font-black uppercase tracking-widest text-yellow-300">👑 Rey del adelantamiento</div><div class="font-racing text-2xl font-black text-white uppercase leading-none truncate">${escapeHTML(who(king.id).name)}</div></div><div class="ml-auto text-right"><div class="font-racing text-4xl font-black text-yellow-300 leading-none">${king.made}</div><div class="text-[10px] font-black tracking-widest text-gray-300">PASADAS</div></div></div>` : ''}
        <div class="overflow-x-auto"><table class="w-full text-left border-collapse text-xs sm:text-sm">
            <thead><tr class="table-head">
                <th class="py-2 px-2">Piloto</th>
                <th class="py-2 px-2 text-right">Pasó</th>
                <th class="py-2 px-2 text-right" title="Cuántas veces lo pasaron">Lo pasaron</th>
                <th class="py-2 px-2 text-right">Balance</th>
                <th class="py-2 px-2 text-right hidden sm:table-cell" title="Lugares ganados en la largada">Largada</th>
            </tr></thead>
            <tbody>${rows.map(r => { const d = who(r.id); return `
                <tr class="border-b border-f1-border/50 last:border-0">
                    <td class="py-2 px-2"><span class="inline-flex items-center gap-2 min-w-0 whitespace-nowrap">${badge(d)}<span class="font-semibold text-white">${escapeHTML(d.name)}</span>${me(r.id)}</span></td>
                    <td class="py-2 px-2 text-right font-bold text-white whitespace-nowrap">${r.made}<span class="ot-bar hidden sm:inline-block" style="width:${Math.round(r.made / max * 40)}px"></span></td>
                    <td class="py-2 px-2 text-right text-gray-400">${r.lost}</td>
                    <td class="py-2 px-2 text-right font-bold">${bal(r.bal)}</td>
                    <td class="py-2 px-2 text-right text-gray-400 hidden sm:table-cell">${r.start ? '+' + r.start : '—'}</td>
                </tr>`; }).join('')}
            </tbody></table></div>
        <div class="flex flex-wrap gap-2 items-center"><span class="text-[11px] text-gray-500">Dónde se pasó en cada carrera:</span>${races.map(r => `<button type="button" data-action="overtakes-open" data-id="${escapeHTML(r.id)}" class="btn btn-ghost btn-sm">⚔ ${escapeHTML(App.utils.shortCircuit ? App.utils.shortCircuit(r.circuit) : r.circuit)}${r.heat ? ` C${r.heat}` : ''} <span class="text-gray-500">${r.overtakes.filter(e => e.kind === 'pass').length}</span></button>`).join('')}</div>
        <p class="text-[11px] text-gray-500">Cuenta cuando un auto queda adelante de otro en pista y se mantiene ahí 4 segundos. No cuentan las vueltas sacadas, ni pasar a alguien que se quedó (trompo, salida o boxes). La largada va aparte.</p>`;
    }

    // ------------------------------------------------------------------
    // Ventana de una carrera
    // ------------------------------------------------------------------
    /** Zona caliente: el tramo de la vuelta (1/20) donde más se pasó, si hay suficientes. */
    function hotZone(evs) {
        const BINS = 20, bins = Array(BINS).fill(0);
        evs.forEach(e => bins[Math.floor(e.f * BINS) % BINS]++);
        // se suman de a dos tramos seguidos (una curva puede caer justo en el borde)
        let best = -1, bi = 0;
        for (let i = 0; i < BINS; i++) { const v = bins[i] + bins[(i + 1) % BINS]; if (v > best) { best = v; bi = i; } }
        if (best < 3) return null;
        const inZone = e => { const b = Math.floor(e.f * BINS) % BINS; return b === bi || b === (bi + 1) % BINS; };
        const center = ((bi + 1) / BINS) % 1;
        const where = center > 0.8 ? 'antes de la recta principal' : center < 0.2 ? 'en el arranque de la vuelta, después de la recta' : 'a mitad de vuelta';
        return { n: best, inZone, where };
    }

    function body(race, who, rec, evs, hot) {
        const start = (race.overtakes || []).filter(e => e.kind === 'start').length;
        const list = evs.map((e, i) => { const a = who(e.by), b = who(e.on); return `
            <div class="ot-ev ${i >= 8 ? 'hidden ot-more' : ''}">
                <span class="ot-lap">V${e.lap}</span>${badge(a)}
                <span class="min-w-0 flex-1 truncate"><b class="text-white">${escapeHTML(a.name)}</b> <span class="text-gray-400">pasó a</span> <b class="text-white">${escapeHTML(b.name)}</b></span>
                ${e.kind === 'error' ? '<span class="ot-tag ot-tag-err" title="El otro se había quedado (trompo, salida o boxes)">se quedó</span>' : hot && hot.inZone(e) ? '<span class="ot-tag">🔥</span>' : ''}
                ${rec ? `<button type="button" data-action="race-play-at" data-id="${escapeHTML(race.id)}" data-t="${e.t}" data-follow="${escapeHTML(e.by)}" class="ot-play" title="Ver ese momento" aria-label="Ver ese momento">▶</button>` : ''}
            </div>`; }).join('');
        return `<div class="space-y-3">
            ${rec ? '<canvas class="ot-map" width="1000" height="640"></canvas>' : ''}
            ${hot ? `<div class="ot-hot">🔥 <span>La zona caliente está <b>${hot.where}</b> (marcada en el mapa): <b>${hot.n} de ${evs.length}</b> pasadas fueron ahí.</span></div>` : ''}
            ${start ? `<div class="text-[11px] text-gray-400">🚦 En la largada hubo ${start} ${start === 1 ? 'cambio' : 'cambios'} de lugar (no entran en la lista).</div>` : ''}
            <div class="space-y-1.5">${list || '<p class="text-sm text-gray-400">No hubo adelantamientos en pista.</p>'}</div>
            ${evs.length > 8 ? `<div class="text-center"><button type="button" data-action="overtakes-more" class="btn btn-ghost btn-sm">Ver las ${evs.length} pasadas</button></div>` : ''}
            ${rec ? '<p class="text-[11px] text-gray-500">Tocá ▶ y se abre “Ver carrera” unos segundos antes, siguiendo al que pasó.</p>' : ''}
        </div>`;
    }

    function drawMap(canvas, rec, evs, who, hot) {
        const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height, R = rec.ref;
        let a = 1e9, b = -1e9, e1 = 1e9, f = -1e9;
        R.forEach(([x, z]) => { a = Math.min(a, x); b = Math.max(b, x); e1 = Math.min(e1, z); f = Math.max(f, z); });
        const S = Math.min((W - 60) / (b - a || 1), (H - 60) / (f - e1 || 1));
        const ox = (W - (b - a) * S) / 2, oz = (H - (f - e1) * S) / 2, X = x => ox + (x - a) * S, Z = z => oz + (z - e1) * S;
        c.fillStyle = '#0b0c10'; c.fillRect(0, 0, W, H);
        let hx = 0, hz = 0;
        if (hot) {
            const zs = evs.filter(hot.inZone);
            hx = zs.reduce((s, e) => s + X(e.x), 0) / zs.length; hz = zs.reduce((s, e) => s + Z(e.z), 0) / zs.length;
            const g = c.createRadialGradient(hx, hz, 5, hx, hz, 110);
            g.addColorStop(0, 'rgba(225,6,0,.55)'); g.addColorStop(1, 'rgba(225,6,0,0)');
            c.fillStyle = g; c.fillRect(0, 0, W, H);
        }
        c.beginPath(); R.forEach(([x, z], i) => i ? c.lineTo(X(x), Z(z)) : c.moveTo(X(x), Z(z))); c.closePath();
        c.lineJoin = 'round';
        c.strokeStyle = '#2a2d36'; c.lineWidth = 26; c.stroke();
        c.strokeStyle = '#3a3e4a'; c.lineWidth = 18; c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; c.stroke();
        if (rec.finish) {
            const fx = X(rec.finish.x), fz = Z(rec.finish.z);
            for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#fff' : '#111'; c.fillRect(fx - 10 + i * 5, fz - 10 + j * 5, 5, 5); }
        }
        evs.forEach((e, i) => {
            const col = who(e.by).color, x = X(e.x) + ((i * 7) % 11 - 5), z = Z(e.z) + ((i * 5) % 11 - 5);
            c.shadowColor = col; c.shadowBlur = 12;
            c.beginPath(); c.arc(x, z, 9, 0, Math.PI * 2); c.fillStyle = col; c.fill();
            c.shadowBlur = 0; c.lineWidth = 2; c.strokeStyle = e.kind === 'error' ? '#f87171' : '#fff'; c.stroke();
        });
        if (hot) { c.font = '800 24px Inter, system-ui, sans-serif'; c.fillStyle = '#fff'; c.fillText('🔥 ' + hot.n, Math.min(W - 80, hx + 36), Math.max(30, hz - 36)); }
    }

    async function open(raceId) {
        const found = findRace(raceId);
        if (!found || !found.race.overtakes) return;
        const { race, drivers } = found;
        const who = lookup(drivers);
        const evs = race.overtakes.filter(e => e.kind !== 'start');
        const hot = hotZone(evs);
        App.ui.openModal({
            id: 'overtakes', size: 'lg', accent: 'bg-f1-red',
            title: `⚔ ${App.utils.shortCircuit ? App.utils.shortCircuit(race.circuit) : race.circuit}${race.heat ? ` C${race.heat}` : ''}`,
            body: '<div class="ot-root text-sm text-gray-400">Cargando…</div>'
        });
        let rec = null;
        if (race.recorrido) {
            try { const r = await fetch(race.recorrido, { cache: 'force-cache' }); if (r.ok) rec = await r.json(); } catch (e) { /* sin mapa */ }
        }
        const root = document.querySelector('[data-modal="overtakes"] .ot-root');
        if (!root) return;
        root.outerHTML = body(race, who, rec, evs, hot);
        const cv = document.querySelector('[data-modal="overtakes"] .ot-map');
        if (cv && rec) drawMap(cv, rec, evs, who, hot);
    }

    App.ui.on('overtakes-open', el => open(el.dataset.id));
    App.ui.on('overtakes-more', el => {
        document.querySelectorAll('[data-modal="overtakes"] .ot-more').forEach(n => n.classList.remove('hidden'));
        el.remove();
    });

    App.views = App.views || {};
    App.views.overtakes = { rankingHTML, open, totals, available: race => !!(race && race.overtakes && race.overtakes.length) };
})(window.App = window.App || {});
