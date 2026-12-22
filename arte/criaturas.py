"""Os outros Hóspedes: Espinheiro, Porteiro, Vaqueiro, Remeiro, Carranca, arara e piranha."""

import math
import random
import sys

import numpy as np

from base import Tela, mais_tons, membro, rampa, salva
from gente import ACO, CARNE, COURO, FOGO, OSSO, PELE, TRAPO, VERMELHO, VIVO

mais_tons("#0b120f", "#18241c", "#2a3a2a", "#465a3c", "#6a7850", "#4a361f", "#8a6a38", "#cfa860", "#b8a68e", "#d8c8ac", "#0f2529", "#1c4043", "#3d7470", "#5f9a8e", "#a9dcc8", "#7ff0d8", "#d4fff4")
CACTO = ["#0b120f", "#18241c", "#2f4030", "#566444", "#8c8c60"]
AFOGADO = ["#0b1418", "#1c3338", "#3f6463", "#7f9f94", "#c4d8c0"]
MADEIRA = ["#0f090c", "#2a1816", "#54321f", "#8a5a38", "#c08a58"]
PALHA = ["#1c140f", "#4a361f", "#8a6a38", "#cfa860"]
LIMO = ["#0a1512", "#183026", "#34543c", "#64845a"]
AZUL = ["#0c141c", "#1c3344", "#3a6070", "#86a8a8"]
VOZ = ["#17404a", "#2f8a86", "#7ff0d8", "#d4fff4"]
COURO_VIVO = ["#07070c", "#13141f", "#242838", "#414a60", "#7c8ca0"]


def tentaculos(t, x, y, lista, seed, cores=VIVO, ponta="#ff9a6a", grosso=3):
    """O Hóspede saindo do corpo: fios vivos que se torcem. Cada item é (ângulo, comprimento, curva)."""
    m = np.zeros((t.h, t.w), bool)
    for k, (a, L, b) in enumerate(lista):
        px, py = x + math.cos(a) * 3, y + math.sin(a) * 2
        for n in range(int(L)):
            c = a + b * n / L + math.sin(n * 0.42 + k * 2 + seed) * 0.55
            nx, ny = px + math.cos(c), py + math.sin(c)
            m |= t.linha([(px, py), (nx, ny)], grosso if n < L * 0.45 else max(1, grosso - 1) if n < L * 0.8 else 1)
            px, py = nx, ny
    t.contorno(m, "#040208", 0.9)
    t.put(m, rampa(0.12 + (t.fbm(4, 6, 2, 65) - 0.4) + (y - t.Y) / 40, cores))
    t.put(m & ~t.sh(m, -1, 0), ponta, 0.45)
    return m


def ponto(t, x, y, r, c):
    t.put(np.hypot(t.X - x, t.Y - y) < r, c)


def costelas(t, x, y, n, larg, passo, c="#cdb9a0", inclina=0.35):
    for k in range(n):
        t.put((np.abs(t.Y - (y + k * passo) - np.abs(t.X - x) * inclina) < 0.8) & (np.abs(t.X - x) < larg - k * 0.5), c, 0.9)


# ---------------------------------------------------------------- Espinheiro
def gomo(t, pts, larguras, tom):
    """Um gomo de mandacaru: volume, quinas claras e espinhos nas bordas."""
    forma = t.figura([(membro(pts, larguras), CACTO, tom, 0.4)], 81, contra="#ffb068", forca=0.6)
    n = len(pts)
    for f in (-0.55, 0.0, 0.5):
        linha = []
        for i, (x, y) in enumerate(pts):
            ax, ay = pts[max(0, i - 1)]
            bx, by = pts[min(n - 1, i + 1)]
            d = math.hypot(bx - ax, by - ay) or 1
            w = larguras[min(i, len(larguras) - 1)] / 2 * f
            linha.append((x - (by - ay) / d * w, y + (bx - ax) / d * w))
        q = t.linha(linha) & forma
        t.put(q, "#0b120f", 0.7)
        t.put(t.sh(q, 1, 0) & forma, "#74805a", 0.6)
    borda = np.argwhere(forma & (~t.sh(forma, 1, 0) | ~t.sh(forma, -1, 0)))
    for k, (y, x) in enumerate(borda[:: 9]):
        lado = 1 if x + 1 < t.w and not forma[y, min(t.w - 1, x + 1)] else -1
        t.put(t.linha([(x + lado, y), (x + lado * 3, y - 1)]), "#d8c8ac", 0.8)


def espinheiro(i):
    t = Tela(88, 100, seed=40 + i)
    cx, pe = 44, 98
    aviso, tiro, dor = i in (2, 3), i == 4, i == 5
    lean = -5 if aviso else 8 if tiro else -8 if dor else 0
    f = 1.2 if i == 1 else 0
    incha = 2.5 if aviso else 0
    # Raízes agarradas ao chão.
    for dx, L in ((-22, 4), (-12, 1), (13, 2), (23, 4)):
        t.figura([(membro([(cx + dx * 0.3, pe - 13), (cx + dx * 0.7, pe - 6), (cx + dx, pe)], [8, 6, 2]), CACTO, 0.0, 0.5)], 80, forca=0.4)
    gomo(t, [(cx - 6, pe - 30), (cx - 21 + lean * 0.4, pe - 33), (cx - 25 + lean, pe - 46), (cx - 26 + lean, pe - 63 + f)], [9, 11, 12, 9], 0.05)
    gomo(t, [(cx + 6, pe - 36), (cx + 20 + lean * 0.4, pe - 39), (cx + 25 + lean, pe - 52), (cx + 25 + lean, pe - 77 - f)], [9, 11, 12, 9], 0.15)
    gomo(t, [(cx, pe - 1), (cx - 1, pe - 26), (cx + lean * 0.5, pe - 50), (cx - 2 + lean * 0.9, pe - 66 - incha)], [25, 27, 25 + incha * 2, 17], 0.12)
    # A pessoa por dentro: tronco aberto, um braço seco, e o rosto virado para cima.
    hx, hy = cx + 3 + lean, pe - 71 - incha
    x0, y0 = cx + 2 + lean * 0.6, pe - 45
    fenda = t.poligono([(x0 - 8, y0 - 14), (x0 + 5, y0 - 16), (x0 + 9, y0 - 2), (x0 + 4, y0 + 17), (x0 - 4, y0 + 15), (x0 - 9, y0)])
    t.put(fenda, rampa(0.25 + t.fbm(5, 5, 3, 3) * 0.5, VIVO))
    t.put(fenda & ~t.sh(fenda, 1, 0), "#07050a", 0.9)
    ponto(t, x0, y0 - 2, 5, "#e85a45")
    ponto(t, x0, y0 - 2, 2.6, "#ffd27a")
    costelas(t, x0, y0 - 11, 5, 7, 5)
    t.figura([
        (membro([(x0 + 8, y0 - 12), (x0 + 13, y0 - 1), (x0 - 1, y0 + 7)], [6, 5, 4]), CARNE, 0.3, 0.5),
        (membro([(hx - 3, hy + 14), (hx - 1, hy + 5)], [8, 7]), CARNE, 0.05, 0.5),
        ([(hx - 9, hy + 2), (hx - 9, hy - 6), (hx - 3, hy - 11), (hx + 5, hy - 10), (hx + 9, hy - 4), (hx + 8, hy + 1), (hx + 4, hy + 9), (hx - 4, hy + 8)], CARNE, 0.25, 0.5),
    ], 82, contra="#e0b090", forca=0.6)
    for k in range(4):
        t.put(t.linha([(x0 - 1, y0 + 6 + k), (x0 - 6, y0 + 3 + k * 2.2)]), "#d6c6b4", 0.8)
    for dx in (-2, 5):
        ponto(t, hx + dx, hy - 3, 1.9, "#07050a")
    boca = 7 if aviso or tiro else 4.5
    t.put(np.hypot((t.X - hx - 2.5) / 3.6, (t.Y - hy - 4) / boca) < 1, "#22060e")
    t.put(np.hypot((t.X - hx - 2.5) / 2.2, (t.Y - hy - 5) / (boca - 2)) < 1, "#ffd27a" if aviso or tiro else "#a3242a")
    tentaculos(t, hx - 2, hy - 10, [(-2.6, 14 + incha * 3, 1.2), (-2.0, 17 + incha * 2, 0.6), (-1.5, 13 + incha * 2, 0.8), (-0.9, 15, -0.7)], i, grosso=2)
    for fx, fy in ((cx - 27 + lean, pe - 69 + f), (cx + 25 + lean, pe - 83 - f)):
        for a in range(5):
            ponto(t, fx + math.cos(a * 1.25) * 3, fy + math.sin(a * 1.25) * 2.6, 1.7, "#a3242a")
        ponto(t, fx, fy, 1.4, "#ffd27a")
    luz = 1.7 if aviso or tiro else 0.9
    t.brilho(hx + 2, hy + 4, 10, "#78280e", luz)
    t.brilho(x0, y0, 12, "#5a1408", luz)
    if dor:
        t.brilho(x0, y0, 14, "#8a2a14", 1)
    return t.quadro(6)


