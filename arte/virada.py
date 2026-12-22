"""A Virada, a cena de abertura: sala, fachada, mapa, horizonte, cozinha e praia. Quadros de 640 por 280."""

import json
import math
import random
import sys

import numpy as np

from base import AQUI, Tela, cor, mais_tons, membro, rampa, salva
from gente import COURO, FOGO, MANTO, OSSO, VERMELHO

mais_tons("#0a1226", "#101c38", "#18294a", "#27406a", "#3f6090", "#7f9cc0", "#c4d4e4", "#12222a", "#1d3438", "#2f4c4c", "#4a6a64")

L, H = 640, 280
MADEIRA = ["#120b0e", "#2e1c1a", "#5a3a2c", "#96694a"]
LOUCA = ["#4a4c5c", "#8f929f", "#d8d4cc", "#ffffff"]
AZULEJO = ["#12181e", "#22343a", "#3c5654", "#6c8478"]
SOL = (452, 104, 50)


def ret(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


# ---------------------------------------------------------------- A cidade à noite
def predios_da_cidade():
    r = random.Random(8)
    lista = []
    for fundo, chao, n in ((0, 206, 13), (1, 246, 9)):
        x = -20
        while x < L:
            w = r.randint(44, 66) if not fundo else r.randint(62, 92)
            andares = r.randint(4, 7)
            lista.append((x, w, chao - andares * (13 if not fundo else 18) - 8, fundo))
            x += w + r.randint(-2, 16)
    return lista


def cidade():
    t = Tela(L, H, seed=2)
    X, Y = t.X, t.Y
    nuvem = t.fbm(200, 40, 5, 3)
    t.C[:] = rampa(0.1 + Y / 330 + (nuvem - 0.5) * 0.5, ["#04050c", "#0a1226", "#101c38", "#18294a", "#27406a"])
    t.A[:] = 1
    estrela = (np.random.default_rng(3).random((H, L)) > 0.9975) & (nuvem < 0.5) & (Y < 120)
    t.C[estrela] = [160, 175, 205]
    luzes = [Tela(L, H, seed=k) for k in range(4)]
    for k, (x, w, topo, fundo) in enumerate(predios_da_cidade()):
        m = (X >= x) & (X < x + w) & (Y >= topo)
        u = (X - x) / w
        t.put(m, rampa(0.1 + u * 0.5 + (t.fbm(20, 30, 3, k) - 0.5) * 0.4, ["#070a16", "#101c38", "#1d2c4a"] if not fundo else ["#04050c", "#0a1226", "#14203a"]))
        # Quem está na frente tapa as luzes de trás.
        for b in luzes:
            b.C[m], b.A[m] = 0, 0
        t.put(m & ~t.sh(m, 0, 1), "#3f6090", 0.7)
        t.put(m & ~t.sh(m, 1, 0), "#27406a", 0.5)
        if k % 3 == 0:
            t.put((np.abs(X - x - w * 0.6) < 6) & (Y > topo - 10) & (Y <= topo), "#0a1226")
        g, a = (9, 13) if not fundo else (12, 18)
        col, lin = ((X - x) // g).astype(int), ((Y - topo) // a).astype(int)
        janela = m & ((X - x) % g >= 3) & ((Y - topo) % a >= 5) & ((Y - topo) % a < (10 if not fundo else 13)) & (X < x + w - 3)
        t.put(janela, "#04050c", 0.8)
        sorte = ((col * 73856093) ^ (lin * 19349663) ^ (k * 83492791)) % 997 / 997
        # Quatro bairros, da esquerda para a direita, para apagar um de cada vez.
        bairro = luzes[min(3, max(0, int((x + w / 2) / (L / 4))))]
        acesa = janela & (sorte < 0.36)
        bairro.put(acesa, "#e59a4c")
        bairro.put(janela & (sorte < 0.13), "#ffd98a")
        bairro.put(janela & (sorte > 0.31) & (sorte < 0.36), "#c4d4e4")
        halo = np.zeros((H, L))
        halo[acesa] = 1
        for dx, dy in ((2, 0), (-2, 0), (0, 2), (0, -2)):
            bairro.put(bairro.sh(acesa, dx, dy) & ~acesa & m, "#96694a", 0.4)
    rua = Y > 246
    t.put(rua, rampa(0.2 + t.fbm(30, 6, 3, 9) * 0.5, ["#04050c", "#0a1226", "#101c38"]))
    for k, x in enumerate(range(28, L, 84)):
        t.put((np.abs(X - x) < 1) & (Y > 206) & (Y < 262), "#04050c")
        lampada = np.hypot(X - x - 5, (Y - 206) * 1.4)
        b = luzes[min(3, int(x / (L / 4)))]
        b.put(lampada < 3, "#fff0c0")
        b.put(np.clip(1 - np.hypot(X - x - 5, (Y - 258) * 3.4) / 40, 0, 1) * 0.7 * (Y > 247), "#e59a4c")
    salva("virada-cidade", t.quadro(9))
    salva("virada-luzes", *[b.quadro(5, 3) for b in luzes])


# ---------------------------------------------------------------- A sala
JANELA = (232, 44, 392, 128)
VARANDA = (500, 40, 616, 238)
PISO = 238


def sala():
    t = Tela(L, H, seed=5)
    X, Y = t.X, t.Y
    lampada = np.hypot(X - 312, (Y - 40) * 1.2)
    luz = np.exp(-lampada / 190)
    parede = Y < PISO
    t.put(parede, rampa(0.02 + luz * 0.78 + (t.fbm(60, 60, 4, 6) - 0.5) * 0.3, ["#0e0a10", "#241a1e", "#453230", "#74543f", "#a87c56"]))
    # Azulejos atrás da pia.
    az = (X > 196) & (X < 480) & (Y > 98) & (Y < 172)
    t.put(az, rampa(0.05 + luz * 0.95 + (t.fbm(9, 9, 2, 7) - 0.5) * 0.25, AZULEJO))
    t.put(az & ((X.astype(int) % 14 == 0) | ((Y.astype(int) - 98) % 14 == 0)), "#0e0a10", 0.55)
    t.put(~parede, rampa(0.05 + luz * 0.8 - (Y - PISO) / 160 + (t.fbm(24, 5, 3, 8) - 0.5) * 0.3, ["#0a070c", "#1e1416", "#3e2822", "#6b4632"]))
    fuga = np.abs((X - 320) / (1 + np.maximum(Y - PISO, 0) / 60)) % 46 < 1
    t.put(~parede & (fuga | (Y.astype(int) == 251) | (Y.astype(int) == 270)), "#0a070c", 0.7)
    t.put((np.abs(Y - PISO + 3) < 4) & parede, "#1e1416")
    # Abajur de teto e o cone de luz.
    t.put((np.abs(X - 312) < 0.8) & (Y < 26), "#050308")
    t.figura([([(300, 38), (307, 25), (317, 25), (324, 38)], VERMELHO, 0.2, 0.3)], contra=None)
    t.put(np.hypot(X - 312, (Y - 40) * 1.6) < 6, "#fff0c0")
    t.put(np.clip(1 - np.abs(X - 312) / (12 + (Y - 40) * 0.9), 0, 1) * (Y > 40) * 0.16, "#ffd27a")
    # Quadro de família torto, com quatro pessoas e um lugar vago no meio.
    t.figura([([(140, 60), (190, 57), (192, 95), (142, 98)], MADEIRA, 0.4, 0.4)], contra="#ffb068")
    t.put(t.poligono([(144, 64), (187, 61), (188, 91), (146, 94)]), "#85705a")
    for k, (x, h) in enumerate(((151, 20), (158, 23), (175, 22), (182, 15))):
        t.put((np.abs(X - x) < 3) & (Y > 92 - h + 7) & (Y < 92), ["#241a1e", "#4a2a26", "#22343a", "#241a1e"][k])
        t.put(np.hypot(X - x, Y - 92 + h - 3) < 3, "#c99a74")
    # Televisão de tubo num móvel baixo.
    t.figura([(ret(28, 190, 142, PISO + 6), MADEIRA, 0.1, 0.6), (ret(36, 118, 132, 190), ["#0a080c", "#1c171c", "#3a3034", "#6a585a"], 0.2, 0.4)], contra="#ffb068", forca=0.5)
    t.put(t.linha([(84, 118), (66, 92)]) | t.linha([(84, 118), (104, 90)]), "#6d6a76")
    t.put(t.poligono(ret(42, 124, 114, 182)), "#050308")
    for y in (134, 146):
        t.put(np.hypot(X - 123, Y - y) < 3.4, "#8f929f")
    t.put((X > 34) & (X < 136) & (np.abs(Y - 214) < 0.8), "#050308")
    # Bancada com a pia, a louça e o fogão.
    t.figura([(ret(192, 172, 420, PISO + 4), MADEIRA, 0.12, 0.6)], contra="#ffb068", forca=0.4)
    for x in (249, 306, 363):
        t.put((np.abs(X - x) < 1) & (Y > 184) & (Y < PISO + 2), "#050308")
    t.figura([(ret(188, 164, 424, 173), LOUCA, 0.05, 0.4)], contra="#ffe0b0", forca=0.6)
    t.figura([(membro([(330, 166), (330, 146), (318, 142), (314, 150)], [3, 3, 3, 3]), LOUCA, 0.2, 0.3)], contra="#ffe0b0")
    for k in range(6):
        t.figura([([(206 - k % 2, 160 - k * 4), (240 + k % 2, 160 - k * 4), (234, 164 - k * 4), (212, 164 - k * 4)], LOUCA, 0.35, 0.2)], contra=None)
    for x in (350, 362):
        t.figura([(ret(x, 150, x + 9, 164), AZULEJO, 0.5, 0.3)], contra="#ffe0b0", forca=0.5)
    t.figura([(ret(424, 164, 482, PISO + 4), LOUCA, 0.0, 0.3)], contra="#ffe0b0", forca=0.4)
    t.put((X > 432) & (X < 474) & (Y > 188) & (Y < 226), "#050308")
    t.figura([(ret(434, 146, 470, 161), ["#0a080c", "#26222a", "#4a4450", "#8a8290"], 0.2, 0.4), (ret(431, 143, 473, 147), ["#0a080c", "#26222a", "#4a4450", "#8a8290"], 0.5, 0.3), (ret(470, 149, 488, 152), COURO, 0.3, 0.3)], contra="#ffe0b0", forca=0.5)
    for x in range(438, 468, 5):
        t.put((np.abs(X - x) < 1.2) & (Y > 160) & (Y < 164), "#7f9cc0")
    # Mesa pequena e uma cadeira afastada, com um pano no encosto.
    cad = [(ret(150, 176, 154, 262), MADEIRA, 0.3, 0.5), (ret(182, 176, 186, 262), MADEIRA, 0.35, 0.5), (ret(146, 218, 190, 224), MADEIRA, 0.5, 0.5)]
    cad += [(ret(150, 180 + k * 10, 186, 184 + k * 10), MADEIRA, 0.4, 0.5) for k in range(3)]
    t.figura(cad, contra="#ffb068", forca=0.6)
    # Vãos por onde se vê a cidade.
    for x0, y0, x1, y1 in (JANELA, VARANDA):
        t.figura([(ret(x0 - 6, y0 - 6, x1 + 6, y1 + (5 if y1 < PISO else 0)), MADEIRA, 0.3, 0.5)], contra="#ffb068", forca=0.5)
        vao = (X >= x0) & (X < x1) & (Y >= y0) & (Y < y1)
        t.C[vao], t.A[vao] = 0, 0
    x0, y0, x1, y1 = JANELA
    t.put(((np.abs(X - (x0 + x1) / 2) < 2) | (np.abs(Y - 76) < 1.5)) & (X >= x0) & (X < x1) & (Y >= y0) & (Y < y1), "#3e2822")
    # Cortinas da varanda, a grade lá fora e o rádio num banco.
    x0, y0, x1, y1 = VARANDA
    grade = (X >= x0) & (X < x1) & (((Y > 178) & (Y < 182)) | ((X.astype(int) % 11 < 2) & (Y > 182) & (Y < y1)))
    t.put(grade, "#0a080c")
    t.put(grade & ~t.sh(grade, 0, 1), "#3f6090", 0.6)
    for lado, bx in ((1, x0), (-1, x1)):
        dobra = 22 + 4 * np.sin(Y / 24 + lado)
        pano = ((X - bx) * lado >= 0) & ((X - bx) * lado < dobra) & (Y >= y0) & (Y < y1)
        t.put(pano, rampa(0.3 + 0.35 * np.sin((X - bx) * 0.9 + Y / 40) + luz * 0.7, ["#1a0810", "#3f141d", "#6e2a28", "#a85a48"]))
    t.figura([(ret(538, 212, 580, 217), MADEIRA, 0.4, 0.4), (ret(541, 217, 545, 258), MADEIRA, 0.2, 0.4), (ret(573, 217, 577, 258), MADEIRA, 0.3, 0.4)], contra="#ffb068", forca=0.5)
    t.figura([(ret(536, 182, 582, 212), ["#14080c", "#3e1a18", "#7a3a28", "#c27a4c"], 0.2, 0.4), (membro([(576, 182), (594, 150)], [1.6, 1]), LOUCA, 0.4, 0.2), (membro([(544, 182), (548, 176), (570, 176), (574, 182)], [2, 2, 2, 2]), COURO, 0.4, 0.2)], contra="#ffe0b0", forca=0.8)
    fala = np.hypot(X - 548, Y - 198) < 9
    t.put(fala, "#0b0810")
    t.put(fala & (Y.astype(int) % 3 == 0), "#6b4a3c")
    t.put((X > 562) & (X < 579) & (Y > 188) & (Y < 197), "#ffd27a")
    t.put((np.abs(X - 572) < 0.7) & (Y > 188) & (Y < 197), "#97241f")
    for x in (565, 575):
        t.put(np.hypot(X - x, Y - 204) < 2.6, "#d8c8ac")
    # Cantos escuros.
    t.C *= np.clip(0.55 + luz * 1.05, 0, 1.2)[..., None]
    t.florescer(8, 0.5, 215)
    salva("virada-sala", t.quadro(9))


def pessoa():
    """Alguém de costas lavando a louça, com um pano vermelho no ombro. O rosto nunca aparece."""
    quadros = []
    for i in range(3):
        t = Tela(96, 168, seed=9)
        cx, F = 48, 164
        d = (-2, 1, 3)[i]
        camisa = ["#141420", "#2a2c3e", "#4a5064", "#8a8e98"]
        partes = [
            ([(-13, -76), (-1, -76), (-3, -3), (-13, -3)], ["#0c0d16", "#1a1e2c", "#2e3448", "#4e566a"], 0.1, 0.5),
            ([(1, -76), (13, -76), (13, -3), (3, -3)], ["#0c0d16", "#1a1e2c", "#2e3448", "#4e566a"], 0.25, 0.5),
            ([(-15, -5), (-2, -5), (-2, 1), (-16, 1)], COURO, 0.1, 0.3),
            ([(2, -5), (15, -5), (16, 1), (2, 1)], COURO, 0.25, 0.3),
            (membro([(-16, -118), (-25, -98), (-15 + d, -88)], [11, 9, 7]), camisa, 0.15, 0.4),
            (membro([(16, -118), (26, -98), (15 + d, -89)], [11, 9, 7]), camisa, 0.4, 0.4),
            ([(-17, -122), (-8, -127), (8, -127), (17, -122), (16, -96), (15, -72), (-15, -72), (-16, -96)], camisa, 0.22, 0.45),
            ([(-6, -132), (6, -132), (6, -123), (-6, -123)], ["#1a1118", "#4a2f30", "#8a6248", "#c99a74"], 0.2, 0.3),
            ([(math.cos(a) * 11.5, -141 + math.sin(a) * 13) for a in np.linspace(0, 6.28, 20)], ["#07060d", "#15121d", "#2a2028", "#5a4038"], 0.25, 0.7),
            ([(4, -127), (15, -124), (18, -100 + i), (13, -92), (10, -100), (7, -96 - i)], VERMELHO, 0.35, 0.5),
        ]
        t.figura(partes, 71, contra="#ffc98a", forca=0.8, desl=(cx, F))
        quadros.append(t.quadro(6))
    salva("virada-pessoa", *quadros)


# ---------------------------------------------------------------- Janela por janela
def fachada():
    t = Tela(L, 440, seed=11)
    X, Y = t.X, t.Y
    t.A[:] = 1
    t.C[:] = rampa(0.25 + X / L * 0.35 + (t.fbm(50, 90, 5, 12) - 0.5) * 0.7, ["#06070f", "#0e1424", "#1a2338", "#2c3850", "#46546a"])
    mancha = t.fbm(12, 120, 4, 13)
    t.put(mancha > 0.6, "#06070f", 0.4)
    tijolo = (t.fbm(40, 40, 4, 14) > 0.64)
    t.put(tijolo & ((Y.astype(int) % 6 == 0) | ((X + (Y // 6) % 2 * 7).astype(int) % 14 == 0)), "#04050c", 0.6)
    for lin in range(4):
        y = 104 * lin + 24
        t.put((Y > y + 80) & (Y < y + 86), "#2c3850")
        t.put((Y > y + 86) & (Y < y + 90), "#04050c", 0.7)
        for c in range(5):
            x = 34 + c * 122
            t.figura([(ret(x - 6, y - 6, x + 90, y + 70), ["#0a0d18", "#1c2436", "#364258", "#6a788c"], 0.2, 0.4), (ret(x - 10, y + 68, x + 94, y + 76), ["#0a0d18", "#1c2436", "#364258", "#6a788c"], 0.4, 0.4)], contra="#7f9cc0", forca=0.4)
            t.put((X > x - 1) & (X < x + 85) & (Y > y - 1) & (Y < y + 65), "#04050c")
    for x in (147, 391):
        t.figura([(ret(x, 0, x + 4, 440), ["#0a0d18", "#1c2436", "#364258", "#6a788c"], 0.3, 0.5)], contra="#7f9cc0", forca=0.4)
    salva("virada-fachada", t.quadro(9))


def rostos():
    """Três vizinhos, cada um em quatro poses: distraído, virando, e duas bocas."""
    quadros = []
    for quem in range(3):
        for pose in range(4):
            t = Tela(84, 64, seed=quem + 20)
            X, Y = t.X, t.Y
            t.A[:] = 1
            fundo = [["#2e1c14", "#7a4a24", "#d28a42", "#ffd98a"], ["#241a14", "#6a4a2c", "#b98a4c", "#f0d090"], ["#14202a", "#2c4654", "#5a8088", "#b9d0c8"]][quem]
            t.C[:] = rampa(0.9 - np.hypot((X - 58) / 70, (Y - 10) / 60) + (t.fbm(20, 20, 3, quem) - 0.5) * 0.2, fundo)
            t.put((X < 9) | (X > 76), fundo[0], 0.75)
            if quem == 0:
                t.put((X > 12) & (X < 34) & (np.abs(Y - 22) < 1.5), "#2e1c14")
                for x, h in ((15, 8), (20, 6), (25, 9), (30, 5)):
                    t.put((np.abs(X - x) < 2) & (Y < 21) & (Y > 21 - h), "#4a2a26")
            cx, base = (46, 38, 44)[quem], 64
            pele = ["#120a0e", "#2c1a1c", "#5a3a30", "#a87c5c"]
            roupa = [["#0a0810", "#241a2a", "#4a3448"], ["#0c0a0e", "#2a201c", "#54402e"], ["#080c12", "#16262e", "#2e464c"]][quem]
            vira = min(pose, 1)
            hx = cx + (-5 if not vira else 0)
            corpo = [(cx - 22, base), (cx - 19, base - 16), (cx - 8, base - 22), (cx + 8, base - 22), (cx + 19, base - 16), (cx + 22, base)]
            cabeca = [(hx + math.cos(a) * 10.5, base - 34 + math.sin(a) * 13) for a in np.linspace(0, 6.28, 20)]
            cabelo = [(hx + math.cos(a) * 12, base - 38 + math.sin(a) * 11) for a in np.linspace(3.0, 6.4, 14)]
            partes = [(corpo, roupa, 0.2, 0.4), (ret(cx - 4, base - 26, cx + 4, base - 19), pele, 0.2, 0.2), (cabeca, pele, 0.2, 0.25), (cabelo, ["#050308", "#15101a", "#2e222a"], 0.2, 0.4)]
            if quem == 1:
                partes.append(([(hx - 12, base - 42), (hx - 14, base - 16), (hx - 7, base - 22), (hx - 8, base - 38)], ["#050308", "#15101a", "#2e222a"], 0.2, 0.4))
                partes.append(([(hx + 12, base - 42), (hx + 14, base - 16), (hx + 7, base - 22), (hx + 8, base - 38)], ["#050308", "#15101a", "#2e222a"], 0.2, 0.4))
            if not vira:
                partes.append(([(hx - 9, base - 36), (hx - 14, base - 31), (hx - 9, base - 29)], pele, 0.3, 0.2))
            t.figura(partes, 30, contra=fundo[3], forca=0.7)
            if vira:
                for dx in (-4, 4):
                    t.put(np.hypot(X - hx - dx, Y - base + 36) < 2.4, "#050308")
                    t.put(np.hypot(X - hx - dx, Y - base + 36) < 0.9, "#ffffff")
                abre = (0, 0, 2.2, 5)[pose]
                t.put(np.hypot((X - hx) / 3.2, (Y - base + 26) / max(0.8, abre)) < 1, "#050308")
            else:
                t.put(np.hypot(X - hx + 5, Y - base + 36) < 1.3, "#050308")
            # Caixilho por cima.
            t.put((np.abs(X - 42) < 1.2) | (X < 1.5) | (X > 82) | (Y < 1.5) | (Y > 62), "#0a0d18")
            quadros.append(t.quadro(7))
    salva("virada-rostos", *quadros)


# ---------------------------------------------------------------- O rasgo
GRAU, CENTRO = 6.7, (-54.0, -14.4)


def proj(p):
    return (L / 2 + (p[0] - CENTRO[0]) * GRAU, H / 2 - (p[1] - CENTRO[1]) * GRAU)


CAPITAIS = [(-35.7, -9.7), (-34.9, -8.0), (-34.9, -7.1), (-35.2, -5.8), (-38.5, -3.7), (-42.8, -5.1), (-44.3, -2.5), (-48.5, -1.5), (-51.1, 0.0), (-60.0, -3.1), (-60.7, 2.8), (-63.9, -8.8), (-67.8, -10.0), (-56.1, -15.6), (-54.6, -20.4), (-49.3, -16.7), (-47.9, -15.8), (-48.3, -10.2), (-37.1, -10.9), (-38.5, -13.0), (-43.9, -19.9), (-40.3, -20.3), (-43.2, -22.9), (-46.6, -23.5), (-49.3, -25.4), (-48.5, -27.6), (-51.2, -30.0)]


def rasgo():
    mapa = json.loads((AQUI / "mapa.json").read_text())
    t = Tela(L, H, seed=15)
    X, Y = t.X, t.Y
    brasil = np.zeros((H, L), bool)
    for p in mapa["brasil"]:
        brasil |= t.poligono([proj(q) for q in p])
    terra = np.zeros((H, L), bool)
    for p in mapa["vizinhos"]:
        terra |= t.poligono([proj(q) for q in p])
    borda = np.zeros((H, L), bool)
    for d in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        borda |= t.sh(brasil, *d)
    borda &= ~brasil
    relevo = t.fbm(60, 60, 6, 16)
    chao = lambda claro: rampa(claro + (relevo - 0.5) * 1.1, ["#070a10", "#0e1618", "#1d2a28", "#34443a", "#55604a"])
    # O mundo, com um buraco liso no lugar do país.
    t.A[:] = 1
    t.C[:] = rampa(0.3 + (t.fbm(120, 40, 5, 17) - 0.5) * 0.7, ["#03050c", "#070c1a", "#0a1226", "#101c38", "#18294a"])
    t.put(terra, chao(0.4))
    t.put(terra & ~t.sh(terra, 0, 1), "#4a6a64", 0.6)
    r = random.Random(4)

    def luzes(tela, onde, n, centros):
        for _ in range(n):
            x0, y0 = proj(r.choice(centros))
            x, y = r.gauss(x0, 9), r.gauss(y0, 9)
            if 0 <= int(x) < L and 0 <= int(y) < H and onde[int(y), int(x)]:
                tela.put((np.abs(X - int(x)) < 0.6) & (np.abs(Y - int(y)) < 0.6), r.choice(["#ffd98a", "#e59a4c", "#e59a4c"]), r.uniform(0.4, 1))

    luzes(t, terra, 160, [(-58.4, -34.6), (-70.6, -33.4), (-77.0, -12.0), (-74.1, 4.7), (-66.9, 10.4), (-56.2, -34.8), (-57.6, -25.3), (-68.1, -16.5), (-79.9, -2.2)])
    t.put(brasil, rampa(0.3 + (t.fbm(200, 200, 2, 18) - 0.5) * 0.3, ["#020308", "#04060e", "#070c1a"]))
    t.put(brasil & ~t.sh(brasil, 1, 1), "#010104")
    salva("virada-mundo", t.quadro(9))

    p = Tela(L, H, seed=19)
    p.put(brasil, chao(0.52))
    p.put(brasil & ~p.sh(brasil, 0, 1), "#6c8478", 0.7)
    rio = [(-73, -4.2), (-68, -3), (-64, -3.8), (-60, -3.1), (-55, -2.3), (-51.5, -1.5), (-50, 0.3)]
    chico = [(-46, -20), (-44.8, -16), (-43.3, -12), (-41, -9.4), (-38.3, -8.8), (-36.5, -10.4)]
    for linha in (rio, chico):
        p.put(p.linha([proj(q) for q in linha], 2) & brasil, "#27406a", 0.9)
    luzes(p, brasil, 420, CAPITAIS)
    for q in CAPITAIS:
        x, y = proj(q)
        p.put((np.hypot(X - x, Y - y) < 1.8) & brasil, "#fff0c0")
        p.brilho(x, y, 5, "#8a5a24", 0.8)
    salva("virada-pais", p.quadro(8))

    # O outro lado: papel queimado, com veias vermelhas no lugar dos rios.
    a = Tela(L, H, seed=20)
    a.put(brasil, rampa(0.35 + (a.fbm(30, 30, 5, 21) - 0.5) * 1.1, ["#0a0408", "#22060e", "#4a1016", "#7a2620"]))
    veia = np.abs(a.fbm(70, 70, 5, 22) - 0.5) < 0.012
    a.put(veia & brasil, "#d2503a")
    for d in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        a.put(brasil & ~a.sh(brasil, *d), "#e85a45", 0.7)
    salva("virada-avesso", a.quadro(8))

    f = Tela(L, H, seed=23)
    f.put(borda, "#ffffff")
    for d in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        f.put(f.sh(borda, *d) & ~borda, "#ffc766", 0.75)
        f.put(f.sh(borda, d[0] * 2, d[1] * 2) & ~borda, "#d2503a", 0.35)
    salva("virada-fronteira", f.quadro(4, 3))


# ---------------------------------------------------------------- O horizonte dobra
def horizonte():
    t = Tela(L, H, seed=24)
    X, Y = t.X, t.Y
    nuvem = t.fbm(220, 34, 6, 25)
    d = np.hypot(X - SOL[0], Y - SOL[1])
    t.A[:] = 1
    t.C[:] = rampa(0.06 + Y / 420 + np.exp(-d / 90) * 0.45 + (nuvem - 0.5) * 0.55, ["#04050c", "#0a1226", "#101c38", "#18294a", "#27406a", "#3f6090", "#7f9cc0"])
    estrela = (np.random.default_rng(5).random((H, L)) > 0.9975) & (nuvem < 0.5) & (d > 80)
    t.C[estrela] = [160, 175, 205]
    lua = d < SOL[2]
    t.put(lua, rampa(0.75 - (t.fbm(26, 26, 4, 26) - 0.45) * 1.2, ["#4a5a78", "#7f9cc0", "#c4d4e4", "#ffffff"]))
    t.florescer(12, 0.35, 215)
    salva("virada-ceu", t.quadro(9))

    m = Tela(L, 260, volta=True, seed=27)
    crista = 14 + np.sin(m.X[0] / L * 2 * math.pi * 5) * 3 + (m.fbm(60, 60, 4, 28)[0] - 0.5) * 16
    mar = m.Y > crista
    f = (m.Y - crista) / 240
    onda = m.fbm(70, 5, 5, 29)
    m.put(mar, rampa(0.3 + onda * 0.8 - f * 0.45, ["#04060e", "#0a1226", "#13233d", "#1d3a55", "#35607a", "#7f9cc0"]))
    espuma = (np.abs(m.Y - crista - 1) < 1.4) | ((np.abs(m.Y - crista - 6 - 3 * np.sin(m.X / L * 2 * math.pi * 12)) < 1) & (onda > 0.5))
    m.put(espuma & mar, "#c4d4e4", 0.85)
    for _ in range(18):
        x, fio = m.r.randint(0, L), m.r.randint(20, 90)
        m.put((np.abs(m.X - x - np.sin(m.Y / 9) * 2) < 1) & (m.Y > crista + 3) & (m.Y < crista + 3 + fio), "#7f9cc0", 0.45)
    salva("virada-mar", m.quadro(9))

    quadros = []
    for k, (w, andares) in enumerate(((78, 7), (94, 5), (70, 6), (88, 7))):
        t = Tela(112, 176, seed=k)
        x, topo, F = (112 - w) // 2, 150 - andares * 19, 150
        X, Y = t.X - x, t.Y
        # Embaixo, o alicerce arrancado com terra e ferros.
        raiz = (X >= 0) & (X < w) & (Y >= F) & (Y < F + 6 + t.fbm(14, 30, 3, k)[0] * 26)
        t.put(raiz, rampa(t.fbm(8, 8, 3, k + 4) * 0.8, ["#0a070c", "#241a1e", "#453230", "#6b4632"]))
        m = (X >= 0) & (X < w) & (Y >= topo) & (Y < F)
        t.put(m, rampa(0.12 + X / w * 0.6 + (t.fbm(20, 40, 4, k + 8) - 0.5) * 0.4, ["#080b16", "#141f38", "#263754", "#46587a"]))
        jan = m & (X % 14 >= 4) & ((Y - topo) % 19 >= 6) & ((Y - topo) % 19 < 14) & (X < w - 4)
        t.put(jan, "#04050c")
        sorte = (((X // 14).astype(int) * 73856093) ^ (((Y - topo) // 19).astype(int) * 19349663) ^ (k * 834927)) % 97 / 97
        t.put(jan & (sorte < 0.45), "#ffd98a")
        t.put(jan & (sorte > 0.4) & (sorte < 0.45), "#e59a4c")
        t.put(m & ((Y - topo) % 19 > 17), "#080b16", 0.6)
        t.put(m & ~t.sh(m, -1, 0), "#7f9cc0", 0.7)
        t.put(m & ~t.sh(m, 0, 1), "#7f9cc0", 0.7)
        t.contorno(m | raiz)
        quadros.append(t.quadro(7))
    salva("virada-predios", *quadros)


# ---------------------------------------------------------------- O Grande Apagão
def cozinha():
    t = Tela(L, H, seed=31)
    X, Y = t.X, t.Y
    fogo = np.exp(-np.hypot(X - 500, (Y - 150) * 1.2) / 300)
    t.A[:] = 1
    t.C[:] = rampa(fogo * 0.95 + (t.fbm(50, 60, 5, 32) - 0.5) * 0.4, ["#0a070a", "#241617", "#4a2c22", "#80502f", "#b98a4c", "#e0b070"])
    t.put(t.fbm(12, 60, 4, 33) > 0.62, "#0a070a", 0.35)
    az = (Y > 150) & (Y < 226)
    t.put(az, rampa(0.05 + fogo * 0.9 + (t.fbm(9, 9, 2, 34) - 0.5) * 0.3, ["#0c0a0e", "#2a2422", "#5a4a38", "#a08a5c"]))
    t.put(az & ((X.astype(int) % 19 == 0) | ((Y.astype(int) - 150) % 19 == 0)), "#0a070a", 0.7)
    t.put((Y > 148) & (Y < 152), "#0a070a")
    t.put(Y > 226, rampa(0.1 + fogo * 0.6 - (Y - 226) / 120, ["#070508", "#1e1214", "#3e2822"]))
    ferro = ["#0a080c", "#26222a", "#4a4450", "#9a8a80"]
    t.figura([(ret(440, 184, 566, 256), LOUCA, 0.0, 0.4)], contra="#ffd27a", forca=0.5)
    t.put((X > 456) & (X < 550) & (Y > 204) & (Y < 246), "#060408")
    t.figura([(ret(436, 178, 570, 185), ferro, 0.3, 0.4)], contra="#ffd27a", forca=0.6)
    t.figura([(ret(466, 132, 536, 170), ferro, 0.15, 0.5), (ret(461, 128, 541, 134), ferro, 0.5, 0.4), (ret(536, 138, 572, 144), COURO, 0.4, 0.3)], contra="#ffd27a", forca=0.8)
    salva("virada-cozinha", t.quadro(9))

    s = []
    for i in range(3):
        t = Tela(128, 190, seed=40 + i)
        cx, F = 64, 186
        e = (1, 1, 0.62)[i]
        P = lambda pts: [(cx + x * e, F + y * e) for x, y in pts]
        m = t.poligono(P([(-14, -124), (14, -124), (18, -70), (13, 0), (3, 0), (0, -62), (-3, 0), (-13, 0), (-18, -70)]))
        m |= np.hypot((t.X - cx) / 12, (t.Y - F + 142 * e) / 15) < e
        bracos = [([(-14, -118), (-26, -92), (-20, -66)], [(14, -118), (26, -92), (22, -66)]), ([(-14, -118), (-30, -128), (-34, -156)], [(14, -118), (25, -90), (20, -66)]), ([(-14, -116), (-26, -96), (-30, -76)], [(14, -116), (30, -124), (44, -138)])][i]
        for b in bracos:
            m |= t.poligono(P(membro(b, [12, 10, 7])))
        borra = t.fbm(10, 10, 4, 41 + i)
        cinza = np.zeros((190, 128))
        for d in range(1, 9):
            for dx, dy in ((d, 0), (-d, 0), (0, d), (0, -d), (d, d), (-d, -d), (d, -d), (-d, d)):
                cinza = np.maximum(cinza, t.sh(m, dx, dy) * (1 - d / 9))
        t.put(np.clip(cinza * 0.9 - (borra - 0.4) * 1.3, 0, 1), "#0a070a", 0.75)
        t.put(m, "#050306", 0.95)
        s.append(t.quadro(4, 3))
    salva("virada-sombras", *s)


def praia():
    t = Tela(L, 110, seed=50)
    X, Y = t.X, t.Y
    topo = 16 + (X / L) * 10 + (t.fbm(120, 60, 4, 51)[0] - 0.5) * 12
    areia = Y > topo
    t.put(areia, rampa(0.62 - (Y - topo) / 150 + (t.fbm(40, 6, 5, 52) - 0.5) * 0.7, ["#0c0910", "#221a22", "#43333a", "#785a52", "#b98a6a"]))
    t.put(areia & ~t.sh(areia, 0, 1), "#f0cfa6", 0.7)
    r = random.Random(6)
    for _ in range(90):
        x, y = r.uniform(0, L), r.uniform(26, 108)
        t.put((np.hypot(X - x, (Y - y) * 1.8) < r.uniform(0.7, 2.4)) & areia, r.choice(["#785a52", "#0c0910", "#9c8478"]))
    # Pegadas que vêm do mar e param no meio do caminho.
    for k in range(7):
        x, y = 610 - k * 22, 44 + k * 2 + (k % 2) * 6
        t.put(np.hypot((X - x) / 5, (Y - y) / 1.8) < 1, "#221a22", 0.9)
    salva("virada-praia", t.quadro(9))


if __name__ == "__main__":
    todas = dict(cidade=cidade, sala=sala, pessoa=pessoa, fachada=fachada, rostos=rostos, rasgo=rasgo, horizonte=horizonte, cozinha=cozinha, praia=praia)
    for nome in sys.argv[1:] or todas:
        todas[nome]()
