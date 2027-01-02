/**
 * Resumen de temporada de cada piloto, estilo historias (tipo Spotify Wrapped).
 * Los datos salen de App.stats.seasonWrapped; acá se arman las tarjetas, se pasan tocando
 * y la última se descarga como imagen vertical (1080x1920) para historias.
 */
(function (App) {
    'use strict';
    const { escapeHTML } = App.utils;
    const MODAL = 'wrapped';
    let cards = [], k = 0, current = null;

    // ---------- utilidades de color ----------
    function hex(c) { return /^#[0-9a-f]{6}$/i.test(String(c)) ? c : '#f97316'; }
    function mix(a, b, t) {
        const p = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16));
        const [r1, g1, b1] = p(hex(a)), [r2, g2, b2] = p(hex(b));
        const m = (x, y) => Math.round(x + (y - x) * t).toString(16).padStart(2, '0');
        return `#${m(r1, r2)}${m(g1, g2)}${m(b1, b2)}`;
    }
    const lum = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex(c).slice(i, i + 2), 16) / 255); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    /** Color de acento legible sobre fondo oscuro. */
    const accentOf = c => (lum(c) < 0.35 ? mix(c, '#ffffff', 0.35) : hex(c));
    const ord = n => `${n}º`;
    const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
    const short = c => String(c || '').replace(/^GP de /, '');

    // ---------- fondos (SVG) ----------
    let uid = 0;
    function dots(col, side = 'right') {
        const id = `wd${++uid}`;
        const g = side === 'right' ? 'x1="0" y1="0" x2="1" y2="0"' : 'x1="1" y1="0" x2="0" y2="0"';
        return `<defs><pattern id="${id}" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><circle cx="7" cy="7" r="2.6" fill="${col}"/></pattern>
            <linearGradient id="${id}g" ${g}><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>
            <mask id="${id}m"><rect width="300" height="533" fill="url(#${id}g)"/></mask></defs>
            <rect width="300" height="533" fill="url(#${id})" mask="url(#${id}m)" opacity=".5"/>`;
    }
    const blades = (x, cols) => cols.map((c, i) => `<polygon points="${x + i * 34},533 ${x + i * 34 + 46},533 ${x + i * 34 + 150},150 ${x + i * 34 + 140},150" fill="${c}"/>`).join('');
    function checker(y, o) {
        let s = '';
        for (let i = 0; i < 20; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) s += `<rect x="${i * 15}" y="${y + j * 15}" width="15" height="15" fill="#fff" opacity="${o}"/>`;
        return s;
    }
    function speed(col) {
        let s = '';
        for (let i = 0; i < 7; i++) { const y = 60 + i * 24; s += `<line x1="${-20 + i * 8}" y1="${y}" x2="${120 + i * 14}" y2="${y - 40}" stroke="${col}" stroke-width="2" opacity=".35"/>`; }
        return s;
    }

    // ---------- tarjetas ----------
    function build(w, assets) {
        const acc = accentOf(w.color);
        const deep = mix(w.color, '#050507', 0.86);
        const trio = [acc, '#facc15', '#ffffff'];
        const car = assets.car ? `<img class="wr-car" src="${escapeHTML(assets.car)}" alt="">` : '';
        const fig = assets.fig ? `<img class="wr-fig" src="${escapeHTML(assets.fig)}" alt="">` : '';
        const num = w.number ? `#${escapeHTML(w.number)}` : '';
        const out = [];
        const add = (svg, html, extra = '') => out.push({ acc, bg: deep, svg, html, extra });

        add(dots(acc) + blades(226, trio) + (w.number ? `<text x="-10" y="250" font-size="230" font-weight="800" font-style="italic" fill="none" stroke="${acc}" stroke-opacity=".35" stroke-width="2">${escapeHTML(w.number)}</text>` : ''),
            `<div class="wr-k">Tu ${escapeHTML(w.season.toLowerCase())}</div>
             <div class="wr-t1 wr-xl">${escapeHTML(w.name)}</div>
             <div class="wr-t2">${plural(w.myRounds, 'fecha', 'fechas')}${w.laps ? `, ${w.laps} vueltas` : ''}${w.rival ? ` y una cuenta pendiente con ${escapeHTML(w.rival.name)}` : ''}. Esta fue tu temporada.</div>
             <span class="wr-chip">${[num, escapeHTML(w.team || '')].filter(Boolean).join(' · ') || 'Piloto'}</span>`, car + fig);

        if (w.champion) {
            add(checker(0, .14) + checker(503, .14) + dots('#facc15'),
                `<div class="wr-trophy">🏆</div><div class="wr-k">Campeón</div>
                 <div class="wr-t1" style="margin-top:12px">${w.points} puntos</div>
                 <div class="wr-t2">${w.lead ? `Le ganaste el campeonato a ${escapeHTML(w.lead.name)} por ${w.lead.gap} ${w.lead.gap === 1 ? 'punto' : 'puntos'}.` : 'Nadie pudo con vos.'}</div>
                 <span class="wr-chip">Campeón ${escapeHTML(w.season)}</span>`, car);
        } else {
            const ctx = w.podiumGap !== null && w.podiumGap > 0 ? `A ${w.podiumGap} ${w.podiumGap === 1 ? 'punto' : 'puntos'} del podio del campeonato.`
                : w.ahead ? `A ${w.ahead.gap} de ${escapeHTML(w.ahead.name)}.` : '';
            add(speed(acc) + dots(acc) + checker(470, .12),
                `<div class="wr-k">Terminaste</div><div class="wr-huge">${ord(w.position)}</div>
                 <div class="wr-t1" style="margin-top:12px">${w.points} puntos</div>
                 <div class="wr-t2">${ctx}${w.scoredEvery ? ` Sumaste en ${w.races === 1 ? 'tu carrera' : `las ${w.races} carreras`}: nunca te fuiste en cero.` : ''}</div>`);
        }

        if (w.debut) {
            add(dots(acc, 'left') + checker(0, .1),
                `<div class="wr-k">Tu debut</div><div class="wr-t1 wr-xl">${escapeHTML(short(w.debut.circuit))}</div>
                 <div class="wr-huge wr-fill" style="font-size:88px;margin-top:8px">${w.debut.dnf ? 'DNF' : ord(w.debut.position)}</div>
                 <div class="wr-t2">Ahí empezó todo. Desde entonces corriste ${plural(w.races, 'carrera', 'carreras')}.</div>`);
        }

        if (w.wins > 0) {
            add(blades(226, [acc, '#facc15', acc]) + dots('#facc15', 'left'),
                `<div class="wr-k">Tus victorias</div><div class="wr-huge wr-fill">${w.wins}</div>
                 <div class="wr-t2">${w.winRaces.map(c => escapeHTML(short(c))).join(' · ')}</div>
                 <span class="wr-chip">${w.wins === 1 ? 'Ganador' : 'Ganador serial'}</span>`);
        }

        if (w.poles > 0) {
            add(speed('#facc15') + checker(470, .12),
                `<div class="wr-k">Rey de la clasificación</div><div class="wr-huge">${w.poles}</div>
                 <div class="wr-t1" style="margin-top:12px">${w.poles === 1 ? 'Pole' : 'Poles'}</div>
                 <div class="wr-t2">${w.poleRaces.map(c => escapeHTML(short(c))).join(' · ')}</div>`);
        }

        if (w.best) {
            const b = w.best;
            const extras = [b.pole && 'pole', b.fastestLap && 'vuelta rápida'].filter(Boolean);
            add(`<path d="M-20 420 C 60 300, 120 470, 190 330 S 300 210, 330 260" fill="none" stroke="${acc}" stroke-width="18" stroke-opacity=".2" stroke-linecap="round"/>
                 <path d="M-20 420 C 60 300, 120 470, 190 330 S 300 210, 330 260" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="10 10" stroke-opacity=".5"/>` + dots(acc),
                `<div class="wr-k">Tu mejor carrera</div><div class="wr-huge wr-fill">${b.dnf ? 'DNF' : ord(b.position)}</div>
                 <div class="wr-t1" style="margin-top:12px">${escapeHTML(short(b.label))}</div>
                 <div class="wr-t2">${extras.length ? `Con ${extras.join(' y ')} incluida${extras.length > 1 ? 's' : ''}: ` : ''}${b.points} puntos, tu mejor cosecha del año.</div>
                 ${extras.length ? `<span class="wr-chip">+ ${extras.join(' + ').toUpperCase()}</span>` : ''}`);
        }

        if (w.rival) {
            const r = w.rival;
            const msg = r.won > r.lost ? `Le ganaste ${r.won} de ${r.meetings} cruces.` : r.won < r.lost ? `Te ganó ${r.lost} de ${r.meetings} cruces.` : `Empataron ${r.won} a ${r.lost} en los cruces.`;
            const table = r.gap > 0 ? `Terminó ${r.gap} ${r.gap === 1 ? 'punto' : 'puntos'} arriba tuyo en la tabla.` : r.gap < 0 ? `Le sacaste ${-r.gap} ${-r.gap === 1 ? 'punto' : 'puntos'} en la tabla.` : 'Terminaron empatados en puntos.';
            add(`<polygon points="0,0 300,0 300,150 0,230" fill="#9ca3af" opacity=".14"/><polygon points="0,230 300,150 300,533 0,533" fill="${acc}" opacity=".14"/>
                 <line x1="0" y1="230" x2="300" y2="150" stroke="#fff" stroke-width="3"/><text x="150" y="208" text-anchor="middle" font-size="56" font-weight="800" font-style="italic" fill="#fff" opacity=".92">VS</text>`,
                `<div class="wr-k">Tu rival</div><div class="wr-t1 wr-xl">${escapeHTML(r.name)}</div>
                 <div class="wr-t2"><b class="wr-score">${r.won} – ${r.lost}</b> ${msg} Terminaron pegados ${plural(r.adjacent, 'vez', 'veces')}. ${table}</div>
                 <span class="wr-chip">${r.won >= r.lost ? 'Que no se te escape' : 'Revancha pendiente'}</span>`);
        }

        if (w.victim) {
            const v = w.victim;
            add(blades(226, [acc, mix(acc, '#000000', 0.5), acc]) + dots(acc, 'left'),
                `<div class="wr-k">Tu víctima favorita</div><div class="wr-t1 wr-xl">${escapeHTML(v.name)}</div>
                 <div class="wr-huge wr-fill" style="font-size:96px;margin-top:8px">${v.won}–${v.lost}</div>
                 <div class="wr-t2">${v.lost === 0 ? 'Le ganaste en todas las carreras que corrieron juntos.' : `Le ganaste ${v.won} de ${v.meetings}.`}${w.victim2 ? ` A ${escapeHTML(w.victim2.name)}, ${w.victim2.won} a ${w.victim2.lost}.` : ''}</div>`);
        }

        {
            const all = w.finished === w.races;
            const pods = w.podiumRaces.length;
            add(checker(0, .08) + dots(acc, 'left'),
                `<div class="wr-k">${all ? 'Siempre llegaste' : 'Regularidad'}</div><div class="wr-huge">${w.finished}/${w.races}</div>
                 <div class="wr-t1" style="margin-top:12px">Terminadas</div>
                 <div class="wr-t2">${w.worst ? `Nunca peor que ${ord(w.worst)}. ` : ''}${w.dnfs ? `${plural(w.dnfs, 'abandono', 'abandonos')}. ` : ''}${pods ? `${plural(pods, 'podio', 'podios')}${pods <= 4 ? `: ${w.podiumRaces.map(p => `${escapeHTML(short(p.circuit))} (${ord(p.position)})`).join(', ')}` : ''}.` : ''}</div>`);
        }

        if (w.awards && w.awards.length) {
            const quips = { clean: 'Manejaste como un caballero.', crash: 'Donde había lío, estabas vos.', wall: 'Los muros te conocen por tu nombre.',
                overtakes: 'Nadie te frenaba en carrera.', steady: 'Vueltas calcadas, una tras otra.', quali: 'Los sábados eran tuyos.',
                fl: 'Cuando apretabas, nadie andaba más rápido.', dnf: 'La próxima va a ser mejor.' };
            const list = w.awards.slice(0, 4);
            add(checker(0, .1) + speed(acc) + dots(acc, 'left'),
                `<div class="wr-k">${list.length === 1 ? 'Tu premio' : 'Tus premios'}</div>
                 <div class="wr-t1" style="margin-top:4px">${list.length === 1 ? escapeHTML(list[0].title) : `${list.length} premios`}</div>
                 <div class="wr-awards">${list.map(a => `<div class="wr-award"><span class="wr-medal">${a.emoji}</span><div><b>${escapeHTML(a.title)}${a.shared ? ' <small>(compartido)</small>' : ''}</b><small>${escapeHTML(a.mine.text)}</small></div></div>`).join('')}</div>
                 <div class="wr-t2">${list.length === 1 ? quips[list[0].key] : quips[list[0].key] + ' ' + quips[list[1].key]}</div>`);
        }

        if (w.ratings) {
            const R = w.ratings, names = { pace: 'Ritmo', quali: 'Clasificación', consistency: 'Regularidad', clean: 'Limpieza', racecraft: 'Carrera' };
            const keys = Object.keys(names).filter(x => Number.isFinite(R[x])).sort((a, b) => R[b] - R[a]);
            add(`<g transform="translate(150 190) rotate(-6)"><rect x="-78" y="-110" width="156" height="214" rx="16" fill="#2a2108" stroke="#facc15" stroke-width="3"/>
                 <rect x="-66" y="-98" width="132" height="190" rx="10" fill="none" stroke="#facc15" stroke-opacity=".35"/>
                 <text x="-50" y="-40" font-size="58" font-weight="800" fill="#facc15">${R.overall}</text><text x="-50" y="-14" font-size="13" fill="#facc15" letter-spacing="2">GEN</text>
                 <text x="0" y="80" text-anchor="middle" font-size="18" font-weight="800" fill="#fff" letter-spacing="2">${escapeHTML(w.name.toUpperCase())}</text></g>` + dots('#ca8a04'),
                `<div class="wr-k">Tu carta</div>
                 <div class="wr-grid2">${keys.map((x, i) => `<span>${names[x]} ${i === 0 ? `<b>${R[x]}</b>` : R[x]}</span>`).join('')}</div>
                 <div class="wr-t2">Tu fuerte: ${names[keys[0]].toLowerCase()}${w.bestLap ? `. Tu mejor vuelta: ${App.utils.formatLapTime(w.bestLap.time)} en ${escapeHTML(short(w.bestLap.circuit))}` : ''}.</div>`);
        }

        const stats = [[ord(w.position), 'posición'], [w.points, 'puntos'], [w.wins ? w.wins : w.podiums, w.wins ? (w.wins === 1 ? 'victoria' : 'victorias') : 'podios'],
            [w.poles || w.fastestLaps, w.poles ? (w.poles === 1 ? 'pole' : 'poles') : 'v. rápidas'], [`${w.finished}/${w.races}`, 'terminadas'], [w.ratings ? w.ratings.overall : '—', 'carta']];
        const goal = w.champion ? '¿Bicampeón?' : w.rival && w.rival.gap > 0 ? `Objetivo: ${w.rival.name}` : w.ahead ? `Objetivo: ${w.ahead.name}` : 'A defender el lugar';
        add(checker(0, .14) + blades(170, trio) + dots(acc),
            `<div class="wr-k">Resumen · ${escapeHTML(w.season)}</div><div class="wr-t1" style="font-size:40px">${escapeHTML(w.name)} ${num}</div>
             <div class="wr-stats">${stats.map(s => `<div><b>${s[0]}</b><small>${s[1]}</small></div>`).join('')}</div>
             <div class="wr-row"><span class="wr-chip">${escapeHTML(goal)}</span>
             <button type="button" class="wr-dl" data-action="wrapped-download">${App.ui.icon('download')} Imagen para historias</button></div>`);
        return out;
    }

    // ---------- reproductor ----------
    function show() {
        const st = document.getElementById('wr-story');
        if (!st || !cards[k]) return;
        const c = cards[k];
        st.style.setProperty('--acc', c.acc);
        st.style.background = c.bg;
        st.querySelector('.wr-bg').innerHTML = c.svg;
        const pg = st.querySelector('.wr-page');
        pg.classList.remove('in'); void pg.offsetWidth;
        pg.innerHTML = c.html;
        pg.classList.add('in');
        st.querySelector('.wr-extra').innerHTML = c.extra;
        st.querySelectorAll('.wr-bars i').forEach((b, i) => b.classList.toggle('on', i <= k));
    }

    async function open(driverId) {
        const state = App.store.state;
        const w = App.stats.seasonWrapped(state, driverId, App.scoring);
        if (!w) return App.ui.toast('Este piloto no corrió en la temporada.', 'info');
        current = w;
        const driver = (state.drivers || []).find(d => d.id === driverId) || {};
        let fig = '';
        try { fig = (await App.views.garage.figureImage(driver)).src; } catch (e) { fig = ''; }
        const assets = { car: App.views.garage.carImageOf(driver), fig };
        cards = build(w, assets); k = 0;
        App.ui.openModal({
            id: MODAL, title: `${w.name} · ${w.season}`, size: 'sm', center: true,
            body: `<div id="wr-story" class="wr-story" data-action="wrapped-tap" role="button" aria-label="Siguiente tarjeta">
                    <div class="wr-bars">${cards.map(() => '<i></i>').join('')}</div>
                    <svg class="wr-bg" viewBox="0 0 300 533" preserveAspectRatio="xMidYMid slice" aria-hidden="true"></svg>
                    <div class="wr-extra"></div>
                    <div class="wr-page"></div>
                    <div class="wr-foot"><span>${App.utils.escapeHTML((App.store.state.brand && App.store.state.brand.name) || 'Villa Elite')}</span><span>Tocá para seguir</span></div>
                   </div>`
        });
        show();
    }

    App.ui.on('wrapped-open', el => open(el.dataset.id));
    App.ui.on('wrapped-tap', (el, e) => {
        if (e && e.target && e.target.closest && e.target.closest('[data-action="wrapped-download"]')) return;
        const r = el.getBoundingClientRect();
        const x = e && typeof e.clientX === 'number' ? e.clientX - r.left : r.width;
        k = x < r.width * 0.3 ? Math.max(0, k - 1) : Math.min(cards.length - 1, k + 1);
        show();
    });
    document.addEventListener('keydown', e => {
        if (!document.getElementById('wr-story')) return;
        if (e.key === 'ArrowRight') { k = Math.min(cards.length - 1, k + 1); show(); }
        if (e.key === 'ArrowLeft') { k = Math.max(0, k - 1); show(); }
    });

    // ---------- imagen para historias (1080x1920) ----------
    async function render(w) {
        const W = 1080, H = 1920, cv = document.createElement('canvas');
        cv.width = W; cv.height = H;
        const g = cv.getContext('2d');
        const acc = accentOf(w.color);
        if (App.views.share && App.views.share.waitFonts) await App.views.share.waitFonts();
        g.fillStyle = mix(w.color, '#050507', 0.86); g.fillRect(0, 0, W, H);
        // trama de puntos (más densa a la derecha)
        g.save(); g.translate(W / 2, H / 2); g.rotate(20 * Math.PI / 180); g.translate(-W, -H);
        for (let y = 0; y < H * 2; y += 50) for (let x = 0; x < W * 2; x += 50) {
            const gx = x - W / 2;
            g.globalAlpha = Math.max(0, Math.min(1, gx / W)) * 0.5;
            g.fillStyle = acc; g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fill();
        }
        g.restore(); g.globalAlpha = 1;
        // cuchillas
        [acc, '#facc15', '#ffffff'].forEach((c, i) => {
            const x = 610 + i * 122; g.fillStyle = c; g.beginPath();
            g.moveTo(x, H); g.lineTo(x + 165, H); g.lineTo(x + 540, 540); g.lineTo(x + 504, 540); g.closePath(); g.fill();
        });
        // bandera a cuadros arriba
        for (let i = 0; i < 20; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) { g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(i * 54, j * 54, 54, 54); }
        // auto
        const car = App.views.garage.carImageOf((App.store.state.drivers || []).find(d => d.id === w.id) || {});
        if (car) {
            try {
                const img = await App.views.garage.loadImage(car);
                const cw = 900, ch = cw * img.height / img.width;
                g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 40; g.shadowOffsetY = 20;
                g.drawImage(img, W - cw + 80, 330, cw, ch);
                g.shadowColor = 'transparent';
            } catch (e) { /* sin auto */ }
        }
        try {
            const fig = await App.views.garage.figureImage((App.store.state.drivers || []).find(d => d.id === w.id) || {});
            const fh = 480, fw = fh * fig.width / fig.height;
            g.drawImage(fig, 90, 250, fw, fh);
        } catch (e) { /* sin muñequito */ }
        const font = (s, w8 = 900, it = true) => `${it ? 'italic ' : ''}${w8} ${s}px "Titillium Web", "Inter", sans-serif`;
        g.fillStyle = acc; g.font = font(40, 800, false); g.fillText(`RESUMEN · ${w.season.toUpperCase()}`, 80, 900);
        g.fillStyle = '#fff'; g.font = font(130); g.fillText(w.name.toUpperCase(), 76, 1030);
        if (w.number) { g.fillStyle = acc; g.font = font(70); g.fillText(`#${w.number}`, 82, 1112); }
        const stats = [[ord(w.position), 'POSICIÓN'], [String(w.points), 'PUNTOS'], [String(w.wins || w.podiums), w.wins ? 'VICTORIAS' : 'PODIOS'],
            [String(w.poles || w.fastestLaps), w.poles ? 'POLES' : 'V. RÁPIDAS'], [`${w.finished}/${w.races}`, 'TERMINADAS'], [w.ratings ? String(w.ratings.overall) : '—', 'CARTA']];
        stats.forEach((s, i) => {
            const x = 80 + (i % 2) * 470, y = 1170 + Math.floor(i / 2) * 185;
            g.fillStyle = 'rgba(0,0,0,.5)'; g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 2;
            g.beginPath(); g.roundRect ? g.roundRect(x, y, 440, 165, 26) : g.rect(x, y, 440, 165); g.fill(); g.stroke();
            g.fillStyle = '#fff'; g.font = font(84); g.fillText(s[0], x + 34, y + 98);
            g.fillStyle = 'rgba(255,255,255,.75)'; g.font = font(28, 700, false); g.fillText(s[1], x + 36, y + 142);
        });
        const goal = w.champion ? '¿BICAMPEÓN?' : w.rival && w.rival.gap > 0 ? `OBJETIVO: ${w.rival.name.toUpperCase()}` : w.ahead ? `OBJETIVO: ${w.ahead.name.toUpperCase()}` : 'A DEFENDER EL LUGAR';
        g.font = font(40, 800, false); const tw = g.measureText(goal).width;
        g.fillStyle = acc; g.fillRect(80, 1855 - 70, tw + 44, 62);
        g.fillStyle = '#140800'; g.fillText(goal, 102, 1855 - 26);
        g.fillStyle = 'rgba(255,255,255,.75)'; g.font = font(30, 800, false); g.fillText(String((App.store.state.brand && App.store.state.brand.short) || 'VILLA ELITE').toUpperCase(), 80, 190);
        return new Promise(res => cv.toBlob(res, 'image/png'));
    }

    App.ui.on('wrapped-download', async () => {
        if (!current) return;
        const blob = await render(current);
        if (!blob) return App.ui.toast('No se pudo armar la imagen.', 'error');
        const slug = current.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        App.views.share.present({ blob, name: `temporada-${slug}.png`, title: 'Tu temporada', alt: `Resumen de temporada de ${current.name}`, accent: 'bg-f1-gold' });
    });

    /** ¿Hay resumen para mostrar? (temporada terminada) */
    const available = state => (state.races || []).length > 0 && App.scoring.seasonFinished(state);

    App.views = App.views || {};
    App.views.wrapped = { open, available, build };
})(window.App = window.App || {});
