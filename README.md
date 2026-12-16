# Tabla de posiciones — Campeonato de Villa Elite (Assetto Corsa)

Sitio estático que publica la clasificación del campeonato. Los resultados salen **solos** de los
archivos JSON del servidor de Assetto Corsa: posiciones, DNF, pole, vuelta rápida y tiempos.
Cada push a `main` recalcula todo, corre los tests y publica en GitHub Pages.

## Repeticiones (fechas cargadas a mano)

Si una fecha no tiene los archivos del servidor pero sí la repetición (`.acreplay`), `node scripts/replay.js <archivo.acreplay> "data/raw/<temporada>/<carpeta>"` deja un `replay.json` chico con los tiempos de vuelta de todos (medidos por el cruce de la línea de llegada; los del que grabó son exactos) y los trompos y salidas de pista. El build lo usa para completar la fecha; los puntos siguen siendo los cargados a mano (avisa si el orden no coincide). Los toques entre autos no salen de la repetición. La repetición en sí no se sube al repo.

## Mapa de choques

Cada carrera con archivos del servidor muestra "💥 Choques en el mapa" si el circuito tiene su dibujo en `assets/tracks/<pista>/` (`map.png` + `map.ini`, sacados de `assettocorsa/content/tracks/<pista>/map.png` y `data/map.ini`; en pistas con variantes, de la carpeta de la variante). El nombre de la carpeta es el `trackId` de la carrera (ej: `magione`, `rt_oulton_park`, `summit_point_main`).

## Resumen de temporada

Con la temporada terminada, cada piloto tiene su resumen en tarjetas tipo historias (ficha del piloto → "Su temporada", y en el inicio si elegiste "Soy yo"): puesto, mejor carrera, rival, víctima favorita, regularidad, carta, y una imagen 1080x1920 para compartir. Los datos salen de `App.stats.seasonWrapped`; las tarjetas, de `js/ui/wrapped.js`.

## Calculadora de posiciones

En la Clasificación, mientras la temporada está en juego, el botón **Calculadora de posiciones** dice, para cada puesto en el que podés terminar la próxima carrera, dónde tiene que terminar un rival para que lo pases (con los puntos y el desempate reales: victorias, después 2º puestos…). Arranca con tu piloto de "Soy yo" contra el que tenés adelante. Las cuentas están en `App.scoring.positionScenarios`.

## Qué muestra la página

- **Clasificación** de pilotos y constructores, con podio y flechas de posición.
- **Parrilla**: cada piloto con su auto y una ilustración del piloto (buzo y casco con los colores
  de su escudería y su número). También aparece en la ficha del piloto y en el póster del campeón.
- **Carreras**: resultados, pole y vuelta rápida con tiempos, posiciones ganadas/perdidas y
  botón **Ritmo de carrera** (gráfico vuelta a vuelta, mejor ritmo y piloto más constante).
- **Evolución** de puntos y posiciones en el campeonato.
- **Estadísticas**: ¿quién puede ser campeón? (según las fechas que faltan), cara a cara entre dos
  pilotos, remontadas (largada vs. llegada) y récords de pista de todas las temporadas.
- **Compartir**: cada carrera genera una imagen del podio (1080×1350) lista para WhatsApp, con pole,
  vuelta rápida, remontada del día y cómo queda el campeonato.
- **Imágenes del campeón** (3 diseños para elegir: Póster, Tabla final y Premios de la temporada):
  desde cada temporada del Salón de la Fama, desde "¿quién puede ser campeón?" cuando el título está
  definido, y se abren solas al cerrar la temporada desde el panel.

Para que "¿quién puede ser campeón?" se calcule solo, cargá `totalRounds` (fechas totales) en
`config/championship.json` o desde Admin → Torneo.
- **Salón de la Fama** con las temporadas cerradas.
- **"Soy yo"**: desde la ficha de un piloto, cada uno marca cuál es (se guarda solo en su navegador).
  Queda resaltado en la tabla, la parrilla y "¿quién puede ser campeón?", y el cara a cara arranca
  con él contra su rival más cercano.
- **Aviso de resultados nuevos**: con la página abierta, cada 3 minutos (y al volver a la pestaña) se
  fija si se publicó algo nuevo y muestra un botón **Actualizar**.
