"""Intro del Campeonato de Villa Elite, estilo presentación de F1. 1920x1080, 30 fps, ~49 s."""
import json, math, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS = 1920, 1080, 30
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
BUILD = os.path.join(HERE, 'build') + '/'            # datos, figuras y escenas (no se sube al repo)
A = BUILD                                            # figuras fig_<id>.png generadas por prepare.py
OUT = BUILD
DATA = json.load(open(BUILD + 'data.json'))
ANTON = '/usr/share/fonts/truetype/google-fonts/ofl/anton/Anton-Regular.ttf'
FIRA = '/usr/share/fonts/truetype/google-fonts/ofl/firasans/FiraSans-Black.ttf'
FIRAB = '/usr/share/fonts/truetype/google-fonts/ofl/firasans/FiraSans-Bold.ttf'
RED = (225, 6, 0)
BG = (11, 12, 16)
_fonts = {}


def font(path, size):
    k = (path, size)
    if k not in _fonts:
        _fonts[k] = ImageFont.truetype(path, size)
    return _fonts[k]


def hexrgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def ease_out(x):
    x = clamp(x)
    return 1 - (1 - x) ** 3


def ease_in(x):
    x = clamp(x)
    return x ** 3


def ease_back(x):
    x = clamp(x)
    c1, c3 = 1.70158, 2.70158
    return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2


def prog(t, a, b):
    return clamp((t - a) / (b - a))


def text(d, xy, s, f, fill=(255, 255, 255), anchor='la', spacing=0):
    if spacing:
        x, y = xy
        total = sum(d.textlength(c, font=f) for c in s) + spacing * (len(s) - 1)
        if anchor[0] == 'm':
            x -= total / 2
        elif anchor[0] == 'r':
            x -= total
        for c in s:
            d.text((x, y), c, font=f, fill=fill, anchor='l' + anchor[1])
            x += d.textlength(c, font=f) + spacing
        return
    d.text(xy, s, font=f, fill=fill, anchor=anchor)


def base(color=None):
    img = Image.new('RGB', (W, H), BG)
    return img


def speed_lines(img, t, color=(255, 255, 255), n=26, alpha=28, speed=2600, seed=1):
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    import random
    r = random.Random(seed)
    for i in range(n):
        y = r.randint(0, H)
        ln = r.randint(160, 520)
        x = (r.randint(0, W * 2) - t * speed * (0.6 + r.random())) % (W + ln * 2) - ln
        d.line([(x, y), (x + ln, y)], fill=color + (alpha,), width=r.choice([2, 3, 4]))
    img.paste(ov, (0, 0), ov)


def vignette():
    v = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(v)
    for i in range(30):
        a = int(255 * (i / 30) ** 2)
        d.rectangle([i * 18, i * 10, W - i * 18, H - i * 10], outline=None, fill=a)
    return v.filter(ImageFilter.GaussianBlur(60))


VIG = None


