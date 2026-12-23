"""Os chefes que chegaram depois: O Sentado, em Maceió, e O Coletor de Vozes, na Amazônia."""

import math

import numpy as np

from base import Tela, mais_tons, membro, rampa, salva
from criaturas import AFOGADO, LIMO, MADEIRA, costelas, ponto, tentaculos
from gente import ACO, COURO, OSSO, PELE, TRAPO, VERMELHO, VIVO

mais_tons("#1a1b26", "#2e3040", "#4c5064", "#7d8294", "#1d2a1c", "#3a4a2a", "#6a7840", "#a4ac64")
TERNO = ["#07070c", "#14151f", "#262838", "#474c62", "#7d8294"]
CAMISA = ["#3a3f48", "#8c8c88", "#d8d0bc", "#fff2d2"]
CAPA = ["#0b0f0c", "#1d2a1c", "#3a4a2a", "#6a7840", "#a4ac64"]
FOLHA = ["#0c1a10", "#254a2c", "#5a8a4a", "#a4ac64"]
LONA = ["#1a1418", "#4a2a2a", "#8a4a3a", "#c98a5a"]


# ---------------------------------------------------------------- O Sentado
def cadeira_de_praia(t, x, pe):
    """Cadeira de praia de alumínio, com a lona rasgada. O encosto fica à esquerda."""
    t.figura([
        (membro([(x + 26, pe), (x - 14, pe - 40)], [3.5, 3.5]), ACO, 0.35, 0.5),
        (membro([(x - 22, pe), (x + 18, pe - 38)], [3.5, 3.5]), ACO, 0.2, 0.5),
        (membro([(x + 24, pe - 38), (x - 14, pe - 40), (x - 30, pe - 92)], [4, 4, 3.5]), ACO, 0.4, 0.5),
    ], 501, contra="#ffcf9a", forca=0.5)
    m = t.figura([([(x - 13, pe - 44), (x - 27, pe - 90), (x - 33, pe - 88), (x - 20, pe - 40)], LONA, 0.3, 0.6)], 502)
    t.put(m & ((t.Y // 7) % 2 == 0), "#d8c8ac", 0.45)


def coroa(t, x, y, i, abre=1.0):
    """O que se coroou nele: raízes vivas em volta da cabeça, como um sol torto."""
    fios = [(-2.9 + k * 0.33, (17 + (k * 7 + i * 3) % 9) * abre, 0.35 * (-1) ** k) for k in range(9)]
    tentaculos(t, x, y - 2, fios, i * 0.7, grosso=3)


def cabeca_do_sentado(t, x, y, i, olhos=False):
    coroa(t, x - 1, y - 3, i, 1.25 if olhos else 1)
    t.figura([
        ([(x - 7, y + 8), (x - 8, y - 5), (x - 3, y - 11), (x + 5, y - 10), (x + 9, y - 3), (x + 8, y + 5), (x + 3, y + 11), (x - 3, y + 11)], PELE, 0.25, 0.5),
        (membro([(x - 8, y - 4), (x - 5, y - 11), (x + 4, y - 12)], [4, 5, 2]), TERNO, 0.1, 0.5),
    ], 503, contra="#ffcf9a", forca=0.6)
    # Sorriso educado e óculos escuros. Atrás deles, o sol preto.
    t.put(t.linha([(x + 1, y + 5), (x + 4, y + 6), (x + 8, y + 4)]), "#3a1418")
    for dx in (0, 7):
        t.put(np.hypot((t.X - x - dx) / 3.4, (t.Y - y + 1) / 2.8) < 1, "#050308")
        if olhos:
            d = np.hypot(t.X - x - dx, t.Y - y + 1)
            t.put(np.abs(d - 2.2) < 0.7, "#ffb068")
    t.put(t.linha([(x - 7, y - 2), (x + 9, y - 2)]), "#050308")
    if olhos:
        t.brilho(x + 3, y - 1, 11, "#8a3a10", 1.1)


# Quadro: (modo, braço da frente, braço de trás, inclinação, olhos acesos)
SENTADO = [
    ("senta", (30, -34), (24, -36), 0, False), ("senta", (30, -33), (24, -35), 1, False),
    ("senta", (-26, -78), (20, -38), -4, True), ("estica", (138, -26), (22, -38), 6, True),
    ("senta", (26, -112), (-20, -110), -2, True),
    ("pe", (18, -44), (-14, -46), 0, True), ("pe", (22, -44), (-18, -48), 1, True), ("pe", (18, -44), (-14, -46), 2, True), ("pe", (14, -44), (-10, -48), 3, True),
    ("pe", (-30, -104), (-14, -52), -5, True), ("golpe", (86, -30), (-22, -58), 12, True),
    ("ajoelha", (30, -6), (-14, -14), 10, False),
]


def sentado(i):
    modo, mao, mao_de_tras, lean, olhos = SENTADO[i]
    t = Tela(320, 192, seed=510 + i)
    ox, pe = 112, 190
    P = lambda *pts: [(ox + x, pe + y) for x, y in pts]
    if modo in ("senta", "estica"):
        cadeira_de_praia(t, ox - 8, pe)
        quadril, ombro = (0, -42), (6 - lean * -0.4 + lean * 0.4, -86)
        pernas = [[(2, -40), (30, -40), (32, -4)], [(0, -42), (36, -43), (40, -5)]]
        pes = [(32, 0), (40, 0)]
    elif modo == "ajoelha":
        quadril, ombro = (-4, -26), (14, -62)
        pernas = [[(-4, -26), (16, -22), (12, -4), (-12, -4)], [(-4, -26), (-10, -6), (-34, -4)]]
        pes = [(14, 0), (-32, 0)]
    else:
        fase = {5: 0, 6: 1, 7: 2, 8: 3}.get(i)
        abre = {0: 12, 1: 3, 2: -12, 3: -3, None: 18}[fase]
        quadril, ombro = (0, -58), (lean, -104)
        pernas = [[(-2, -58), (abre * 0.7 + 5, -30), (abre, -4)], [(2, -58), (-abre * 0.7 + 5, -31), (-abre, -4)]]
        pes = [(abre + 1, 0), (-abre + 1, 0)]
    qx, qy = quadril
    sx, sy = ombro
    hx, hy = sx + 8 + lean * 0.3, sy - 18

    def braco(m, tom, seed, largo=11):
        mx, my = m
        longo = math.hypot(mx - sx, my - sy)
        cot = ((sx + mx) / 2 - (6 if longo < 70 else 0), (sy + my) / 2 + (10 if longo < 70 else 4))
        pts = [(sx, sy + 6), cot, (mx, my)]
        t.figura([(membro(P(*pts), [largo, largo * 0.8, 7]), TERNO, tom, 0.5)], seed, contra="#ffcf9a", forca=0.6)
        ux, uy = mx - cot[0], my - cot[1]
        d = math.hypot(ux, uy) or 1
        ux, uy = ux / d, uy / d
        t.figura([(membro(P((mx - ux * 4, my - uy * 4), (mx + ux * 2, my + uy * 2)), [8, 8]), CAMISA, 0.35, 0.3), (membro(P((mx + ux, my + uy), (mx + ux * 9, my + uy * 9)), [8, 6]), PELE, 0.3, 0.4)], seed + 1, forca=0.4)
        # Dedos compridos demais.
        for k in range(4):
            a = math.atan2(uy, ux) + (k - 1.5) * 0.24
            q = t.linha(P((mx + ux * 8, my + uy * 8), (mx + ux * 8 + math.cos(a) * 9, my + uy * 8 + math.sin(a) * 9), (mx + ux * 8 + math.cos(a + 0.3) * 14, my + uy * 8 + math.sin(a + 0.3) * 14)), 2)
            t.contorno(q)
            t.put(q, "#a8705a")

    braco(mao_de_tras, 0.0, 520)
    for k, perna in enumerate(pernas):
        t.figura([(membro(P(*perna), [15, 12, 9, 8][: len(perna)]), TERNO, 0.02 + k * 0.16, 0.5), ([(ox + pes[k][0] - 6, pe - 6), (ox + pes[k][0] + 5, pe - 7), (ox + pes[k][0] + 14, pe - 1), (ox + pes[k][0] - 6, pe - 1)], COURO, 0.05 + k * 0.1, 0.3)], 525 + k, contra="#ffcf9a", forca=0.5)
    # Paletó: bem passado, com a maré seca na barra.
    t.figura([
        (P((qx - 13, qy + 5), (sx - 16, sy + 8), (sx - 9, sy - 2), (sx + 9, sy - 2), (sx + 15, sy + 9), (qx + 14, qy + 6)), TERNO, 0.12, 0.6),
        (P((sx + 1, sy), (sx + 9, sy), (sx + 12, sy + 14), ((qx + sx) / 2 + 10, (qy + sy) / 2 + 8), (sx + 4, sy + 14)), CAMISA, 0.25, 0.3),
        (P((sx + 5, sy + 2), (sx + 9, sy + 2), (sx + 11, sy + 18), (sx + 8, sy + 24), (sx + 5, sy + 18)), VERMELHO, 0.25, 0.3),
    ], 530, contra="#ffcf9a", forca=0.7)
    sal = (t.fbm(6, 6, 3, 8) > 0.55) & (np.abs(t.X - ox - qx) < 20) & (np.abs(t.Y - pe - qy) < 9) & (t.A > 0)
    t.put(sal, "#8c8c88", 0.6)
    # O peito aberto por onde a coroa sobe.
    for k in range(3):
        t.put(t.linha(P((sx - 6 + k * 3, sy + 14 + k * 4), (sx - 3 + k, sy + 2), (hx - 5 + k, hy + 6))), VIVO[1 + k % 2], 0.9)
    cabeca_do_sentado(t, ox + hx, pe + hy, i, olhos)
    if modo == "golpe":
        # O guarda-sol fechado, usado como lança.
        t.figura([(membro(P((mao[0] - 34, mao[1] - 6), (mao[0] + 56, mao[1] + 5)), [4, 4]), ACO, 0.4, 0.4), (P((mao[0] + 14, mao[1] - 8), (mao[0] + 58, mao[1] + 5), (mao[0] + 13, mao[1] + 9)), LONA, 0.3, 0.6)], 535, forca=0.7)
    elif i == 9:
        t.figura([(membro(P((-62, -70), (28, -122)), [4, 4]), ACO, 0.4, 0.4), (P((-6, -112), (32, -124), (2, -96)), LONA, 0.3, 0.6)], 535, forca=0.7)
    elif modo == "pe":
        x, y = mao
        t.figura([(membro(P((x + 5, y - 36), (x + 9, y + 42)), [4, 3]), ACO, 0.4, 0.4), (P((x - 2, y + 2), (x + 13, y + 2), (x + 9, y + 38)), LONA, 0.3, 0.6)], 535, forca=0.7)
    braco(mao, 0.2, 540, 12)
    return t.quadro(6)


# ---------------------------------------------------------------- O Coletor de Vozes
def corneta(t, x, y, a, L, abre, seed, acesa=False):
    """Alto-falante de corneta, com a boca virada para o ângulo `a`."""
    c, s = math.cos(a), math.sin(a)
    fx, fy = x + c * L, y + s * L
    bx, by = -s * abre, c * abre
    t.figura([([(x - s * 3, y + c * 3), (x + c * L * 0.6 + bx * 0.4, y + s * L * 0.6 + by * 0.4), (fx + bx, fy + by), (fx - bx, fy - by), (x + c * L * 0.6 - bx * 0.4, y + s * L * 0.6 - by * 0.4), (x + s * 3, y - c * 3)], ACO, 0.2, 0.7)], seed, contra="#c8d070", forca=0.6)
    u, v = (t.X - fx) * c + (t.Y - fy) * s, -(t.X - fx) * s + (t.Y - fy) * c
    boca = np.hypot(u / (abre * 0.42), v / abre) < 1
    t.contorno(boca)
    t.put(boca, "#5a2420")
    t.put(np.hypot(u / (abre * 0.34), v / (abre * 0.82)) < 1, "#050308")
    if acesa:
        t.put(np.hypot(u / (abre * 0.2), v / (abre * 0.5)) < 1, "#d4fff4")
        t.brilho(fx, fy, abre * 1.6, "#0e6a60", 1.1)


def rolo(t, x, y, r, gira, seed):
    d = np.hypot(t.X - x, t.Y - y)
    t.put(d < r + 1.5, "#050308")
    t.put((d < r) & (d > r * 0.42), rampa(0.35 + (t.X - x) / r * 0.3, COURO))
    for k in range(3):
        a = k * 2.094 + gira
        t.put(t.linha([(x, y), (x + math.cos(a) * r, y + math.sin(a) * r)], 2), "#8f929f")
    ponto(t, x, y, r * 0.26, "#e4e2dc")


def fita(t, pts, i, largura=3):
    """Fita magnética, com um lado que brilha."""
    lisos = []
    for k in range(len(pts) - 1):
        (ax, ay), (bx, by) = pts[k], pts[k + 1]
        for u in np.linspace(0, 1, 9):
            lisos.append((ax + (bx - ax) * u, ay + (by - ay) * u + math.sin((k + u) * 2.6 + i) * 3))
    m = t.linha(lisos, largura)
    t.contorno(m)
    t.put(m, "#2a1816")
    t.put(m & ~t.sh(m, 0, 1), "#c08a58")
    return m


# Quadro: (passo, inclinação, abertura da boca, mão da frente, mão de trás, cornetas acesas)
COLETOR = [
    (12, 4, 3, (30, -58), (-18, -52), False), (3, 5, 3, (28, -56), (-14, -52), False), (-12, 4, 3, (30, -58), (-18, -54), False), (-3, 3, 3, (32, -60), (-22, -54), False),
    (18, -8, 5, (-40, -118), (-20, -56), False), (22, 14, 5, (66, -50), (-26, -62), False),
    (14, -10, 2, (10, -92), (-6, -90), True), (18, 12, 17, (26, -96), (-30, -84), True),
    (8, 0, 0, (14, -110), (-10, -110), True),
    (None, 0, 8, (34, -100), (-34, -104), False),
    ("chao", 12, 1, (38, -8), (-20, -14), False),
]


def coletor(i):
    passo, lean, boca, mao, mao_de_tras, acesas = COLETOR[i]
    t = Tela(352, 240, seed=550 + i)
    ox, pe = 150, 238
    P = lambda *pts: [(ox + x, pe + y) for x, y in pts]
    if passo is None:
        quadril, ombro = (0, -52), (4, -104)
        pernas = [[(0, -52), (20, -46), (8, -24)], [(0, -52), (-16, -40), (-22, -18)]]
        pes = [(8, -20), (-22, -14)]
    elif passo == "chao":
        quadril, ombro = (-6, -28), (18, -66)
        pernas = [[(-6, -28), (18, -26), (14, -4), (-8, -4)], [(-6, -28), (-14, -8), (-38, -5)]]
        pes = [(16, 0), (-36, 0)]
    else:
        quadril, ombro = (0, -62), (lean, -114)
        pernas = [[(0, -62), (passo * 0.6 + 8, -34), (passo, -5)], [(0, -62), (-passo * 0.6 + 7, -35), (-passo, -5)]]
        pes = [(passo, 0), (-passo, 0)]
    qx, qy = quadril
    sx, sy = ombro
    hx, hy = sx + 15 + lean * 0.4, sy - 12
    gira = i * 0.7

    # Antenas de corneta: a silhueta dele é um bicho de chifres.
    mx, my = sx - 27, sy + 12
    for k, (dx, dy, a, L, abre) in enumerate(((-6, -18, -2.3, 30, 13), (6, -20, -1.25, 38, 15), (12, -14, -0.55, 30, 11))):
        base = P((mx + dx * 0.4, my - 10))[0]
        topo = P((mx + dx, my + dy - 10))[0]
        t.figura([(membro([base, topo], [5, 4]), ACO, 0.1, 0.4)], 560 + k, forca=0.4)
        corneta(t, *topo, a + math.sin(i * 1.7 + k) * 0.06, L, abre, 562 + k, acesas)
    # Fita solta, arrastando.
    fita(t, P((mx - 10, my + 14), (mx - 26, my + 38), (qx - 40, qy + 24), (qx - 58, min(-4, qy + 52))), i)
    # Gravador de rolo nas costas.
    t.figura([(P((mx - 22, my - 14), (mx + 18, my - 18), (mx + 22, my + 30), (mx - 18, my + 34)), ACO, 0.05, 0.7), (P((mx - 20, my + 20), (mx + 21, my + 16), (mx + 22, my + 30), (mx - 18, my + 34)), MADEIRA, 0.2, 0.8)], 570, contra="#c8d070", forca=0.6)
    rolo(t, ox + mx - 9, pe + my + 2, 9.5, gira, 1)
    rolo(t, ox + mx + 11, pe + my, 7.5, gira * 1.3, 2)
    ponto(t, ox + mx + 14, pe + my + 23, 2, "#ff7a3c")
    t.brilho(ox + mx + 14, pe + my + 23, 8, "#7a2a0a", 1)

    def braco(m, tom, seed):
        x, y = m
        longo = math.hypot(x - sx, y - sy) > 60
        cot = ((sx + x) / 2 - (0 if longo else 7), (sy + y) / 2 + (3 if longo else 9))
        t.figura([(membro(P((sx, sy + 7), cot, m), [13, 10, 7]), CAPA, tom, 0.7), (membro(P(m, (x + (x - cot[0]) * 0.22, y + (y - cot[1]) * 0.22)), [7, 5]), PELE, 0.2, 0.4)], seed, contra="#c8d070", forca=0.6)

    braco(mao_de_tras, 0.0, 575)
    for k, perna in enumerate(pernas):
        x, y = pes[k]
        t.figura([(membro(P(*perna), [14, 11, 9, 8][: len(perna)]), TRAPO, 0.05 + k * 0.14, 0.7), (P((x - 7, y - 13), (x + 5, y - 13), (x + 7, y - 6), (x + 14, y - 1), (x - 7, y - 1)), COURO, 0.1 + k * 0.12, 0.5)], 577 + k, contra="#c8d070", forca=0.5)
    # Capa de chuva tomada por limo.
    barra = [(qx + 20 - k * 8, qy + 24 + (k % 2) * 9) for k in range(6)]
    capa = t.figura([
        (P((sx - 14, sy + 4), (sx - 5, sy - 4), (sx + 10, sy - 3), (sx + 16, sy + 8), (qx + 16, qy), *barra, (qx - 17, qy)), CAPA, 0.12, 0.8),
        (P((sx + 2, sy - 1), (sx + 9, sy - 1), (qx + 9, qy + 20), (qx + 3, qy + 22)), CAPA, 0.4, 0.6),
    ], 580, contra="#c8d070", forca=0.7)
    t.put(capa & (t.fbm(8, 8, 4, 21) > 0.56), rampa(t.fbm(4, 4, 3, 5), LIMO), 0.85)
    t.put(t.linha(P((sx - 11, sy + 6), (qx + 12, qy - 12)), 3) & capa, "#3a2420")
    # Cabeça: o rosto quieto e a boca aberta demais, por onde a mata fala.
    X, Y = ox + hx, pe + hy
    b = boca
    t.figura([
        ([(X - 10, Y + 4), (X - 11, Y - 8), (X - 5, Y - 15), (X + 5, Y - 15), (X + 11, Y - 8), (X + 12, Y - 1), (X + 9, Y + 3), (X - 2, Y + 4)], PELE, 0.2, 0.5),
        ([(X - 9, Y + 3), (X - 2, Y + 4), (X + 8, Y + 4 + b), (X + 6, Y + 11 + b), (X - 2, Y + 11 + b), (X - 8, Y + 9)], PELE, 0.05, 0.5),
        ([(X - 11, Y - 4), (X - 10, Y - 14), (X - 3, Y - 19), (X + 7, Y - 17), (X + 11, Y - 10), (X + 2, Y - 13), (X - 4, Y - 8)], TRAPO, 0.05, 0.8),
    ], 585, contra="#c8d070", forca=0.6)
    if b > 1:
        dentro = t.poligono([(X - 3, Y + 3), (X + 11, Y + 1), (X + 9, Y + 6 + b), (X, Y + 7 + b)])
        t.put(dentro, "#050308")
        if b > 7:
            t.put(dentro & (np.hypot(t.X - X - 5, (t.Y - Y - 4 - b / 2) / 1.6) < 4.5), "#7ff0d8")
            t.brilho(X + 6, Y + 5 + b / 2, 15, "#0e6a60", 1.2)
        # Galhos e folhas que saem da boca.
        for k in range(5):
            a = -0.75 + k * 0.38
            L = 10 + (k * 5 + i) % 7 + b * 0.5
            fim = (X + 7 + math.cos(a) * L, Y + 4 + b * 0.5 + math.sin(a) * L)
            q = t.linha([(X + 4, Y + 4 + b * 0.5), fim], 2)
            t.contorno(q)
            t.put(q, "#54321f")
            t.figura([([(fim[0] - 3, fim[1]), (fim[0], fim[1] - 4), (fim[0] + 6, fim[1] - 1), (fim[0], fim[1] + 3)], FOLHA, 0.25 + k % 2 * 0.2, 0.3)], 590 + k, forca=0.4)
    # Olhos fechados, com musgo por cima.
    for dx in (0, 7):
        t.put(t.linha([(X + dx - 1, Y - 5), (X + dx + 2, Y - 4), (X + dx + 4, Y - 5)]), "#1a0e10")
    # Fones de ouvido enormes.
    t.figura([(membro([(X - 6, Y - 5), (X - 8, Y - 17), (X, Y - 21), (X + 7, Y - 18)], [4, 4, 4, 3]), ACO, 0.3, 0.4)], 595)
    d = np.hypot((t.X - X + 5) / 0.8, t.Y - Y + 3)
    t.put(d < 8.5, "#050308")
    t.put(d < 7.3, rampa(0.75 - d / 12, VERMELHO))
    ponto(t, X - 5, Y - 3, 2, "#050308")
    # Vara com o microfone, da mão da frente.
    if passo not in (None, "chao") and not acesas:
        x, y = mao
        if i == 5:
            a, b2 = (x - 40, y - 16), (x + 74, y + 18)
        elif i == 4:
            a, b2 = (x + 30, y + 46), (x - 26, y - 52)
        else:
            a, b2 = (x - 14, y + 44), (x + 18, y - 62)
        t.figura([(membro(P(a, b2), [4, 3]), ACO, 0.3, 0.5)], 597, contra="#c8d070", forca=0.5)
        ang = math.atan2(b2[1] - a[1], b2[0] - a[0])
        px, py = P(b2)[0]
        u = (t.X - px) * math.cos(ang) + (t.Y - py) * math.sin(ang)
        v = -(t.X - px) * math.sin(ang) + (t.Y - py) * math.cos(ang)
        peludo = np.hypot(u / 15, v / (7 + (t.fbm(2, 2, 1, 4) - 0.5) * 6)) < 1
        t.contorno(peludo)
        t.put(peludo, rampa(0.35 + t.fbm(2, 5, 2, 7) * 0.6 - v / 24, ["#1a1b26", "#4c5064", "#7d8294", "#c8ccd8"]))
        if i == 5:
            fita(t, P(b2, (b2[0] - 30, b2[1] + 14), (x, y + 24), (sx - 10, sy + 40)), i, 2)
    braco(mao, 0.22, 598)
    if passo is None:
        # Içado pela própria fita.
        fita(t, P((mx, my - 14), (mx + 4, -196), (mx - 2, -238)), i, 4)
        fita(t, P((mao[0], mao[1]), (mao[0] - 8, -170), (mao[0] - 4, -238)), i + 2)
    return t.quadro(6)


# ---------------------------------------------------------------- Enfeites das salas deles
def corda():
    """Escada de corda que desce do encosto da cadeira gigante."""
    t = Tela(36, 200, seed=601)
    for x in (8, 27):
        m = t.linha([(x + math.sin(y / 23) * 2, y) for y in range(0, 197, 3)], 4)
        t.contorno(m)
        t.put(m, rampa(0.4 + np.sin((t.Y + t.X * 2) * 0.9) * 0.35, ["#1c140f", "#4a361f", "#8a6a38", "#cfa860"]))
    for k in range(9):
        y = 14 + k * 21
        torto = (-1) ** k * 2 if k != 5 else 9
        t.figura([([(3, y), (33, y + torto), (33, y + torto + 6), (3, y + 6)], MADEIRA, 0.25, 0.8)], 602 + k, forca=0.6)
    salva("escada-de-corda", t.quadro(6))


def cadeirinha():
    t = Tela(84, 100, seed=611)
    cadeira_de_praia(t, 38, 98)
    salva("cadeira-de-praia", t.quadro(6))


def barraca():
    """Barraca de campo do pesquisador, com a luz ainda acesa lá dentro."""
    t = Tela(200, 128, seed=621)
    t.figura([
        ([(18, 126), (70, 26), (152, 20), (186, 126)], LONA, 0.1, 0.8),
        ([(18, 126), (70, 26), (104, 126)], LONA, 0.28, 0.7),
    ], 622, contra="#c8d070", forca=0.6)
    entrada = t.poligono([(44, 126), (70, 44), (88, 126)])
    t.put(entrada, "#0b0608")
    t.put(entrada, rampa(1 - np.hypot((t.X - 68) / 26, (t.Y - 116) / 44), ["#0b0608", "#4a2a14", "#c08a38", "#ffe0a0"]))
    # Lá dentro, alguém sentado de costas. Ninguém se mexe.
    vulto = (np.hypot(t.X - 68, t.Y - 94) < 7) | ((np.abs(t.X - 68) < 10) & (t.Y > 100))
    t.put(vulto & entrada, "#0b0608")
    for a, b in (((70, 26), (30, 8)), ((152, 20), (196, 60))):
        t.put(t.linha([a, b]), "#8a6a38")
    remendo = t.poligono([(120, 60), (142, 56), (146, 78), (123, 80)])
    t.put(remendo, rampa(t.fbm(5, 5, 3, 2), CAPA))
    limo = (t.fbm(12, 12, 4, 9) > 0.58) & (t.A > 0) & ~entrada
    t.put(limo, rampa(t.fbm(4, 4, 3, 5), LIMO), 0.9)
    t.brilho(68, 112, 34, "#6a3a10", 0.8)
    salva("barraca", t.quadro(6))


def poste():
    """Alto-falante num poste tomado por cipó."""
    t = Tela(88, 160, seed=631)
    t.figura([(membro([(42, 158), (44, 40)], [8, 6]), MADEIRA, 0.15, 0.8)], 632, contra="#c8d070", forca=0.6)
    corneta(t, 44, 44, -0.25, 30, 14, 633, True)
    corneta(t, 42, 52, math.pi + 0.3, 28, 12, 634, True)
    for k in range(4):
        fita(t, [(44, 60 + k * 12), (30 + k * 9, 84 + k * 10), (38 + k * 3, 120 + k * 8)], k, 2)
    for x, y in ((38, 74), (49, 98), (37, 122), (48, 140)):
        t.figura([([(x - 5, y), (x, y - 5), (x + 6, y - 1), (x + 1, y + 4)], FOLHA, 0.3, 0.3)], 640 + x, forca=0.5)
    salva("poste-de-corneta", t.quadro(6))


def onda(i):
    """Uma onda do mar em pé que se soltou e corre pelo chão, para a direita."""
    t = Tela(72, 60, seed=641)
    X, Y = t.X, t.Y
    m = i * 1.5
    corpo = t.poligono([(2, 58), (8, 46), (18, 28 - m), (30, 14 - m), (44, 8 - m), (56, 12 - m), (63, 22 - m), (62, 30 - m), (57, 24 - m), (49, 22 - m), (45, 30), (48, 44), (60, 54), (68, 58)])
    t.contorno(corpo)
    veia = np.sin((X * 0.5 - Y * 0.9) / 4 + t.fbm(14, 14, 3, 4) * 7 + i * 2)
    t.put(corpo, rampa(0.2 + (58 - Y) / 95 + veia * 0.14, ["#06141c", "#12343f", "#24606a", "#4a9a98", "#a8dcd0"]))
    # Espuma na crista, no pé e no rastro.
    crista = corpo & ~t.sh(corpo, 0, 3)
    t.put(crista & (X > 14), "#d8f0e4", 0.9)
    t.put(corpo & ~t.sh(corpo, -2, 0) & (Y < 34), "#f2fff8", 0.8)
    t.put(corpo & (Y > 52) & (t.fbm(5, 4, 3, 7 + i) > 0.45), "#d8f0e4", 0.85)
    for k in range(9):
        x, y = 30 + (k * 11 + i * 7) % 38, 4 + (k * 7 + i * 5) % 16
        t.put((np.abs(X - x) < 1) & (np.abs(Y - y) < 1), "#d8f0e4")
    # O que ela trouxe do outro lado: olhos.
    for x, y in ((25, 38), (31, 37), (38, 48), (43, 47)):
        t.put(np.hypot(X - x, Y - y) < 1.5, "#fff2d2")
    return t.quadro(6)


def tabuado():
    """Piso do alto da cadeira: tábuas, a viga da frente e a cidade lá embaixo."""
    t = Tela(256, 100, True, seed=651)
    X, Y = t.X, t.Y
    t.A[:] = 1
    t.C[:] = rampa(0.75 - Y / 110 + (t.fbm(80, 14, 4, 2) - 0.5) * 0.4, ["#040308", "#0b0a16", "#17142a", "#2a2140"])
    # A cidade, pequena, muito embaixo.
    predio = (X // 7).astype(int)
    alto = 84 - (predio * 37 % 11) - (predio * 13 % 5)
    t.put(Y > alto, "#050409")
    t.put((Y > alto + 2) & (X.astype(int) % 7 == 3) & ((Y.astype(int) * 5 + predio * 7) % 9 == 0), "#c08a38", 0.9)
    # Escoras cruzadas.
    for x in (64, 192):
        for lado in (-1, 1):
            t.figura([(membro([(x, 34), (x + lado * 58, 104)], [8, 8]), MADEIRA, 0.02, 0.7)], 652 + x + lado, contra="#8a5a3a", forca=0.4)
    grao = t.fbm(70, 3, 4, 8)
    tabua = (X // 32).astype(int)
    piso = Y < 14
    t.put(piso, rampa(0.5 + (grao - 0.5) * 0.9 - Y / 50 + (tabua * 5 % 3) * 0.06, MADEIRA))
    t.put(piso & (X.astype(int) % 32 < 2), "#050308")
    t.put(Y < 2, "#d89a6a", 0.55)
    viga = (Y >= 14) & (Y < 38)
    t.put(viga, rampa(0.32 + (t.fbm(90, 4, 4, 9) - 0.5) * 0.9 - (Y - 14) / 80, MADEIRA))
    t.put((Y >= 14) & (Y < 17), "#050308", 0.8)
    t.put((Y >= 37) & (Y < 39), "#050308")
    for x in range(16, 256, 64):
        t.put(np.hypot(X - x, Y - 26) < 3.4, "#050308")
        t.put(np.hypot(X - x + 0.6, Y - 25.4) < 2.2, "#8a8c94")
    salva("tabuado", t.quadro(6))


if __name__ == "__main__":
    salva("sentado", *[sentado(i) for i in range(len(SENTADO))])
    salva("coletor", *[coletor(i) for i in range(len(COLETOR))])
    salva("onda", *[onda(i) for i in range(3)])
    for pinta in (tabuado, corda, cadeirinha, barraca, poste):
        pinta()
