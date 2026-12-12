#!/usr/bin/env python3
"""
Rastro v2: marca con el logo de huellas + video tipo anuncio (Hackaconce 2026).
Hecho con Claude. Persona, empresas, chat y correos 100% ficticios.

    python3 rastro_v2.py all      # lámina, logos, capturas y video
    python3 rastro_v2.py video
    python3 rastro_v2.py t=17.5   # prueba de un cuadro -> /tmp/rv2.png
Para cambiar el nombre: APP_NAME / TAGLINE más abajo.
"""
import math, os, sys, subprocess, shutil
from functools import lru_cache
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(HERE, "..", "..", "codigo")))
import rastro as R                      # ayudas de dibujo de la v1
from rastro import C, P, font, prog, clamp, eo, eio, eback, A

APP_NAME = "Rastro"
TAGLINE = "No dejes rastro."
SUBLINE = "Descubre quién tiene tus datos, bórralos con un toque y protégete antes de hablar con una IA."
LAW = "Ley 21.719"
OUT = os.path.abspath(os.path.join(HERE, ".."))
FRAMES = "/tmp/rastro_v2_frames"
FPS, DUR = 30, 30.5
S, W, H = R.S, R.W, R.H

# ---- paleta "Nocturno"
BG = (10, 10, 12); SURF = (16, 16, 20); CARD = (28, 28, 36); CARD2 = (38, 38, 48); LINE2 = (54, 54, 66)
TXT = (245, 245, 247); TXT2 = (150, 150, 166); TXT3 = (105, 105, 120)
VIO = (124, 92, 255); CYA = (45, 226, 230); VIO_L = (196, 182, 255); VIO_D = (38, 30, 78)
RED = (255, 77, 94); RED_D = (72, 22, 32); GRN = (61, 220, 151); GRN_D = (16, 58, 44)
AMB = (255, 184, 64); AMB_D = (70, 50, 16)

FD = "/usr/share/fonts/opentype/inter"
R.FONTS.update({"D": f"{FD}/InterDisplay-Black.otf", "DX": f"{FD}/InterDisplay-ExtraBold.otf",
                "DB": f"{FD}/InterDisplay-Bold.otf", "DS": f"{FD}/InterDisplay-SemiBold.otf"})

FEET = {"L": (0.1333, 0.3436, 0.4821, 0.8564), "R": (0.5154, 0.1436, 0.8641, 0.6564)}
_foot = {k: Image.open(os.path.join(HERE, f"pie-{k}.png")) for k in "LR"}


# ---------------------------------------------------------------- utilidades
@lru_cache(maxsize=64)
def grad_img(wpx, hpx, c1=VIO, c2=CYA, vertical=False):
    t = np.linspace(0, 1, hpx if vertical else wpx, dtype=np.float32)
    t = t[:, None] if vertical else t[None, :]
    t = np.broadcast_to(t, (hpx, wpx))[..., None]
    arr = np.array(c1, np.float32) * (1 - t) + np.array(c2, np.float32) * t
    return Image.fromarray(arr.astype(np.uint8), "RGB")


def amask(mask, a):
    if a >= 0.999: return mask
    lut = [int(v * a) for v in range(256)]
    return mask.point(lut)


def grad_rr(img, x, y, w, h, r, a=1.0, c1=VIO, c2=CYA, vertical=False):
    wp, hp = P(w), P(h)
    if wp <= 0 or hp <= 0 or a <= 0: return
    m = Image.new("L", (wp, hp), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, wp - 1, hp - 1], radius=P(min(r, w / 2, h / 2)), fill=255)
    img.paste(grad_img(wp, hp, c1, c2, vertical), (P(x), P(y)), amask(m, a))


def grad_text(img, x, y, txt, size, w="D", anchor="la", a=1.0, c1=VIO, c2=CYA):
    if a <= 0: return
    f = font(w, size)
    d = ImageDraw.Draw(img)
    bx0, by0, bx1, by1 = d.textbbox((P(x), P(y)), txt, font=f, anchor=anchor)
    m = Image.new("L", (bx1 - bx0 + 2, by1 - by0 + 2), 0)
    ImageDraw.Draw(m).text((P(x) - bx0, P(y) - by0), txt, font=f, fill=255, anchor=anchor)
    img.paste(grad_img(m.width, m.height, c1, c2), (bx0, by0), amask(m, a))


@lru_cache(maxsize=256)
def foot_mask(k, wpx, hpx):
    return _foot[k].resize((max(1, wpx), max(1, hpx)), Image.LANCZOS)


def paste_foot(img, k, x, y, w, h, color=TXT, a=1.0):
    if a <= 0 or w <= 0: return
    m = foot_mask(k, P(w), P(h))
    img.paste(Image.new("RGB", m.size, color), (P(x), P(y)), amask(m, a))


def icon(img, c, cx, cy, size, pf=(1, 1), a=1.0, pop=1.0):
    """Ícono de la app: cuadrado grafito con las dos huellas (logo de Sergio)."""
    s = size * pop
    if s <= 1: return
    x0, y0 = cx - s / 2, cy - s / 2
    grad_rr(img, x0, y0, s, s, 0.225 * s, a, (50, 50, 55), (14, 14, 16), vertical=True)
    c.rr(x0, y0, s, s, 0.225 * s, outline=(110, 110, 118), width=max(1, s / 200), a=0.55 * a)
    for k, p in zip("LR", pf):
        if p <= 0: continue
        u0, v0, u1, v1 = FEET[k]
        sc = 1 + 0.5 * (1 - eo(p))
        fw, fh = (u1 - u0) * s * sc, (v1 - v0) * s * sc
        fx = x0 + (u0 + u1) / 2 * s - fw / 2
        fy = y0 + (v0 + v1) / 2 * s - fh / 2
        paste_foot(img, k, fx, fy, fw, fh, (250, 250, 250), a * min(1, p * 1.6))


