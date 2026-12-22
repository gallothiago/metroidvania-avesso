"""Enfeites e peças das regiões: Sertão, Velho Chico e Amazônia."""

import math
import random

import numpy as np

from base import Tela, membro, rampa, salva
from criaturas import AFOGADO, AMARELO, LIMO, MADEIRA, gomo, ponto
from gente import ACO, COURO, FOGO, OSSO, VERMELHO, VIVO

CASCA = ["#0b0d08", "#1c1a12", "#38301e", "#5e5030", "#948050"]
FOLHA = ["#0b120f", "#18301c", "#34543c", "#64845a", "#a8b870"]


def galhos(t, x, y, altura, seed, largura, cores, contra, fundo=4, abre=0.8):
    """Árvore seca com tronco grosso e galhos que se dividem."""
    r = random.Random(seed)
    partes, pontas = [], []

    def ramo(x, y, a, L, w, n):
        pts = [(x, y)]
        for _ in range(3):
            x, y = x + math.cos(a) * L / 3, y + math.sin(a) * L / 3
            a += r.uniform(-0.3, 0.3)
            pts.append((x, y))
        partes.append((membro(pts, [w, w * 0.9, w * 0.8, w * 0.66]), cores, 0.05 + r.random() * 0.2, 0.8))
        if not n:
            pontas.append((x, y))
            return
        for lado in (-1, 1):
            ramo(x, y, a + lado * r.uniform(0.3, abre), L * r.uniform(0.6, 0.8), max(1.4, w * 0.62), n - 1)

    ramo(x, y, -math.pi / 2, altura * 0.42, largura, fundo)
    t.figura(partes[::-1], 140, contra=contra, forca=0.6)
    return pontas


def mandacaru():
    t = Tela(48, 68, seed=3)
    gomo(t, [(23, 46), (12, 44), (8, 36), (8, 24)], [7, 8, 9, 7], 0.05)
    gomo(t, [(25, 40), (36, 38), (39, 30), (39, 14)], [7, 8, 9, 7], 0.2)
    gomo(t, [(24, 67), (23, 42), (25, 9)], [13, 14, 10], 0.15)
    # O corte por onde a luz escapa.
    corte = t.poligono([(24, 28), (28, 33), (26, 44), (22, 36)])
    t.put(corte, rampa(1 - np.abs(t.Y - 36) / 11, FOGO))
    t.brilho(25, 36, 9, "#8a3a10", 1)
    for x, y in ((25, 6), (8, 21)):
        ponto(t, x, y, 3, "#a3242a")
        ponto(t, x, y, 1.4, "#ffd27a")
    salva("mandacaru", t.quadro(6))


def arvore():
    t = Tela(128, 136, seed=5)
    for dx, L in ((-20, 4), (-9, 1), (12, 1), (22, 4)):
        t.figura([(membro([(62 + dx * 0.2, 116), (62 + dx * 0.7, 128), (62 + dx, 135)], [11, 7, 2]), CASCA, 0.05, 0.7)], 141, contra="#ffb068", forca=0.4)
    galhos(t, 62, 132, 118, 11, 15, CASCA, "#ffb068", 4)
    # O tronco tem uma boca.
    t.put(np.hypot((t.X - 62) / 4.4, (t.Y - 104) / 8) < 1, "#050308")
    t.put(np.hypot((t.X - 62) / 2.6, (t.Y - 106) / 5) < 1, "#5c0f1a")
    for k in range(4):
        t.put(t.linha([(59 + k * 2, 97), (59 + k * 2, 100)]), "#d8c8ac")
    # Chocalho de boi pendurado num galho, sem boi por perto.
    t.put(t.linha([(109, 44), (109, 64)]), "#8a6a38")
    t.figura([([(106, 63), (112, 63), (115, 76), (103, 76)], ACO, 0.25, 0.6)], 152)
    ponto(t, 109, 77, 1.6, "#cfa860")
    salva("arvore", t.quadro(6))


