"""Pantanal: cenário da cheia que não baixa, os bichos de duas sombras, a Guia e os enfeites."""

import math
import random
import sys

import numpy as np

from base import Tela, mais_tons, membro, rampa, salva
from criaturas import AMARELO, ESCAMA, LIMO, MADEIRA, PALHA, costelas, ponto, tentaculos
from gente import ACO, CARNE, COURO, FOGO, OSSO, PELE, TRAPO, VERMELHO, VIVO
from regioes import ALTO, LARGO, bruma, ceu, folhagem, nevoa, ossos, pontas, serra, tabuas_de, terreno, tufos

AZUIS = ["#070b14", "#0e1626", "#1a2940", "#2c4260", "#48647c", "#7690a0", "#b0b8a4", "#e8dca8", "#fff4d0"]
PRATA = ["#0c1828", "#1e3650", "#456a84", "#8cb0b8", "#e0ecd8"]
CAPIM = ["#0c100c", "#262a18", "#565428", "#968a40", "#dcc878"]
mais_tons(*AZUIS, *PRATA, *CAPIM, "#12100c", "#2a2418", "#4c4028", "#d06a8c", "#8a3a5c", "#5a4a6a")
PELO = ["#140c0a", "#36211a", "#6a4430", "#a4744c", "#dcb080"]
ONCA = ["#05040a", "#0d0b18", "#1b1730", "#33294c", "#5a4a6a"]
OURO = "#fff4d0"
CAQUI = ["#14120e", "#33301f", "#5e5836", "#928a56", "#ccc28c"]


# ================================================================ Cenário
def palmeira(t, x, y, h, seed, c, luz):
    """Carandá: tronco fino e leques duros no alto."""
    r = random.Random(seed)
    torto = r.uniform(-10, 10)
    m = t.linha([(x, y), (x + torto * 0.4, y - h * 0.5), (x + torto, y - h)], 3)
    for k in range(11):
        a = -math.pi / 2 + (k - 5) * 0.5 + r.uniform(-0.1, 0.1)
        L = r.uniform(11, 17)
        px, py = x + torto + math.cos(a) * L, y - h + math.sin(a) * L * 0.9
        m |= t.linha([(x + torto, y - h), (px, py)])
        for j in range(5):
            b = a + (j - 2) * 0.34
            m |= t.linha([(px, py), (px + math.cos(b) * 9, py + math.sin(b) * 9)])
    t.put(m, c)
    t.put(m & ~t.sh(m, -1, 0), luz, 0.5)


def ave(t, x, y, h, c="#0a0f1a"):
    """Tuiuiú parado: pernas compridas, pescoço inchado e bico pesado."""
    m = t.linha([(x - 3, y), (x - 2, y - h * 0.45)]) | t.linha([(x + 4, y), (x + 1, y - h * 0.45)])
    m |= t.poligono([(x - h * 0.3, y - h * 0.42), (x - 3, y - h * 0.62), (x + 5, y - h * 0.58), (x + 4, y - h * 0.4)])
    m |= t.linha([(x + 3, y - h * 0.55), (x + 7, y - h * 0.75), (x + 5, y - h * 0.92)], 3)
    m |= t.poligono([(x + 3, y - h * 0.97), (x + 9, y - h * 0.94), (x + h * 0.38, y - h * 0.8), (x + 6, y - h * 0.87)])
    t.put(m, c)
    t.put(m & ~t.sh(m, -1, 0), "#e8dca8", 0.45)
    t.put((np.abs(t.rel(x + 6)) < 2.4) & (np.abs(t.Y - y + h * 0.72) < 1.5), "#97241f")