def foot_trail(img, t, t0, start, end, n, h=70, color=TXT, step_dt=0.09, fade=True, a=1.0):
    """Huellas que caminan de start a end, alternando pie."""
    for i in range(n):
        ts = t0 + i * step_dt
        if t < ts: break
        k = eo(prog(t, ts, ts + 0.12))
        u = i / max(1, n - 1)
        x = start[0] + (end[0] - start[0]) * u
        y = start[1] + (end[1] - start[1]) * u
        dx, dy = end[0] - start[0], end[1] - start[1]
        L = math.hypot(dx, dy) or 1
        off = 22 * (h / 70) * (1 if i % 2 else -1)
        x += -dy / L * off; y += dx / L * off
        ft = "R" if i % 2 else "L"
        u0, v0, u1, v1 = FEET[ft]
        fh = h * (1.25 - 0.25 * k); fw = fh * (u1 - u0) / (v1 - v0)
        al = a * k * ((0.35 + 0.65 * u) if fade else 1)
        paste_foot(img, ft, x - fw / 2, y - fh / 2, fw, fh, color, al)


def slam(c, x, y, txt, size, t, t0, w="D", fill=TXT, anchor="la", dur=0.22, grad=False, a=1.0):
    k = prog(t, t0, t0 + dur)
    if k <= 0: return
    sc = 1 + 0.32 * (1 - eo(k))
    al = a * min(1, k * 2.5)
    sz = round(size * sc)
    if grad: grad_text(c.img, x, y, txt, sz, w, anchor, al)
    else: c.text(x, y, txt, sz, w, fill, al, anchor=anchor)


# ------------------------------------------------------------------ fondo
def aura(t, strength=1.0, mood="vio"):
    w, h = 240, 135
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    xx /= w; yy /= h
    def blob(cx, cy, r):
        d = np.sqrt(((xx - cx) * 1.78) ** 2 + (yy - cy) ** 2) / r
        return np.clip(1 - d, 0, 1) ** 2
    g1 = blob(0.22 + 0.06 * math.sin(t * 0.7), 0.30 + 0.05 * math.cos(t * 0.5), 0.75) * 0.38 * strength
    g2 = blob(0.82 + 0.05 * math.cos(t * 0.6), 0.78 + 0.06 * math.sin(t * 0.8), 0.70) * 0.26 * strength
    c1, c2 = (VIO, CYA) if mood == "vio" else (RED, VIO)
    arr = np.array(BG, np.float32)[None, None, :] * np.ones((h, w, 1), np.float32)
    arr = arr + g1[..., None] * (np.array(c1, np.float32) - arr) + g2[..., None] * (np.array(c2, np.float32) - arr)
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB").resize((W * S, H * S), Image.BICUBIC)


# --------------------------------------------------------------- teléfono
PW, PH = R.PW, R.PH
SW, SH = R.SW, R.SH


def draw_phone(frame, c, x, y, scr):
    ph = R.phone_assets(); pad = ph["pad"]
    frame.paste(ph["shadow_fill"], (P(x - pad), P(y - pad + 30)), ph["shadow"])
    c.rr(x, y, PW, PH, 64, fill=(20, 20, 24))
    c.rr(x + 2, y + 2, PW - 4, PH - 4, 62, outline=(84, 84, 94), width=2)
    frame.paste(scr, (P(x + 14), P(y + 14)), ph["mask"])
    c.rr(x + PW / 2 - 60, y + 26, 120, 34, 17, fill=(0, 0, 0))


def status_bar(c):
    c.text(32, 29, "9:41", 16, "s", TXT, anchor="lm")
    for i in range(4):
        c.rr(318 + i * 6, 33 - i * 3, 4, 5 + i * 3, 1, fill=TXT)
    c.rr(352, 22, 28, 14, 4, outline=TXT, width=1.5)
    c.rr(355, 25, 19, 8, 2, fill=TXT)


def tap(c, x, y, lt, t0):
    if t0 - 0.3 <= lt < t0:
        k = eo(prog(lt, t0 - 0.3, t0))
        c.circle(x, y, 26 - 4 * k, fill=WHITE_, a=0.20 * k)
    if t0 <= lt < t0 + 0.6:
        k = prog(lt, t0, t0 + 0.6)
        c.circle(x, y, 22 * (1 - k * 0.3), fill=WHITE_, a=0.28 * (1 - k))
        c.circle(x, y, 22 + 46 * eo(k), outline=WHITE_, width=2.5, a=0.35 * (1 - k))
WHITE_ = (255, 255, 255)


def chip(c, x, y, txt, bg, fg, size=12.5, a=1.0, h=26, right=False, w="s"):
    cw = c.tw(txt, size, w) + 22
    if right: x -= cw
    c.rr(x, y, cw, h, h / 2, fill=bg, a=a)
    c.text(x + 11, y + h / 2, txt, size, w, fg, a, anchor="lm")
    return cw


def app_header(c, title=APP_NAME):
    icon(c.img, c, 42, 78, 34)
    c.text(68, 78, title, 22, "DX", TXT, anchor="lm")
    c.circle(376, 78, 18, fill=CARD2); c.text(376, 78, "C", 16, "b", VIO_L, anchor="mm")


COMP = R.COMPANIES


