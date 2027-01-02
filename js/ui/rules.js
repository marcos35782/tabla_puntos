/**
 * Reglamento: una parte se arma sola con la configuración real del campeonato (puntos, extras,
 * desempates, licencia) y el resto es texto libre que la dirección de carrera edita desde Admin → Torneo
 * (config/rules.md en el repo).
 */
(function (App) {
    'use strict';

    const { escapeHTML } = App.utils;

    /** Markdown mínimo: ## títulos, listas con "-", **negrita**, _cursiva_ y párrafos. */
    function markdown(text) {
        const inline = s => escapeHTML(s)
            .replace(/\*\*(.+?)\*\*/g, '<strong class="text-white">$1</strong>')
            .replace(/(^|\s)_(.+?)_(?=\s|$|[.,;:!?])/g, '$1<em>$2</em>');
        const out = [];
        let list = null;
        let para = [];
        const flushPara = () => { if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; } };
        const flushList = () => { if (list) { out.push(`<ul>${list.map(li => `<li>${inline(li)}</li>`).join('')}</ul>`); list = null; } };
        for (const raw of String(text || '').split(/\r?\n/)) {
            const line = raw.trim();
            if (!line) { flushPara(); flushList(); continue; }
            const h = /^(#{1,3})\s+(.*)$/.exec(line);
            if (h) {
                flushPara(); flushList();
                out.push(`<h3 class="rules-h">${inline(h[2])}</h3>`);
                continue;
            }
            const li = /^[-*•]\s+(.*)$/.exec(line);
            if (li) { flushPara(); (list = list || []).push(li[1]); continue; }
            flushList();
            para.push(line);
        }
        flushPara(); flushList();
        return out.join('');
    }

    function autoRules(state) {
        const r = state.rules || {};
        const cfg = App.config;
        const pts = state.pointsSystem || [];
        const pole = r.poleBonus !== undefined ? r.poleBonus : true;
        const fl = r.fastestLapBonus !== undefined ? r.fastestLapBonus : true;
        const pct = Math.round((r.dnfMinLapsPct ?? 0.5) * 100);
        const table = pts.map((p, i) => `<div class="rules-pt"><span>${i + 1}º</span><b>${p}</b></div>`).join('');
        return `
            <h3 class="rules-h">Puntos</h3>
            <div class="rules-pts">${table}</div>
            <ul>
                ${pole ? `<li><strong class="text-white">+${cfg.BONUS_POINT_VALUE || 1}</strong> por la pole position (si después corre la carrera).</li>` : ''}
                ${fl ? `<li><strong class="text-white">+${cfg.BONUS_POINT_VALUE || 1}</strong> por la vuelta más rápida, si termina entre los ${cfg.FASTEST_LAP_TOP_N || 10} primeros.</li>` : ''}
                ${r.finishBonus ? `<li><strong class="text-white">+${cfg.BONUS_POINT_VALUE || 1}</strong> por terminar la carrera.</li>` : ''}
                ${r.comebackBonus ? `<li><strong class="text-white">+${cfg.BONUS_POINT_VALUE || 1}</strong> por la mejor remontada: el que más puestos ganó desde la largada (si hay empate, suman todos).</li>` : ''}
                ${r.cleanBonus ? `<li><strong class="text-white">+${cfg.BONUS_POINT_VALUE || 1}</strong> por carrera limpia: terminar con ${r.cleanMaxPoints ? `${r.cleanMaxPoints} punto${r.cleanMaxPoints === 1 ? '' : 's'} de incidente o menos` : 'cero puntos de incidente'}.</li>` : ''}
                <li>Para clasificar hay que completar al menos el <strong class="text-white">${pct}%</strong> de las vueltas del ganador; si no, cuenta como abandono.</li>
            </ul>
            <h3 class="rules-h">Puntos de incidente</h3>
            <ul>
                <li>Cada golpe registrado por el servidor suma puntos de incidente según la velocidad del impacto: <strong class="text-white">1</strong> (roce, menos de 25 km/h), <strong class="text-white">2</strong> (golpe, de 25 a 59 km/h) o <strong class="text-white">4</strong> (choque fuerte, 60 km/h o más).</li>
                <li>Cuentan los toques con otros autos (suman los dos pilotos) y contra el muro. Se cuentan por carrera.</li>
                <li>Llegar a <strong class="text-white">${r.incidentLimit || 12}</strong> puntos en una carrera pasa a revisión del comisario.</li>
            </ul>
            ${r.racesPerRound === 2 ? `
            <h3 class="rules-h">Formato: dos carreras por fecha</h3>
            <ul>
                <li><strong class="text-white">Carrera 1:</strong> larga según la clasificación.</li>
                <li><strong class="text-white">Carrera 2:</strong> grilla invertida según cómo terminó la Carrera 1${r.race2 && r.race2.reverseGrid !== 'all' ? ` (se invierten los ${r.race2.reverseGrid} primeros)` : ' (el ganador larga último y los que abandonaron largan adelante)'}.</li>
                ${r.race2 && r.race2.pointsSystem ? `<li>Puntos de la Carrera 2: ${r.race2.pointsSystem.map((p, i) => `${i + 1}º ${p}`).join(' · ')}.</li>` : '<li>Las dos carreras dan los mismos puntos.</li>'}
                <li>La pole suma solo en la Carrera 1${r.race2 && r.race2.fastestLapBonus === false ? '; la vuelta rápida también' : '; la vuelta rápida suma en las dos'}.</li>
            </ul>` : ''}
            <h3 class="rules-h">Desempate</h3>
            <p>Si dos pilotos terminan con los mismos puntos, gana el que tiene más victorias; si siguen iguales, más 2º puestos, después más 3º, y así.</p>
            <h3 class="rules-h">Licencia</h3>
            <p>Cada piloto arranca con <strong class="text-white">${cfg.LICENSE_MAX} puntos de licencia</strong>. Las sanciones y los puntos de licencia de cada uno se ven en su ficha.</p>`;
    }

    function render(state) {
        const el = document.getElementById('rules-container');
        if (!el) return;
        const text = (state.rules && state.rules.text) || '';
        el.innerHTML = `
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <article class="card p-5 rules">
                <div class="flex items-center gap-2 mb-1">
                    <span class="w-1.5 h-6 bg-f1-red rounded-full"></span>
                    <h2 class="font-racing text-xl font-black uppercase text-white">Cómo se puntúa</h2>
                </div>
                <p class="text-xs text-gray-500 mb-2">Se arma solo con la configuración del campeonato: siempre coincide con la tabla.</p>
                ${autoRules(state)}
            </article>
            <article class="card p-5 rules">
                <div class="flex items-center gap-2 mb-1">
                    <span class="w-1.5 h-6 bg-f1-gold rounded-full"></span>
                    <h2 class="font-racing text-xl font-black uppercase text-white">Reglamento</h2>
                </div>
                ${text.trim() ? markdown(text) : '<p class="text-sm text-gray-400">Todavía no hay reglamento escrito. La dirección de carrera lo carga desde Admin → Torneo.</p>'}
            </article>
        </div>`;
    }

    App.views = App.views || {};
    App.views.rules = { render, markdown };
})(window.App = window.App || {});