def alavanca():
    t = Tela(40, 44, seed=6)
    t.figura([
        ([(4, 30), (8, 27), (32, 27), (36, 30), (36, 43), (4, 43)], ACO, 0.1, 0.8),
        (membro([(19, 32), (29, 8)], [5, 4]), ACO, 0.35, 0.5),
        ([(25, 9), (27, 2), (33, 2), (35, 8), (31, 12)], OSSO, 0.4, 0.4),
        ([(12, 27), (15, 21), (24, 21), (27, 27)], ACO, 0.2, 0.5),
    ], 142)
    ponto(t, 29, 6, 1.2, "#050308")
    ponto(t, 32, 6, 1.2, "#050308")
    t.put((t.fbm(5, 5, 3, 7) > 0.6) & (t.A > 0) & (t.Y > 26), "#5a2420", 0.8)
    salva("alavanca", t.quadro(6))


def portao():
    t = Tela(24, 96, seed=7)
    partes = [(membro([(x, 2), (x, 84)], [4, 4]), ACO, 0.2, 0.7) for x in (4, 12, 20)]
    partes += [([(x - 3, 82), (x + 3, 82), (x, 95)], ACO, 0.35, 0.4) for x in (4, 12, 20)]
    partes += [([(0, y), (24, y), (24, y + 6), (0, y + 6)], ACO, 0.1, 0.7) for y in (8, 42, 74)]
    partes += [([(5, 40), (8, 34), (16, 34), (19, 40), (18, 47), (14, 52), (10, 52), (6, 47)], OSSO, 0.35, 0.5)]
    t.figura(partes, 143)
    for x in (9.5, 15):
        ponto(t, x, 42, 1.9, "#050308")
    t.put((np.abs(t.X - 12) < 3) & (np.abs(t.Y - 49) < 0.6), "#050308")
    t.put((t.fbm(4, 9, 3, 7) > 0.6) & (t.A > 0) & ((t.Y < 33) | (t.Y > 53)), "#5a2420", 0.8)
    salva("portao", t.quadro(6))


def porta_dos_hospedeiros():
    """Porta de casa pregada por fora, com um olho-mágico que devolve o olhar."""
    t = Tela(32, 96, seed=41)
    tabuas = [([(x, 2 + k % 2), (x + 9, 2), (x + 9, 95), (x, 95)], MADEIRA, 0.05 + 0.1 * (k % 2), 0.9) for k, x in enumerate((2, 12, 21))]
    t.figura(tabuas, 341)
    for y, torto in ((18, 3), (50, -3), (76, 2)):
        t.figura([([(0, y), (32, y + torto), (32, y + torto + 6), (0, y + 6)], MADEIRA, 0.35, 0.7)], 342 + y)
        for x in (5, 27):
            ponto(t, x, y + 3 + torto * x / 32, 1.3, "#c8ccd8")
    # Marcas de dedos arranhando de dentro para fora.
    for x in (8, 11, 14, 17):
        t.put(t.linha([(x, 58 + (x % 3)), (x + 2, 73)]), "#d8a878", 0.8)
    d = np.hypot(t.X - 16, t.Y - 36)
    t.put(d < 7, "#0b0608")
    t.put(np.abs(d - 7) < 1, "#8a6a38")
    t.put(np.hypot((t.X - 16) / 1.6, t.Y - 36) < 3.2, "#c3a8ff")
    t.put(np.hypot(t.X - 16, t.Y - 36) < 1.8, "#050308")
    t.brilho(16, 36, 12, "#4a2a8a", 0.9)
    salva("porta-dos-hospedeiros", t.quadro(6))


