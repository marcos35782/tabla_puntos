# Video de presentación (estilo F1)

Arma la intro del campeonato con los datos reales de `data/tournament.json`:
luces de largada → temporada → circuitos de pasada → un piloto por vez, con su auto (del último al primero) → clasificación → cierre.
1920×1080, 30 fps, ~32 s, con música original generada por código (sin derechos de autor).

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

- Hecho: el piloto ilustrado aparece al lado de su auto, y los circuitos pasan rápido (un corte por corchea).
- Hacerlo más lento para que se lean los detalles (pedido de MarKE): circuitos ~0,6–0,8 s cada uno en vez
  de 0,25 s, y cada piloto ~3 s en vez de 2 s para leer nombre, equipo, puntos, victorias y carta.
  Agregar a la ficha de cada piloto las poles y vueltas rápidas. Ajustar `SCENES` y los golpes de `music.py`
  (el video pasaría a ~45 s).
- Agregar el trazado de cada circuito a esos cortes con los `outline.png` de Assetto Corsa.
- Fechas, autos y pistas nuevas. Si cambia la cantidad de pilotos, ajustar los tiempos en
  `render.py` (`SCENES`) y en `music.py` (golpes y subida final).