def scr_discover(c, lt):
    status_bar(c); app_header(c)
    c.text(24, 116, "Hola, Cami", 30, "DX", TXT)
    c.text(24, 160, "Esto es lo que encontramos", 17, "r", TXT2)
    p = eio(prog(lt, 0.15, 1.3))
    c.rr(16, 200, 380, 124, 18, fill=CARD)
    if p < 1:
        c.text(36, 228, "Revisando de quién te llegan correos…", 16, "s", TXT, anchor="lm")
    else:
        c.circle(44, 228, 11, fill=GRN); R.check_icon(c, 44, 228, 10, BG, 2.4)
        c.text(64, 228, "Listo: este es tu mapa de datos", 16, "s", TXT, anchor="lm")
    c.rr(36, 256, 340, 10, 5, fill=LINE2)
    grad_rr(c.img, 36, 256, max(10, 340 * p), 10, 5)
    R.lock_icon(c, 36, 286, TXT2)
    c.text(56, 296, "Procesado solo en tu teléfono", 14, "m", TXT2, anchor="lm")
    if p > 0:
        c.text(24, 346, f"{int(round(23 * p))} empresas tienen tus datos", 20, "b", TXT, a=min(1, p * 4))
    for i, (name, cat, ini, col, nd) in enumerate(COMP):
        a = eo(prog(lt, 1.1 + i * 0.13, 1.4 + i * 0.13))
        if a <= 0: continue
        y = 392 + i * 88; dx = 40 * (1 - a)
        c.rr(16 + dx, y, 380, 76, 16, fill=CARD, a=a)
        c.circle(52 + dx, y + 38, 22, fill=col, a=a)
        c.text(52 + dx, y + 38, ini, 15, "b", WHITE_, a, anchor="mm")
        c.text(86 + dx, y + 27, name, 17, "s", TXT, a, anchor="lm")
        c.text(86 + dx, y + 51, cat, 13.5, "r", TXT2, a, anchor="lm")
        chip(c, 366 + dx, y + 25, f"{nd} datos", VIO_D, VIO_L, 12.5, a, right=True)
        c.line([(374 + dx, y + 32), (380 + dx, y + 38), (374 + dx, y + 44)], TXT3, 2, a)


ACTIONS = R.ACTIONS


def scr_delete(c, lt):
    status_bar(c)
    c.line([(34, 70), (26, 78), (34, 86)], VIO_L, 2.6)
    c.text(44, 78, "Empresas", 16, "m", VIO_L, anchor="lm")
    name, cat, ini, col, nd = COMP[1]
    c.circle(206, 148, 44, fill=col); c.text(206, 148, ini, 28, "b", WHITE_, anchor="mm")
    c.text(206, 216, name, 26, "DX", TXT, anchor="mm")
    c.text(206, 246, "Gimnasio · empresa ficticia", 15, "r", TXT2, anchor="mm")
    c.rr(16, 276, 380, 136, 18, fill=CARD)
    c.text(34, 302, "Datos que probablemente tiene", 15, "s", TXT2, anchor="lm")
    x, y = 34, 322
    for tag in ["Nombre", "Correo", "Teléfono", "Pagos", "Asistencia", "Dirección"]:
        wch = c.tw(tag, 14, "m") + 22
        if x + wch > 380: x, y = 34, y + 38
        c.rr(x, y, wch, 30, 15, fill=CARD2)
        c.text(x + 11, y + 15, tag, 14, "m", TXT, anchor="lm")
        x += wch + 8
    c.text(24, 434, "¿Qué quieres hacer?", 19, "b", TXT)
    for i, (lab, legal) in enumerate(ACTIONS):
        a = eo(prog(lt, 0.0 + i * 0.07, 0.25 + i * 0.07))
        y = 470 + i * 66
        if i == 2:
            done = lt >= 1.75
            col2 = GRN if done else ((225, 60, 78) if 1.1 <= lt < 1.3 else RED)
            c.rr(16, y, 380, 54, 14, fill=col2, a=a)
            if done:
                R.check_icon(c, 40, y + 27, 10, BG, 2.6)
                c.text(56, y + 27, "Solicitud enviada", 17, "b", BG, a, anchor="lm")
            elif lt >= 1.3:
                ang = (lt * 500) % 360
                c.d.arc([P(30), P(y + 18), P(48), P(y + 36)], ang, ang + 260, fill=A(WHITE_, a), width=P(2.4))
                c.text(58, y + 27, "Enviando solicitud…", 17, "b", WHITE_, a, anchor="lm")
            else:
                c.text(36, y + 27, lab, 17, "b", WHITE_, a, anchor="lm")
                c.text(376, y + 27, legal, 13, "m", WHITE_, 0.85 * a, anchor="rm")
        else:
            c.rr(16, y, 380, 54, 14, fill=CARD, a=a)
            c.text(36, y + 27, lab, 17, "s", TXT, a, anchor="lm")
            c.text(376, y + 27, legal, 13, "m", TXT2, a, anchor="rm")
    tap(c, 240, 470 + 2 * 66 + 27, lt, 1.1)


TRACK = [("VolaYa Viajes", "Acceso", "Respondida", GRN_D, GRN, (219, 39, 119), "VY"),
         ("Fintek Sur", "Portabilidad", "Prórroga +30", AMB_D, AMB, (37, 99, 235), "FS"),
         ("Mercadito Zeta", "Oposición", "En plazo", VIO_D, VIO_L, (234, 88, 12), "MZ")]