# ---------------------------------------------------------------- Porteiro
def porta(t, x, y, ang=0.0, comp=74, larg=20):
    """Porta de tábuas de lado; (x, y) é o meio dela, e `ang` zero a deixa em pé."""
    ca, sa = math.cos(ang), math.sin(ang)
    u = (t.X - x) * ca + (t.Y - y) * sa  # espessura
    v = -(t.X - x) * sa + (t.Y - y) * ca  # comprimento
    m = (np.abs(u) < larg / 2) & (np.abs(v) < comp / 2)
    m &= ~((v < -comp / 2 + 5 + 4 * np.sin(u)) & (u < -2))
    t.contorno(m)
    t.put(m, rampa(0.32 + u / larg * 0.5 + (t.fbm(6, 6, 3, 12) - 0.5) * 0.8, MADEIRA))
    t.put(m & (np.abs(u % 6.6) < 1), "#0b0608", 0.9)
    tinta = m & (t.fbm(8, 8, 3, 13) > 0.5) & (np.abs(v) < 26) & (u > -6)
    t.tinge(tinta, "#3a6070", 0.65)
    for k in (-0.36, 0.34):
        f = m & (np.abs(v - comp * k) < 2.6)
        t.put(f, rampa(0.45 + u / larg * 0.5, ACO))
        t.put(f & (np.abs(u % 8 - 4) < 1), "#0b0608")
    t.put(np.hypot(u - 5, v - 3) < 2.3, "#cfa860")
    # Arranhões de quem tentou entrar.
    for k in range(4):
        t.put(m & (np.abs(u - 1 - k * 1.9 + v * 0.12) < 0.6) & (v > -20) & (v < -7 + k * 2), "#d8a878", 0.8)
    t.put(m & ~t.sh(m, -1, 0), "#ffb068", 0.75)
    t.put(m & ~t.sh(m, 0, 1), "#ffb068", 0.5)


def porteiro(i):
    t = Tela(200, 128, seed=50 + i)
    cx, pe = 98, 125
    andando, aviso, golpe, aberto = i < 4, i in (4, 5), i == 6, i == 7
    lean = 26 if golpe else -7 if aviso else -14 if aberto else 9
    desce = 11 if golpe else 1.5 if andando and i % 2 else 0
    treme = 1.5 if i == 5 else 0
    fase = i / 4 * 2 * math.pi
    pes = [(math.cos(fase) * 10, max(0, math.sin(fase)) * 4), (-math.cos(fase) * 10, max(0, -math.sin(fase)) * 4)] if andando else [(17, 0), (-13, 0)] if golpe else [(10, 0), (-12, 0)]
    q = -36 + desce
    o = -78 + desce
    s = lambda y: lean * (q - y) / 42
    if aviso:
        porta(t, cx - 2 + treme, pe - 109, math.pi / 2)

    def perna(n, tom):
        px, alto = pes[n]
        x0 = (6, -7)[n]
        return [
            (membro([(x0, q - 4), (x0 + px * 0.5 + 4, q + 15), (px, -8 - alto)], [19, 15, 12]), TRAPO, tom, 0.6),
            ([(px - 7, -11 - alto), (px + 6, -11 - alto), (px + 13, -alto), (px - 8, -alto)], CARNE, tom, 0.4),
        ]

    os_ = s(o)

    def braco(ombro, cotovelo, mao, tom):
        return [(membro([ombro, cotovelo, mao], [15, 12, 9]), CARNE, tom, 0.6), ([(mao[0] - 5, mao[1] - 5), (mao[0] + 5, mao[1] - 5), (mao[0] + 6, mao[1] + 4), (mao[0] - 4, mao[1] + 5)], CARNE, tom + 0.1, 0.4)]

    if aviso:
        longe, perto = braco((os_ - 6, o + 6), (os_ - 22, o - 8), (os_ - 20 + treme, o - 24), 0.0), braco((os_ + 14, o + 7), (os_ + 29, o - 5), (os_ + 27 + treme, o - 23), 0.3)
    elif golpe:
        longe, perto = braco((os_ - 2, o + 8), (os_ + 6, o + 26), (os_ + 16, o + 47), 0.0), braco((os_ + 14, o + 8), (os_ + 24, o + 26), (os_ + 30, o + 46), 0.3)
    elif aberto:
        longe, perto = braco((os_ - 10, o + 8), (os_ - 22, o + 24), (os_ - 30, o + 38), 0.0), braco((os_ + 13, o + 7), (os_ + 32, o + 5), (os_ + 48, o - 3), 0.3)
    else:
        longe, perto = braco((os_ - 4, o + 10), (os_ + 6, o + 28), (os_ + 19, o + 30), 0.0), braco((os_ + 11, o + 10), (os_ + 13, o + 29), (31, o + 27), 0.3)
    tronco = [(os_ - 20, o + 4), (os_ - 12, o - 6), (os_ + 6, o - 6), (os_ + 19, o + 4), (os_ + 19, o + 20), (s(q - 6) + 14, q - 3), (s(q - 6) - 14, q - 3), (os_ - 24, o + 20)]
    saia = [(-15, q - 12), (15, q - 13), (18, q + 4), (15, q + 18), (8, q + 10), (2, q + 20), (-6, q + 10), (-13, q + 18), (-17, q + 2)]
    hx, hy = os_ + 15 + lean * 0.15, o - 3
    cabeca = [(hx - 9, hy + 6), (hx - 9, hy - 6), (hx - 2, hy - 11), (hx + 7, hy - 9), (hx + 10, hy), (hx + 7, hy + 9), (hx - 2, hy + 11)]
    # Hóspede nas costas, por trás do tronco.
    tentaculos(t, cx + os_ - 12, pe + o + 2, [(-2.9, 24, 0.9), (-2.5, 30, 0.8), (-2.1, 22, 0.5), (3.1, 20, 0.8), (-1.75, 18, -0.6)], i, grosso=4)
    if not aviso and not golpe and not aberto:
        porta(t, cx + 34 + (1 if i == 0 else 0), pe - 38 - (i % 2))
    if aberto:
        porta(t, cx + 60, pe - 40, 0.42)
    t.figura([*longe, *perna(1, 0.0), *perna(0, 0.18), (tronco, CARNE, 0.16, 0.7), (saia, TRAPO, 0.14, 0.7),
              (membro([(os_ - 12, o), (s(q - 20) + 2, q - 20), (13, q - 6)], [5, 5, 5]), COURO, 0.3, 0.4),
              (cabeca, CARNE, 0.12, 0.4),
              ([(hx - 21, hy - 5), (hx - 6, hy - 10), (hx + 8, hy - 9), (hx + 22, hy - 2), (hx + 10, hy - 3), (hx - 8, hy - 2)], COURO, 0.3, 0.5),
              ([(hx - 9, hy - 8), (hx - 7, hy - 19), (hx, hy - 22), (hx + 6, hy - 19), (hx + 9, hy - 7)], COURO, 0.22, 0.5)],
             83, contra="#ffb068", forca=0.7, desl=(cx, pe))
    # Costelas saltadas e chaves penduradas no cinto.
    costelas(t, cx + s(o + 22) + 4, pe + o + 14, 4, 12, 5.5, "#776a7c", 0.2)
    if golpe:
        porta(t, cx + 62, pe - 10, math.pi / 2)
    t.figura(perto, 84, contra="#ffb068", forca=0.7, desl=(cx, pe))
    for k in range(3):
        t.put(t.linha([(cx + 9 + k * 3, pe + q - 6), (cx + 8 + k * 4, pe + q + 3 + k % 2 * 2)]), "#cfa860")
    ponto(t, cx + hx + 4, pe + hy + 1, 2.1 if aviso or aberto else 1.5, "#ffdf90")
    t.brilho(cx + hx + 4, pe + hy + 1, 9, "#78220e", 1.5 if aviso else 0.9)
    if aberto:
        px, py = cx + s(o + 20) + 4, pe + o + 22
        d = np.hypot((t.X - px) / 9, (t.Y - py) / 12)
        t.put(d < 1, rampa(1.05 - d, VIVO + ["#ffe0a0"]))
        costelas(t, px, py - 9, 4, 9, 5)
        t.brilho(px, py, 20, "#7a1c0a", 1)
    return t.quadro(6)


