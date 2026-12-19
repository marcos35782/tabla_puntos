/**
 * Calculadora de posiciones: qué necesitás en la próxima carrera para pasar a otro piloto.
 * Las cuentas las hace App.scoring.positionScenarios (puntos y desempate reales de la tabla).
 */
(function (App) {
    'use strict';
    const MODAL = 'calc-modal';
    const { escapeHTML } = App.utils;
    let sel = { me: null, rival: null };

    const ord = n => `${n}º`;

    /** Elección inicial: vos ("Soy yo") contra el que tenés justo adelante. */
    function defaults(state) {
        const st = App.scoring.calculateStandings(state);
        const meId = (App.me && App.me.id) || (st[1] || st[0] || {}).id;
        const idx = st.findIndex(d => d.id === meId);
        const rival = st[idx > 0 ? idx - 1 : 1] || st[0];
        return { me: meId, rival: rival && rival.id };
    }

    function rowText(r, res) {
        if (r.status === 'always') return 'Lo pasás pase lo que pase';
        if (r.status === 'never') return 'No te alcanza, aunque abandone';
        let t = r.rivalFrom === 'dnf' ? 'Solo si abandona'
            : `Si termina ${ord(r.rivalFrom)}${r.rivalFrom < res.field ? ' o peor' : ' o abandona'}`;
        if (r.tieAt) t += ` (si sale ${ord(r.tieAt)} empatan y gana ${escapeHTML(res.rival.name)} por desempate)`;
        return t;
    }

    function body(state) {
        if (!sel.me || !sel.rival) sel = defaults(state);
        const st = App.scoring.calculateStandings(state);
        const opts = id => st.map(d => `<option value="${escapeHTML(d.id)}" ${d.id === id ? 'selected' : ''}>${escapeHTML(d.name)} · ${d.points}</option>`).join('');
        const res = App.scoring.positionScenarios(state, sel.me, sel.rival);
        const next = res ? (res.twoRaces ? `en la próxima carrera (Carrera ${res.nextHeat})` : 'en la próxima fecha') : '';
        const badge = s => s === 'always' ? '<span class="calc-badge calc-ok">seguro</span>'
            : s === 'never' ? '<span class="calc-badge calc-no">no alcanza</span>' : '<span class="calc-badge calc-dep">depende</span>';
        return `
            <p class="text-sm text-gray-400 mb-3">Qué necesitás ${next || 'en la próxima fecha'} para pasar a otro piloto.</p>
            <div class="grid grid-cols-2 gap-3 mb-3">
                <label><span class="field-label">Soy</span><select class="input" data-change="calc-me">${opts(sel.me)}</select></label>
                <label><span class="field-label">Quiero pasar a</span><select class="input" data-change="calc-rival">${opts(sel.rival)}</select></label>
            </div>
            ${!res ? '<p class="text-sm text-gray-400">Elegí un rival distinto.</p>' : `
            <p class="text-sm text-white mb-2">${res.gap >= 0 ? `Le sacás <strong>${res.gap}</strong>` : `Te saca <strong>${-res.gap}</strong>`} ${Math.abs(res.gap) === 1 ? 'punto' : 'puntos'}.</p>
            <div class="calc-list">${res.rows.map(r => `
                <div class="calc-row">
                    <span class="calc-pos">Salís ${ord(r.position)}</span>
                    <span class="calc-txt">${rowText(r, res)}</span>
                    ${badge(r.status)}
                </div>`).join('')}</div>`}
            <p class="text-[11px] text-gray-500 mt-3">Si empatan en puntos, gana el que tiene más victorias, después más 2º puestos, y así. No cuenta pole, vuelta rápida ni remontada.</p>`;
    }

    function refresh() {
        const wrap = document.querySelector(`[data-modal="${MODAL}"] .modal-body`);
        if (wrap) wrap.innerHTML = body(App.store.state);
    }

    function open() {
        const state = App.store.state;
        sel = defaults(state);
        App.ui.openModal({ id: MODAL, title: 'Calculadora', body: body(state), size: 'md' });
    }

    /** Se muestra mientras la temporada está en juego. */
    function available(state) {
        return (state.races || []).length > 0 && !App.scoring.seasonFinished(state);
    }

    App.ui.on('calc-open', open);
    App.ui.onChange('calc-me', el => { sel.me = el.value; refresh(); });
    App.ui.onChange('calc-rival', el => { sel.rival = el.value; refresh(); });

    App.views = App.views || {};
    App.views.calculator = { open, available, body };
})(window.App = window.App || {});