def scr_deadline(c, lt):
    status_bar(c)
    c.text(24, 64, "Mis solicitudes", 28, "DX", TXT)
    day = 1 + int(round(29 * eio(prog(lt, 0.15, 1.5))))
    c.rr(16, 118, 380, 232, 22, fill=CARD)
    cx, cy, r = 104, 234, 64
    c.d.arc([P(cx - r), P(cy - r), P(cx + r), P(cy + r)], 0, 360, fill=A(LINE2), width=P(12))
    late = day >= 30
    c.d.arc([P(cx - r), P(cy - r), P(cx + r), P(cy + r)], -90, -90 + 360 * day / 30,
            fill=A(RED if late else CYA), width=P(12))
    c.text(cx, cy - 8, f"Día {day}", 22, "b", TXT, anchor="mm")
    c.text(cx, cy + 18, "de 30", 14, "r", TXT2, anchor="mm")
    c.text(190, 168, "Rapidito Delivery", 18, "b", TXT, anchor="lm")
    c.text(190, 194, "Eliminación de datos", 15, "r", TXT2, anchor="lm")
    if late: chip(c, 190, 214, "Plazo vencido", RED_D, RED, 13)
    else: chip(c, 190, 214, "En plazo", VIO_D, VIO_L, 13)
    c.text(190, 272, "Sin respuesta" if late else f"Quedan {30 - day} días", 17, "b", TXT, anchor="lm")
    c.text(190, 298, "Te ayudamos a reclamar" if late else "Te avisamos si no responden", 13, "r", TXT2, anchor="lm")
    c.text(24, 378, "Otras solicitudes", 16, "s", TXT2, anchor="lm")
    for i, (name, kind, st, bg, fg, col, ini) in enumerate(TRACK):
        y = 400 + i * 84
        c.rr(16, y, 380, 72, 16, fill=CARD)
        c.circle(50, y + 36, 20, fill=col); c.text(50, y + 36, ini, 14, "b", WHITE_, anchor="mm")
        c.text(82, y + 26, name, 16, "s", TXT, anchor="lm")
        c.text(82, y + 49, kind, 13.5, "r", TXT2, anchor="lm")
        chip(c, 382, y + 23, st, bg, fg, 12.5, right=True)
    if lt >= 1.6:
        k = eo(prog(lt, 1.6, 2.0)); y = -110 + 160 * k
        c.rr(10, y, 392, 100, 22, fill=CARD2)
        icon(c.img, c, 36, y + 26, 24)
        c.text(56, y + 26, f"{APP_NAME.upper()} · ahora", 12, "s", TXT2, anchor="lm")
        c.text(26, y + 54, "Rapidito Delivery no respondió en 30 días.", 14.5, "b", TXT, anchor="lm")
        c.text(26, y + 78, "¿Te ayudamos a reclamar ante la Agencia?", 14, "r", TXT, anchor="lm")


# --------------------------------------------------- chat con escudo de prompts
PROMPT = ("Hola, soy Camila Rojas, tengo 24 años y soy la única química farmacéutica de la farmacia "
          "de Contulmo. Me diagnosticaron diabetes tipo 1. ¿Qué dieta me recomiendas?")
SPANS = [("Camila Rojas", RED), ("24 años", RED), ("única química farmacéutica", RED), ("Contulmo", RED),
         ("diabetes tipo 1", AMB)]
SAFE = ("Tengo veintitantos, trabajo de pie en una farmacia y me diagnosticaron diabetes tipo 1. "
        "¿Qué dieta me recomiendas?")
REPLY = ("Con diabetes tipo 1 lo clave es contar carbohidratos y coordinarlos con tu insulina. "
         "Como pasas el día de pie, te conviene…")
DETECT = [("Nombre", RED_D, RED), ("Edad exacta", RED_D, RED), ("Trabajo único", RED_D, RED),
          ("Comuna", RED_D, RED), ("Salud: se mantiene", AMB_D, AMB)]


def draw_wrapped(c, x, y, text, size, w, fill, maxw, lh, shown=None, spans=(), a=1.0):
    lines = c.wrap(text, size, w, maxw)
    idx = 0; rem = len(text) if shown is None else shown
    for ln in lines:
        start = text.find(ln, idx); idx = start + len(ln)
        for sp, col in spans:
            s0 = text.find(sp)
            s1 = s0 + len(sp)
            a0, a1 = max(s0, start), min(s1, start + len(ln))
            if a1 > a0:
                x0 = x + c.tw(ln[:a0 - start], size, w); x1 = x + c.tw(ln[:a1 - start], size, w)
                c.rr(x0 - 2, y - lh / 2 + 2, x1 - x0 + 4, lh - 4, 4, fill=col, a=0.28 * a)
                c.line([(x0, y + lh / 2 - 3), (x1, y + lh / 2 - 3)], col, 1.6, a, caps=False)
        if rem <= 0: break
        c.text(x, y, ln[:rem], size, w, fill, a, anchor="lm")
        rem -= len(ln) + 1
        y += lh
    return y, len(lines)


