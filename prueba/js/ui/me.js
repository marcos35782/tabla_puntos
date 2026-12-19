/**
 * "Soy yo": cada visitante elige su piloto (se guarda solo en su navegador)
 * y la página lo resalta en la tabla, la parrilla y las estadísticas.
 */
(function (App) {
    'use strict';

    const KEY = App.config.ME_KEY;

    function read() {
        try { return localStorage.getItem(KEY) || null; } catch (e) { return null; }
    }

    let current = read();

    /** Id del piloto elegido, solo si sigue existiendo en el campeonato. */
    function id() {
        if (!current) return null;
        return (App.store.state.drivers || []).some(d => d.id === current) ? current : null;
    }

    function set(driverId) {
        current = driverId || null;
        try {
            if (current) localStorage.setItem(KEY, current);
            else localStorage.removeItem(KEY);
        } catch (e) { /* modo privado: queda solo por esta visita */ }
    }

    const is = driverId => !!driverId && driverId === id();
    const tag = (extra = '') => `<span class="me-tag ${extra}" title="Sos vos">VOS</span>`;

    // El cara a cara se vuelve a armar: vos contra tu rival más cercano
    const resetDuel = () => App.views.stats && App.views.stats.resetH2H && App.views.stats.resetH2H();

    App.ui.on('me-set', el => {
        set(el.dataset.id);
        resetDuel();
        const d = App.store.state.drivers.find(x => x.id === el.dataset.id);
        App.ui.toast(`Listo, ${d ? d.name : 'tu piloto'} queda resaltado en toda la página.`, 'success');
        App.app.render();
        App.views.driverModal.open(el.dataset.id);
    });

    App.ui.on('me-clear', el => {
        set(null);
        resetDuel();
        App.app.render();
        if (el.dataset.id) App.views.driverModal.open(el.dataset.id);
    });

    App.me = { get id() { return id(); }, set, is, tag };
})(window.App = window.App || {});