# ---------------------------------------------------------------- Vaqueiro
# Avanço de cada pata (trás longe, trás perto, frente longe, frente perto), altura delas, corpo, cabeça e braço.
POSES = [
    ((2, -2, -2, 2), (0, 0, 0, 0), 0, 0, "redea"), ((0, 0, 0, 0), (2, 0, 0, 2), 1, 0, "redea"), ((-2, 2, 2, -2), (0, 0, 0, 0), 0, 0, "redea"), ((0, 0, 0, 0), (0, 2, 2, 0), 1, 0, "redea"),
    ((-6, -4, 6, 8), (2, 1, 3, 2), 2, 3, "alto"), ((-2, 0, 3, 5), (0, 0, 0, 0), 0, 4, "alto"), ((5, 7, -4, -2), (1, 2, 2, 1), 1, 5, "alto"), ((2, 4, 0, 2), (3, 3, 0, 0), 2, 4, "alto"),
    ((0, 0, 0, 4), (0, 0, 0, 3), 0, 7, "alto"), ((0, 0, 0, -4), (0, 0, 0, 0), 0, 8, "alto"), ((0, 1, 5, 8), (0, 0, 5, 7), 0, -3, "alto"), ((0, 0, 0, 0), (0, 0, 0, 0), 0, 0, "alto"),
    ((1, 1, 1, 1), (0, 0, 0, 0), 0, 1, "fora"), ((-1, 1, -2, 2), (0, 0, 0, 0), -2, 10, "caido"),
]