- **Reglamento** (pestaña propia): los puntos, extras y desempates se arman solos con la configuración;
  el texto escrito está en `config/rules.md` y se edita desde Admin → Torneo.
- **Comisario**: con su propio PIN ve los incidentes de cada carrera (con la vuelta estimada) y propone
  sanciones por link; el admin las confirma.
- **Control al subir resultados**: avisa si hay pilotos no inscriptos, si la fecha parece repetida,
  vueltas sospechosas, muchos cortes o pilotos sin vueltas.
- **Dos carreras por fecha** (para la temporada 2): en Admin → Torneo se elige "Dos carreras: la 2ª con la grilla
  invertida", los puntos de la Carrera 2 (o los mismos), cuántos se invierten y si la vuelta rápida suma en las dos.
  En cada fecha se suben los dos archivos RACE: el primero es la Carrera 1 y el segundo la Carrera 2. La grilla de la 2
  se arma invirtiendo la llegada de la 1. En `config/championship.json` queda como `"racesPerRound": 2` y `"race2": {...}`.
- **Aviso en Discord**: cuando se publica una fecha nueva, manda al canal el podio, la tabla y un resumen.
  Para activarlo: en Discord, Editar canal → Integraciones → Webhooks → Nuevo webhook → Copiar URL; en GitHub,
  Settings → Secrets and variables → Actions → New repository secret, nombre `DISCORD_WEBHOOK_URL`.
- **Deshacer publicaciones**: Admin → Datos → Últimas publicaciones. Vuelve los archivos de esa publicación
  a como estaban (no lo hace si después se cambiaron los mismos archivos).
- **Vista previa al compartir el link** (WhatsApp, Discord…): imagen con el top 3 y el auto del
  líder, más un texto con los puntos. Se regenera en cada publicación.

Todo sale de los JSON de Assetto Corsa: la grilla de largada se toma del QUALIFY y los tiempos por
vuelta del RACE.

## Panel conectado a GitHub (recomendado)

Desde el **Modo Admin** de la página (mejor en la PC) podés hacer todo sin entrar a GitHub:

| Qué | Dónde |
|---|---|
| Subir una fecha: arrastrás los JSON que te pasan del servidor | Admin → Carreras |
| Sanciones, licencias, números, escuderías, pilotos nuevos | Admin → Pilotos, y después **Guardar en GitHub** |
| Foto del auto (captura del showroom de AC, se recorta sola) | Admin → Pilotos → Foto del auto → **Subir** |
| Nombre del campeonato, sistema de puntos, bonus de pole/VR | Admin → Torneo |
| Cerrar la temporada y arrancar la siguiente | Admin → Datos → **Cerrar temporada** |

Cada botón hace un commit y en 1-2 minutos la página se publica sola.

**Conectarlo (una vez por navegador):** Admin → Datos → *Conectar con GitHub*. Ahí está el paso a paso
para crear un *fine-grained token* con acceso **solo** a `tabla_puntos` y permiso **Contents: Read and write**.
El token queda guardado únicamente en ese navegador; si perdés el equipo, borralo desde
GitHub → Settings → Developer settings → Personal access tokens.

## Cargar una fecha nueva a mano (sin el panel)

1. Después de correr, copiá del servidor los archivos de la fecha (`…_QUALIFY.json` y `…_RACE.json`;
   el de práctica es opcional).
2. Subilos a `data/raw/<temporada>/<circuito>/` (ej: `data/raw/s1/monza/`).
   Desde la web de GitHub: entrar a `data/raw/s1`, **Add file → Upload files** y arrastrar la carpeta.
3. **Commit changes**. En 1-2 minutos la tabla está actualizada.

Si el circuito es nuevo, agregá su nombre en `trackNames` de `config/championship.json`
(si no, se usa el nombre de la carpeta). Si falta el `RACE.json`, la fecha aparece como **pendiente**.

## Sanciones, licencias y pilotos

Todo vive en `config/drivers.json` (un piloto por línea):

```json
{"id": "d_kiwi", "guids": ["7656119…"], "name": "Kiwi", "team": "McLaren", "color": "#2563eb",
 "number": 4, "active": true, "licensePoints": 5,
 "adjustments": [{"id": "adj_1", "points": -5, "note": "Choque en T1", "date": "2026-12-09"}]}
```

