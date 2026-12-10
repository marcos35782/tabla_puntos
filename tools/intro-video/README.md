# Video de presentación (estilo F1)

Arma la intro del campeonato con los datos reales de `data/tournament.json`:
luces de largada → temporada → un piloto por vez (del último al primero) → clasificación → cierre.
1920×1080, 30 fps, ~30 s, con música original generada por código (sin derechos de autor).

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
- `music.py`: la música, sincronizada con los cortes (120 BPM; golpes en 4 s, en cada piloto y en el cierre).
- `render.py`: las escenas, cuadro por cuadro. Cada escena se codifica por separado y después se unen.

## Pendiente para la temporada 2

- Al lado del auto, que aparezca también el piloto ilustrado (hoy, si hay foto del auto, sale solo el auto).
- Mostrar los circuitos de pasada (cortes rápidos con el trazado y el nombre), con los `outline.png`
  de cada pista de Assetto Corsa.
- Fechas, autos y pistas nuevas. Si cambia la cantidad de pilotos, ajustar los tiempos en
  `render.py` (`SCENES`) y en `music.py` (golpes y subida final).
