"""Prepara los datos del video: build/data.json (desde data/tournament.json) y la ilustración
de cada piloto en build/fig_<id>.png (dibujada por la propia página).

Necesita Node, Python con Playwright y Google Chrome:  pip install playwright
"""
import json, os, subprocess, sys, threading, http.server, functools
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
BUILD = os.path.join(HERE, 'build')
os.makedirs(BUILD, exist_ok=True)

# 1) Datos: posiciones, puntos, victorias y puntaje de carta, con la misma lógica que la página
js = r"""
const sc = require('./js/core/scoring.js'), st = require('./js/core/stats.js');
const t = require('./data/tournament.json');
const s = sc.calculateStandings(t), r = st.driverRatings(t);
const drivers = s.filter(d => d.points > 0 || d.racesCount > 0).map(d => {
  const dr = t.drivers.find(x => x.id === d.id);
  return { id: d.id, name: d.name, team: d.team, color: dr.color, number: dr.number || '', car: dr.carImage || null,
           pos: d.position, pts: d.points, wins: d.wins, ovr: r[d.id] ? r[d.id].overall : null,
           poles: t.races.filter(x => x.poleDriverId === d.id).length,
           fls: t.races.filter(x => x.fastestLapDriverId === d.id).length };
});
const races = t.races.slice().sort((a, b) => a.round - b.round);
process.stdout.write(JSON.stringify({ title: t.title, races: races.length,
  circuits: races.map(x => ({ round: x.round, circuit: x.circuit, trackId: x.trackId, date: x.date })), drivers }, null, 1));
"""
data = subprocess.check_output(['node', '-e', js], cwd=ROOT)
open(os.path.join(BUILD, 'data.json'), 'wb').write(data)
drivers = json.loads(data)['drivers']
print(f'data.json: {len(drivers)} pilotos')

# 2) Ilustraciones de los pilotos, con la página servida localmente
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


handler = functools.partial(Quiet, directory=ROOT)
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{srv.server_port}/index.html'
chrome = next((p for p in ['/usr/bin/google-chrome', '/usr/bin/chromium'] if os.path.exists(p)), None)
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=chrome) if chrome else pw.chromium.launch()
    p = b.new_page(viewport={'width': 800, 'height': 1200})
    p.goto(url)
    p.wait_for_function('window.App && App.views && App.views.garage')
    for d in drivers:
        p.evaluate("""id => {
            document.body.innerHTML = ''; document.body.style.background = 'transparent';
            const dr = App.store.state.drivers.find(x => x.id === id);
            const w = document.createElement('div'); w.id = 'fig';
            w.style.cssText = 'width:360px;height:900px;display:flex';
            w.innerHTML = App.views.garage.driverFigureSVG(dr);
            const s = w.querySelector('svg'); s.removeAttribute('class');
            s.style.width = '360px'; s.style.height = '900px';
            document.body.appendChild(w);
        }""", d['id'])
        p.locator('#fig').screenshot(path=os.path.join(BUILD, f"fig_{d['id']}.png"), omit_background=True)
    b.close()
srv.shutdown()
print('figuras listas')