- `guids`: Steam GUID del piloto; es lo que lo une con los resultados del servidor.
- `adjustments`: sanciones (negativas) o bonificaciones (positivas), cada una con su motivo.
- `active: false`: piloto retirado (sale de la parrilla pero conserva su historial).
- `number`: número del auto como texto (`"09"` conserva el cero).
- `carImage`: foto del auto (`assets/cars/...`). Conviene subirla desde el panel: recorta el fondo
  negro del showroom, la achica (~40 KB) y la guarda con un nombre nuevo para que no quede en caché.

La forma fácil: entrá al **Modo Admin** de la página, hacé los cambios (quedan como borrador en tu
navegador) y en **Datos → Guardar en GitHub** copiá el archivo nuevo y pegalo en GitHub.

## Cerrar una temporada

Con el panel es un botón. A mano, en `config/championship.json`:

```json
"season": "s2",
"title": "CAMPEONATO DE VILLA ELITE - TEMPORADA 2027",
"archivedSeasons": [{ "season": "s1", "title": "CAMPEONATO DE VILLA ELITE - TEMPORADA 2026", "archivedAt": "2026-12-20" }]
```

Las carreras nuevas van en `data/raw/s2/`. La temporada `s1` se recalcula desde sus archivos y
aparece en el **Salón de la Fama**. Si existe `config/seasons/s1.drivers.json` (el panel lo guarda
al cerrar), se usan esos pilotos para la temporada archivada, así sus sanciones no se pierden.

## Estructura

```
index.html                 Maquetado
css/styles.css             Estilos de componentes (en local, Tailwind por CDN para el layout)
js/core/                   Lógica sin DOM
  scoring.js               Motor de puntos ÚNICO: lo usan la web, el build y los tests
  store.js                 Estado: carga, migración, borradores, acciones
  github.js                Cliente de la API de GitHub (commits desde el panel)
  cutout.js                Recorte automático del fondo en las fotos de los autos
  stats.js                 Récords, remontadas, cara a cara y ritmo de carrera
  config.js, utils.js, sha256.js
js/ui/                     Vistas (tabla, historial, gráfico, Salón de la Fama, ficha, admin)
js/app.js                  Arranque y pestañas
config/                    Campeonato y pilotos (lo que se edita a mano)
assets/cars/               Fotos de los autos (ya recortadas)
data/raw/<temporada>/      JSON crudos de Assetto Corsa (no editar)
data/tournament.js(.json)  Generados por el build (no editar)
scripts/build.js           JSON crudos + config  ->  data/tournament.*
scripts/bundle.js          Versión de un solo archivo (dist/campeonato.html)
scripts/tailwind.js        Genera css/tailwind.css (solo lo que se usa; reemplaza al CDN al publicar)
scripts/site.js            Arma el index.html publicado + la vista previa para compartir (og.png)
tests/                     node --test (parser, store y web)
```

## Comandos

```bash
node scripts/build.js    # recalcula data/tournament.* (hacelo antes de commitear cambios en config/ o data/raw/)
node --test              # tests (si fallan, el deploy no publica)
node scripts/bundle.js   # genera dist/campeonato.html para abrir en el celular
```

El sitio publicado también ofrece la versión de un solo archivo en `/campeonato.html`.

Al publicar, el deploy instala Tailwind, genera `css/tailwind.css` con solo las clases que usa la
página (la carga es mucho más rápida que el CDN, que compila los estilos en el celular) y saca el
CDN del `index.html`. En local se sigue usando el CDN, así que no hace falta instalar nada. Para
probar los estilos generados: `npm i --no-save tailwindcss@4.3.3 && npm run styles`.

## PIN del Modo Admin

Por defecto `1234`. Se cambia en **Admin → Torneo** (vale para ese navegador); para cambiarlo en el
sitio, copiá el hash que muestra la consola en `DEFAULT_PIN_HASH` de `js/core/config.js`.
En un sitio estático el PIN solo oculta la interfaz: lo que de verdad protege los datos es que
solo quien tiene acceso al repo puede cambiarlos.