def vaqueiro(i):
    passo, alto, sobe, cab, modo = POSES[i]
    t = Tela(144, 136, seed=60 + i)
    ox, pe = 72, 134
    topo = -60 - sobe * 2  # lombo

    def pata(x, n, tom):
        px, py = x + passo[n] * 2.2, -alto[n] * 2
        joelho = (x + passo[n] * 1.2 + (3 if x > 0 else -4), topo + 40)
        return [
            (membro([(joelho[0], joelho[1] - 1), (px - 1, (joelho[1] + py) / 2), (px, py - 5)], [6, 4, 4.5]), OSSO, tom * 0.8 - 0.1, 0.4),
            (membro([(x, topo + 20), (x + (2 if x > 0 else -3), topo + 31), joelho], [18, 13, 8]), COURO_VIVO, tom, 0.5),
            ([(px - 4, py - 7), (px + 4, py - 7), (px + 7, py), (px - 5, py)], ["#07060c", "#1b1822", "#3a3448"], 0.2, 0.3),
        ]

    t.figura([*pata(-32, 0, 0.0), *pata(20, 2, 0.0)], 90, contra="#5a4a58", forca=0.4, desl=(ox, pe))
    # Rabo de couro trançado.
    t.figura([(membro([(-46, topo + 8), (-54, topo + 18), (-52, topo + 34), (-57, topo + 44)], [5, 4, 3, 1]), COURO_VIVO, 0.2, 0.5)], 90, contra="#9ab0c0", forca=0.4, desl=(ox, pe))
    corpo = [(-48, topo + 14), (-44, topo + 4), (-28, topo + 1), (-6, topo + 5), (12, topo - 3), (26, topo - 5), (36, topo + 3), (36, topo + 20), (28, topo + 32), (8, topo + 34), (-14, topo + 28), (-34, topo + 32), (-47, topo + 24)]
    t.figura([(corpo, COURO_VIVO, 0.2, 0.7), *pata(-37, 1, 0.22), *pata(15, 3, 0.22)], 91, contra="#a8bccc", forca=0.6, desl=(ox, pe))
    # Couro costurado: remendos e pontos.
    for x0, y0, x1, y1 in ((-2, 6, 6, 32), (22, -2, 27, 20)):
        a, b = (ox + x0, pe + topo + y0), (ox + x1, pe + topo + y1)
        t.put(t.linha([a, b]), "#0a0912", 0.9)
        for k in range(6):
            x, y = a[0] + (b[0] - a[0]) * k / 6, a[1] + (b[1] - a[1]) * k / 6
            t.put(t.linha([(x - 2, y + 1), (x + 3, y - 1)]), "#a5846a", 0.8)
    # Barriga aberta, com a brasa no fundo e as costelas por fora.
    bx, by = ox - 24, pe + topo + 18
    d = np.hypot((t.X - bx) / 15, (t.Y - by) / 11) + (t.fbm(6, 6, 3, 5) - 0.5) * 0.3
    t.put(d < 1, "#050308")
    t.put(d < 0.75, rampa(0.85 - d * 1.2 + (i % 2) * 0.12, VIVO))
    ponto(t, bx, by + 2, 2.4, "#ffd27a")
    for k in range(6):
        x = bx - 13 + k * 5
        c = t.linha([(x, by - 12), (x + 3, by - 2), (x + 1, by + 10)], 2)
        t.put(c, "#8c7c70")
        t.put(c & ~t.sh(c, -1, 0), "#fff2d2", 0.7)
    t.brilho(bx, by, 16, "#6a1c08", 0.9)
    # Espinha saltada no lombo.
    for k in range(8):
        x = ox - 42 + k * 5
        t.figura([([(x - 2, pe + topo + 5), (x, pe + topo - 2 - k % 2), (x + 3, pe + topo + 5)], OSSO, 0.1, 0.3)], 92, forca=0.3)
    # Pescoço em carne e a cabeça, só caveira.
    hx, hy = 52, topo + 4 + cab * 2
    t.figura([(membro([(24, topo + 9), (38, (topo + hy) / 2 + 6), (hx, hy + 2)], [22, 24, 13]), COURO_VIVO, 0.15, 0.6)], 93, contra="#a8bccc", forca=0.4, desl=(ox, pe))
    for k in range(5):
        t.put(t.linha([(ox + 30, pe + topo + 4 + k * 5), (ox + 40, pe + (topo + hy) / 2 + 2 + k * 4), (ox + hx - 2, pe + hy - 3 + k * 3)]), VIVO[1 + k % 2], 0.9)
    longe = [(hx - 2, hy - 5), (hx - 9, hy - 11), (hx - 10, hy - 20), (hx - 5, hy - 27)]
    perto = [(hx + 2, hy - 5), (hx + 11, hy - 9), (hx + 19, hy - 17), (hx + 18, hy - 29)]
    t.figura([
        (membro(longe, [5, 4, 3, 0.6]), OSSO, 0.0, 0.4),
        ([(hx - 7, hy - 7), (hx + 1, hy - 9), (hx + 8, hy - 5), (hx + 13, hy + 7), (hx + 17, hy + 16), (hx + 12, hy + 20), (hx + 5, hy + 15), (hx - 5, hy + 7)], OSSO, 0.3, 0.6),
        ([(hx - 1, hy + 11), (hx + 5, hy + 17), (hx + 13, hy + 22), (hx + 10, hy + 25), (hx + 1, hy + 20)], OSSO, 0.05, 0.5),
        (membro(perto, [6, 5, 3.6, 0.6]), OSSO, 0.2, 0.4),
    ], 94, contra="#fff2d2", forca=0.6, desl=(ox, pe))
    HX, HY = ox + hx, pe + hy
    t.put(np.hypot((t.X - HX - 3) / 4, (t.Y - HY) / 3.2) < 1, "#050308")
    ponto(t, HX + 4, HY, 1.7, "#ff7a3c")
    t.put(np.hypot((t.X - HX - 13) / 1.6, (t.Y - HY - 13) / 2.6) < 1, "#050308")
    for k in range(4):
        t.put(t.linha([(HX + 6 + k * 2.4, HY + 16 + k * 1.4), (HX + 6 + k * 2.4, HY + 18 + k * 1.4)]), "#050308")
    t.brilho(HX + 4, HY, 9, "#7a2a0a", 1.1)
    # O vaqueiro não monta o boi: cresce dele.
    cai = 9 if modo == "caido" else 0
    ry = topo - 38 + cai * 0.6
    rx = -6 + cai
    raiz = [(-20, 10), (-13, 18), (-5, 22), (4, 17), (11, 10)]
    for k, (x, L) in enumerate(raiz):
        t.figura([(membro([(x * 0.7 - 3, topo - 5), (x * 0.95 - 3, topo + L * 0.4), (x * 1.15 - 3, topo + L)], [6, 4, 1]), VIVO, 0.05 + k % 2 * 0.15, 0.6)], 95, contra="#e85a45", forca=0.3, desl=(ox, pe))
    capa = [(rx - 9, ry + 3), (rx - 20, ry + 16), (rx - 27 - sobe * 3, ry + 34), (rx - 21 - sobe * 2, ry + 31), (rx - 22 - sobe, ry + 42), (rx - 14, ry + 34), (rx - 10, ry + 43), (rx - 3, ry + 34), (rx + 2, ry + 8)]
    tronco = [(rx - 11, ry + 4), (rx - 3, ry), (rx + 8, ry + 2), (rx + 12, ry + 10), (rx + 9, ry + 26), (4, topo + 4), (-14, topo + 4), (rx - 11, ry + 24)]
    gibao = [(rx - 2, ry + 1), (rx + 9, ry + 3), (rx + 11, ry + 12), (rx + 8, ry + 28), (rx + 2, ry + 30), (rx, ry + 14)]
    fx, fy = rx + 4 + cai * 0.5, ry - 7 + cai * 0.5
    t.figura([
        (capa, TRAPO, 0.08, 0.6), (tronco, COURO, 0.02, 0.6), (gibao, COURO, 0.22, 0.6),
        ([(fx - 7, fy + 9), (fx - 8, fy - 3), (fx, fy - 7), (fx + 7, fy - 4), (fx + 8, fy + 4), (fx + 3, fy + 10)], COURO, 0.02, 0.4),
    ], 96, contra="#ffb068", forca=0.6, desl=(ox, pe))
    RX, RY = ox + rx, pe + ry
    costelas(t, RX + 4, RY + 9, 4, 5, 4.4, "#8c7c70", 0.2)
    FX, FY = ox + fx, pe + fy
    t.put(t.poligono([(FX - 2, FY - 4), (FX + 7, FY - 3), (FX + 8, FY + 5), (FX + 3, FY + 8), (FX - 2, FY + 4)]), "#040208")
    ponto(t, FX + 4, FY, 1.7, "#ff7a3c")
    tentaculos(t, FX + 2, FY + 7, [(1.3, 9, 0.5), (1.8, 12, -0.4), (0.9, 8, 0.6)], i, grosso=2)
    t.figura([
        ([(fx - 20, fy - 2), (fx - 8, fy - 7), (fx + 9, fy - 8), (fx + 23, fy - 7), (fx + 12, fy - 3), (fx - 8, fy - 1)], COURO, 0.25, 0.5),
        ([(fx - 8, fy - 5), (fx - 8, fy - 17), (fx - 2, fy - 21), (fx + 3, fy - 18), (fx + 8, fy - 20), (fx + 9, fy - 6)], COURO, 0.2, 0.5),
        ([(fx - 8, fy - 8), (fx + 9, fy - 9), (fx + 9, fy - 6), (fx - 8, fy - 5)], VERMELHO, 0.2, 0.3),
    ], 97, contra="#ffb068", forca=0.7, desl=(ox, pe))
    t.brilho(FX + 4, FY, 8, "#7a2a0a", 1)
    sx, sy = rx + 4, ry + 8
    if modo == "redea":
        mao = (rx + 24, ry + 20)
        t.put(t.linha([(ox + mao[0], pe + mao[1]), (ox + 34, pe + (mao[1] + hy) / 2 + 9), (HX + 7, HY + 13)]), "#a88a50")
        braco = [(sx, sy), (sx + 9, sy + 13), mao]
    elif modo == "alto":
        mao = (rx - 12, ry - 20)
        braco = [(sx - 4, sy), (sx - 18, sy - 9), mao]
        lx, ly = ox + mao[0] - 10, pe + mao[1] - 3
        d = np.hypot((t.X - lx) / 25, (t.Y - ly) / (8 + i % 2 * 2))
        laco = np.abs(d - 1) < 0.09
        t.contorno(laco)
        t.put(laco, rampa(0.4 + np.sin(t.X * 1.3) * 0.4, PALHA))
    elif modo == "fora":
        mao = (rx + 38, ry + 24)
        braco = [(sx, sy), (sx + 18, sy + 5), mao]
    else:
        mao = (rx + 14, ry + 40)
        braco = [(sx, sy), (sx + 11, sy + 14), mao]
    t.figura([(membro(braco, [9, 7.5, 5]), COURO, 0.35, 0.5), (membro([mao, (mao[0] + (4 if modo != "alto" else 0), mao[1] + (1 if modo != "alto" else -5))], [5.5, 4]), OSSO, 0.1, 0.4)], 98, contra="#ffb068", forca=0.6, desl=(ox, pe))
    return t.quadro(6)