def porta_que_escuta():
    """Raízes fechadas em volta de uma orelha de madeira."""
    t = Tela(36, 96, seed=42)
    raizes = [(membro([(x, 0), (x + 5 * math.sin(x), 30), (18 + (x - 18) * 0.5, 50), (x + 4 * math.cos(x), 72), (x, 96)], [4.5, 3.5, 4, 3.5, 5]), MADEIRA, 0.02 + (x % 3) * 0.12, 0.9) for x in (4, 10, 17, 24, 31)]
    t.figura(raizes, 351, contra="#7aa06a", forca=0.6)
    t.figura([([(10, 36), (16, 28), (25, 30), (28, 40), (25, 52), (19, 61), (13, 59), (14, 48)], OSSO, 0.12, 0.6)], 352)
    for r, c in ((8.5, "#3a2420"), (5, "#1a0e10")):
        t.put((np.abs(np.hypot((t.X - 19) / 0.8, t.Y - 41) - r) < 1) & (t.X > 13) & (t.Y < 50), c)
    t.put(np.hypot(t.X - 18, t.Y - 43) < 2.6, "#050308")
    t.brilho(18, 43, 11, "#4a2a8a", 0.7)
    for x, y in ((5, 20), (30, 68), (8, 80), (27, 14)):
        t.figura([([(x - 3, y), (x, y - 4), (x + 4, y - 1), (x + 1, y + 2)], ["#0c1a10", "#254a2c", "#5a8a4a"], 0.3, 0.3)], 353 + x)
    salva("porta-que-escuta", t.quadro(6))


def barco():
    """Barco encalhado no alto de uma árvore, com a proa apontada para o céu."""
    t = Tela(200, 212, seed=8)
    for dx in (-26, -12, 10, 26):
        t.figura([(membro([(96 + dx * 0.2, 176), (96 + dx * 0.8, 198), (96 + dx, 211)], [10, 7, 3]), CASCA, 0.0, 0.7)], 144, contra="#a9dcc8", forca=0.4)
    galhos(t, 96, 204, 150, 4, 20, CASCA, "#a9dcc8", 3, 0.95)
    casco = [(22, 92), (52, 86), (120, 64), (176, 34), (168, 66), (140, 92), (96, 110), (50, 112)]
    m = t.figura([
        (membro([(92, 82), (76, 8)], [6, 4]), MADEIRA, 0.3, 0.6),
        ([(78, 14), (84, 40), (116, 52), (108, 40), (112, 30), (100, 28), (104, 18)], ["#0c0b14", "#2c283c", "#5e4e58", "#a89890"], 0.15, 0.9),
        (casco, MADEIRA, 0.12, 0.9),
    ], 145, contra="#a9dcc8", forca=0.7)
    for k in range(4):
        q = t.linha([(26, 97 + k * 5), (98, 87 + k * 6), (170, 42 + k * 9)]) & m
        t.put(q, "#0b0608", 0.8)
    faixa = t.linha([(24, 93), (52, 88), (120, 66), (174, 37)], 4) & m
    t.put(faixa & (t.fbm(6, 6, 3, 3) > 0.35), "#97241f")
    buraco = np.hypot((t.X - 74) / 11, (t.Y - 101) / 6) + (t.fbm(4, 4, 2, 4) - 0.5) < 0.9
    t.put(buraco & m, "#04070a")
    ponto(t, 71, 101, 1.4, "#7ff0d8")
    ponto(t, 77, 101, 1.4, "#7ff0d8")
    alga = np.zeros((t.h, t.w), bool)
    for k in range(17):
        x = 32 + k * 8
        y = 108 - max(0, k - 6) * 5
        alga |= t.linha([(x, y), (x - 1, y + 10), (x + 1, y + 16 + (k * 11) % 30)], 2 if k % 3 else 1)
    t.put(alga, rampa(t.fbm(5, 9, 3, 9) * 1.1, LIMO))
    salva("barco-na-arvore", t.quadro(6))


def junco():
    t = Tela(56, 60, seed=9)
    r = random.Random(4)
    for k in range(15):
        x, h, i = 8 + k * 2.8, r.uniform(24, 52), r.uniform(-9, 9)
        m = t.linha([(x, 60), (x + i * 0.3, 60 - h * 0.6), (x + i, 60 - h)], 2)
        t.put(m, rampa(0.75 - (t.Y - 10) / 80 + (k % 3) * 0.1, LIMO + ["#a9dcc8"]))
        if k % 4 == 1:
            t.figura([(membro([(x + i, 64 - h), (x + i * 1.1, 52 - h)], [5, 4]), COURO, 0.25, 0.5)], 146, contra="#a9dcc8", forca=0.5)
    ponto(t, 29, 31, 1.8, "#7ff0d8")
    t.brilho(29, 31, 7, "#0e5a52", 1)
    salva("junco", t.quadro(5))