def scr_chat(c, lt):
    status_bar(c)
    c.circle(40, 78, 16, fill=CARD2); c.text(40, 78, "IA", 12, "b", TXT, anchor="mm")
    c.text(66, 78, "Asistente IA", 19, "b", TXT, anchor="lm")
    c.text(386, 78, "app ficticia", 12, "m", TXT3, anchor="rm")
    c.line([(0, 106), (412, 106)], CARD2, 1.5, caps=False)
    sent = lt >= 6.75
    if not sent:
        c.text(206, 300, "¿En qué te ayudo hoy?", 22, "DX", TXT2, anchor="mm")
        # compositor que crece
        lines = c.wrap(PROMPT, 15, "r", 300)
        n = len(lines)
        hh = 30 + n * 22
        y0 = 810 - hh
        c.rr(14, y0, 384, hh + 12, 22, fill=CARD)
        shown = int(len(PROMPT) * prog(lt, 0.25, 2.1))
        draw_wrapped(c, 32, y0 + 26, PROMPT, 15, "r", TXT, 300, 22, shown=shown)
        if lt < 2.2 and int(lt * 4) % 2 == 0:
            pass
        bc = (70, 70, 84) if shown == 0 else WHITE_
        c.circle(370, y0 + hh - 10, 17, fill=bc)
        c.line([(370, y0 + hh - 3), (370, y0 + hh - 17)], BG, 2.6)
        c.line([(363, y0 + hh - 11), (370, y0 + hh - 18), (377, y0 + hh - 11)], BG, 2.6)
        tap(c, 370, y0 + hh - 10, lt, 2.45)
    else:
        # burbuja del usuario con la versión segura
        lines = c.wrap(SAFE, 15, "m", 270)
        bh = 24 + len(lines) * 22
        k = eo(prog(lt, 6.75, 7.1))
        by = 140 + 30 * (1 - k)
        grad_rr(c.img, 112, by, 284, bh, 20, k)
        draw_wrapped(c, 128, by + 23, SAFE, 15, "m", WHITE_, 270, 22, a=k)
        icon(c.img, c, 250, by + bh + 18, 18, a=k)
        c.text(264, by + bh + 18, f"Protegido por {APP_NAME}", 12.5, "s", VIO_L, k, anchor="lm")
        ry = by + bh + 50
        if 7.2 <= lt < 7.9:
            for j in range(3):
                c.circle(40 + j * 16, ry + 20, 5, fill=TXT2, a=0.4 + 0.6 * ((math.sin(lt * 12 - j) + 1) / 2))
        if lt >= 7.9:
            rl = c.wrap(REPLY, 15, "r", 300)
            rh = 24 + len(rl) * 22
            c.rr(16, ry, 330, rh, 20, fill=CARD)
            draw_wrapped(c, 32, ry + 23, REPLY, 15, "r", TXT, 300, 22,
                         shown=int(len(REPLY) * prog(lt, 7.9, 9.0)))
        c.rr(14, 768, 384, 54, 22, fill=CARD)
        c.text(32, 795, "Escribe un mensaje…", 15, "r", TXT3, anchor="lm")
    # hoja del escudo
    if 2.65 <= lt < 6.75:
        kin = eo(prog(lt, 2.65, 3.05)); kout = eio(prog(lt, 6.35, 6.75))
        c.rr(0, 0, 412, 862, 0, fill=(0, 0, 0), a=0.55 * kin * (1 - kout))
        sy = 160 + 700 * (1 - kin) + 700 * kout
        grad_rr(c.img, 6, sy - 2, 400, 862 - sy + 60, 30, 1.0)
        c.rr(8, sy, 396, 862 - sy + 60, 28, fill=(20, 20, 27))
        c.rr(181, sy + 10, 50, 5, 2.5, fill=LINE2)
        icon(c.img, c, 40, sy + 40, 26)
        c.text(60, sy + 40, f"{APP_NAME} · Escudo de prompts", 13, "s", TXT2, anchor="lm")
        c.text(26, sy + 76, "Ojo: este mensaje te identifica", 20.5, "DX", TXT, anchor="lm")
        c.text(26, sy + 108, "Riesgo de identificación", 13.5, "m", TXT2, anchor="lm")
        c.text(386, sy + 108, "Alto", 13.5, "b", RED, anchor="rm")
        c.rr(26, sy + 122, 360, 8, 4, fill=CARD2)
        c.rr(26, sy + 122, 360 * 0.88 * eo(prog(lt, 3.0, 3.6)), 8, 4, fill=RED)
        c.text(26, sy + 152, "TU MENSAJE", 11.5, "b", TXT3, anchor="lm")
        c.rr(20, sy + 164, 372, 118, 14, fill=CARD)
        hl = eo(prog(lt, 3.2, 3.6))
        draw_wrapped(c, 34, sy + 182, PROMPT, 13, "r", TXT2, 346, 19, spans=SPANS if hl > 0 else (), a=1)
        x, y = 20, sy + 292
        for j, (lab, bg, fg) in enumerate(DETECT):
            a = eo(prog(lt, 3.3 + j * 0.1, 3.5 + j * 0.1))
            cw = c.tw(lab, 12.5, "s") + 22
            if x + cw > 394: x, y = 20, y + 32
            chip(c, x, y, lab, bg, fg, 12.5, a)
            x += cw + 6
        y += 44
        c.text(26, y, "VERSIÓN SEGURA", 11.5, "b", CYA, anchor="lm")
        chip(c, 392, y - 12, "Riesgo bajo", GRN_D, GRN, 11.5, eo(prog(lt, 4.9, 5.2)), h=24, right=True)
        c.rr(20, y + 14, 372, 96, 14, fill=CARD, outline=CYA, width=1.2, a=1)
        draw_wrapped(c, 34, y + 34, SAFE, 13.5, "m", TXT, 346, 20,
                     shown=int(len(SAFE) * prog(lt, 3.9, 5.0)))
        y += 122
        c.text(206, y, "Obtienes la misma respuesta, sin decir quién eres.", 12.5, "m", TXT2, anchor="mm")
        y += 20
        pressed = 5.95 <= lt < 6.15
        grad_rr(c.img, 20, y, 372, 52, 16, 0.8 if pressed else 1.0)
        c.text(206, y + 26, "Enviar este en vez", 17, "b", WHITE_, anchor="mm")
        c.rr(20, y + 60, 372, 44, 14, outline=LINE2, width=1.5)
        c.text(206, y + 82, "Enviar el original", 15, "m", TXT2, anchor="mm")
        tap(c, 280, y + 26, lt, 5.95)