# ---------------------------------------------------------------- Remeiro
def remo(t, x0, y0, x1, y1):
    """Remo comprido: o cabo vai do primeiro ponto ao segundo, e a pá continua dali."""
    d = math.hypot(x1 - x0, y1 - y0)
    ux, uy = (x1 - x0) / d, (y1 - y0) / d
    P = lambda a, b: (x1 + ux * a - uy * b, y1 + uy * a + ux * b)
    t.figura([
        (membro([(x0, y0), (x1, y1)], [3.6, 3.6]), MADEIRA, 0.3, 0.6),
        ([P(-3, -2), P(4, -5.5), P(22, -5.5), P(26, 0), P(21, 5.5), P(4, 5.5), P(-3, 2)], MADEIRA, 0.4, 0.7),
    ], 85, contra="#a9dcc8", forca=0.6)
    t.put(t.linha([P(2, 0), P(22, 0)]), "#2a1816", 0.8)
    faixa = t.poligono([P(12, -6), P(16, -6), P(16, 6), P(12, 6)])
    t.tinge(faixa & (t.A > 0), "#97241f", 0.8)


def remeiro(i):
    t = Tela(224, 144, seed=70 + i)
    O = lambda x, y: (112 + (x - 56) * 2, 138 + (y - 69) * 2)
    andando, ergue, tras = i < 4, i in (4, 5), i in (7, 8)
    lean = {6: 6, 9: 5, 10: 5, 11: -6}.get(i, -4 if ergue else -3 if tras else 1.5)
    desce = {10: 5, 9: 3}.get(i, 3 if tras else 0.7 if andando and i % 2 else 0)
    treme = 0.7 if i in (5, 8) else 0
    x, y = 54, 37 + desce
    pes = [(3.5, -4), (1, 0.5), (-4, 3.5), (0, 1)][i] if andando else (7, -6) if i in (6, 9) else (4, -5)
    if ergue:
        remo(t, *O(x + 8, y + 7), *O(x - 16 + treme, y - 22))
    if tras:
        remo(t, *O(x + 10, y + 13), *O(x - 26 + treme, y + 19))

    def perna(dx, k, tom):
        q = (x + 1 + k * 2.4, y + 14)
        return [
            (membro([O(*q), O(q[0] + dx * 0.5 + 1.4, y + 22), O(x + 1.5 + dx, 67)], [8, 6, 4]), AFOGADO, tom, 0.6),
            ([O(x + dx, 66.4), O(x + 3 + dx, 66.4), O(x + 6 + dx, 69), O(x + dx, 69)], AFOGADO, tom, 0.4),
        ]

    s = lambda yy: lean * (y + 15 - yy) / 15
    ox_ = x + 3 + s(y)
    tronco = [O(ox_ - 5, y + 1), O(ox_, y - 1.5), O(ox_ + 5, y + 1), O(ox_ + 5, y + 7), O(x + 6, y + 14), O(x - 1, y + 14), O(ox_ - 5.5, y + 8)]
    calca = [O(x - 2, y + 12), O(x + 7, y + 12), O(x + 8.5, y + 19), O(x + 5, y + 17.5), O(x + 4, y + 21), O(x + 1, y + 18), O(x - 2.5, y + 20)]
    hx, hy = x + 4 + s(y - 4) * 1.15, y - 6
    cabeca = [O(hx - 3.6, hy + 2), O(hx - 3.6, hy - 2.4), O(hx, hy - 4), O(hx + 4, hy - 2.4), O(hx + 4, hy + 2), O(hx + 1.4, hy + 5), O(hx - 2, hy + 4.4)]

    def braco(ombro, mao, tom):
        meio = ((ombro[0] + mao[0]) / 2 + (0.6 if tom else -1), (ombro[1] + mao[1]) / 2 + 2)
        return [(membro([O(*ombro), O(*meio), O(*mao)], [6, 4.6, 3.6]), AFOGADO, tom, 0.5), (membro([O(mao[0] - 1, mao[1]), O(mao[0] + 1.3, mao[1])], [5, 5]), AFOGADO, tom + 0.15, 0.3)]

    maos = {4: ((x + 1, y - 5), (x + 5, y + 1)), 5: ((x + 1, y - 5), (x + 5, y + 1)), 6: ((x + 13, y + 8), (x + 19, y + 11)), 7: ((x - 5, y + 14), (x + 6, y + 13)), 8: ((x - 5, y + 14), (x + 6, y + 13)), 9: ((x + 13, y + 9), (x + 18, y + 9)), 10: ((x + 11, y + 6), (x + 16, y + 9)), 11: ((x + 14, y + 8), (x + 16, y + 3))}.get(i, ((x + 13.6, y + 8), (x + 13.6, y + 2)))
    longe, perto = braco((ox_ - 3, y + 3), maos[0], 0.0), braco((ox_ + 3, y + 3), maos[1], 0.3)
    t.figura([*longe, *perna(pes[1], 0, 0.0), *perna(pes[0], 1, 0.2), (membro([O(ox_ + 0.5, y + 2), O(hx + 0.4, hy + 3)], [9, 8]), AFOGADO, 0.05, 0.4), (tronco, AFOGADO, 0.12, 0.7), (calca, TRAPO, 0.15, 0.6), (cabeca, AFOGADO, 0.15, 0.5)], 86, contra="#a9dcc8", forca=0.7)
    # Peito inchado: a voz do rio brilha entre as costelas.
    px, py = O(x + 3.5 + s(y + 6), y + 6)
    d = np.hypot((t.X - px) / 5, (t.Y - py) / 7)
    t.put(d < 1, rampa(1.0 - d, VOZ))
    costelas(t, px, py - 5, 4, 6, 3.6, "#c4d8c0")
    # Algas penduradas dos ombros, e a rede que o afogou.
    r = random.Random(3)
    alga = np.zeros((t.h, t.w), bool)
    for k in range(6):
        ax, ay = O(ox_ - 5 + k * 1.1, y + 0.5)
        alga |= t.linha([(ax, ay), (ax - 2 + math.sin(i + k) * 1.5, ay + 7), (ax - 3 - lean * 0.3, ay + r.uniform(13, 27))], 2 if k % 3 else 1)
    t.put(alga, rampa(t.fbm(5, 9, 3, 9) * 1.1, LIMO))
    X, Y = O(hx, hy)
    t.put(t.poligono([(X - 2, Y - 4), (X + 8, Y - 3), (X + 8, Y + 4), (X + 2, Y + 7), (X - 2, Y + 3)]), "#04070a")
    ponto(t, X + 4.5, Y, 2.4 if ergue or tras else 1.7, "#d4fff4")
    # Do queixo escorre água, e o chapéu de palha está podre.
    for k in range(2):
        t.put(t.linha([(X + 2 + k * 3, Y + 7), (X + k * 2.2 - 1, Y + 13 + (k * 5 + i * 3) % 8)]), "#7ff0d8", 0.6)
    t.figura([
        ([(X - 22, Y - 1), (X - 9, Y - 8), (X + 9, Y - 9), (X + 24, Y - 3), (X + 17, Y - 1), (X + 13, Y + 1), (X + 9, Y - 3), (X - 10, Y - 2), (X - 14, Y + 1)], PALHA, 0.15, 0.7),
        ([(X - 9, Y - 6), (X - 6, Y - 17), (X + 1, Y - 20), (X + 7, Y - 16), (X + 10, Y - 6)], PALHA, 0.22, 0.7),
        ([(X - 9, Y - 9), (X + 9, Y - 10), (X + 10, Y - 6), (X - 9, Y - 5)], VERMELHO, 0.1, 0.4),
    ], 87, contra="#d4fff4", forca=0.6)
    luz = 1.4 if ergue or tras else 0.8
    t.brilho(X + 4, Y, 8, "#0a443e", luz)
    t.brilho(px, py, 9, "#06302e", luz)
    if i == 6:
        remo(t, *O(x + 9, y + 6), *O(x + 36, y + 20))
    elif i == 9:
        remo(t, *O(x + 6, y + 9.5), *O(x + 38, y + 8))
    elif i == 10:
        remo(t, *O(x + 6, y + 3), *O(x + 33, y + 20))
    elif i == 11:
        remo(t, *O(x + 13, y + 16), *O(x + 24, y - 14))
    elif andando:
        remo(t, *O(x + 14.5, 68), *O(x + 13, y - 17))
    if not ergue and not tras:
        t.figura(perto, 88, contra="#a9dcc8", forca=0.6)
    else:
        t.figura([*longe[:0], *perto], 88, contra="#a9dcc8", forca=0.6)
    return t.quadro(6)