def finish(img):
    global VIG
    if VIG is None:
        VIG = vignette()
    dark = Image.new('RGB', (W, H), (0, 0, 0))
    return Image.composite(img, dark, VIG.point(lambda p: 150 + p * 105 // 255))


def flash(img, amount, color=(255, 255, 255)):
    if amount <= 0:
        return img
    return Image.blend(img, Image.new('RGB', (W, H), color), clamp(amount))


def load_rgba(path, width=None, height=None):
    im = Image.open(path).convert('RGBA')
    if width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    elif height:
        im = im.resize((round(im.width * height / im.height), height), Image.LANCZOS)
    return im


# ---------------------------------------------------------------- escenas
def scene_lights(t):
    """0–4 s: luces de largada, apagado y título."""
    img = base()
    d = ImageDraw.Draw(img)
    out = t >= 3.0
    # Pórtico con 5 columnas de 2 luces
    gx, gy, gap = W // 2 - 2 * 210, 330, 210
    d.rectangle([gx - 120, gy - 70, gx + 4 * gap + 120, gy - 40], fill=(28, 30, 36))
    for i in range(5):
        cx = gx + i * gap
        d.rounded_rectangle([cx - 70, gy - 40, cx + 70, gy + 250], 26, fill=(20, 21, 26), outline=(40, 42, 50), width=3)
        on = (t >= 0.5 + i * 0.5) and not out
        for j in range(2):
            cy = gy + 40 + j * 130
            if on:
                glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
                gd = ImageDraw.Draw(glow)
                gd.ellipse([cx - 95, cy + 15 - 95, cx + 95, cy + 15 + 95], fill=RED + (110,))
                glow = glow.filter(ImageFilter.GaussianBlur(28))
                img.paste(glow, (0, 0), glow)
                d = ImageDraw.Draw(img)
            d.ellipse([cx - 48, cy + 15 - 48, cx + 48, cy + 15 + 48], fill=RED if on else (45, 18, 18))
    if out:
        k = prog(t, 3.0, 3.6)
        # el pórtico se va hacia arriba y entra el título
        img = Image.composite(base(), img, Image.new('L', (W, H), int(255 * ease_out(k))))
        d = ImageDraw.Draw(img)
        speed_lines(img, t, RED, alpha=60)
        d = ImageDraw.Draw(img)
        s = ease_back(prog(t, 3.0, 3.45))
        size = int(150 * (0.6 + 0.4 * s))
        text(d, (W // 2, H // 2 - 70), 'CAMPEONATO DE', font(ANTON, int(size * 0.55)), (200, 200, 205), 'mm', spacing=8)
        text(d, (W // 2, H // 2 + 60), 'VILLA ELITE', font(ANTON, size), (255, 255, 255), 'mm', spacing=4)
        bw = int(760 * ease_out(prog(t, 3.2, 3.7)))
        d.rectangle([W // 2 - bw // 2, H // 2 + 160, W // 2 + bw // 2, H // 2 + 172], fill=RED)
        img = flash(img, 1 - prog(t, 3.0, 3.25))
    else:
        d = ImageDraw.Draw(img)
        text(d, (W // 2, 760), 'LUCES DE LARGADA', font(FIRA, 30), (110, 112, 120), 'mm', spacing=10)
    return finish(img)


def scene_season(t):
    """4–7 s: temporada y números."""
    t0 = t - 4.0
    img = base()
    d = ImageDraw.Draw(img)
    # Banda roja diagonal que cruza
    k = ease_out(prog(t0, 0, 0.35))
    off = int((1 - k) * -W)
    d.polygon([(off + 0, 640), (off + W, 520), (off + W, 600), (off + 0, 720)], fill=RED)
    speed_lines(img, t, (255, 255, 255), alpha=22)
    d = ImageDraw.Draw(img)
    z = 1 + 0.05 * t0
    s = ease_back(prog(t0, 0.05, 0.45))
    text(d, (W // 2, 270), 'TEMPORADA', font(ANTON, int(110 * z)), (255, 255, 255), 'mm', spacing=6)
    text(d, (W // 2 + int((1 - s) * 300), 510), '2026', font(ANTON, int(260 * z)), RED if s < 1 else (255, 255, 255), 'mm', spacing=6)
    stats = f"{DATA['races']} FECHAS   ·   {len(DATA['drivers'])} PILOTOS   ·   MAZDA MX-5"
    a = ease_out(prog(t0, 0.5, 0.9))
    col = tuple(int(c * a + 11 * (1 - a)) for c in (230, 230, 235))
    text(d, (W // 2, 820), stats, font(FIRA, 44), col, 'mm', spacing=4)
    img = flash(img, (1 - prog(t0, 0, 0.18)) * 0.8, RED)
    return finish(img)


def scene_circuits(t):
    """7–13 s: los circuitos de pasada (0,75 s cada uno, para que se lean)."""
    t0 = t - T_CIRC
    cs = DATA['circuits']
    step = CIRC_STEP
    i = min(len(cs) - 1, int(t0 / step))
    k = (t0 - i * step) / step
    c = cs[i]
    img = base()
    d = ImageDraw.Draw(img)
    # fondo alternado: rojo / oscuro, con una diagonal que barre
    dark = i % 2 == 1
    if not dark:
        img.paste(RED, [0, 0, W, H])
    d = ImageDraw.Draw(img)
    x = int(-300 + k * 400)
    d.polygon([(x + 900, 0), (x + 1500, 0), (x + 1100, H), (x + 500, H)], fill=(0, 0, 0) if not dark else (30, 32, 40))
    speed_lines(img, t, (255, 255, 255), alpha=40, speed=4200, seed=i + 3)
    d = ImageDraw.Draw(img)
    name = c['circuit'].replace('GP de ', '').upper()
    z = 1.06 - 0.06 * ease_out(k)
    size = int(200 * z)
    while size > 90 and d.textlength(name, font=font(ANTON, size)) > W - 260:
        size -= 6
    text(d, (W // 2 + int(40 * (1 - ease_out(clamp(k * 3)))), H // 2 + 30), name, font(ANTON, size), (255, 255, 255), 'mm', spacing=4)
    y, m, dd = c['date'].split('-')
    meses = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']
    text(d, (W // 2, H // 2 - 150), f"FECHA {c['round']}  ·  {int(dd)} {meses[int(m) - 1]}", font(FIRA, 44),
         (255, 255, 255) if not dark else (200, 200, 208), 'mm', spacing=8)
    # contador de circuitos abajo
    for j in range(len(cs)):
        cx = W // 2 - (len(cs) - 1) * 30 + j * 60
        d.rectangle([cx - 22, 900, cx + 22, 908], fill=(255, 255, 255) if j <= i else (90, 90, 96))
    img = flash(img, (1 - clamp(k / 0.2)) * 0.35)
    return finish(img)


CAR_CACHE = {}


def driver_visual(dr):
    """Auto y piloto juntos (el piloto parado adelante, a la izquierda del auto)."""
    if dr['id'] in CAR_CACHE:
        return CAR_CACHE[dr['id']]
    fig = load_rgba(A + f"fig_{dr['id']}.png", height=600)
    fig = fig.crop(fig.getbbox())
    car = load_rgba(os.path.join(ROOT, dr['car']), width=760) if dr['car'] else None
    CAR_CACHE[dr['id']] = (fig, car)
    return fig, car


def scene_driver(t, dr, t_start):
    """3 s por piloto: banda de color, posición gigante, nombre, auto, piloto y datos."""
    t0 = t - t_start
    c = hexrgb(dr['color'])
    img = base()
    # fondo: degradé suave del color del piloto
    grad = Image.new('RGB', (W, H), c)
    mask = Image.linear_gradient('L').rotate(90, expand=True).resize((W, H))
    mask = mask.point(lambda p: int(p * 0.42))
    img = Image.composite(grad, img, mask)
    d = ImageDraw.Draw(img)
    # banda diagonal de color que barre
    k = ease_out(prog(t0, 0, 0.4))
    x = int(-900 + k * 1700)
    d.polygon([(x, 0), (x + 420, 0), (x + 120, H), (x - 300, H)], fill=tuple(int(v * 0.75) for v in c))
    d.polygon([(x + 460, 0), (x + 500, 0), (x + 200, H), (x + 160, H)], fill=c)
    # posición gigante de fondo (contorno)
    pz = 1 + 0.06 * t0
    pf = font(ANTON, int(620 * pz))
    pos = f"P{dr['pos']}"
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    ld.text((W - 120 + int(-60 * t0), H // 2 + 20), pos, font=pf, anchor='rm', fill=(255, 255, 255, 0),
            stroke_width=6, stroke_fill=(255, 255, 255, int(70 * ease_out(prog(t0, 0.05, 0.4)))))
    img.paste(layer, (0, 0), layer)
    speed_lines(img, t, (255, 255, 255), alpha=26, seed=dr['pos'])
    # auto entrando desde la derecha y el piloto al lado
    fig, car = driver_visual(dr)
    drift = int(-40 * t0)
    floor = 900
    def shadow_under(x, w):
        sh = Image.new('RGBA', (w, 60), (0, 0, 0, 0))
        ImageDraw.Draw(sh).ellipse([40, 0, w - 40, 60], fill=(0, 0, 0, 150))
        sh = sh.filter(ImageFilter.GaussianBlur(18))
        img.paste(sh, (x, floor - 38), sh)
    if car:
        e = ease_out(prog(t0, 0.08, 0.7))
        cx = int(W + 100 - e * (W + 100 - 1150)) + drift
        shadow_under(cx, car.width)
        img.paste(car, (cx, floor - car.height + 18), car)
    ef = ease_out(prog(t0, 0.4, 0.9))
    if ef > 0:
        fx = (950 if car else 1300) + int((1 - ef) * 120) + drift
        fy = floor - fig.height + int((1 - ef) * 40)
        f2 = fig.copy()
        f2.putalpha(f2.getchannel('A').point(lambda p: int(p * ef)))
        shadow_under(fx - 20, fig.width + 40)
        img.paste(f2, (fx, fy), f2)
    d = ImageDraw.Draw(img)
    # textos
    ny = 470
    tx = 120 + int((1 - ease_out(prog(t0, 0.12, 0.45))) * -700)
    text(d, (tx, ny - 175), f"{dr['pos']}º EN EL CAMPEONATO", font(FIRA, 40), (235, 235, 240), 'ls', spacing=5)
    size = 230
    while size > 140 and d.textlength(dr['name'].upper(), font=font(ANTON, size)) > 560:
        size -= 6
    nf = font(ANTON, size)
    text(d, (tx - 6, ny + 30), dr['name'].upper(), nf, (255, 255, 255), 'ls')
    nw = d.textlength(dr['name'].upper(), font=nf)
    d.rectangle([tx, ny + 55, tx + int(nw * ease_out(prog(t0, 0.3, 0.8))), ny + 67], fill=c)
    text(d, (tx, ny + 130), dr['team'] or 'Privado', font(FIRAB, 56), (220, 220, 225), 'ls')
    if dr['number']:
        nb = font(ANTON, 80)
        bw = d.textlength(dr['number'], font=nb) + 50
        bx = tx + nw + 40
        d.rounded_rectangle([bx, ny - 150, bx + bw, ny - 40], 16, fill=c, outline=(255, 255, 255), width=4)
        dark = sum(c) / 3 > 150
        text(d, (bx + bw / 2, ny - 95), dr['number'], nb, (20, 20, 20) if dark else (255, 255, 255), 'mm')
    # chips de datos, de a uno, en dos filas
    plural = lambda n, a, b: f"{n} {a if n == 1 else b}"
    rows = [[f"{dr['pts']} PTS", plural(dr['wins'], 'VICTORIA', 'VICTORIAS'), f"CARTA {dr['ovr']}"],
            [plural(dr['poles'], 'POLE', 'POLES'), plural(dr['fls'], 'VUELTA RÁPIDA', 'VUELTAS RÁPIDAS')]]
    f = font(FIRA, 40)
    n = 0
    for r, row in enumerate(rows):
        cx = tx
        for ch in row:
            a = ease_out(prog(t0, 0.55 + n * 0.18, 0.85 + n * 0.18))
            n += 1
            w = d.textlength(ch, font=f) + 56
            if a > 0:
                gold = ch.startswith('CARTA')
                yy = ny + 190 + r * 92 + int((1 - a) * 40)
                lay = Image.new('RGBA', (int(w) + 4, 80), (0, 0, 0, 0))
                ld = ImageDraw.Draw(lay)
                ld.rounded_rectangle([1, 1, w, 77], 14, fill=(245, 176, 65) if gold else (16, 17, 22),
                                     outline=None if gold else (255, 255, 255), width=2)
                ld.text((w / 2, 40), ch, font=f, fill=(26, 20, 6) if gold else (255, 255, 255), anchor='mm')
                lay.putalpha(lay.getchannel('A').point(lambda p: int(p * a)))
                img.paste(lay, (int(cx), yy), lay)
            cx += w + 18
    # golpe de entrada y salida
    img = flash(img, (1 - prog(t0, 0, 0.12)) * 0.9)
    if t0 > DRV - 0.15:
        img = flash(img, prog(t0, DRV - 0.15, DRV) * 0.7)
    return finish(img)


def scene_standings(t):
    """Clasificación completa (5 s)."""
    t0 = t - T_STAND
    img = base()
    d = ImageDraw.Draw(img)
    speed_lines(img, t, RED, alpha=40)
    d = ImageDraw.Draw(img)
    text(d, (140, 160), 'CLASIFICACIÓN', font(ANTON, 120), (255, 255, 255), 'ls', spacing=4)
    text(d, (146, 215), f"DESPUÉS DE {DATA['races']} FECHAS", font(FIRA, 36), (170, 170, 178), 'ls', spacing=6)
    d.rectangle([140, 240, 140 + int(520 * ease_out(prog(t0, 0, 0.5))), 252], fill=RED)
    rows = DATA['drivers']
    top = 300
    maxp = rows[0]['pts']
    for i, dr in enumerate(rows):
        a = ease_out(prog(t0, 0.15 + i * 0.2, 0.6 + i * 0.2))
        y = top + i * 104
        x = 140 + int((1 - a) * -900)
        c = hexrgb(dr['color'])
        lead = i == 0
        d.rounded_rectangle([x, y, x + 1640, y + 88], 16, fill=(32, 28, 14) if lead else (20, 22, 28),
                            outline=(245, 176, 65) if lead else (40, 44, 54), width=3 if lead else 2)
        text(d, (x + 60, y + 45), str(dr['pos']), font(ANTON, 60), (245, 176, 65) if i < 3 else (200, 200, 205), 'mm')
        d.rectangle([x + 110, y + 16, x + 122, y + 72], fill=c)
        text(d, (x + 150, y + 47), dr['name'].upper(), font(ANTON, 58), (255, 255, 255), 'lm')
        text(d, (x + 560, y + 47), dr['team'] or 'Privado', font(FIRAB, 34), (160, 160, 168), 'lm')
        bw = int(640 * dr['pts'] / maxp * ease_out(prog(t0, 0.5 + i * 0.2, 1.3 + i * 0.2)))
        d.rounded_rectangle([x + 820, y + 34, x + 820 + max(bw, 12), y + 54], 10, fill=c)
        text(d, (x + 1600, y + 47), f"{dr['pts']}", font(ANTON, 60), (255, 255, 255), 'rm')
    img = flash(img, (1 - prog(t0, 0, 0.15)) * 0.8)
    # subida hacia el final
    if t0 > 4.7:
        img = flash(img, prog(t0, 4.7, 5.0) * 0.6)
    return finish(img)


GRID_CACHE = {}


def grid_visual(dr, car_w):
    k = (dr['id'], car_w)
    if k not in GRID_CACHE:
        fig, car = driver_visual(dr)
        car = car.resize((car_w, round(car.height * car_w / car.width)), Image.LANCZOS)
        fh = int(fig.height * car_w / 760 * 0.95)
        fig = fig.resize((round(fig.width * fh / fig.height), fh), Image.LANCZOS)
        GRID_CACHE[k] = (fig, car)
    return GRID_CACHE[k]


def scene_grid(t):
    """La grilla completa: los 7 autos alineados con su piloto al lado (4 s)."""
    t0 = t - T_GRID
    img = base()
    d = ImageDraw.Draw(img)
    # piso con líneas de grilla en perspectiva
    for i in range(9):
        y = 500 + i * i * 7
        d.line([(0, y), (W, y)], fill=(28, 30, 38), width=2)
    speed_lines(img, t, RED, alpha=30, speed=700)
    d = ImageDraw.Draw(img)
    a = ease_out(prog(t0, 0, 0.4))
    text(d, (W // 2, 100), 'LA GRILLA', font(ANTON, int(120 * (0.85 + 0.15 * a))), (255, 255, 255), 'mm', spacing=8)
    text(d, (W // 2, 172), 'TODOS LISTOS PARA LA LARGADA', font(FIRA, 34), tuple(int(v * a + 11 * (1 - a)) for v in (170, 170, 178)), 'mm', spacing=6)
    rows = DATA['drivers']
    back = rows[3:]          # 4º en adelante, atrás y más chicos
    front = [rows[1], rows[0], rows[2]] if len(rows) >= 3 else rows[:3]
    def place(group, car_w, floor, delay0, gap):
        vis = [grid_visual(dr, car_w) for dr in group]
        widths = [f.width * 0.7 + c.width for f, c in vis]
        total = sum(widths) + gap * (len(group) - 1)
        x = (W - total) / 2
        for i, (dr, (fig, car), w) in enumerate(zip(group, vis, widths)):
            e = ease_out(prog(t0, delay0 + i * 0.15, delay0 + 0.5 + i * 0.15))
            if e <= 0:
                x += w + gap
                continue
            dy = int((1 - e) * 120)
            cx = int(x + fig.width * 0.7)
            sh = Image.new('RGBA', (car.width, 40), (0, 0, 0, 0))
            ImageDraw.Draw(sh).ellipse([20, 0, car.width - 20, 40], fill=(0, 0, 0, 160))
            sh = sh.filter(ImageFilter.GaussianBlur(12))
            img.paste(sh, (cx, floor - 26 + dy), sh)
            c2 = car.copy(); c2.putalpha(c2.getchannel('A').point(lambda p: int(p * e)))
            img.paste(c2, (cx, floor - car.height + 12 + dy), c2)
            f2 = fig.copy(); f2.putalpha(f2.getchannel('A').point(lambda p: int(p * e)))
            img.paste(f2, (int(x), floor - fig.height + dy), f2)
            dd = ImageDraw.Draw(img)
            col = hexrgb(dr['color'])
            label = f"P{dr['pos']}  {dr['name'].upper()}"
            lf = font(ANTON, 40 if car_w > 400 else 32)
            lx = cx + car.width / 2
            lw = dd.textlength(label, font=lf) + 30
            dd.rounded_rectangle([lx - lw / 2, floor + 24 + dy, lx + lw / 2, floor + 24 + (58 if car_w > 400 else 48) + dy], 10,
                                 fill=(16, 17, 22), outline=col, width=3)
            text(dd, (lx, floor + 24 + (29 if car_w > 400 else 24) + dy), label, lf, (255, 255, 255), 'mm')
            x += w + gap
    place(back, 310, 480, 0.3, 50)
    place(front, 450, 930, 1.0, 60)
    img = flash(img, (1 - prog(t0, 0, 0.2)) * 0.7)
    return finish(img)


def scene_end(t):
    """Cierre (6 s)."""
    t0 = t - T_END
    img = base()
    d = ImageDraw.Draw(img)
    speed_lines(img, t, RED, alpha=50, speed=1200)
    d = ImageDraw.Draw(img)
    s = ease_back(prog(t0, 0.0, 0.5))
    z = 1 + 0.03 * t0
    text(d, (W // 2, 290), 'CAMPEONATO DE', font(ANTON, int(70 * z)), (190, 190, 198), 'mm', spacing=10)
    text(d, (W // 2, 480), 'VILLA ELITE', font(ANTON, int(230 * z * (0.7 + 0.3 * s))), (255, 255, 255), 'mm', spacing=6)
    bw = int(900 * ease_out(prog(t0, 0.2, 0.7)))
    d.rectangle([W // 2 - bw // 2, 628, W // 2 + bw // 2, 642], fill=RED)
    a = ease_out(prog(t0, 0.7, 1.3))
    q = '¿QUIÉN SERÁ EL CAMPEÓN?'
    col = tuple(int(255 * a + 11 * (1 - a)) for _ in range(3))
    text(d, (W // 2, 690), q, font(FIRA, 64), col, 'mm', spacing=4)
    a2 = ease_out(prog(t0, 1.4, 2.0))
    url = 'marcos35782.github.io/tabla_puntos'
    text(d, (W // 2, 790), url, font(FIRAB, 38), tuple(int(v * a2 + 11 * (1 - a2)) for v in (150, 150, 160)), 'mm')
    # sponsor
    a3 = ease_out(prog(t0, 1.8, 2.4))
    if a3 > 0:
        logo = load_rgba(os.path.join(ROOT, 'assets', 'sponsors', 'el-mango.webp'), width=64)
        lay = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        ld = ImageDraw.Draw(lay)
        f = font(FIRAB, 30)
        label = 'Con el apoyo de El Mango'
        tw = ld.textlength(label, font=f)
        x0 = W // 2 - (64 + 18 + tw) / 2
        lay.paste(logo, (int(x0), 920), logo)
        ld.text((x0 + 82, 952), label, font=f, fill=(240, 160, 48, 255), anchor='lm')
        lay.putalpha(lay.getchannel('A').point(lambda p: int(p * a3)))
        img.paste(lay, (0, 0), lay)
    img = flash(img, (1 - prog(t0, 0, 0.3)))
    if t0 > 5.0:
        img = Image.blend(img, Image.new('RGB', (W, H), (0, 0, 0)), prog(t0, 5.0, 6.0))
    return finish(img)


ORDER = list(reversed(DATA['drivers']))   # del último al primero
CIRC_STEP = 0.75                           # cada circuito en pantalla
DRV = 3.0                                  # cada piloto en pantalla
T_CIRC = 7.0
T_DRV = T_CIRC + CIRC_STEP * len(DATA['circuits'])
T_STAND = T_DRV + DRV * len(ORDER)
T_GRID = T_STAND + 5.0
T_END = T_GRID + 4.0
T_TOTAL = T_END + 6.0
SCENES = [('s01_lights', 0.0, 4.0, scene_lights), ('s02_season', 4.0, T_CIRC, scene_season),
          ('s03_circuits', T_CIRC, T_DRV, scene_circuits)]
for i, dr in enumerate(ORDER):
    st = T_DRV + i * DRV
    SCENES.append((f's{4 + i:02d}_{dr["id"]}', st, st + DRV, (lambda t, dr=dr, st=st: scene_driver(t, dr, st))))
n = 4 + len(ORDER)
SCENES += [(f's{n:02d}_standings', T_STAND, T_GRID, scene_standings), (f's{n + 1:02d}_grid', T_GRID, T_END, scene_grid),
           (f's{n + 2:02d}_end', T_END, T_TOTAL, scene_end)]


def frame_at(t):
    for name, a, b, fn in SCENES:
        if a <= t < b:
            return fn(t)
    return SCENES[-1][3](t)


def render_scene(name, a, b, fn):
    tmp = OUT + name + '.tmp.mp4'
    final = OUT + name + '.mp4'
    p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}',
                          '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18',
                          '-pix_fmt', 'yuv420p', tmp], stdin=subprocess.PIPE)
    n = round((b - a) * FPS)
    for k in range(n):
        p.stdin.write(fn(a + k / FPS).tobytes())
    p.stdin.close()
    if p.wait() == 0:
        os.replace(tmp, final)
    return final


if __name__ == '__main__':
    if sys.argv[1] == 'stills':
        for t in map(float, sys.argv[2:]):
            frame_at(t).save(f'{BUILD}still_{t:05.2f}.jpg', quality=90)
    elif sys.argv[1] == 'times':
        print(json.dumps({'circ': T_CIRC, 'step': CIRC_STEP, 'n_circ': len(DATA['circuits']), 'drv': T_DRV, 'drv_len': DRV,
                          'n_drv': len(ORDER), 'stand': T_STAND, 'grid': T_GRID, 'end': T_END, 'total': T_TOTAL}))
    elif sys.argv[1] == 'scene':
        for name, a, b, fn in SCENES:
            if name in sys.argv[2:] or 'all' in sys.argv[2:]:
                print(render_scene(name, a, b, fn), flush=True)