def cenario():
    def ipes(t, d, nuvem):
        # Reflexo do sol preto: a cheia chega até o céu.
        faixa = np.exp(-(((t.Y - 236) / 34) ** 2)) * (np.sin(t.Y * 1.4 + nuvem * 20) > 0.2)
        t.C += (faixa * np.clip(1 - np.abs(t.X - 300) / 190, 0, 1))[..., None] * np.array([34, 32, 22])

    ceu("pantanal", ["#04060b", "#070b14", "#0e1626", "#1a2940", "#2c4260", "#48647c", "#7690a0", "#e8dca8"], (300, 126, 50), (206, 190, 140), (18, 24, 30), 47, (150, 170, 190), (14, 18, 20), ipes)

    t = Tela(LARGO, ALTO, volta=True, seed=21)
    serra(t, 330, [(2, 7), (3, 5), (7, 3)], ["#0e1626", "#1a2940", "#2c4260"], "#7690a0", 31, 0.5)
    # Espelho d'água até o horizonte.
    agua = t.Y > 344
    t.put(agua, rampa(0.72 - (t.Y - 344) / 120 + (t.fbm(120, 3, 4, 32) - 0.5) * 0.7, PRATA))
    t.put(agua & (t.fbm(46, 2.2, 3, 33) > 0.63), "#e8dca8", 0.75)
    t.put(np.abs(t.Y - 344) < 1, "#fff4d0", 0.6)
    # Capões: ilhas de mato, cada uma com um reflexo que não é o dela.
    for i, (x, w, h) in enumerate(((90, 90, 50), (330, 60, 36), (560, 120, 62), (840, 74, 44), (1090, 110, 56))):
        X = t.rel(x)
        n = t.fbm(16, 16, 4, i + 40)[200] * 26
        m = (np.abs(X) < w) & (t.Y < 350) & (t.Y > 350 - h * np.sqrt(np.clip(1 - (X / w) ** 2, 0, 1)) - n + 12)
        folhagem(t, m, ["#070b14", "#101c24", "#22363a"], "#b0b8a4", i + 50, 0.6)
        lado = X - 16
        r = (np.abs(lado) < w * 0.8) & (t.Y > 350) & (t.Y < 352 + h * 0.75 * np.sqrt(np.clip(1 - (lado / w / 0.8) ** 2, 0, 1)) + n * 0.5 - 6)
        t.put(r & ((t.Y % 5 < 3.4) | (t.fbm(20, 3, 2, i) > 0.5)), "#070b14", 0.85)
    for i, (x, h) in enumerate(((210, 92), (246, 70), (460, 100), (720, 84), (752, 104), (980, 88), (1230, 96))):
        palmeira(t, x, 352, h, i, "#0a101c", "#b0b8a4")
    nevoa(t, 344, 26, "#7690a0", 0.8, 22)
    salva("pantanal-longe", t.quadro(11))

    t = Tela(LARGO, ALTO, volta=True, seed=22)
    # Ipês sem folha, só com flor.
    for i, (x, h) in enumerate(((160, 150), (610, 176), (1010, 140))):
        r = random.Random(i + 5)
        tronco, pontos_ = np.zeros((t.h, t.w), bool), []

        def ramo(x, y, a, L, w, n):
            nonlocal tronco
            nx, ny = x + math.cos(a) * L, y + math.sin(a) * L
            tronco |= t.linha([(x, y), ((x + nx) / 2 + r.uniform(-4, 4), (y + ny) / 2), (nx, ny)], max(1, round(w)))
            if n == 0:
                pontos_.append((nx, ny))
                return
            for lado in (-1, 1):
                ramo(nx, ny, a + lado * r.uniform(0.25, 0.7), L * r.uniform(0.62, 0.8), w * 0.62, n - 1)

        ramo(x, 392, -math.pi / 2 + r.uniform(-0.1, 0.1), h * 0.36, 9, 4)
        flor = np.zeros((t.h, t.w))
        for px, py in pontos_:
            flor = np.maximum(flor, 1 - np.hypot(t.rel(px) / 19, (t.Y - py) / 13))
        m = (flor > 0.03) & ((flor + (t.fbm(6, 6, 3, i + 60) - 0.5) * 1.4) > 0.34)
        t.put(m, rampa(0.1 + (t.fbm(5, 5, 3, i + 70) - 0.35) * 1.2, ["#1c1424", "#3c2038", "#8a3a5c", "#d06a8c"]))
        t.put(m & ~t.sh(m, 0, 1), "#e8dca8", 0.35)
        t.put(tronco, "#06080e")
        t.put(tronco & ~t.sh(tronco, -1, 0), "#7690a0", 0.5)
    for i, (x, h) in enumerate(((60, 100), (390, 128), (830, 118), (1180, 134))):
        palmeira(t, x, 394, h, i + 20, "#060910", "#7690a0")
    # Cerca que afunda, e as aves que olham.
    q = np.zeros((t.h, t.w), bool)
    for n in range(30):
        x = n * LARGO / 30
        q |= t.linha([(x, 398), (x + t.r.uniform(-4, 4), 398 - t.r.uniform(14, 30))], 3)
        q |= t.linha([(x, 384), (x + 20, 389 + t.r.uniform(-2, 3)), (x + LARGO / 30, 384)])
    t.put(q, "#070a10")
    t.put(q & ~t.sh(q, 0, 1), "#7690a0", 0.5)
    for x, h in ((280, 62), (318, 50), (700, 66), (930, 54), (1120, 60)):
        ave(t, x, 392, h, "#080c14")
    m = t.Y > 386 + (t.fbm(20, 50, 4, 24)[0] - 0.5) * 16
    folhagem(t, m, ["#05070c", "#0c1414", "#1c2620"], "#968a40", 25, 0.6)
    capim = np.zeros((t.h, t.w), bool)
    for _ in range(420):
        x, h = t.r.uniform(0, LARGO), t.r.uniform(8, 34)
        capim |= t.linha([(x, 394), (x + t.r.uniform(-7, 7), 394 - h)])
    t.put(capim, "#10140e")
    t.put(capim & ~t.sh(capim, 0, 2), "#968a40", 0.6)
    nevoa(t, 392, 26, "#2c4260", 0.8, 26)
    salva("pantanal-perto", t.quadro(11))

    def muro(t, alto):
        d, k = t.rachaduras(110 if alto else 90, 61, 0.45, 1.1, alto)
        t.put(t.Y >= 0, rampa(0.26 + ((k * 7919) % 89) / 89 * 0.2 + (t.fbm(16, 4, 4, 62) - 0.5) * 0.7, ["#07080b", "#12100c", "#2a2418", "#4c4028", "#6a5c3c"]))
        t.put(d < 2, "#030406", 0.7)
        # Camadas de cheias antigas.
        for y in range(9, 128, 21):
            faixa = np.abs((t.Y - y - np.sin(t.X / 1024 * 6.283 * 3 + y) * 3 + 64) % 128 - 64) < 1.2
            t.put(faixa, "#7690a0", 0.28)

    def superficie(t):
        dep = t.Y
        c = 8 + (t.fbm(20, 40, 3, 63)[0] - 0.5) * 9
        m = dep < c
        t.put(m, rampa(0.7 - dep / 17 + (t.fbm(4, 3, 3, 64) - 0.5) * 0.9, CAPIM))
        t.put(dep < 1, "#fff4d0", 0.7)
        t.put((dep >= c) & (dep < c + 2), "#030406", 0.8)
        raiz = np.zeros((t.h, t.w), bool)
        for _ in range(38):
            x, y = t.r.uniform(0, 1024), 9
            for s in range(t.r.randint(8, 26)):
                nx = x + t.r.uniform(-1.6, 1.6)
                raiz |= t.linha([(x, y), (nx, y + 1.4)])
                x, y = nx, y + 1.4
        t.put(raiz, "#6a5c3c", 0.7)
        # Conchas e uma ossada de jacaré.
        for _ in range(22):
            x, y = t.r.uniform(0, 1024), t.r.uniform(18, 74)
            t.put(np.hypot(t.rel(x) / 3, (t.Y - y) / 1.8) < 1, "#b0b8a4", 0.8)
        for x0 in (260, 780):
            for k in range(9):
                t.put(t.linha([(x0 + k * 6, 47), (x0 + k * 6 - 2, 54 - abs(k - 4) * 0.6)]), "#b0b8a4", 0.8)
            t.put(t.linha([(x0 - 26, 47), (x0 + 74, 47 - 1)], 2), "#b0b8a4", 0.85)
            t.put(t.poligono([(x0 - 26, 43), (x0 - 52, 46), (x0 - 52, 49), (x0 - 26, 50)]), "#b0b8a4", 0.85)
        ossos(t, ((520, 52),), ("#14161c", "#48505a", "#b0b8a4"))

    terreno("pantanal", muro, superficie, tabuas_de(["#0a0c10", "#242420", "#54503c", "#a09870"], "#fff4d0", ["#0c100c", "#262a18", "#565428"], 81, 72), pontas(["#040608", "#12160e", "#2e301c", "#5e5a30"], "#968a40", 41, 0.95), tufos(CAPIM[1:], "#fff4d0", 42, 520, 22), "#b0b8a4")

    # Mata alagada por dentro: troncos claros, com a marca de onde a água já chegou.
    t = Tela(1024, 608, volta=True, seed=16)
    t.put(t.Y >= 0, rampa(0.3 + (t.fbm(60, 60, 5, 71) - 0.5) * 0.9, ["#05070c", "#0b111c", "#16212e", "#24343c"]))
    for camada in range(3):
        for i in range(13):
            x = i * 1024 / 13 + camada * 29 + t.r.uniform(-20, 20)
            w = t.r.uniform(7, 14) * (1 + camada * 0.9)
            X = t.rel(x) + np.sin(t.Y / 512 * 2 * math.pi * (1 + i % 3) + i) * 13
            m = np.abs(X) < w / 2
            t.put(m, rampa(0.05 + camada * 0.14 + X / w * 0.5 + (t.fbm(5, 30, 4, i + camada * 13) - 0.5) * 0.8, ["#070a10", "#121a24", "#2a3640", "#56625c", "#8c8c70"]))
            t.put(m & ~t.sh(m, -1, 0), "#b0b8a4", 0.12 + camada * 0.14)
    for y in (90, 214, 330, 452):
        faixa = np.abs(t.Y - y - np.sin(t.X / 1024 * 6.283 * 2) * 4) < 2
        t.put(faixa, "#7690a0", 0.35)
    capim = np.zeros((t.h, t.w), bool)
    for _ in range(26):
        x, y, L = t.r.uniform(0, 1024), t.r.uniform(-20, 300), t.r.uniform(80, 240)
        capim |= t.linha([(x, y), (x + 5, y + L / 2), (x - 3, y + L)])
    t.put(capim, "#04060a")
    # Pares de olhos, sempre dois pares para o mesmo bicho.
    for x, y in ((130, 170), (480, 290), (770, 150), (930, 420), (320, 440)):
        for dx, dy, c in ((0, 0, "#e8dca8"), (15, 9, "#ff7a3c")):
            for s in (-3, 3):
                t.put(np.hypot(t.rel(x + dx + s), t.Y - y - dy) < 1.5, c)
    t.C *= 0.78
    t.emenda(96)
    salva("pantanal-parede", t.quadro(9))

    # Casas de palafita por dentro: tábuas, retratos e janelas para a cheia.
    t = Tela(1024, 288, volta=True, seed=17)
    t.put(t.Y >= 0, rampa(0.36 + ((t.Y // 18 * 37 % 5) * 0.05) + (t.fbm(90, 3, 4, 73) - 0.5) * 0.8, ["#0a0c10", "#1c1e20", "#3a3a32", "#686450", "#a09870"]))
    t.put(t.Y % 18 < 1.6, "#040508", 0.9)
    t.put(t.Y > 216 + np.sin(t.X / 1024 * 6.283 * 4) * 3, "#0e1626", 0.4)
    t.put(np.abs(t.Y - 216 - np.sin(t.X / 1024 * 6.283 * 4) * 3) < 1, "#7690a0", 0.6)
    for n in range(4):
        x = t.rel(110 + n * 256)
        vao = (np.abs(x) < 30) & (np.abs(t.Y - 130) < 32)
        m = (np.abs(x) < 36) & (np.abs(t.Y - 130) < 38)
        t.put(m, rampa(0.3 + t.fbm(30, 4, 3, 74) * 0.6, ["#0a0c10", "#3a3a32", "#8a8260"]))
        t.A[vao & (np.abs(x) > 1.6) & (np.abs(t.Y - 130) > 1.6)] = 0
        # Retrato de família em que falta um: a moldura guarda o lugar.
        x = t.rel(236 + n * 256)
        t.put((np.abs(x) < 25) & (np.abs(t.Y - 122) < 19), "#4c4028")
        t.put((np.abs(x) < 21) & (np.abs(t.Y - 122) < 15), "#b0b8a4" if n % 2 else "#7690a0", 0.9)
        for k, dx in enumerate((-13, -4, 5, 14)):
            corpo = (np.hypot(x - dx, t.Y - 119) < 3) | ((np.abs(x - dx) < 4) & (t.Y > 123) & (t.Y < 137))
            t.put(corpo, "#e8dca8" if k == (n + 1) % 4 else "#1a2940", 0.95)
        t.put((np.abs(x) < 25) & (np.abs(t.Y - 104) < 1), "#dcc878", 0.7)
    for n in range(8):
        x = np.abs(t.rel(46 + n * 128)) < 6
        t.put(x, rampa(0.4 + (t.fbm(4, 60, 3, 75) - 0.5) * 0.7, ["#0a0c10", "#2a2820", "#5c5640"]))
        t.put(x & ~t.sh(x, -1, 0), "#b0b8a4", 0.5)
    t.C *= 0.8
    salva("pantanal-casa", t.quadro(9))

    t = Tela(LARGO, 120, volta=True, seed=11)
    m = np.zeros((t.h, t.w), bool)
    for x0 in (90, 330, 640, 900, 1170):
        for _ in range(26):
            x, h, k = x0 + t.r.gauss(0, 26), t.r.uniform(36, 98), t.r.uniform(-16, 16)
            m |= t.linha([(x, 124), (x + k * 0.3, 120 - h * 0.6), (x + k, 120 - h)], t.r.choice([1, 2]))
            if t.r.random() < 0.3:
                m |= t.poligono(membro([(x + k * 0.8, 120 - h * 0.86), (x + k, 120 - h)], [5, 5]))
    t.put(m, "#04060a")
    t.put(m & ~t.sh(m, 0, 1), "#2c4260", 0.8)
    salva("pantanal-frente", t.quadro(4))
    bruma("pantanal", ["#1a2940", "#48647c", "#b0b8a4"], 0.5)


# ================================================================ Bichos
def capivara(i):
    """O bicho manso. Quem ataca é a segunda sombra. 0 a 3 pastando e andando, 4 assustada, 5 ferida."""
    t = Tela(104, 72, seed=700 + i)
    f = [0, 1, 0, -1][i] if i < 4 else 0
    x, pe = 50, 70
    baixa = 9 if i in (0, 2) else -3 if i == 4 else 4
    for k, (px, tom) in enumerate(((-20, 0.0), (15, 0.0), (-13, 0.2), (21, 0.2))):
        d = f * (4 if k % 2 else -4)
        t.figura([(membro([(x + px, pe - 20), (x + px + d * 0.4, pe - 9), (x + px + d, pe - 1)], [9, 6, 5]), PELO, tom, 0.5)], 701 + k, contra="#e8dca8", forca=0.4)
    t.figura([([(x - 30, pe - 15), (x - 32, pe - 32), (x - 22, pe - 45), (x + 6, pe - 47), (x + 24, pe - 41), (x + 29, pe - 25), (x + 22, pe - 13), (x - 10, pe - 11)], PELO, 0.16, 0.9)], 705, contra="#fff4d0", forca=0.7)
    hx, hy = x + 33, pe - 40 + baixa
    t.figura([([(hx - 14, hy - 5), (hx - 5, hy - 13), (hx + 7, hy - 10), (hx + 15, hy - 5), (hx + 16, hy + 6), (hx + 4, hy + 10), (hx - 11, hy + 9)], PELO, 0.24, 0.7), ([(hx - 8, hy - 10), (hx - 7, hy - 17), (hx - 2, hy - 12)], PELO, 0.1, 0.4)], 706, contra="#fff4d0", forca=0.7)
    pelo = (t.fbm(3, 9, 3, 7) > 0.6) & (t.A > 0)
    t.put(pelo, "#140c0a", 0.45)
    # Do lombo rachado sai o fio que a prende à sombra.
    tentaculos(t, x - 6, pe - 46, [(-1.9, 12 + i % 2 * 3, 0.8), (-1.3, 15, -0.7), (-1.6, 9, 0.3)], i, grosso=2)
    ponto(t, hx + 3, hy - 5, 2, "#050308")
    ponto(t, hx + 3.4, hy - 5.4, 0.9, "#fff4d0" if i != 5 else "#8c7c70")
    t.put(t.linha([(hx + 8, hy + 4), (hx + 15, hy + 3)]), "#050308")
    return t.quadro(6)


def sombra_do_bicho(i):
    """A segunda sombra: 0 e 1 estendida no chão, 2 erguendo-se, 3 e 4 de pé, com a boca aberta."""
    t = Tela(112, 104, seed=720 + i)
    x, pe = 56, 102
    X, Y = t.X, t.Y
    if i < 2:
        m = np.abs(Y - pe + 2) < 3 * np.sqrt(np.clip(1 - ((X - x) / (40 + i * 5)) ** 2, 0, 1)) + (t.fbm(6, 6, 2, i) - 0.5) * 2
        t.put(m & (np.abs(X - x) < 46), "#050308", 0.95)
        t.put(m & ~t.sh(m, 0, 1), "#ff7a3c", 0.6)
        for s in (-5, 5):
            t.put(np.hypot((X - x - s) / 2.4, Y - pe + 2) < 1, "#ffd98a")
        return t.quadro(4)
    h = {2: 44, 3: 86, 4: 92}[i]
    r = random.Random(4)
    corpo = membro([(x - 4, pe), (x - 10, pe - h * 0.35), (x + 2, pe - h * 0.7), (x + 10, pe - h)], [44, 24, 26, 14])
    partes = [(corpo, ONCA, 0.05, 0.7)]
    abre = 0 if i == 2 else 12 if i == 3 else 18
    hx, hy = x + 12, pe - h + 6
    partes += [([(hx - 12, hy - 4), (hx - 4, hy - 13), (hx + 24, hy - 8 - abre * 0.4), (hx + 26, hy - 2 - abre * 0.3), (hx, hy + 2)], ONCA, 0.2, 0.5),
               ([(hx - 12, hy), (hx + 1, hy + 2), (hx + 21, hy + 3 + abre), (hx + 16, hy + 8 + abre), (hx - 10, hy + 9)], ONCA, 0.1, 0.5)]
    for lado, L in ((-1, 24), (1, 30)):
        if i > 2:
            partes.append((membro([(x, pe - h * 0.6), (x + lado * L * 0.7, pe - h * 0.72), (x + lado * L, pe - h * 0.42)], [10, 7, 4]), ONCA, 0.15, 0.5))
    t.figura(partes, 721, contra="#ff7a3c", forca=0.75)
    for k in range(5):
        dx = hx + 2 + k * 5
        t.put(t.poligono([(dx - 1.5, hy - 1 - abre * 0.1), (dx + 1.5, hy - 1 - abre * 0.1), (dx, hy + 5)]), "#d8c8ac")
    ponto(t, hx + 4, hy - 7, 2.4, "#ffd98a")
    t.brilho(hx + 4, hy - 7, 10, "#7a2a0a", 1)
    # Ela se desfaz embaixo, onde ainda é chão.
    t.A[(Y > pe - 14) & (t.fbm(5, 5, 3, 3) > 0.35 + (pe - Y) / 40)] = 0
    return t.quadro(4)


def jacare(i):
    """0 e 1 só os olhos na superfície, 2 aviso, 3 bote, 4 mordida, 5 caído, 6 ferido. A água fica em y=40."""
    t = Tela(168, 88, seed=740 + i)
    x, y = 80, 46
    if i in (0, 1, 2):
        sobe = {0: 0, 1: 1, 2: 7}[i]
        y = 50 - sobe
        boca = 0
        incl = 0
    else:
        boca = {3: 17, 4: 2, 5: 3, 6: 8}[i]
        incl = {3: -0.34, 4: -0.05, 5: 0.0, 6: 0.12}[i]
        y = 50
    c, s = math.cos(incl), math.sin(incl)
    P = lambda *pts: [(x + a * c - b * s, y + a * s + b * c) for a, b in pts]
    t.figura([(membro(P((-20, 2), (-48, 5), (-74, -3 if i % 2 else 8)), [18, 11, 3]), ESCAMA, 0.02, 0.8)], 741, contra="#e8dca8", forca=0.5)
    for dx in (-24, 14):
        if i > 2:
            t.figura([(membro(P((dx, 6), (dx - 8 if i == 3 else dx + 5, 17), (dx - 13 if i == 3 else dx + 12, 20)), [10, 7, 5]), ESCAMA, 0.0, 0.5)], 742 + dx, forca=0.4)
    t.figura([
        (P((-34, -3), (-16, -11), (10, -11), (26, -8), (26, 9), (6, 13), (-26, 11)), ESCAMA, 0.12, 0.9),
        (P((20, 3), (30, 4 + boca * 0.3), (72, 5 + boca), (74, 9 + boca), (34, 13 + boca * 0.4), (20, 10)), ESCAMA, 0.1, 0.6),
        (P((18, -9), (30, -13), (40, -7), (72, -3 - boca * 0.5), (76, 2 - boca * 0.5), (40, 3), (20, 4)), ESCAMA, 0.24, 0.7),
    ], 743, contra="#fff4d0", forca=0.7)
    if boca > 5:
        t.put(t.poligono(P((26, 3), (70, 2 - boca * 0.4), (70, 5 + boca), (28, 6 + boca * 0.2))), "#5c0f1a")
        # Dentro da boca, outra coisa olha.
        px, py = P((36, 5))[0]
        ponto(t, px, py, 3.2, "#050308")
        ponto(t, px + 0.5, py, 1.7, "#ff7a3c")
    for k in range(9):
        a = 32 + k * 4.6
        t.put(t.poligono(P((a - 1.6, 2 - boca * 0.045 * k), (a + 1.6, 2 - boca * 0.045 * k), (a, 7 - boca * 0.045 * k))), "#d8c8ac")
        if boca > 5:
            t.put(t.poligono(P((a - 1.6, 5 + boca * 0.12 * k), (a + 1.6, 5 + boca * 0.12 * k), (a, boca * 0.11 * k))), "#b8a68e")
    for k in range(9):
        a = -56 + k * 9
        t.put(t.poligono(P((a - 4, -9 + max(0, -30 - a) * 0.4), (a, -15 + max(0, -30 - a) * 0.4), (a + 4, -9 + max(0, -30 - a) * 0.4))), "#1c3338")
    px, py = P((29, -11))[0]
    ponto(t, px, py, 3.2, "#050308")
    ponto(t, px, py, 1.9, "#ff7a3c" if i == 2 or i == 3 else "#ffd98a" if i < 5 else "#8c7c70")
    if i < 4:
        t.brilho(px, py, 9, "#6a3a10", 0.9)
    if i < 3:
        t.A[t.Y > 52] *= 0.0
    return t.quadro(6)


# ================================================================ A Guia de Duas Sombras
# Quadro: (passo, mão da frente, mão de trás, inclinação, ângulo da zagaia ou None)
GUIA = [
    (0, (20, -46), (-12, -44), 0, -1.5), (1, (20, -45), (-9, -43), 1, -1.5), (2, (20, -46), (-12, -44), 0, -1.5), (3, (20, -45), (-15, -43), 1, -1.5),
    (None, (-14, -68), (14, -62), -6, -0.12), ("golpe", (52, -44), (14, -48), 13, 0.05),
    (None, (-24, -96), (22, -78), -9, -0.32), ("golpe", (44, -70), (-16, -50), 12, None),
    (None, (15, -86), (-14, -46), -3, -1.5), ("tonta", (24, -6), (-10, -18), 8, None),
]


def zagaia(t, x, y, a, seed, atras=62, frente=78):
    ux, uy = math.cos(a), math.sin(a)
    P = lambda u, v=0: (x + ux * u - uy * v, y + uy * u + ux * v)
    t.figura([(membro([P(-atras), P(frente)], [4, 4]), MADEIRA, 0.4, 0.6), ([P(frente - 4, -5), P(frente + 8, -4), P(frente + 24, 0), P(frente + 8, 4), P(frente - 4, 5)], ACO, 0.45, 0.4), ([P(frente - 10, -4), P(frente - 3, -5), P(frente - 3, 5), P(frente - 10, 4)], VERMELHO, 0.3, 0.4)], seed, contra="#fff4d0", forca=0.7)


def guia(i):
    passo, mao, mao_tras, lean, ang = GUIA[i]
    t = Tela(272, 176, seed=760 + i)
    ox, pe = 124, 174
    P = lambda *pts: [(ox + x, pe + y) for x, y in pts]
    if passo == "tonta":
        quadril, ombro = (-3, -24), (12, -56)
        pernas, pes = [[(-3, -24), (16, -20), (12, -3)], [(-3, -24), (-14, -5), (-34, -3)]], [(13, 0), (-32, 0)]
    else:
        abre = {0: 11, 1: 3, 2: -11, 3: -3, None: 13, "golpe": 21}[passo]
        quadril, ombro = (0, -52), (lean, -92)
        pernas = [[(-2, -52), (abre * 0.7 + 4, -27), (abre, -4)], [(2, -52), (-abre * 0.7 + 4, -28), (-abre, -4)]]
        pes = [(abre + 1, 0), (-abre + 1, 0)]
    (qx, qy), (sx, sy) = quadril, ombro
    hx, hy = sx + 5 + lean * 0.3, sy - 15

    def braco(m, tom, seed):
        cot = ((sx + m[0]) / 2 - 4, (sy + m[1]) / 2 + 8)
        t.figura([(membro(P((sx, sy + 5), cot), [10, 8]), CAQUI, tom, 0.5), (membro(P(cot, m), [7, 5]), PELE, tom + 0.1, 0.5), (membro(P(m, (m[0] + 4, m[1] - 1)), [7, 6]), PELE, tom + 0.2, 0.3)], seed, contra="#fff4d0", forca=0.6)

    braco(mao_tras, 0.0, 761)
    for k, perna in enumerate(pernas):
        px = pes[k][0]
        t.figura([(membro(P(*perna), [14, 11, 8]), CAQUI, 0.02 + k * 0.14, 0.7), (membro(P((px - 1, -22), (px, -3)), [11, 10]), COURO, 0.1 + k * 0.12, 0.4), (P((px - 6, -6), (px + 5, -7), (px + 13, -1), (px - 6, -1)), COURO, 0.1 + k * 0.1, 0.3)], 763 + k, contra="#fff4d0", forca=0.5)
    # Colete de guia, com o bolso do mapa e o tecido arranhado.
    t.figura([
        (P((qx - 11, qy + 6), (sx - 13, sy + 7), (sx - 7, sy - 2), (sx + 8, sy - 2), (sx + 12, sy + 8), (qx + 12, qy + 7)), CAQUI, 0.16, 0.8),
        (P((sx + 1, sy - 1), (sx + 8, sy - 1), (sx + 9, sy + 12), (sx + 3, sy + 18)), PELE, 0.15, 0.4),
        (P((qx - 11, qy - 2), (qx + 12, qy - 1), (qx + 12, qy + 4), (qx - 11, qy + 3)), COURO, 0.2, 0.4),
    ], 767, contra="#fff4d0", forca=0.7)
    for k in range(3):
        a, b = P((sx - 10 + k * 4, sy + 12), (sx - 6 + k * 4, sy + 28))
        t.put(t.linha([a, b], 2), "#97241f")
        t.put(t.linha([a, b]), "#ff7a3c", 0.8)
    # Pintas de onça que sobem pelo pescoço, e a trança.
    t.figura([(membro(P((sx + 2, sy), (hx, hy + 6)), [8, 8]), PELE, 0.05, 0.4), (P((hx - 7, hy + 5), (hx - 8, hy - 5), (hx - 1, hy - 11), (hx + 7, hy - 7), (hx + 9, hy + 1), (hx + 5, hy + 8), (hx - 2, hy + 9)), PELE, 0.2, 0.5)], 768, contra="#fff4d0", forca=0.6)
    t.figura([(P((hx - 9, hy + 6), (hx - 10, hy - 8), (hx, hy - 13), (hx + 7, hy - 8), (hx - 1, hy - 5), (hx - 4, hy + 8)), ["#050308", "#17121a", "#3b3036"], 0.2, 0.4), (membro(P((hx - 7, hy + 4), (hx - 14 - lean * 0.5, hy + 20), (hx - 12 - lean, hy + 38)), [7, 5, 2]), ["#050308", "#17121a", "#3b3036"], 0.25, 0.7)], 769, forca=0.5)
    for a, b in ((hx - 2, hy + 6), (hx + 2, hy + 12), (sx + 5, sy + 5), (hx + 6, hy + 4)):
        ponto(t, ox + a, pe + b, 1.5, "#36211a")
    # Chapéu de aba larga: a sombra dele cobre a cara, menos os olhos.
    t.figura([(P((hx - 20, hy - 6), (hx - 9, hy - 11), (hx + 9, hy - 12), (hx + 22, hy - 5), (hx + 12, hy - 5), (hx - 10, hy - 4)), PALHA, 0.1, 0.6), (P((hx - 9, hy - 9), (hx - 7, hy - 21), (hx + 1, hy - 19), (hx + 7, hy - 21), (hx + 9, hy - 10)), PALHA, 0.2, 0.6), (P((hx - 9, hy - 12), (hx + 9, hy - 13), (hx + 9, hy - 9), (hx - 9, hy - 8)), COURO, 0.1, 0.3)], 770, contra="#fff4d0", forca=0.7)
    cara = t.poligono(P((hx - 1, hy - 5), (hx + 9, hy - 5), (hx + 9, hy + 1), (hx, hy + 1)))
    t.put(cara, "#0b0608", 0.85)
    ponto(t, ox + hx + 6, pe + hy - 1, 1.9, "#ffd98a" if passo != "tonta" else "#8c7c70")
    if passo != "tonta":
        t.brilho(ox + hx + 6, pe + hy - 1, 8, "#7a4a10", 0.8)
    if ang is not None:
        zagaia(t, ox + mao[0] + 2, pe + mao[1], ang, 771, *((50, 48) if abs(ang) > 1 else (62, 40)))
    braco(mao, 0.2, 772)
    if i == 8:
        # O apito de chamar onça.
        t.figura([(membro(P((hx + 8, hy + 3), (hx + 18, hy + 1)), [5, 7]), OSSO, 0.4, 0.3)], 775)
    return t.quadro(6)


# Onça: (corpo y, inclinação, pernas (frente, frente, trás, trás), boca, cauda)
FELINO = [
    (-40, 0.0, (12, -4, 8, -10), 2, -8), (-41, 0.02, (4, 8, -2, 2), 2, 0), (-40, 0.0, (-6, 14, -10, 10), 2, 8), (-41, -0.02, (6, 2, 0, -2), 2, 0),
    (-28, 0.16, (18, 10, -4, -12), 9, -22), (-46, -0.24, (46, 38, -40, -48), 16, 10), (-34, 0.1, (24, 14, -8, -16), 4, 4), (-24, 0.0, (20, 8, -14, -24), 3, 18),
]


def onca(i):
    """A segunda sombra da Guia: 0 a 3 ronda, 4 armando o bote, 5 no ar, 6 caindo, 7 ferida."""
    alto, incl, pernas, boca, cauda = FELINO[i]
    t = Tela(224, 128, seed=780 + i)
    ox, pe = 104, 124
    if i == 5:
        pe = 112
    c, s = math.cos(incl), math.sin(incl)
    P = lambda *pts: [(ox + a * c - b * s, pe + alto + a * s + b * c) for a, b in pts]
    t.figura([(membro([*P((-46, -4)), (ox - 68, pe + alto - 4 + cauda * 0.6), (ox - 86, pe + alto + cauda)], [9, 7, 5]), ONCA, 0.1, 0.6)], 781, contra="#ff7a3c", forca=0.6)
    for k, dx in enumerate(pernas):
        base = (30, 5) if k < 2 else (-36, 5)
        q = P(base)[0]
        y1 = pe - 1 if i != 5 else pe + alto + (20 if k < 2 else 34)
        x1 = q[0] + dx * (0.9 if i != 5 else 0.9)
        meio = ((q[0] + x1) / 2 + (-5 if k > 1 else 3), (q[1] + y1) / 2)
        t.figura([(membro([q, meio, (x1, y1 - 3), (x1 + 8, y1 - 2)], [18, 11, 9, 8]), ONCA, 0.02 + 0.16 * (k % 2), 0.6)], 782 + k, contra="#ff7a3c", forca=0.5)
        for g in range(3):
            t.put(t.linha([(x1 + 8 + g * 1.4, y1 - 4 + g), (x1 + 14 + g, y1 - 1 + g * 0.4)]), "#d8c8ac")
    t.figura([(P((-50, -2), (-44, -15), (-14, -13), (18, -18), (38, -14), (42, 2), (28, 14), (-10, 9), (-40, 13)), ONCA, 0.14, 0.7)], 787, contra="#ff7a3c", forca=0.75)
    # As pintas são furos por onde se vê a brasa de dentro.
    r = random.Random(9)
    for _ in range(17):
        a, b = r.uniform(-42, 32), r.uniform(-11, 7)
        x, y = P((a, b))[0]
        d = np.hypot((t.X - x) / 1.25, t.Y - y)
        t.put((np.abs(d - 3) < 0.9) & (np.arctan2(t.Y - y, t.X - x) > -2.2 + (a % 1)), "#c0501a", 0.95)
    hx, hy = P((52, -14 if i != 4 else -4))[0]
    t.figura([
        ([(hx - 14, hy + 2), (hx + 2, hy + 4 + boca * 0.3), (hx + 20, hy + 4 + boca), (hx + 15, hy + 10 + boca), (hx - 8, hy + 14)], ONCA, 0.08, 0.5),
        ([(hx - 17, hy + 6), (hx - 16, hy - 8), (hx - 11, hy - 17), (hx - 5, hy - 11), (hx + 4, hy - 11), (hx + 13, hy - 5), (hx + 23, hy - 1 - boca * 0.2), (hx + 21, hy + 5 - boca * 0.2), (hx, hy + 6)], ONCA, 0.24, 0.5),
    ], 788, contra="#ff7a3c", forca=0.8)
    if boca > 5:
        t.put(t.poligono([(hx + 1, hy + 5), (hx + 20, hy + 4), (hx + 18, hy + 5 + boca), (hx + 2, hy + 6 + boca * 0.4)]), "#7a1a10")
    for dx in (9, 17):
        t.put(t.poligono([(hx + dx - 1.7, hy + 3), (hx + dx + 1.7, hy + 3), (hx + dx, hy + 9)]), "#fff2d2")
        t.put(t.poligono([(hx + dx - 2.4, hy + 6 + boca * 0.8), (hx + dx + 0.6, hy + 6 + boca * 0.8), (hx + dx - 1, hy + 1 + boca * 0.8)]), "#d8c8ac")
    ponto(t, hx + 5, hy - 5, 2.6, "#ffd98a" if i != 7 else "#8c7c70")
    if i != 7:
        t.brilho(hx + 5, hy - 5, 13, "#8a3a0a", 1)
    return t.quadro(5)


# ================================================================ Enfeites
def vitoria_regia():
    t = Tela(104, 40, seed=801)
    X, Y = t.X - 52, t.Y
    borda = t.poligono([(2, 8), (8, 4), (96, 4), (102, 8), (98, 17), (84, 21), (20, 21), (6, 17)])
    t.contorno(borda)
    t.put(borda, rampa(0.55 - Y / 30 + (t.fbm(9, 4, 3, 2) - 0.5) * 0.6, ["#0c1810", "#1f3a26", "#4c6e3c", "#a0b068"]))
    t.put(borda & (Y < 6), "#e8dca8", 0.7)
    t.put(borda & (Y > 12) & (t.X.astype(int) % 9 < 2), "#8a3a5c", 0.8)
    for k in range(7):
        x = 14 + k * 13
        t.put(t.linha([(x, 21), (x + math.sin(k) * 4, 30), (x + math.cos(k * 2) * 6, 39)]), "#1f3a26")
    # A flor, que abriu e não fechou mais.
    for k in range(5):
        a = -2.6 + k * 0.52
        t.put(t.linha([(84, 5), (84 + math.cos(a) * 9, 6 + math.sin(a) * 7)], 2), "#d06a8c")
    salva("vitoria-regia", t.quadro(6))


def grade():
    """Grade do Avesso: as barras são de sombra, e só passa quem não está de todo ali."""
    t = Tela(32, 96, seed=811)
    for k, x in enumerate((5, 16, 27)):
        X = t.X - x - np.sin(t.Y / 13 + k * 2) * 1.6
        t.put(np.abs(X) < 3.4, "#050308")
        t.put(np.abs(X) < 2.2, rampa(0.3 + (t.fbm(5, 14, 3, k) - 0.4) * 1.4, ["#0d0b18", "#33294c", "#8a78a8", "#f0e6ff"]))
    for y in (14, 48, 82):
        t.put(np.abs(t.Y - y - np.sin(t.X / 5) * 1.4) < 2.4, "#050308")
        t.put(np.abs(t.Y - y - np.sin(t.X / 5) * 1.4) < 1.2, "#a98cff")
    t.brilho(16, 48, 30, "#2e1a5a", 0.8)
    salva("grade-do-avesso", t.quadro(6))


def comporta():
    """Comporta de madeira com duas rodas: uma mão só não abre."""
    t = Tela(32, 96, seed=821)
    t.figura([([(x, 1), (x + 9, 1), (x + 9, 95), (x, 95)], MADEIRA, 0.05 + 0.12 * k, 0.9) for k, x in enumerate((1, 11, 21))], 822, contra="#b0b8a4", forca=0.6)
    for y in (10, 78):
        t.figura([([(0, y), (32, y), (32, y + 7), (0, y + 7)], ACO, 0.2, 0.7)], 823 + y)
    for y in (32, 60):
        d = np.hypot(t.X - 16, t.Y - y)
        a = np.arctan2(t.Y - y, t.X - 16)
        t.put(d < 12, "#050308", 0.8)
        t.put((np.abs(d - 10) < 1.8) | ((d < 10) & (np.abs(np.sin(a * 2 + y)) < 0.28)), rampa(0.4 + (t.fbm(4, 4, 3, y) - 0.5), ACO))
        ponto(t, 16, y, 2.4, "#a98cff" if y == 60 else "#ffc27a")
    salva("comporta", t.quadro(6))


def props():
    # Tuiuiú empalhado de sombra: o enfeite que olha.
    t = Tela(96, 128, seed=831)
    x, pe = 44, 126
    t.figura([(membro([(x - 5, pe), (x - 3, pe - 30), (x - 6, pe - 58)], [4, 3, 4]), ["#0a0c10", "#2a2820", "#5c5640"], 0.2, 0.4), (membro([(x + 9, pe), (x + 5, pe - 28), (x + 2, pe - 58)], [4, 3, 4]), ["#0a0c10", "#2a2820", "#5c5640"], 0.4, 0.4)], 832)
    BRANCO = ["#1a2940", "#48647c", "#b0b8a4", "#fff4d0"]
    t.figura([([(x - 38, pe - 48), (x - 26, pe - 68), (x - 4, pe - 80), (x + 12, pe - 76), (x + 14, pe - 62), (x - 2, pe - 52)], BRANCO, 0.25, 0.8)], 833, contra="#fff4d0", forca=0.6)
    t.figura([(membro([(x + 8, pe - 72), (x + 16, pe - 88), (x + 10, pe - 106)], [15, 13, 9]), ["#050308", "#17121a", "#3b3036"], 0.2, 0.5), ([(x + 10, pe - 84), (x + 22, pe - 84), (x + 21, pe - 76), (x + 9, pe - 74)], VERMELHO, 0.4, 0.5), ([(x + 5, pe - 104), (x + 9, pe - 114), (x + 17, pe - 113), (x + 46, pe - 97), (x + 17, pe - 101)], ["#050308", "#17121a", "#3b3036"], 0.3, 0.4)], 834, forca=0.6)
    ponto(t, x + 13, pe - 108, 1.6, "#ffd98a")
    salva("tuiuiu", t.quadro(6))
    # Ipê anão, para as salas.
    t = Tela(150, 160, seed=841)
    from enfeites import galhos

    pontas_ = galhos(t, 72, 159, 150, 12, 11, ["#0a0c10", "#242420", "#54503c", "#8a8260"], "#e8dca8")
    flor = np.zeros((t.h, t.w))
    for px, py in pontas_:
        flor = np.maximum(flor, 1 - np.hypot((t.X - px) / 16, (t.Y - py) / 11))
    m = (flor > 0.03) & ((flor + (t.fbm(6, 6, 3, 61) - 0.5) * 1.5) > 0.42)
    t.put(m, rampa(0.2 + (t.fbm(4, 4, 3, 71) - 0.35) * 1.3, ["#3c2038", "#8a3a5c", "#d06a8c", "#ffb8b0"]))
    t.put(m & ~t.sh(m, 0, 1), "#fff4d0", 0.4)
    salva("ipe", t.quadro(6))
    # Placa da pousada, com a onça riscada por cima.
    t = Tela(96, 84, seed=851)
    t.figura([(membro([(18, 83), (17, 20)], [6, 6]), MADEIRA, 0.1, 0.7), (membro([(78, 83), (80, 18)], [6, 6]), MADEIRA, 0.2, 0.7), ([(4, 14), (92, 9), (93, 47), (5, 51)], MADEIRA, 0.3, 0.8)], 852, contra="#fff4d0", forca=0.6)
    corpo = t.poligono([(26, 36), (30, 24), (58, 22), (66, 18), (76, 22), (74, 30), (62, 32), (60, 42), (56, 42), (54, 34), (36, 35), (34, 43), (30, 43)])
    t.put(corpo, "#0b0608")
    for k in range(3):
        t.put(t.linha([(24 + k * 13, 14), (34 + k * 13, 48)], 2), "#97241f")
    salva("placa-da-onca", t.quadro(6))
    # Zagaia no ar.
    t = Tela(160, 24, seed=861)
    zagaia(t, 72, 12, 0, 862, 66, 56)
    salva("zagaia", t.quadro(6))


TUDO = {
    "capivara": lambda: [capivara(i) for i in range(6)],
    "sombra-do-bicho": lambda: [sombra_do_bicho(i) for i in range(5)],
    "jacare": lambda: [jacare(i) for i in range(7)],
    "guia": lambda: [guia(i) for i in range(len(GUIA))],
    "onca": lambda: [onca(i) for i in range(len(FELINO))],
}

if __name__ == "__main__":
    pedidos = sys.argv[1:]
    for nome, quadros in TUDO.items():
        if not pedidos or nome in pedidos:
            salva(nome, *quadros())
    if not pedidos or "props" in pedidos:
        for pinta in (vitoria_regia, grade, comporta, props):
            pinta()
    if not pedidos or "cenario" in pedidos:
        cenario()