# ---------------------------------------------------------------- Carranca
CABECAS = [(10, -66), (11, -63), (-16, -72), (58, -27), (18, -62), (2, -84), (30, -27), (0, -84)]
BOCAS = [3, 4, 14, 5, 15, 13, 8, 15]
PINTURA = ["#2a0810", "#5a1219", "#97241f", "#d2503a", "#ffb068"]
CORDA = ["#07060b", "#15111a", "#2c2430", "#52424c"]


def cabeca_de_proa(t, x, y, boca, olhos, seed, espelho=1):
    """A cabeça esculpida: meio gente, meio bicho. `olhos`: 0 fechados, 1 abertos, 2 acesos."""
    P = lambda pts: [(x + px * 2, y + py * 2) for px, py in pts]
    r = random.Random(7)
    # Cabeleira de cordas atrás da cara.
    for k in range(13):
        a = math.pi * (0.5 + k * 0.075)
        L = r.uniform(27, 38)
        bx, by = -4 + math.cos(a) * 13, -math.sin(a) * 12
        t.figura([(membro([(x + bx * 2, y + by * 2), (x + (bx + math.cos(a) * L * 0.45) * 2, y + (by - math.sin(a) * L * 0.45 + 2) * 2), (x + (bx + math.cos(a) * L * 0.7) * 2, y + (by - math.sin(a) * L * 0.6 + 10 + math.sin(seed + k) * 2) * 2)], [12, 9, 2]), PINTURA if k % 4 == 2 else CORDA, 0.1 + (k % 3) * 0.08, 0.6)], 100 + k, contra="#a9dcc8", forca=0.35)
    t.figura([
        # Chifres e orelha.
        (membro(P([(-9, -14), (-17, -22), (-20, -34)]), [13, 9, 1]), OSSO, 0.0, 0.6),
        (P([(-13, -9), (-25, -16), (-23, -4), (-14, 0)]), PINTURA, 0.05, 0.5),
        # Queixo.
        (P([(-13, 3), (-12, 9 + boca), (-6, 16 + boca), (14, 17 + boca), (25, 12 + boca), (26, 6 + boca), (-4, 6 + boca)]), MADEIRA, 0.12, 0.7),
    ], 110, contra="#d4fff4", forca=0.5)
    dentro = t.poligono(P([(-8, 3), (25, 4), (25, 8 + boca), (-6, 8 + boca)]))
    t.put(dentro, "#04060a")
    if boca > 7:
        g = np.hypot((t.X - x - 6) / 28, (t.Y - y - 14 - boca) / (boca * 1.2))
        t.put(dentro & (g < 1), rampa(1.1 - g, VOZ))
    lingua = t.poligono(P([(-5, 8 + boca), (0, 4 + boca), (12, 5 + boca), (19, 8 + boca)]))
    t.put(lingua, rampa(0.4 + t.fbm(9, 5, 3, 6) * 0.4, PINTURA))
    for k in range(7):
        a = 7 if k in (0, 5) else 4
        t.figura([(P([(-3 + k * 4.2, 9 + boca), (-1 + k * 4.2, 9 + boca - a), (1 + k * 4.2, 9 + boca)]), OSSO, 0.35, 0.3)], 111, forca=0.4)
    t.put(t.poligono(P([(-6, 9 + boca), (25, 9 + boca), (24, 11 + boca), (-5, 11.5 + boca)])), "#97241f")
    # Crânio, testa, focinho e bochecha, em madeira lascada.
    cranio = P([(-17, -4), (-16, -13), (-9, -20), (3, -21), (13, -18), (18, -10), (19, -4), (27, -3), (29, 3), (27, 7), (-6, 8), (-13, 5)])
    forma = t.figura([(cranio, MADEIRA, 0.24, 0.9)], 112, contra="#d4fff4", forca=0.75)
    veio = np.abs(((t.Y - y) + np.sin((t.X - x) / 13) * 5 + t.fbm(16, 5, 2, 8) * 9) % 7) < 1
    t.put(forma & veio, "#2a1816", 0.55)
    racha = t.linha(P([(-2, -21), (0, -15), (-3, -11), (-1, -6)]), 2) | t.linha(P([(12, 7), (10, 2), (13, -1)]), 1)
    t.put(racha & forma, "#04060a")
    t.put(t.sh(racha, 1, 0) & forma & ~racha, "#7ff0d8", 0.5 if olhos == 2 else 0.2)
    t.figura([(P([(9, -5), (24, -6), (29, -1), (27, 4), (12, 4)]), MADEIRA, 0.4, 0.6)], 113, contra="#d4fff4", forca=0.5)
    for dx in (16, 24):
        t.put(np.hypot((t.X - x - dx * 2) / 3.6, (t.Y - y - 3) / 2.6) < 1, "#04060a")
    t.put(t.poligono(P([(-7, 5), (28, 4.5), (28, 7), (-7, 8)])), "#97241f")
    t.put(t.poligono(P([(-7, 5), (28, 4.5), (28, 5.3), (-7, 5.8)])), "#d2503a")
    for k in range(7):
        a = 8 if k in (1, 6) else 4
        t.figura([(P([(-4 + k * 4.4, 7), (-1.6 + k * 4.4, 7 + a), (0.4 + k * 4.4, 7)]), OSSO, 0.4, 0.3)], 114, forca=0.5)
    # Tinta de guerra descascada na bochecha.
    tinta = t.poligono(P([(-14, -2), (-4, -2), (-7, 4), (-13, 3)])) & (t.fbm(7, 7, 3, 15) > 0.42)
    t.put(tinta, "#97241f", 0.85)
    for dx, w in ((-7, 10), (7, 9)):
        ox, oy = x + (dx + w / 2) * 2, y - 17
        orbita = np.hypot((t.X - ox) / (w + 2), (t.Y - oy) / 9.5) < 1
        t.put(orbita, "#04060a")
        olho = np.hypot((t.X - ox) / w, (t.Y - oy) / 7.5) < 1
        if olhos == 0:
            t.put(olho, rampa(0.35 + (t.Y - oy) / 26, MADEIRA))
            t.put(olho & (np.abs(t.Y - oy - 3 + np.abs(t.X - ox) * 0.15) < 1), "#04060a")
            continue
        t.put(olho, rampa(0.7 - (t.Y - oy) / 26 + (t.fbm(4, 4, 2, 5) - 0.5) * 0.3, OSSO))
        # Pálpebra pesada, que corta o olho em diagonal.
        palpebra = olho & (t.Y < oy - 1.5 + (t.X - ox) * (0.34 if dx < 0 else -0.34))
        ponto(t, ox + 2.5, oy + 1.5, 4.6, "#2f8a86" if olhos == 1 else "#7ff0d8")
        ponto(t, ox + 3, oy + 1.5, 2.2, "#04060a" if olhos == 1 else "#d4fff4")
        t.put(palpebra, "#2a1816")
        t.put(olho & ~palpebra & t.sh(palpebra, 0, 1), "#04060a")
    baixa = 4 if olhos == 0 else 0
    t.figura([(membro(P([(-13, -17 + baixa), (-4, -17 + baixa * 0.5), (4, -12)]), [5, 7, 5]), PINTURA, 0.3, 0.4), (membro(P([(6, -12), (13, -16 + baixa * 0.5), (19, -15 + baixa)]), [5, 7, 4]), PINTURA, 0.4, 0.4),
              (membro(P([(7, -17), (13, -24), (12, -35)]), [12, 8, 1]), OSSO, 0.15, 0.6)], 115, contra="#ffb068", forca=0.5)
    if olhos == 2:
        for dx in (-2, 12):
            t.brilho(x + dx * 2, y - 17, 16, "#0e6a60", 1.1)
    if boca > 7:
        t.brilho(x + 12, y + 14 + boca, 26, "#0e5a52", 1.1)