def render_screen(fn, lt):
    img = Image.new("RGB", (P(SW), P(SH)), SURF)
    fn(C(img), lt)
    return img


# ----------------------------------------------------------------- escenas
def label(img, x, y, txt, a=1.0, anchor="la"):
    grad_text(img, x, y, txt, 22, "b", anchor, a)


def caption(c, t, t0, t1, lab, title, sub, x=150, y=300, maxw=940, tsize=76, fade_out=True):
    ain = eo(prog(t, t0, t0 + 0.3))
    a = ain * ((1 - prog(t, t1 - 0.2, t1)) if fade_out else 1)
    if a <= 0: return y
    dy = 30 * (1 - ain)
    label(c.img, x, y + dy, lab, a)
    yy = y + 44 + dy
    for ln in c.wrap(title, tsize, "D", maxw):
        c.text(x, yy, ln, tsize, "D", TXT, a); yy += tsize * 1.08
    yy += 22
    for ln in c.wrap(sub, 30, "r", maxw - 40):
        c.text(x, yy, ln, 30, "r", TXT2, a); yy += 43
    return yy


def footer(c, txt="Demo · persona, empresas y chat ficticios"):
    c.text(150, 1030, txt, 18, "m", TXT3, anchor="lm")


def sc_hook(t):
    img = aura(t, 0.8); c = C(img)
    a_txt = 1 - prog(t, 1.25, 1.45)
    slam(c, 960, 330, "Tus datos", 150, t, 0.05, anchor="mm", a=a_txt)
    slam(c, 960, 500, "andan por", 150, t, 0.38, anchor="mm", a=a_txt)
    slam(c, 960, 670, "todas partes.", 150, t, 0.71, anchor="mm", grad=True, a=a_txt)
    if t >= 1.3:
        rng = np.random.default_rng(7)
        names = R.CLOUD * 2
        for i, nm in enumerate(names):
            ang = (i / len(names)) * 2 * math.pi + rng.uniform(-0.12, 0.12); dist = rng.uniform(420, 980)
            d0 = 1.3 + rng.uniform(0, 0.35)
            k = eo(prog(t, d0, d0 + 0.6))
            if k <= 0: continue
            x = 960 + math.cos(ang) * dist * k * 1.0 - 150
            y = 540 + math.sin(ang) * dist * k * 0.55 - 30
            col = R.CLOUD_COLORS[i % len(R.CLOUD_COLORS)]
            cw = c.tw(nm, 22, "s") + 84
            c.rr(x, y, cw, 60, 30, fill=CARD, outline=LINE2, width=1.5, a=min(1, k * 1.5))
            c.circle(x + 31, y + 30, 19, fill=col, a=k)
            c.text(x + 31, y + 30, R.initials(nm), 13, "b", WHITE_, k, anchor="mm")
            c.text(x + 60, y + 30, nm, 22, "s", TXT, k, anchor="lm")
        k = eo(prog(t, 1.55, 1.85))
        c.rr(960 - 420, 400, 840, 290, 40, fill=BG, a=0.82 * k)
        n = int(round(23 * eio(prog(t, 1.55, 2.2))))
        grad_text(img, 960, 500, f"{n} empresas", 120, "D", "mm", k)
        c.text(960, 610, "ya tienen los tuyos. ¿Sabes cuáles?", 40, "DS", TXT, k, anchor="mm")
    return img


def sc_logo(t):
    lt = t - 2.7
    img = aura(t, 1.0); c = C(img)
    pop = eback(prog(lt, 0.0, 0.35))
    icon(img, c, 960, 410, 300, pf=(prog(lt, 0.2, 0.42), prog(lt, 0.38, 0.6)), pop=pop)
    slam(c, 960, 680, APP_NAME, 150, t, 2.7 + 0.45, anchor="mm")
    slam(c, 960, 800, TAGLINE, 54, t, 2.7 + 0.75, w="DX", anchor="mm", grad=True)
    return img


def phone_scene(t, t0, fn, side, cap, extra=None):
    lt = t - t0
    img = aura(t, 0.9); c = C(img)
    if side == "right":
        px, cx = 1290, 150
    else:
        px, cx = 190, 800
    k = eo(prog(lt, 0.0, 0.35))
    py = R.PY + 80 * (1 - k)
    caption(c, t, t0 + 0.1, 99, *cap, x=cx, y=290, maxw=960 if side == "right" else 980, fade_out=False)
    if extra: extra(img, c, t, lt, px)
    draw_phone(img, c, px, py, render_screen(fn, lt))
    footer(c)
    return img


def sc_discover(t):
    return phone_scene(t, 4.0, scr_discover, "right",
                       ("DESCUBRE", "Mira quién tiene tus datos.",
                        f"{APP_NAME} revisa de quién te llegan correos, sin que salgan de tu teléfono."))


