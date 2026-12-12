# Video de presentación (estilo F1)

Arma la intro del campeonato con los datos reales de `data/tournament.json`:
luces de largada → temporada → circuitos (0,75 s c/u) → un piloto por vez, 3 s, con su auto y sus datos
(del último al primero) → clasificación → la grilla completa → cierre.
1920×1080, 30 fps, ~49 s, con música original y sonidos de motor generados por código (sin derechos de autor).

Esta carpeta **no se publica** en la página: es solo para armar el video.

## Cómo se arma

Necesita Python 3 con `numpy`, `scipy`, `pillow` y `playwright`, Node, Google Chrome y `ffmpeg`.

```bash
bash tools/intro-video/make.sh
```

El resultado queda en `tools/intro-video/build/intro.mp4` (la carpeta `build/` no se sube al repo).
Para revisar cuadros sueltos antes de renderizar todo: `python3 tools/intro-video/render.py stills 3.5 7.2 21.9`.

## Archivos

- `prepare.py`: datos de los pilotos y sus ilustraciones (las dibuja la propia página).
- `music.py`: la música y los motores, sincronizados con los cortes (120 BPM).
- `render.py`: las escenas, cuadro por cuadro. Cada escena se codifica por separado y después se unen.

## Pendiente para la temporada 2

- Hecho: el piloto ilustrado aparece al lado de su auto, y los circuitos pasan rápido (un corte por corchea).
- Hecho: más lento (circuitos 0,75 s, pilotos 3 s con poles y vueltas rápidas), escena de la grilla con los 7
  autos y sonidos de motor, cambios y frenadas (los motores quedaron apagados para el próximo video:
  `ENGINE_SOUNDS = False` en `music.py`). Los tiempos están en `render.py` (`CIRC_STEP`, `DRV`) y
  `music.py` los toma de ahí (`render.py times`).
- Agregar el trazado de cada circuito a esos cortes con los `outline.png` de Assetto Corsa.
- Fechas, autos y pistas nuevas. Si cambia la cantidad de pilotos, ajustar los tiempos en
  `render.py` (`SCENES`) y en `music.py` (golpes y subida final).