def pescoco(t, x0, y0, x1, y1, curva, seed, larg=(34, 24)):
    """Pescoço de proa: tábuas curvas, faixas de tinta e cordas penduradas nas costas."""
    P = [((1 - u) ** 2 * x0 + 2 * (1 - u) * u * curva[0] + u * u * x1, (1 - u) ** 2 * y0 + 2 * (1 - u) * u * curva[1] + u * u * y1) for u in np.linspace(0, 1, 15)]
    W = list(np.linspace(larg[0] * 2, larg[1] * 2, 15))
    for k in range(3, 15):
        px, py = P[k]
        s = math.sin(k * 2.3 + seed) * 5
        t.figura([(membro([(px - 10, py), (px - 34 - s, py + 10), (px - 45 - s, py + 32 + s)], [13, 9, 2]), PINTURA if k % 4 == 1 else CORDA, 0.1 + k % 3 * 0.08, 0.6)], 120 + k, contra="#a9dcc8", forca=0.35)
    m = t.figura([(membro(P, W), MADEIRA, 0.16, 0.9)], 121, contra="#a9dcc8", forca=0.7)
    for f in (-0.5, -0.12, 0.26):
        q = t.linha([(px + W[k] / 2 * f, py) for k, (px, py) in enumerate(P)], 2) & m
        t.put(q, "#0b0608", 0.9)
        t.put(t.sh(q, 2, 0) & m, "#c08a58", 0.35)
    for k in range(2, 14, 3):
        (ax, ay), (bx, by) = P[k], P[k + 1]
        a = math.atan2(by - ay, bx - ax)
        nx, ny = -math.sin(a) * W[k] / 2, math.cos(a) * W[k] / 2
        faixa = t.linha([(ax - nx, ay - ny), (ax + nx, ay + ny)], 7) & m
        t.put(faixa & (t.fbm(6, 6, 3, 14) > 0.36), rampa(0.35 + (t.X - ax + 30) / 90, PINTURA), 0.9)
        for f in (-0.7, 0.05, 0.75):
            ponto(t, ax + nx * f, ay + ny * f, 1.8, "#8f929f")
    limo = m & (t.Y > t.h - 60 + t.fbm(9, 30, 3, 5) * 40)
    t.put(limo, rampa(0.2 + t.fbm(5, 9, 3, 6) * 0.7, LIMO), 0.85)


def carranca(i):
    t = Tela(384, 248, seed=80 + i)
    hx, hy = CABECAS[i]
    x, y = 192 + hx * 2, 248 + hy * 2
    pescoco(t, 192, 250, x - 12, y + 12, (192 - 32 + hx * 0.2, 248 - 96), i)
    cabeca_de_proa(t, x, y, BOCAS[i], 0 if i == 6 else 2 if i in (2, 3, 5, 7) else 1, i)
    return t.quadro(6)


def proa():
    """A Carranca adormecida, presa ao barco dela."""
    t = Tela(240, 224, seed=90)
    casco = [(92, 224), (98, 150), (126, 122), (170, 134), (240, 172), (240, 224)]
    m = t.figura([(casco, MADEIRA, 0.05, 0.9)], 122, contra="#a9dcc8", forca=0.6)
    for k in range(6):
        q = t.linha([(92, 150 + k * 17), (150, 140 + k * 17), (240, 176 + k * 15)], 2) & m
        t.put(q, "#0b0608", 0.9)
    borda = t.linha([(126, 124), (170, 137), (240, 175)], 6) & m
    t.put(borda & (t.fbm(7, 7, 3, 4) > 0.36), "#97241f", 0.9)
    pescoco(t, 112, 226, 92, 78, (124, 150), 0, (26, 24))
    cabeca_de_proa(t, 88, 66, 2, 0, 0)
    alga = np.zeros((t.h, t.w), bool)
    for k in range(8):
        ax = 64 + k * 9
        alga |= t.linha([(ax, 88 + k % 3 * 3), (ax - 1, 104), (ax + 2, 112 + (k * 7) % 24)], 2)
    t.put(alga, rampa(t.fbm(5, 9, 3, 9) * 1.1, LIMO))
    return t.quadro(6)


# ---------------------------------------------------------------- Amazônia
def pena(t, x, y, a, L, w, cores, tom):
    p = lambda u, v: (x + math.cos(a) * L * u - math.sin(a) * v, y + math.sin(a) * L * u + math.cos(a) * v)
    t.figura([([p(0, -w * 0.3), p(0.5, -w / 2), p(0.9, -w * 0.3), p(1, 0), p(0.85, w * 0.4), p(0.4, w / 2), p(0, w * 0.3)], cores, tom, 0.4)], 130, contra="#ffb068", forca=0.4)
    t.put(t.linha([p(0, 0), p(0.92, 0)]), "#07050a", 0.6)


AMARELO = ["#3a2410", "#8a5a20", "#d8a040", "#ffe09a"]
ANIL = ["#0a1420", "#183a5a", "#3f7a9a", "#a0d0d8"]