def delete_extra(img, c, t, lt, px):
    # sobre que sale del teléfono con rastro de huellas hasta la empresa
    if 1.9 <= lt:
        a = eo(prog(lt, 2.75, 3.0))
        if a > 0:
            c.rr(800, 700, 700, 140, 26, fill=CARD, outline=GRN, width=2, a=a)
            R.building_icon(c, 832, 737, a)
            c.text(918, 748, "Pulso Gym (empresa ficticia)", 28, "s", TXT, a, anchor="lm")
            c.circle(930, 794, 11, fill=GRN, a=a); R.check_icon(c, 930, 794, 10, BG, 2.4, a)
            c.text(950, 794, "Solicitud recibida · plazo de 30 días", 22, "m", GRN, a, anchor="lm")
        k = eio(prog(lt, 1.95, 2.75))
        if k < 1:
            p0, p1, p2 = (px + 300, 620), (700, 980), (860, 770)
            def bez(u):
                return ((1 - u) ** 2 * p0[0] + 2 * (1 - u) * u * p1[0] + u ** 2 * p2[0],
                        (1 - u) ** 2 * p0[1] + 2 * (1 - u) * u * p1[1] + u ** 2 * p2[1])
            for j in range(1, 7):
                u = k - j * 0.07
                if u > 0:
                    bx, by = bez(u)
                    ft = "L" if j % 2 else "R"
                    paste_foot(img, ft, bx - 8, by - 13, 16, 26, CYA, 0.8 - j * 0.1)
            ex, ey = bez(k)
            R.envelope(c, ex, ey, 0.9, 1.0)


def sc_delete(t):
    return phone_scene(t, 7.0, scr_delete, "left",
                       ("BORRA", "Bórralos con un toque.",
                        f"{APP_NAME} manda por ti la solicitud formal que exige la {LAW}."), delete_extra)


def sc_deadline(t):
    return phone_scene(t, 10.4, scr_deadline, "right",
                       ("SEGUIMIENTO", "Y le sigue el plazo legal.",
                        "30 días corridos, prorrogables una vez. Si no responden, te ayudamos a reclamar."))


def sc_new(t):
    lt = t - 12.8
    img = aura(t, 1.5); c = C(img)
    k = eback(prog(lt, 0.0, 0.3))
    if k > 0:
        w = 220 * k
        grad_rr(img, 960 - w / 2, 330, w, 64, 32, min(1, k))
        c.text(960, 362, "NUEVO", 30, "D", WHITE_, min(1, k), anchor="mm")
    slam(c, 960, 520, "Escudo de prompts", 140, t, 12.8 + 0.18, anchor="mm", grad=True)
    slam(c, 960, 660, "Antes de que le cuentes demasiado a una IA.", 44, t, 12.8 + 0.5, w="DS", anchor="mm")
    return img


def sc_shield(t):
    t0 = 14.4; lt = t - t0
    img = aura(t, 1.0, "red" if 2.6 <= lt < 6.4 else "vio"); c = C(img)
    lab = "ESCUDO DE PROMPTS · NUEVO"
    caption(c, t, t0 + 0.05, t0 + 2.6, lab, "Vas a mandarle esto a una IA…",
            "Nombre, edad, trabajo y comuna: con eso cualquiera sabe quién eres.")
    caption(c, t, t0 + 2.75, t0 + 6.35, lab, f"{APP_NAME} te avisa antes de enviar.",
            "Detecta lo que te delata y te propone una versión que obtiene la misma respuesta.",
            x=620, y=330, maxw=640, tsize=60)
    caption(c, t, t0 + 6.4, 99, lab, "Un toque: «Enviar este en vez».",
            "La IA te ayuda igual. Pero no sabe quién eres.", fade_out=False)
    k = eo(prog(lt, 0.0, 0.35))
    draw_phone(img, c, 1290, R.PY + 80 * (1 - k), render_screen(scr_chat, lt))
    footer(c)
    return img


def sc_recap(t):
    lt = t - 24.6
    img = aura(t, 1.0); c = C(img)
    slam(c, 180, 250, "Descubre.", 170, t, 24.6 + 0.05)
    slam(c, 180, 440, "Borra.", 170, t, 24.6 + 0.4)
    slam(c, 180, 630, "Protege.", 170, t, 24.6 + 0.75, grad=True)
    foot_trail(img, t, 24.6 + 0.1, (1150, 980), (1800, 120), 11, h=80, step_dt=0.17)
    return img


def sc_end(t):
    lt = t - 27.2
    img = aura(t, 1.1); c = C(img)
    icon(img, c, 960, 360, 250, pf=(prog(lt, 0.15, 0.35), prog(lt, 0.3, 0.5)), pop=eback(prog(lt, 0.0, 0.3)))
    slam(c, 960, 590, APP_NAME, 140, t, 27.2 + 0.35, anchor="mm")
    slam(c, 960, 700, TAGLINE, 52, t, 27.2 + 0.6, w="DX", anchor="mm", grad=True)
    a = eo(prog(lt, 0.9, 1.3))
    c.text(960, 790, "Descubre · Borra · Protege tus prompts", 28, "s", TXT2, a, anchor="mm")
    c.text(960, 1010, "Hackaconce 2026 · Track Privacidad y datos personales · Demo con datos ficticios",
           19, "m", TXT3, a, anchor="mm")
    return img


SCENES = [(0.0, sc_hook), (2.7, sc_logo), (4.0, sc_discover), (7.0, sc_delete), (10.4, sc_deadline),
          (12.8, sc_new), (14.4, sc_shield), (24.6, sc_recap), (27.2, sc_end)]

_grain = None
def grain(i):
    global _grain
    if _grain is None:
        rng = np.random.default_rng(3)
        _grain = [rng.integers(-4, 5, (H, W, 1), dtype=np.int16) for _ in range(4)]
    return _grain[i % 4]