def raiz():
    """Raiz de sumaúma: lâminas de madeira mais altas que uma pessoa, com rostos na casca."""
    t = Tela(224, 256, seed=10)
    cx = 112
    laminas = []
    for x0, x1, w in ((-34, -108, 26), (34, 106, 26), (-18, -66, 30), (20, 62, 30), (0, -14, 40)):
        laminas.append(([(cx + x0 - w / 2, -4), (cx + x0 + w / 2, -4), (cx + x0 + w * 0.5 + (x1 - x0) * 0.25, 130), (cx + x1 + w * 0.55, 256), (cx + x1 - w * 0.5, 256), (cx + x0 - w * 0.55 + (x1 - x0) * 0.25, 140)], CASCA, 0.04 + 0.05 * len(laminas), 0.8))
    m = t.figura(laminas, 147, contra="#c8d070", forca=0.5)
    veio = np.abs((t.X - cx) * (1 - t.Y / 700) + np.sin(t.Y / 22) * 4 + t.fbm(9, 60, 3, 5) * 26) % 11 < 1.2
    t.put(m & veio, "#0b0d08", 0.65)
    musgo = m & (t.fbm(16, 9, 5, 6) > 0.6)
    t.put(musgo, rampa(0.15 + t.fbm(4, 3, 3, 7) * 0.8, FOLHA), 0.9)
    for x, y, s in ((100, 92, 1.0), (136, 158, 0.8), (76, 186, 0.7)):
        d = np.hypot((t.X - x) / (15 * s), (t.Y - y) / (21 * s))
        t.tinge((d < 1) & m, "#948050", 0.4)
        t.put((np.abs(d - 1) < 0.1) & (t.X > x) & m, "#0b0d08", 0.6)
        for dx in (-6, 6):
            t.put(np.hypot((t.X - x - dx * s) / (3.6 * s), (t.Y - y + 4 * s) / (4.6 * s)) < 1, "#050604")
        t.put(np.hypot((t.X - x) / (4.4 * s), (t.Y - y - 10 * s) / (7.5 * s)) < 1, "#050604")
        t.put((np.abs(t.X - x) < 1.4) & (t.Y > y - 1) & (t.Y < y + 3 * s), "#0b0d08")
    r = random.Random(8)
    for _ in range(9):
        x, L = r.uniform(50, 176), r.uniform(30, 120)
        c = t.linha([(x, 0), (x + 3, L / 2), (x - 1, L)], 2)
        t.put(c, "#18301c")
        for n in range(int(L / 12)):
            y = 10 + n * 12 + r.uniform(0, 9)
            t.put(t.poligono([(x + 1, y), (x + 5 * (1 if n % 2 else -1), y + 2), (x + 1, y + 7)]), FOLHA[1 + n % 3])
    t.tinge(np.clip(1 - t.Y / 40, 0, 1) * (t.A > 0), "#050604", 0.8)
    salva("raiz-de-sumauma", t.quadro(6))


def samambaia():
    t = Tela(76, 52, seed=11)
    for k in range(9):
        a = -2.75 + k * 0.29
        L = 34 + (k * 7) % 9
        cores = FOLHA
        for n in range(11):
            u = (n + 1) / 11
            x, y = 38 + math.cos(a) * L * u, 50 + math.sin(a) * L * u + u * u * 15
            w = (1.1 - u) * 11
            for lado in (-1, 1):
                q = t.poligono([(x, y), (x + math.cos(a + lado * 1.1) * w, y + math.sin(a + lado * 1.1) * w), (x + math.cos(a) * 4, y + math.sin(a) * 4 + 1)])
                t.put(q, cores[1 + (k + (lado > 0)) % 3])
            if n % 2:
                t.put(np.hypot(t.X - x, t.Y - y) < 0.8, "#a8b870")
    t.contorno(t.A > 0.5)
    salva("samambaia", t.quadro(6))