def arara(i):
    t = Tela(96, 80, seed=95 + i)
    ataque, aviso, dor = i == 6, i in (4, 5), i == 7
    x, y = 46, 40 + (1.5 if i in (1, 5) else 0)
    ang = {0: -2.35, 1: -2.75, 2: 2.45, 3: 3.0}.get(i, -2.05 if aviso else -2.95 if ataque else 2.1)
    # Cauda comprida e a asa de trás.
    for k in range(4):
        pena(t, x - 14, y + 4, (2.95 if ataque else 2.35) + k * 0.13, 30 - k * 3, 5, [VERMELHO, ANIL, VERMELHO, ANIL][k], 0.15)
    for k in range(5):
        pena(t, x - 1, y - 5, ang - 0.25 + k * 0.13, 32 - k * 3, 6, ANIL, 0.0)
    corpo = [(x - 17, y + 5), (x - 12, y - 7), (x + 4, y - 11), (x + 14, y - 7), (x + 12, y + 5), (x + 2, y + 12), (x - 9, y + 11)]
    cabeca = [(x + 6, y - 8), (x + 9, y - 19), (x + 18, y - 22), (x + 25, y - 17), (x + 25, y - 9), (x + 17, y - 4)]
    t.figura([(corpo, VERMELHO, 0.2, 0.8), (cabeca, VERMELHO, 0.3, 0.5)], 131, contra="#ffb068", forca=0.7)
    # Oca: um buraco no peito, com as costelas à mostra e nada dentro.
    d = np.hypot((t.X - x - 2) / 9, (t.Y - y + 0) / 8) + (t.fbm(4, 4, 2, 3) - 0.5) * 0.3
    t.put(d < 1, "#040306")
    for k in range(4):
        c = t.linha([(x - 4 + k * 4, y - 7), (x - 2 + k * 4, y), (x - 4 + k * 4, y + 7)])
        t.put(c & (d < 1.1), "#d8c8ac")
    ponto(t, x + 1, y + 1, 1.8, "#ff7a3c")
    t.brilho(x + 1, y + 1, 9, "#6a2008", 0.9)
    # Metade da cara é caveira.
    t.put(np.hypot((t.X - x - 19) / 6.5, (t.Y - y + 13) / 5.5) < 1, rampa(0.3 - (t.Y - y + 13) / 20 + (t.fbm(3, 3, 2, 2) - 0.5) * 0.6, OSSO))
    t.put(np.hypot((t.X - x - 19) / 4.4, (t.Y - y + 14) / 3.6) < 1, "#040306")
    ponto(t, x + 20.5, y - 14, 1.2, "#ff7a3c")
    for k in range(3):
        t.put(t.linha([(x + 14 + k * 3, y - 9), (x + 13 + k * 3, y - 6)]), "#040306")
    abre = 5 if aviso or ataque else 0
    t.figura([
        ([(x + 22, y - 6 + abre * 0.4), (x + 31, y - 6 + abre), (x + 27, y - 1 + abre), (x + 21, y - 2 + abre * 0.4)], ["#0b080e", "#241c24", "#4a3f40"], 0.2, 0.4),
        ([(x + 22, y - 19), (x + 31, y - 17), (x + 37, y - 9), (x + 36, y - 1), (x + 31, y - 8), (x + 22, y - 7)], ["#17121a", "#3b3036", "#8c7c70", "#d8c8ac"], 0.3, 0.5),
    ], 132, contra="#fff2d2", forca=0.6)
    # Asa da frente: vermelho, amarelo e azul, com falhas entre as penas.
    for k in range(7):
        if k == 4:
            continue
        cores = VERMELHO if k < 2 else AMARELO if k < 4 else ANIL
        pena(t, x + 1 - k * 1.5, y - 3, ang + 0.14 * (k - 2) * (1 if ang < 0 else -1), 39 - k * 3, 7, cores, 0.25)
    t.figura([(membro([(x + 4, y - 4), (x + 4 + math.cos(ang) * 14, y - 4 + math.sin(ang) * 14)], [11, 7]), VERMELHO, 0.3, 0.5)], 133, forca=0.6)
    if dor:
        for k in range(5):
            pena(t, x - 24 + k * 13, y - 22 + (k * 17) % 44, k * 1.3, 8, 3, VERMELHO, 0.3)
    return t.quadro(6)


ESCAMA = ["#0b1418", "#1c3338", "#3f6463", "#7f9f94", "#c4d8c0"]


def piranha(i):
    t = Tela(72, 56, seed=110 + i)
    abre = i == 6 or i in (4, 5)
    dor = i == 7
    f = [0, 3, 0, -3][i] if i < 4 else 0
    x, y = 36, 28
    t.figura([
        (membro([(x - 17, y), (x - 26, y - 6 + f), (x - 34, y - 15 + f * 1.6)], [6, 6, 1]), VERMELHO, 0.05, 0.5),
        (membro([(x - 17, y), (x - 26, y + 6 + f), (x - 34, y + 15 + f * 1.6)], [6, 6, 1]), VERMELHO, 0.05, 0.5),
        ([(x - 9, y - 11), (x - 14, y - 22 + f * 0.5), (x - 4, y - 18), (x - 2, y - 23), (x + 5, y - 13)], VERMELHO, 0.1, 0.5),
        ([(x - 5, y + 11), (x - 11, y + 20 - f * 0.4), (x + 3, y + 12)], VERMELHO, 0.1, 0.5),
    ], 134, contra="#a9dcc8", forca=0.4)
    m = t.figura([([(x - 21, y - 2), (x - 11, y - 11), (x + 4, y - 14), (x + 16, y - 10), (x + 23, y - 2), (x + 20, y + 5), (x + 8, y + 13), (x - 8, y + 11), (x - 21, y + 3)], ESCAMA, 0.2, 0.7)], 135, contra="#d4fff4", forca=0.7)
    esc = ((t.X + (t.Y // 4 % 2) * 3) % 6 < 1) & (t.X < x + 8) & (t.Y < y + 5)
    t.put(m & esc, "#0b1418", 0.6)
    barriga = m & (t.Y > y + 6 + t.fbm(6, 6, 2, 3) * 4)
    t.put(barriga, rampa(0.3 + (t.X - x + 20) / 60, VERMELHO))
    # Mandíbula que não cabe na cara.
    b = 9 if abre else 3
    boca = t.poligono([(x + 6, y + 1), (x + 24, y - 1), (x + 27, y + 2 + b), (x + 10, y + 5 + b)])
    t.put(boca, "#040306")
    t.put(boca & (np.hypot(t.X - x - 10, t.Y - y - 4) < 6), "#5c0f1a")
    t.figura([([(x + 5, y + 3), (x + 11, y + 5 + b), (x + 27, y + 1 + b), (x + 29, y + 4 + b), (x + 12, y + 12 + b * 0.6), (x + 3, y + 10)], ESCAMA, 0.15, 0.5)], 136, contra="#d4fff4", forca=0.5)
    for k in range(5):
        dx = x + 9 + k * 4
        t.figura([([(dx - 1.6, y + 0.5), (dx + 0.4, y + 6), (dx + 1.8, y + 0.2)], OSSO, 0.5, 0.2), ([(dx, y + 5.6 + b - k * 0.9), (dx + 1.6, y - 0.5 + b - k * 0.5), (dx + 3.2, y + 5 + b - k * 0.9)], OSSO, 0.35, 0.2)], 137, forca=0.3, contorno=False)
    ponto(t, x + 13, y - 5, 3.6, "#040306")
    ponto(t, x + 13.5, y - 5, 2.1, "#ff7a3c" if not dor else "#8c7c70")
    if not dor:
        t.brilho(x + 13.5, y - 5, 8, "#7a2a0a", 1)
    corte = t.linha([(x - 8, y - 7), (x - 4, y + 2)]) | t.linha([(x - 3, y - 9), (x + 1, y)])
    t.put(corte & m, "#a3242a")
    return t.quadro(6)


# ---------------------------------------------------------------- O que eles atiram
def espinho():
    t = Tela(26, 14)
    t.figura([([(3, 7), (9, 4), (25, 7), (9, 10)], OSSO, 0.4, 0.4), ([(1, 7), (4, 3), (10, 3), (13, 7), (10, 11), (4, 11)], VIVO, 0.4, 0.5)], 138, forca=0.4)
    t.brilho(7, 7, 6, "#c0501a", 1)
    return t.quadro(4)


TUDO = {
    "espinheiro": lambda: [espinheiro(i) for i in range(6)],
    "espinho": lambda: [espinho()],
    "porteiro": lambda: [porteiro(i) for i in range(8)],
    "vaqueiro": lambda: [vaqueiro(i) for i in range(14)],
    "remeiro": lambda: [remeiro(i) for i in range(12)],
    "carranca-viva": lambda: [carranca(i) for i in range(8)],
    "carranca": lambda: [proa()],
    "arara-oca": lambda: [arara(i) for i in range(8)],
    "piranha": lambda: [piranha(i) for i in range(8)],
}

if __name__ == "__main__":
    for nome in sys.argv[1:] or TUDO:
        salva(nome, *TUDO[nome]())