def camera(img, t, t0, fn=None):
    lt = t - t0
    z = 1.0 + 0.07 * (1 - eo(prog(lt, 0, 0.45))) + 0.012 * lt
    cx, cy = W / 2, H / 2
    if fn is sc_shield:   # acercamiento al aviso del escudo
        k = eio(prog(lt, 2.55, 3.05)) * (1 - eio(prog(lt, 6.3, 6.8)))
        z = z * (1 - k) + 1.42 * k
        cx, cy = 960 + 550 * k, 540 + 60 * k
    cw, ch = W * S / z, H * S / z
    x0 = clamp(cx * S - cw / 2, 0, W * S - cw); y0 = clamp(cy * S - ch / 2, 0, H * S - ch)
    return img.resize((W, H), Image.HAMMING, box=(x0, y0, x0 + cw, y0 + ch))


def frame(t, i=0):
    idx = max(k for k, (s, _) in enumerate(SCENES) if t >= s)
    s0, fn = SCENES[idx]
    out = camera(fn(t), t, s0, fn)
    XF = 0.12
    if idx > 0 and t - s0 < XF:
        ps, pfn = SCENES[idx - 1]
        prev = camera(pfn(t), t, ps, pfn)
        out = Image.blend(prev, out, eio((t - s0) / XF))
    arr = np.asarray(out).astype(np.int16) + grain(i)
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")


def _work(i):
    frame(i / FPS, i).save(f"{FRAMES}/f{i:05d}.png", compress_level=1)
    return i


def render_video():
    if os.path.isdir(FRAMES): shutil.rmtree(FRAMES)
    os.makedirs(FRAMES)
    n = int(DUR * FPS)
    with Pool(os.cpu_count() or 4) as pool:
        for k, _ in enumerate(pool.imap_unordered(_work, range(n), chunksize=6)):
            if k % 150 == 0: print(f"  cuadro {k}/{n}", flush=True)
    out = os.path.join(OUT, f"{APP_NAME.lower()}-anuncio.mp4")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS), "-i", f"{FRAMES}/f%05d.png",
                    "-vf", "hqdn3d=0:0:3:3", "-c:v", "libx264", "-preset", "slow", "-crf", "22", "-pix_fmt", "yuv420p",
                    "-movflags", "+faststart", out], check=True)
    print("video:", out)


def render_stills():
    d = os.path.join(OUT, "capturas"); os.makedirs(d, exist_ok=True)
    for name, t in [("1-gancho", 2.4), ("2-logo", 3.9), ("3-descubre", 6.8), ("4-borra", 10.2),
                    ("5-plazo", 12.6), ("6-nuevo", 14.2), ("7-escudo-aviso", 19.8), ("8-escudo-enviado", 24.3),
                    ("9-cierre", 30.2)]:
        frame(t).save(os.path.join(d, f"{name}.png"))


# ------------------------------------------------------------ logos y lámina
def write_logos():
    d = os.path.join(OUT, "logo"); os.makedirs(d, exist_ok=True)
    img = Image.new("RGB", (P(1024), P(1024)), BG); c = C(img)
    icon(img, c, 512, 512, 1024)
    m = Image.new("L", img.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, img.width - 1, img.height - 1], radius=P(0.225 * 1024), fill=255)
    rgba = img.convert("RGBA"); rgba.putalpha(m)
    rgba.reduce(S).save(os.path.join(d, f"{APP_NAME.lower()}-icono-1024.png"))
    for variant, bg, fg in [("oscuro", BG, TXT), ("claro", (255, 255, 255), BG)]:
        img = Image.new("RGB", (P(1600), P(520)), bg); c = C(img)
        icon(img, c, 260, 260, 400)
        c.text(520, 262, APP_NAME, 220, "D", fg, anchor="lm")
        img.reduce(S).save(os.path.join(d, f"{APP_NAME.lower()}-logo-{variant}.png"))


def write_board():
    img = aura(2.0, 1.0); c = C(img)
    icon(img, c, 290, 300, 300)
    c.text(500, 250, APP_NAME, 150, "D", TXT, anchor="lm")
    grad_text(img, 506, 370, TAGLINE, 46, "DX", "lm")
    c.text(140, 520, "PALETA «NOCTURNO»", 22, "b", TXT2)
    pal = [("Tinta", BG, "Fondo"), ("Grafito", CARD, "Tarjetas"), ("Blanco", TXT, "Texto"),
           ("Violeta eléctrico", VIO, "Marca"), ("Cian", CYA, "Marca"), ("Rojo alerta", RED, "Te delata"),
           ("Verde", GRN, "Seguro")]
    for i, (nm, col, use) in enumerate(pal):
        x = 140 + i * 236
        c.rr(x, 560, 212, 130, 22, fill=col, outline=LINE2, width=2)
        c.text(x, 712, nm, 24, "s", TXT)
        c.text(x, 746, R.hexc(col), 21, "m", TXT2)
        c.text(x, 776, use, 19, "r", TXT3)
    grad_rr(img, 140, 830, 900, 40, 20)
    c.text(1070, 850, "Gradiente firma: violeta → cian", 24, "s", TXT2, anchor="lm")
    c.text(140, 930, "Inter Display Black", 44, "D", TXT)
    c.text(620, 930, "Inter SemiBold", 44, "s", TXT)
    c.text(980, 930, "Inter Regular · Google Fonts", 44, "r", TXT2)
    img.reduce(S).save(os.path.join(OUT, f"{APP_NAME.lower()}-lamina-de-marca-v2.png"))


if __name__ == "__main__":
    what = sys.argv[1] if len(sys.argv) > 1 else "all"
    if what in ("brand", "all"):
        write_logos(); write_board(); print("marca lista")
    if what in ("stills", "all"):
        render_stills(); print("capturas listas")
    if what in ("video", "all"):
        render_video()
    if what.startswith("t="):
        for k, tt in enumerate(what[2:].split(",")):
            frame(float(tt)).save(f"/tmp/rv2_{k}.png")
        print("ok")
