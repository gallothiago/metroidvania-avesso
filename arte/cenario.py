"""Peças soltas do cenário: Candeeiro, cadeira gigante, farol, jangada, forja e o resto."""

import math

import numpy as np

from base import Tela, membro, rampa, salva
from gente import ACO, COURO, FOGO, OSSO, PAPEL, VERMELHO

MADEIRA = ["#0f0a10", "#2a1c1c", "#543a30", "#8f684e"]
FERRO = ["#0b0910", "#1d1720", "#33272f", "#5a4850"]
PEDRA = ["#0b0912", "#221c2a", "#43384a", "#77666c"]
QUENTE = "#f0a05a"


def ret(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def candeeiro():
    """Poste curvo de ferro com a lanterna pendurada. A chama fica 25 pontos à direita do pé."""
    t = Tela(76, 104, seed=2)
    cx, F = 38, 102
    arco = [(cx, F), (cx, F - 78)] + [(cx + 12.5 - math.cos(a) * 12.5, F - 78 - math.sin(a) * 13) for a in np.linspace(0, 2.9, 12)]
    m = t.linha(arco, 4)
    m |= t.poligono([(cx - 9, F), (cx + 10, F), (cx + 5, F - 9), (cx - 4, F - 9)])
    m |= t.mascara(lambda q: (q.ellipse([cx - 4, F - 54, cx + 4, F - 46], fill=255), q.ellipse([cx - 3, F - 80, cx + 3, F - 74], fill=255)))
    m |= t.linha([(cx + 25, F - 82), (cx + 25, F - 74)])
    m |= t.poligono([(cx + 16, F - 70), (cx + 34, F - 70), (cx + 29, F - 77), (cx + 21, F - 77)])
    m |= t.poligono(ret(cx + 17, F - 50, cx + 33, F - 47))
    for x in (17, 25, 33):
        m |= t.linha([(cx + x, F - 70), (cx + x, F - 50)])
    for k in range(6):
        m |= t.linha([(cx + 4, F - 44 + k * 5), (cx - 3, F - 41 + k * 5)])
    chama = (np.abs(t.X - cx - 25) < 8) & (t.Y > F - 70) & (t.Y < F - 50)
    t.put(chama, rampa(1.05 - np.hypot((t.X - cx - 25) / 8, (t.Y - F + 59) / 13), FOGO))
    t.contorno(m)
    t.put(m, rampa(t.fbm(7, 9, 3, 52) * 0.8, FERRO))
    t.put(m & ~t.sh(m, -1, 0), QUENTE, 0.8)
    t.put(m & ~t.sh(m, 0, -1) & (t.Y < F - 60), QUENTE, 0.4)
    t.brilho(cx + 25, F - 60, 16, "#7a3a10", 0.6)
    salva("candeeiro", t.quadro(6))


def cadeira():
    """A cadeira gigante da orla, que cresceu até virar torre. O assento fica a 100 pontos do chão."""
    t = Tela(224, 304, seed=3)
    F = 302
    partes = []
    ripas = ["#101a26", "#24465a", "#5a8c98", "#b9d0c8"], ["#2a2226", "#7a6a66", "#c9b8a0", "#fff0d0"]
    for n in range(7):
        x, topo = 44 + n * 21, F - 286 + abs(n - 3) * 10
        curva = [(x + ((F - 102 - y) / 190) ** 2 * 14, y) for y in np.linspace(F - 102, topo, 9)]
        quebra = 34 if n == 5 else 0
        curva = [p for p in curva if p[1] >= topo + quebra]
        fim = curva[-1]
        cont = [(px - 8, py) for px, py in curva] + [(fim[0] - 5, fim[1] - 7), (fim[0] + 1, fim[1] - (2 if quebra else 9)), (fim[0] + 6, fim[1] - 6)] + [(px + 8, py) for px, py in curva[::-1]]
        partes.append((cont, ripas[n % 2], 0.05, 0.75))
    t.figura(partes, 5, contra="#ffcf9a", forca=0.6)
    for y, x0, x1 in ((F - 214, 32, 208), (F - 152, 28, 202)):
        t.figura([([(x0, y), (x1, y - 3), (x1 + 2, y + 7), (x0 + 1, y + 10)], MADEIRA, 0.2, 0.8)], 6)
    for a, b in (((30, F - 8), (190, F - 82)), ((30, F - 82), (190, F - 8))):
        t.figura([(membro([a, b], [6, 6]), MADEIRA, 0.0, 0.7)], 7, forca=0.4)
    pernas = [(ret(12, F - 164, 28, F), MADEIRA, 0.1, 0.8), (ret(196, F - 164, 212, F), MADEIRA, 0.15, 0.8)]
    t.figura(pernas, 8)
    t.figura([(ret(8, F - 102, 216, F - 88), MADEIRA, 0.25, 0.8)], 9)
    t.figura([([(2, F - 166), (38, F - 168), (40, F - 158), (3, F - 156)], MADEIRA, 0.3, 0.8), ([(184, F - 168), (222, F - 166), (221, F - 156), (186, F - 158)], MADEIRA, 0.3, 0.8)], 10)
    # Veios, pregos, cracas e cordas.
    madeira = t.A > 0
    veio = (t.fbm(3, 60, 3, 11) > 0.62) & madeira & ((t.X < 30) | (t.X > 194))
    t.put(veio, "#0b070c", 0.6)
    for x, y in ((20, F - 95), (204, F - 95), (110, F - 95), (62, F - 95), (156, F - 95)):
        t.put(np.hypot(t.X - x, t.Y - y) < 1.8, "#d58f6e")
    for _ in range(60):
        x, y = t.r.choice([20, 204]) + t.r.uniform(-8, 8), F - t.r.uniform(0, 60) ** 1.0
        t.put((np.hypot(t.X - x, t.Y - y) < t.r.uniform(1, 2.6)) & madeira, t.r.choice(["#75665f", "#9c8478", "#4a3f46"]))
    for x, fim in ((66, 26), (71, 40), (150, 22), (178, 48)):
        c = t.linha([(x, F - 88), (x + 2, F - 88 + fim)])
        t.put(c, "#4a3a34")
    salva("cadeira-gigante", t.quadro(8))


def farol():
    """Farol listrado que projeta sombra em vez de luz."""
    t = Tela(96, 268, seed=4)
    cx, F, lt = 48, 266, 14
    X, Y = t.X - cx, t.Y
    meio = np.clip(13 + (Y - lt - 36) / (F - lt - 36) * 15, 1, 60)
    m = (np.abs(X) < meio) & (Y > lt + 36) & (Y <= F)
    u = np.clip(X / meio, -1, 1)
    tom = np.clip(0.2 + 0.5 * np.clip(u, 0, 1) ** 1.3 + 0.18 * (1 - np.abs(u)), 0, 1) + (t.fbm(14, 60, 5, 31) - 0.5) * 0.5
    listra = ((Y - lt - 36 - u * u * 5) // 31).astype(int) % 2 == 0
    t.contorno(m)
    t.put(m, np.where(listra[..., None], rampa(tom, ["#1a0b14", "#3f141d", "#782627", "#b34a38", "#ec9560"]), rampa(tom, ["#1b1a28", "#3a3446", "#6b5c66", "#a88f84", "#f0cfa6"])))
    t.put(m & ((Y + (t.X // 11) % 2 * 4).astype(int) % 9 == 0), "#120d18", 0.28)
    t.put(m & (np.abs(X + 6 - np.sin(Y / 11) * 4 - (Y - 150) * 0.05) < 1) & (Y > 90) & (Y < 190), "#0a0710", 0.8)
    t.put(m & ~t.sh(m, -1, 0), "#ffd3a0", 0.9)
    for wy in (84, 138, 188):
        t.put((np.abs(X - 2) < 4) & (Y > wy) & (Y < wy + 13), "#06040a")
        t.put((np.abs(X - 2) < 5) & (Y == wy), "#5a4a50")
    porta = (np.abs(X) < 10) & (Y > F - 32) & (np.hypot(X, np.minimum(Y - (F - 22), 0)) < 10)
    t.put(t.sh(porta, 0, -2) | t.sh(porta, 2, 0) | t.sh(porta, -2, 0), "#6b5c66")
    t.put(porta, "#040308")
    g = t.poligono(ret(cx - 19, lt + 32, cx + 19, lt + 36)) | t.poligono([(cx - 13, lt + 11), (cx + 13, lt + 11), (cx + 5, lt + 3), (cx - 5, lt + 3)]) | t.linha([(cx, lt + 3), (cx, lt - 11)])
    for x in range(-18, 19, 6):
        g |= t.linha([(cx + x, lt + 24), (cx + x, lt + 32)])
    g |= t.linha([(cx - 18, lt + 24), (cx + 18, lt + 24)])
    for x in (-11, -4, 4, 11):
        g |= t.linha([(cx + x, lt + 11), (cx + x, lt + 32)])
    t.put((np.abs(X) < 11) & (Y > lt + 11) & (Y < lt + 32), "#08040e")
    t.contorno(g)
    t.put(g, "#2a2030")
    t.put(g & ~t.sh(g, -1, 0), "#d79a74", 0.8)
    t.put(g & ~t.sh(g, 0, 1), "#8a5a58", 0.6)
    salva("farol", t.quadro(8))


def coqueiro():
    """Coqueiro curvado sobre o mar, com rostos na casca."""
    t = Tela(248, 240, seed=5)
    F = 238
    P = [(32 + math.sin(u * 2.1) * 116 + u * 24, F - u * 168 + math.sin(u * 3.1) * 24) for u in np.linspace(0, 1, 22)]
    m = t.figura([(membro(P, list(np.linspace(19, 8, 22))), MADEIRA, 0.08, 0.9)], 21)
    for k in range(1, 21):
        (x, y), (ax, ay) = P[k], P[k - 1]
        nx, ny = -(y - ay), x - ax
        d = math.hypot(nx, ny)
        w = 10 - k * 0.28
        anel = t.linha([(x - nx / d * w, y - ny / d * w), (x + (x - ax) * 0.3, y + (y - ay) * 0.3), (x + nx / d * w, y + ny / d * w)])
        t.put(anel & m, "#0b070c", 0.75)
        t.put(t.sh(anel, 0, 1) & m, "#8f684e", 0.35)
    for x, y in (P[5], P[10], P[15]):
        for dx in (-4, 4):
            t.put(np.hypot((t.X - x - dx) / 2, (t.Y - y) / 2.6) < 1, "#050308")
        t.put(np.hypot((t.X - x - 1) / 3, (t.Y - y - 9) / 4.2) < 1, "#050308")
    tx, ty = P[-1]
    for camada, (c, luz) in enumerate(((["#0a0d12", "#141d20", "#22302c"], "#5a4a44"), (["#10181a", "#22342c", "#46604a"], "#d59a78"))):
        folhas = np.zeros((t.h, t.w), bool)
        for a in np.linspace(-3.6, 0.45, 8) + camada * 0.27:
            L = t.r.uniform(62, 88)
            pts = [(tx + math.cos(a) * L * u, ty + math.sin(a) * L * u * 0.72 + u * u * 50) for u in np.linspace(0, 1, 26)]
            folhas |= t.linha(pts, 3)
            for k in range(3, 26):
                x, y = pts[k]
                for e in (-1, 1):
                    folhas |= t.linha([(x, y), (x + math.cos(a) * 6 + e * 3, y + 20 - abs(k - 13) * 0.9)])
        t.contorno(folhas, "#040308", 0.6)
        t.put(folhas, rampa(0.2 + t.fbm(9, 9, 3, 23) * 0.6, c))
        t.put(folhas & ~t.sh(folhas, 0, 1), luz, 0.55)
    for dx, dy in ((-9, 8), (3, 12), (11, 4)):
        t.figura([([(tx + dx + math.cos(a) * 7, ty + dy + math.sin(a) * 7.5) for a in np.linspace(0, 6.28, 12)], COURO, 0.15, 0.6)], 24)
    salva("coqueiro-torto", t.quadro(7))


def poca():
    """Poça da maré que baixou para sempre. O reflexo é de outra pessoa."""
    t = Tela(136, 22, seed=6)
    X, Y = t.X - 68, t.Y - 10
    borda = (X / 66) ** 2 + (Y / 9.5) ** 2 + (t.fbm(14, 6, 3, 31) - 0.5) * 0.3 < 1
    agua = (X / 58) ** 2 + (Y / 6.8) ** 2 + (t.fbm(14, 6, 3, 31) - 0.5) * 0.25 < 1
    t.put(borda, rampa(0.3 + (t.fbm(6, 4, 3, 32) - 0.5) - Y / 30, PEDRA))
    t.put(borda & ~t.sh(borda, 0, 1), "#d59a78", 0.6)
    t.put(agua, rampa(0.3 + t.fbm(24, 2.4, 3, 33) * 0.6 + Y / 40, ["#0a1022", "#13233d", "#1d3a55", "#46687a", "#c08a76"]))
    t.put(agua & ~t.sh(agua, 0, 1), "#040308", 0.8)
    vulto = agua & ((np.hypot(X / 3.4, (Y - 3) / 2.6) < 1) | ((np.abs(X) < 6 - Y * 0.4) & (Y < 1)))
    t.put(vulto, "#060812", 0.85)
    for dx in (-1.5, 1.5):
        t.put((np.abs(X - dx) < 0.6) & (np.abs(Y - 3) < 0.6), "#ffe2b0")
    salva("piscina-natural", t.quadro(6))


def jangada():
    t = Tela(156, 172, seed=7)
    F = 168
    vela = [(70, F - 158)] + [(70 + math.sin(u * 1.95) * 74, F - 158 + u * 124) for u in np.linspace(0.04, 1, 14)] + [(68, F - 32)]
    m = t.figura([(vela, ["#07060c", "#14111d", "#2a2436", "#5a4a5e"], 0.1, 0.8)], 41, contra="#d59a78", forca=0.7)
    for y in (F - 130, F - 104, F - 78, F - 52):
        t.put(t.linha([(70, y), (142, y + 6)]) & m, "#050308", 0.8)
    for x, y, r in ((104, F - 92, 7), (88, F - 60, 5), (120, F - 70, 4)):
        furo = m & (np.hypot(t.X - x, (t.Y - y) * 0.8) < r + (t.fbm(5, 5, 2, 42) - 0.5) * 5)
        t.A[furo] = 0
        t.put(t.sh(furo, 0, -1) & ~furo & m, "#8a6262", 0.8)
    t.figura([(membro([(70, F - 14), (66, F - 90), (63, F - 164)], [5, 4.4, 3]), MADEIRA, 0.3, 0.6), (membro([(66, F - 30), (132, F - 40)], [4, 3]), MADEIRA, 0.25, 0.6), (ret(22, F - 32, 44, F - 14), MADEIRA, 0.15, 0.7)], 43)
    for n in range(4):
        t.figura([([(6 + n * 5, F - 18 + n * 4), (146 - n * 4, F - 19 + n * 4), (150 - n * 6, F - 14 + n * 4), (10 + n * 5, F - 13 + n * 4)], MADEIRA, 0.32 - n * 0.07, 0.8)], 44 + n, forca=0.6)
    for x in (34, 78, 122):
        t.put((np.abs(t.X - x) < 1.6) & (t.Y > F - 18) & (t.Y < F - 2) & (t.A > 0), "#9c8478", 0.8)
    salva("jangada", t.quadro(7))


def forja():
    """Quiosque da orla que a Ferreira transformou em forja."""
    t = Tela(188, 160, seed=8)
    F = 158
    t.put((t.X > 28) & (t.X < 158) & (t.Y > 54) & (t.Y <= F), rampa(0.15 + t.fbm(20, 30, 4, 51) * 0.4, ["#07060c", "#15101a", "#2a1e26"]), 0.92)
    for x in (24, 152):
        t.figura([(ret(x, 50, x + 9, F), MADEIRA, 0.12, 0.8)], 52)
    # Ferramentas penduradas.
    for x, h in ((52, 22), (64, 16), (76, 26), (88, 18)):
        t.figura([(membro([(x, 62), (x, 62 + h)], [2, 2]), MADEIRA, 0.4, 0.3), (ret(x - 4, 60 + h, x + 4, 66 + h), ACO, 0.2, 0.5)], 53, forca=0.4)
    t.figura([(ret(32, F - 44, 102, F), ["#160a10", "#4a1c1e", "#7e3430", "#b8624c"], 0.02, 0.7), (ret(27, F - 50, 107, F - 43), MADEIRA, 0.35, 0.7)], 54)
    for x in range(38, 102, 9):
        t.put((np.abs(t.X - x) < 0.6) & (t.Y > F - 42), "#0b070c", 0.7)
    # Bigorna e lâmina em brasa.
    t.figura([([(44, F - 62), (76, F - 63), (84, F - 60), (70, F - 55), (68, F - 50), (52, F - 50), (54, F - 56), (46, F - 57)], ACO, 0.05, 0.5)], 55)
    brasa = t.linha([(56, F - 64), (90, F - 66)], 2)
    t.put(brasa, rampa((t.X - 56) / 34, FOGO))
    # Forno.
    t.figura([(ret(120, 40, 132, F - 60), FERRO, 0.2, 0.7), ([(108, F - 58), (112, F - 66), (142, F - 66), (148, F - 58), (149, F), (107, F)], FERRO, 0.1, 0.9)], 56)
    boca = (np.abs(t.X - 128) < 14) & (t.Y > F - 38) & (t.Y < F - 10) & (np.hypot(t.X - 128, np.minimum(t.Y - F + 26, 0)) < 14)
    t.put(boca, rampa(0.1 + (t.Y - F + 38) / 30 + (t.fbm(6, 9, 3, 57) - 0.5) * 0.7, ["#2a0810", "#7a1f1c", "#d2501c", "#f0852e", "#ffd27a", "#fffbe0"]))
    for x in (120, 128, 136):
        t.put((np.abs(t.X - x) < 0.6) & boca, "#050308")
    # Telhado de palha, comido nas pontas.
    aba = 58 + (t.fbm(5, 200, 3, 58)[0] - 0.5) * 22
    palha = (np.abs(t.X - 92) < 10 + t.Y * 1.62) & (t.Y > 3) & (t.Y < aba) & (np.abs(t.X - 92) < 90)
    t.contorno(palha)
    t.put(palha, rampa(0.15 + (t.fbm(3, 26, 4, 59) - 0.35) * 1.3 + (t.X - 92) / 420, ["#120c12", "#33241f", "#66503a", "#a88a5e"]))
    for y in (18, 34, 48):
        t.put(palha & (np.abs(t.Y - y - np.abs(t.X - 92) * 0.06) < 1), "#0f0a10", 0.7)
    t.put(palha & ~t.sh(palha, 0, 1), QUENTE, 0.6)
    t.brilho(128, F - 24, 26, "#8a3a10", 0.9)
    salva("quiosque-forja", t.quadro(8))


def pequenos():
    t = Tela(40, 48, seed=9)
    t.figura([(membro([(20, 46), (19, 20)], [5, 5]), MADEIRA, 0.2, 0.7), ([(3, 6), (36, 3), (38, 24), (4, 27)], PAPEL, 0.0, 0.8)], 61)
    for y, w in ((10, 22), (14, 17), (18, 20)):
        t.put(t.linha([(9, y + 1), (9 + w, y - 1)]), "#782627", 0.9)
    t.put(np.hypot(t.X - 20, t.Y - 6) < 1.6, "#ffd3a0")
    salva("recado", t.quadro(6))

    t = Tela(24, 30, seed=10)
    t.figura([(membro([(4, 2), (12, 12)], [1.6, 1.6]), COURO, 0.5, 0.2), (membro([(19, 2), (12, 12)], [1.6, 1.6]), COURO, 0.6, 0.2), ([(6, 11), (17, 10), (19, 22), (12, 27), (5, 22)], VERMELHO, 0.15, 0.5)], 62)
    t.put(np.hypot(t.X - 12, t.Y - 18) < 2.4, "#ffd27a")
    salva("amuleto", t.quadro(5))

    # Sombra queimada de alguém apagado, de braço erguido.
    t = Tela(60, 72, seed=11)
    corpo = [membro([(26, 28), (27, 42), (24, 70)], [15, 12, 6]), membro([(27, 42), (34, 56), (33, 70)], [11, 7, 5]), membro([(30, 26), (42, 18), (46, 2)], [6, 5, 4]), membro([(21, 26), (13, 36), (12, 50)], [6, 5, 3]), [(26 + math.cos(a) * 7, 13 + math.sin(a) * 8) for a in np.linspace(0, 6.28, 14)]]
    m = np.zeros((t.h, t.w), bool)
    for p in corpo:
        m |= t.poligono(p)
    esfumo = m.astype(float)
    for d in (1, 2, 3):
        esfumo = np.maximum(esfumo, (t.sh(m, d, 0) | t.sh(m, -d, 0) | t.sh(m, 0, d) | t.sh(m, 0, -d)) * (0.55 - d * 0.13))
    t.put(esfumo * np.clip(0.75 + t.fbm(8, 8, 3, 63) * 0.5, 0, 1), [3, 2, 6])
    t.put((t.fbm(4, 9, 3, 64) > 0.66) & (t.Y > 40) & m, "#4a2a24", 0.6)
    salva("sombra", t.quadro(2, 5))

    t = Tela(56, 28, seed=12)
    partes = [(membro([(26 + n * 6, 26), (24 + n * 6, 14), (32 + n * 6, 5 + n)], [3, 2.6, 1.6]), OSSO, 0.0, 0.7) for n in range(4)]
    partes += [([(4, 12), (8, 6), (16, 5), (21, 10), (20, 18), (16, 24), (8, 24), (7, 19)], OSSO, 0.1, 0.6), (membro([(22, 25), (54, 26)], [3, 2]), OSSO, 0.05, 0.6)]
    t.figura(partes, 65, forca=0.6)
    for x in (10, 17):
        t.put(np.hypot(t.X - x, t.Y - 14) < 2.3, "#050308")
    salva("ossada", t.quadro(6))


def porta():
    """Portal de pedra rachada, com alguém olhando do fundo."""
    t = Tela(120, 136, seed=13)
    F = 134
    X, Y = t.X - 60, t.Y
    fora = (np.abs(X) < 50) & (Y > 14) & (np.hypot(X, np.minimum(Y - 62, 0)) < 50) & (Y <= F)
    dentro = (np.abs(X) < 31) & (np.hypot(X, np.minimum(Y - 66, 0)) < 31) & (Y <= F)
    t.contorno(fora)
    ang = np.arctan2(Y - 62, X)
    t.put(fora, rampa(0.28 + (t.fbm(12, 12, 5, 71) - 0.5) * 0.9 + X / 260, PEDRA))
    junta = np.where(Y < 62, np.abs((ang * 5.2) % 1 - 0.5) > 0.45, Y % 18 < 1.5)
    t.put(fora & junta, "#050308", 0.85)
    t.put(fora & ~t.sh(fora, 0, 1), "#e0a07c", 0.7)
    t.put(fora & ~t.sh(fora, -1, 0), "#ffcf9a", 0.7)
    t.put(dentro, "#040207")
    t.put(dentro & ~t.sh(dentro, 0, -1) & (Y < F - 2), "#77666c", 0.4)
    t.put(dentro & (t.fbm(20, 9, 4, 72) > 0.6) & (Y > F - 30), "#1b1426", 0.9)
    for dx in (-4, 5):
        t.put((np.abs(X - dx) < 1.6) & (np.abs(Y - 88) < 0.6), "#ff9a4a")
    raiz = np.zeros((t.h, t.w), bool)
    for _ in range(9):
        x, y = 60 + t.r.uniform(-46, 46), 16 + t.r.uniform(0, 20)
        for _ in range(t.r.randint(16, 44)):
            nx = x + t.r.uniform(-1.7, 1.7)
            raiz |= t.linha([(x, y), (nx, y + 1.5)])
            x, y = nx, y + 1.5
    t.put(raiz & fora, "#120b12")
    t.put(raiz & fora & ~t.sh(raiz, 1, 0), "#6a3a3c", 0.5)
    salva("porta", t.quadro(7))


def frasco():
    """Frasco de Luz: cheio e vazio."""
    quadros = []
    for cheio in (True, False):
        t = Tela(20, 26, seed=14)
        t.figura([(ret(7, 2, 12, 6), ACO, 0.1, 0.4), ([(6, 6), (13, 6), (16, 12), (16, 20), (13, 23), (6, 23), (3, 20), (3, 12)], ["#120f18", "#221d2a", "#3a3340", "#6b5b60"], 0.2, 0.4)], 66, contra="#ffd3a0", forca=0.6)
        if cheio:
            m = t.poligono([(6, 9), (13, 9), (14.5, 13), (14.5, 19), (12, 21), (7, 21), (4.5, 19), (4.5, 13)])
            t.put(m, rampa(1.1 - np.hypot((t.X - 9.5) / 6.5, (t.Y - 15) / 8.5), FOGO))
        quadros.append(t.quadro(4))
    salva("frasco", *quadros)


if __name__ == "__main__":
    for pinta in (candeeiro, cadeira, farol, coqueiro, poca, jangada, forja, pequenos, porta, frasco):
        pinta()