def cogumelo():
    t = Tela(48, 40, seed=12)
    roxo = ["#1c1030", "#4a2f6a", "#8a5ab0", "#d8b0f0"]
    for x, y, w in ((16, 12, 22), (34, 22, 14), (6, 27, 11)):
        t.figura([
            (membro([(x + 1, 40), (x, y + 3)], [w * 0.28, w * 0.2]), OSSO, 0.25, 0.5),
            ([(x - w / 2, y + 4), (x - w * 0.36, y - w * 0.22), (x, y - w * 0.4), (x + w * 0.36, y - w * 0.22), (x + w / 2, y + 4), (x, y + 6)], roxo, 0.25, 0.7),
        ], 148, contra="#d8b0f0", forca=0.7)
        for k in range(3):
            ponto(t, x - w * 0.25 + k * w * 0.25, y - (1 if k == 1 else -1), 1.1, "#f3e2ff")
        t.put(t.linha([(x - w * 0.3, y + 6), (x - w * 0.3, y + 10)]) | t.linha([(x + w * 0.3, y + 6), (x + w * 0.3, y + 12)]), "#d8b0f0", 0.7)
        t.brilho(x, y + 4, w * 0.5, "#4a2f6a", 0.6)
    salva("cogumelo", t.quadro(5))


def gravador():
    """Gravador de rolo em cima de um caixote, com a fita saindo e entrando na terra."""
    t = Tela(108, 96, seed=13)
    t.figura([
        ([(18, 58), (90, 58), (90, 95), (18, 95)], MADEIRA, 0.1, 0.9),
        ([(20, 22), (86, 22), (88, 58), (18, 58)], ACO, 0.05, 0.6),
        (membro([(24, 22), (6, 1)], [2, 1.4]), ACO, 0.6, 0.2),
    ], 149, contra="#c8d070", forca=0.6)
    for y in (70, 82):
        t.put((np.abs(t.Y - y) < 0.7) & (t.X > 18) & (t.X < 90), "#0b0608")
    for x in (37, 69):
        d = np.hypot(t.X - x, t.Y - 36)
        t.put(d < 12.5, "#0b0810")
        t.put((d < 11.5) & (d > 5), rampa(0.35 + (t.X - x) / 40, COURO))
        for k in range(3):
            a = k * 2.09 + x
            t.put(t.linha([(x, 36), (x + math.cos(a) * 11, 36 + math.sin(a) * 11)], 2), "#8f929f")
        ponto(t, x, 36, 2.6, "#e4e2dc")
    t.put((t.Y > 49) & (t.Y < 55) & (t.X > 26) & (t.X < 60), "#0b0810")
    t.put(t.linha([(28, 53), (33, 51), (37, 54), (42, 50), (47, 53), (56, 52)]), "#7ff0d8")
    ponto(t, 78, 52, 2.2, "#ff7a3c")
    t.brilho(78, 52, 9, "#7a2a0a", 1)
    fita = t.linha([(49, 42), (80, 47), (98, 64), (101, 95)], 2) | t.linha([(26, 40), (12, 58), (7, 78), (4, 95)], 2) | t.linha([(98, 64), (92, 80), (97, 95)])
    t.put(fita, "#1a1016")
    t.put(fita & ~t.sh(fita, 1, 0), "#96705a")
    salva("gravador", t.quadro(6))


def tiros():
    t = Tela(40, 14)
    t.figura([
        (membro([(6, 7), (28, 7)], [2, 2]), OSSO, 0.2, 0.4), ([(26, 3), (39, 7), (26, 11), (29, 7)], OSSO, 0.45, 0.4),
        ([(1, 2), (8, 5), (8, 9), (1, 12), (4, 7)], VERMELHO, 0.35, 0.4),
    ], 150, forca=0.3)
    salva("flecha", t.quadro(4))
    t = Tela(16, 16)
    t.figura([([(3, 4), (7, 2), (12, 4), (13, 9), (11, 14), (9, 10), (7, 14), (4, 10)], OSSO, 0.45, 0.4)], 151, forca=0.4)
    t.put((t.Y > 11) & (t.A > 0.5), "#97241f", 0.7)
    salva("dente", t.quadro(4))


if __name__ == "__main__":
    for pinta in (mandacaru, arvore, alavanca, portao, porta_dos_hospedeiros, porta_que_escuta, barco, junco, raiz, samambaia, cogumelo, gravador, tiros):
        pinta()
