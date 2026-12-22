"""Cenários do Sertão, do Velho Chico e da Amazônia: céu, fundo, chão, paredes e primeiro plano."""

import math
import random
import sys

import numpy as np

from base import Tela, mais_tons, membro, rampa, salva

LARGO, ALTO = 1280, 480
# Linha do chão no fundo, com a câmera no pé da sala.
CHAO = 388
# Linhas do desenho do chão, de 32 pontos: superfície, dois andares, quatro de fundo, tábuas, o que pende e o que brota.
FUNDO, TABUA, PENDE, BROTA = 3, 7, 8, 9


# ---------------------------------------------------------------- Céu
def ceu(nome, cores, sol, anel, raio_cor, seed, estrela=(150, 150, 190), clarao=(96, 44, 24), extra=None):
    t = Tela(640, 360, seed=seed)
    X, Y = t.X, t.Y
    sx, sy, sr = sol
    d = np.hypot(X - sx, Y - sy)
    ang = np.arctan2(Y - sy, X - sx)
    torto = (X + (sx - X) * np.exp(-d / (sr * 3)) * 0.5 + 40 * np.sin(d / 50)).astype(int) % t.w
    nuvem = t.fbm(230, 30, 6, seed)[Y.astype(int), torto]
    v = np.clip(Y / 250, 0, 1) * 0.42 + np.exp(-(d - sr) / (sr * 1.4)) * 0.55 * (d > sr) + (nuvem - 0.5) * 0.66 * (1 - np.exp(-d / 80) * 0.4)
    t.C[:] = rampa(v, cores)
    t.A[:] = 1
    raios = np.clip(np.sin(ang * 23 + np.sin(ang * 7) * 4) + np.sin(ang * 41 + 2) * 0.5, 0, 2) * np.exp(-(d - sr) / 52) * (d > sr)
    t.C += raios[..., None] * np.array(raio_cor)
    est = (np.random.default_rng(seed).random((t.h, t.w)) > 0.9988) & (nuvem < 0.47) & (Y < 160) & (d > sr * 2)
    t.C[est] = estrela
    if extra:
        extra(t, d, nuvem)
    t.C[d < sr] = [2, 1, 4]
    coroa = np.exp(-np.abs(d - sr - 1.2) / 1.6) * (d >= sr - 0.5) * (0.75 + 0.25 * np.sin(ang * 3 + 1))
    t.C += coroa[..., None] * np.array(anel)
    for _ in range(26):
        a, r0 = t.r.uniform(0, 6.28), sr + t.r.uniform(8, 60)
        for s in range(40):
            r = r0 - (r0 - sr + 6) * s / 40
            x, y = int(sx + math.cos(a + s * 0.012) * r), int(sy + math.sin(a + s * 0.012) * r)
            if 0 <= x < t.w and 0 <= y < t.h:
                t.C[y, x] = t.C[y, x] * 0.6 + np.array(anel) * 0.4
    t.C += (np.exp(-np.hypot((X - sx) / 2.2, Y - 210) / 60) * (d > sr))[..., None] * np.array(clarao)
    t.florescer(9, 0.8, 200)
    t.C[d < sr - 1] *= 0.35
    salva(f"{nome}-ceu", t.quadro(11))


def nevoa(t, y0, h, c, a, seed, so_pintado=True):
    n = t.fbm(190, 24, 4, seed)
    forca = np.clip(np.exp(-(((t.Y - y0) / h) ** 2)) * (n * 1.7 - 0.35) * a, 0, 1)
    (t.tinge if so_pintado else t.put)(forca, c)


def serra(t, base, amplos, cores, luz, seed, forca=0.6):
    """Morro que se repete na horizontal: soma de ondas mais ruído, com contraluz na crista."""
    ang = t.X[0] / t.w * 2 * math.pi
    r = random.Random(seed)
    crista = base + sum(a * np.sin(ang * k + r.uniform(0, 6)) for k, a in amplos) + (t.fbm(30, 60, 4, seed)[0] - 0.5) * 16
    m = t.Y > crista
    t.put(m, rampa(0.75 - (t.Y - crista) / 110 + (t.fbm(20, 34, 4, seed + 1) - 0.5) * 0.6, cores))
    t.put(m & ~t.sh(m, 0, 1), luz, forca)
    return crista


def arvore_seca(t, x, y, altura, seed, c="#0b070b", luz="#a8603c", forca=0.55, folhas=None):
    r = random.Random(seed)
    m = np.zeros((t.h, t.w), bool)

    def ramo(x, y, a, L, w, fundo):
        nonlocal m
        for _ in range(3):
            nx, ny = x + math.cos(a) * L / 3, y + math.sin(a) * L / 3
            m |= t.linha([(x, y), (nx, ny)], max(1, round(w)))
            x, y = nx, ny
            a += r.uniform(-0.35, 0.35)
        if fundo:
            for lado in (-1, 1):
                ramo(x, y, a + lado * r.uniform(0.35, 0.95), L * r.uniform(0.55, 0.78), w * 0.62, fundo - 1)

    ramo(x, y, -math.pi / 2 + r.uniform(-0.2, 0.2), altura * 0.45, altura / 13, 4)
    t.put(m, c)
    t.put(m & ~t.sh(m, -1, 0), luz, forca)
    return m


# ---------------------------------------------------------------- Chão
def terreno(nome, muro, superficie, tabuas, pende, brota, borda):
    """Desenho corrido de 32 colunas por 10 linhas, montado a partir das partes de cada região."""
    t = Tela(1024, 96, volta=True, seed=8)
    muro(t, None)
    t.tinge(np.clip((t.Y - 14) / 100, 0, 0.75), "#040306")
    superficie(t)
    f = Tela(1024, 128, volta=True, seed=9)
    muro(f, 128)
    f.tinge(f.Y >= 0, "#040306", 0.62)
    quadros = [t.quadro(9), f.quadro(9)]
    for pinta, seed in ((tabuas, 10), (pende, 11), (brota, 12)):
        q = Tela(1024, 32, volta=True, seed=seed)
        pinta(q)
        quadros.append(q.quadro(8))
    salva(f"{nome}-chao", np.concatenate(quadros, 0))
    b = Tela(8, 32)
    b.put(b.X < 1, borda, 0.75)
    b.put((b.X >= 1) & (b.X < 5 - (b.Y % 16 < 2) * 2), "#050308", 0.45)
    salva(f"{nome}-borda", b.quadro(0, 8))


def tabuas_de(cores, luz, franja, seed, quebra=64):
    def pinta(p):
        base = 9 + (p.fbm(20, 40, 3, seed)[0] - 0.5) * 3
        tabua = p.Y < base
        p.put(tabua, rampa(0.55 - p.Y / 14 + (p.fbm(40, 2.5, 4, seed) - 0.5) * 0.9, cores))
        p.put(tabua & (p.X % quebra < 1.5), "#050308", 0.9)
        p.put(p.Y < 1, luz, 0.75)
        p.put(tabua & (p.Y >= base - 1.4), "#050308")
        f = (p.Y >= base) & (p.Y < base + 1 + np.clip(p.fbm(7, 40, 4, seed + 1)[0] - 0.42, 0, 1) * 46)
        p.put(f, rampa(p.fbm(5, 9, 3, seed + 2) * 1.2 - p.Y / 60, franja))
    return pinta


def pontas(cores, luz, seed, escala=1.0):
    """Estalactites, cipós ou raízes que pendem do teto."""
    def pinta(p):
        alto = np.clip(p.fbm(13, 60, 3, seed)[0] - 0.36, 0, 1) ** 1.3 * 78 * escala
        m = p.Y < alto
        p.put(m, rampa(0.5 - p.Y / 50 + (p.fbm(5, 9, 3, seed + 1) - 0.5) * 0.8, cores))
        p.put(m & ~p.sh(m, 0, -1), luz, 0.5)
        p.put(p.Y < 1.5, "#050308", 0.6)
    return pinta


def tufos(cores, luz, seed, quantos=420, alto=13, fino=1):
    def pinta(p):
        r = p.r
        moitas = [r.uniform(0, 1024) for _ in range(16)]
        m = np.zeros((p.h, p.w), bool)
        for _ in range(quantos):
            x = r.choice(moitas) + r.gauss(0, 13) if r.random() < 0.7 else r.uniform(0, 1024)
            h = r.uniform(2, alto)
            m |= p.linha([(x, 33), (x + r.uniform(-4, 4), 32 - h)], fino)
        p.put(m, rampa(0.9 - p.Y / 40 + (p.fbm(5, 5, 2, seed) - 0.5) * 0.4, cores))
        p.put(m & ~p.sh(m, 0, 1), luz, 0.4)
    return pinta


def bruma(nome, cores, forca=0.42):
    t = Tela(1024, 72, volta=True)
    n = t.fbm(170, 20, 5, 70)
    forma = np.exp(-(((t.Y - 46) / 17) ** 2)) * np.clip(n * 2.4 - 0.8, 0, 1)
    t.put(np.clip(forma, 0, 1) * forca, rampa(n, cores))
    salva(f"{nome}-bruma", t.quadro(6, 12))


def ossos(t, lista, cores=("#241e27", "#4a3f46", "#8c7c70")):
    for x, y in lista:
        m = t.mascara(lambda q: (q.ellipse([x + 1024, y, x + 1039, y + 12], fill=255), q.rectangle([x + 1028, y + 10, x + 1036, y + 16], fill=255), q.line([(x + 1043, y + 13), (x + 1062, y + 9)], fill=255, width=2)))
        t.put(m, rampa(t.fbm(8, 8, 3, 50) * 0.9, list(cores)))
        t.put((np.hypot(t.X - x - 10, t.Y - y - 6) < 2.4) | (np.hypot(t.X - x - 4, t.Y - y - 6) < 2), [5, 3, 8])


# ================================================================ Sertão
BARRO = ["#0a0509", "#1a0d10", "#331a18", "#5a2e22", "#8f5030"]


def sertao():
    ceu("sertao", ["#080409", "#150810", "#2a0f17", "#47171c", "#6b2620", "#9c4326", "#cf7436", "#f2ae5c", "#ffe0a0"], (420, 118, 74), (255, 190, 110), (86, 38, 16), 14, (190, 140, 110), (120, 50, 16))

    t = Tela(LARGO, ALTO, volta=True, seed=3)
    # Chapadas: serras de topo reto, cortadas a pique.
    ang = t.X[0] / t.w * 2 * math.pi
    onda = np.sin(ang * 3 + 1) + 0.6 * np.sin(ang * 7) + 0.35 * np.sin(ang * 13 + 2)
    degrau = np.clip(np.round(onda * 1.4) / 1.4, -1.2, 1.6)
    talude = np.clip(onda - degrau, -0.2, 0.2) * 24
    topo = 346 - degrau * 34 - talude + (t.fbm(16, 60, 3, 4)[0] - 0.5) * 9
    m = t.Y > topo
    t.put(m, rampa(0.7 - (t.Y - topo) / 95 + (t.fbm(7, 80, 4, 5) - 0.5) * 0.7, ["#1c0c12", "#32141a", "#542420", "#7e3a28"]))
    camada = m & (((t.Y - topo) + t.fbm(60, 20, 2, 6) * 8) % 13 < 1.6)
    t.put(camada, "#170a10", 0.55)
    t.put(m & ~t.sh(m, 0, 1), "#e08a4c", 0.8)
    # Torres de energia tombadas, com os fios caídos.
    for i, x in enumerate((90, 330, 610, 850, 1120)):
        r = random.Random(i)
        inc, y1 = r.uniform(-26, 26), 392
        y0 = y1 - r.uniform(96, 130)
        f = lambda u, w: (x + inc * u + w * (1 - u * 0.8), y1 - (y1 - y0) * u)
        q = np.zeros((t.h, t.w), bool)
        for w in (-11, 11):
            q |= t.linha([f(0, w), f(1, w)])
        for k in range(8):
            a, b = k / 8, (k + 1) / 8
            q |= t.linha([f(a, -11), f(b, 11)]) | t.linha([f(a, 11), f(b, -11)])
        for u in (0.74, 0.88, 1):
            q |= t.linha([f(u, -30), f(u, 30)])
        q |= t.linha([f(0.74, 30), (x + 70, y1 - 40), (x + 96, y1 + 6)])
        t.put(q, "#160a0e")
        t.put(q & ~t.sh(q, -1, 0), "#b45a34", 0.45)
    nevoa(t, 384, 40, "#b0532c", 0.85, 9)
    salva("sertao-longe", t.quadro(11))

    t = Tela(LARGO, ALTO, volta=True, seed=6)
    serra(t, 372, [(2, 9), (5, 6), (9, 3)], ["#080408", "#170b0f", "#2c1516"], "#c46a3a", 12)
    # Casas de taipa caindo, com uma luz esquecida dentro.
    for i, (x, w, h) in enumerate(((60, 92, 50), (470, 108, 58), (900, 84, 46))):
        y1, X = 384, t.rel(x + w / 2) + w / 2
        teto = y1 - h - np.clip(26 - np.abs(X - w / 2) * 0.52, -4, 30)
        casa = (X > 0) & (X < w) & (t.Y > y1 - h) & (t.Y < y1 + 10)
        t.put(casa, rampa(0.15 + X / w * 0.5 + (t.fbm(16, 16, 4, i) - 0.5) * 0.5, ["#0d0609", "#2a1313", "#4d251c", "#7c4229"]))
        falha = casa & (t.fbm(22, 22, 4, i + 30) > 0.58)
        t.put(falha, "#120709", 0.85)
        t.put(falha & ((X % 7 < 1.4) | (t.Y % 9 < 1.4)), "#4a2519", 0.9)
        telha = (X > -9) & (X < w + 9) & (t.Y > teto) & (t.Y < teto + 9)
        telha &= ~((X > w * 0.55) & (X < w * 0.72))
        t.put(telha, rampa(0.3 + (X % 6) / 9, ["#120709", "#3a1a15", "#6b3222"]))
        t.put(telha & ~t.sh(telha, 0, 1), "#e08a4c", 0.7)
        t.put(casa & ~t.sh(casa, -1, 0), "#e08a4c", 0.6)
        porta = (np.abs(X - w * 0.3) < 8) & (t.Y > y1 - 32) & casa
        t.put(porta, "#040205")
        jan = (np.abs(X - w * 0.72) < 7) & (np.abs(t.Y - y1 + 28) < 6)
        t.put(jan, "#f0852e" if i != 2 else "#040205", 0.9)
        t.put(jan & (np.abs(X - w * 0.72) < 1), "#120709")
        if i != 2:
            t.brilho(x + w * 0.72, y1 - 28, 18, "#7a3410", 0.8)
    for i, (x, h) in enumerate(((210, 120), (330, 84), (650, 134), (790, 92), (1050, 112), (1190, 128))):
        arvore_seca(t, x, 392, h, i + 60, "#0a0509", "#d07038")
    # Cerca torta, e uma caveira de boi num mourão.
    q = np.zeros((t.h, t.w), bool)
    for n in range(36):
        x = n * LARGO / 36
        q |= t.linha([(x, 394), (x + t.r.uniform(-5, 5), 394 - t.r.uniform(16, 26))], 2)
        for dy in (7, 14):
            q |= t.linha([(x, 390 - dy), (x + 18, 393 - dy + t.r.uniform(-2, 3)), (x + LARGO / 36, 390 - dy)])
    t.put(q, "#080407")
    t.put(q & ~t.sh(q, 0, 1), "#a8552e", 0.4)
    nevoa(t, 392, 30, "#8a3f24", 0.8, 10)
    salva("sertao-perto", t.quadro(11))

    def muro(t, alto):
        d, k = t.rachaduras(120 if alto else 96, 21, 0.62, 1.0, alto)
        s = 0.36 + ((k * 7919) % 89) / 89 * 0.24 + (t.fbm(10, 5, 4, 22) - 0.5) * 0.62
        t.put(t.Y >= 0, rampa(s, ["#0a0509", "#1a0d10", "#331a18", "#54291f", "#7e4129"]))
        t.put((t.Y + t.fbm(80, 30, 2, 23) * 14) % 32 < 2, "#120709", 0.5)
        t.put(d < 2.2, "#050205", 0.9)
        t.put((d >= 2.2) & (d < 3.6), "#9c5a38", 0.2)

    def superficie(t):
        dep = t.Y
        d, k = t.rachaduras(230, 31, 0.5, 1.7)
        c = 11 + (t.fbm(24, 40, 3, 32)[0] - 0.5) * 9
        m = dep < c
        t.put(m, rampa(0.72 - dep / 26 + ((k * 7919) % 89) / 89 * 0.2 + (t.fbm(5, 3, 3, 33) - 0.5) * 0.4, ["#1c0c0e", "#43211b", "#7a4229", "#b5733f", "#dba366"]))
        t.put(m & (d < 1.8), "#1c0c0e", 0.8)
        t.put(dep < 1, "#ffc27a", 0.85)
        t.put((dep >= c) & (dep < c + 2.4), "#050205", 0.85)
        raiz = np.zeros((t.h, t.w), bool)
        for _ in range(26):
            x, y, w = t.r.uniform(0, 1024), 12, t.r.choice([1, 1, 2, 3])
            fim = t.r.randint(8, 36)
            for s in range(fim):
                nx = x + t.r.uniform(-1.9, 1.9)
                raiz |= t.linha([(x, y), (nx, y + 1.5)], w if s < fim / 2 else 1)
                x, y = nx, y + 1.5
        t.put(raiz, "#160a0c")
        t.put(raiz & ~t.sh(raiz, 1, 0), "#8a4a30", 0.6)
        ossos(t, ((92, 46), (460, 58), (770, 40)))
        # Costelas de boi presas no barro.
        for x0 in (250, 620, 940):
            for n in range(5):
                t.put(t.linha([(x0 + n * 7, 60), (x0 + n * 7 - 3, 50), (x0 + n * 7 + 1, 42 + abs(n - 2))], 2), "#75665f", 0.9)
            t.put(t.linha([(x0 - 4, 61), (x0 + 34, 62)], 2), "#8c7c70", 0.9)

    terreno("sertao", muro, superficie, tabuas_de(["#120709", "#2c1614", "#5a3324", "#a0683f"], "#ffc27a", ["#0a0509", "#2a1712", "#5e3b24"], 81), pontas(["#050205", "#1a0d10", "#3a1d18", "#6b3826"], "#c4703e", 41, 0.7), tufos(["#1a0e0c", "#4a2c1a", "#8f6234", "#d8a85c"], "#ffc27a", 42), "#e08a4c")

    # Paredão da garganta e das grutas: camadas de rocha com veios de sal.
    t = Tela(1024, 608, volta=True, seed=16)
    d, k = t.rachaduras(150, 51, 0.5, 1.0)
    faixa = np.sin((t.Y + t.fbm(200, 90, 3, 52) * 90) / 15)
    t.put(t.Y >= 0, rampa(0.26 + faixa * 0.09 + ((k * 7919) % 89) / 89 * 0.16 + (t.fbm(26, 18, 5, 53) - 0.5) * 0.7, ["#070307", "#15090d", "#2a1315", "#45211c", "#6b3827"]))
    t.put(d < 2, "#040204", 0.8)
    sal = (t.fbm(60, 26, 5, 54) > 0.63)
    t.put(sal, rampa(0.2 + t.fbm(8, 8, 3, 55) * 0.7, ["#3a2826", "#6b5048", "#a88a72"]), 0.65)
    t.put(sal & ~t.sh(sal, 0, 1), "#e0b088", 0.5)
    for i, (x, y) in enumerate(((180, 160), (640, 330), (900, 120), (380, 460))):
        fenda = np.hypot(t.rel(x) / (30 + i * 5), (t.Y - y) / 66) + (t.fbm(16, 16, 3, 56) - 0.5) * 0.9 < 0.8
        t.put(fenda, "#030103", 0.95)
        t.put(fenda & ~t.sh(fenda, 0, -1), "#a8603c", 0.45)
        for dx in (-3, 5):
            if i % 2 == 0:
                t.put((np.abs(t.rel(x + dx)) < 1.6) & (np.abs(t.Y - y - 8) < 0.6), "#f0852e")
    t.C *= 0.62
    t.emenda(96)
    salva("sertao-parede", t.quadro(9))

    # Casa de Farinha: taipa por dentro, pau a pique onde o barro caiu.
    t = Tela(1024, 288, volta=True, seed=17)
    t.put(t.Y >= 0, rampa(0.42 + (t.fbm(40, 30, 5, 61) - 0.5) * 0.7 - t.Y / 900, ["#0d0609", "#2a1512", "#4f2a1e", "#7e4a30"]))
    falha = t.fbm(70, 60, 5, 62) > 0.56
    t.put(falha, "#0b0507", 0.95)
    trama = ((t.X + t.fbm(40, 90, 2, 63) * 8) % 22 < 4) | ((t.Y + t.fbm(90, 40, 2, 64) * 8) % 19 < 3)
    t.put(falha & trama, rampa(0.3 + t.fbm(5, 30, 3, 65) * 0.6, ["#170b0b", "#3e2218", "#6e4128"]))
    t.put(falha & ~t.sh(falha, 0, 1), "#d08a54", 0.4)
    for n in range(4):
        x = t.rel(150 + n * 256)
        vao = (np.abs(x) < 24) & (np.abs(t.Y - 132) < 30)
        m = (np.abs(x) < 31) & (np.abs(t.Y - 132) < 37)
        t.put(m, rampa(0.3 + t.fbm(30, 4, 3, 66) * 0.6, ["#170b0b", "#4a2a1c", "#8a5434"]))
        t.put(m & ~t.sh(m, 0, 1), "#ffc27a", 0.5)
        t.A[vao & (np.abs(x) > 1.6) & (np.abs(t.Y - 132) > 1.6)] = 0
    for y in (18, 40):
        v = np.abs(t.Y - y - np.sin(t.X / 1024 * 6.283 * 2) * 3) < 6
        t.put(v, rampa(0.4 + (t.fbm(60, 4, 3, 67) - 0.5) - (t.Y - y) / 20, ["#0d0609", "#3a1f18", "#6e4128"]))
    for _ in range(12):
        x = t.r.uniform(0, 1024)
        L = t.r.uniform(18, 50)
        t.put(t.linha([(x, 40), (x + 1, 40 + L)]), "#0b0507")
        t.figura([([(x - 4, 40 + L), (x + 5, 40 + L), (x + 7, 54 + L), (x, 60 + L), (x - 6, 54 + L)], ["#170b0b", "#4a2a1c", "#a0683f"], 0.1, 0.6)], 68, forca=0.4)
    salva("sertao-casa", t.quadro(9))

    t = Tela(LARGO, 120, volta=True, seed=11)
    m = np.zeros((t.h, t.w), bool)
    for x0, h in ((150, 92), (560, 70), (960, 100)):
        # Mandacarus em silhueta.
        m |= t.poligono(membro([(x0, 124), (x0 + 1, 120 - h * 0.5), (x0, 120 - h)], [13, 14, 9]))
        for lado, y0, a in ((-1, 0.35, 0.34), (1, 0.5, 0.3)):
            m |= t.poligono(membro([(x0, 120 - h * y0), (x0 + lado * 20, 116 - h * y0), (x0 + lado * 22, 120 - h * (y0 + a))], [9, 10, 7]))
    for x0 in (340, 780, 1180):
        for k in range(9):
            a = -2.8 + k * 0.32
            m |= t.linha([(x0, 124), (x0 + math.cos(a) * 34, 122 + math.sin(a) * 30), (x0 + math.cos(a) * 52, 116 + math.sin(a) * 58)], 2)
    t.put(m, "#050205")
    t.put(m & ~t.sh(m, 0, 1), "#7a3a24", 0.6)
    salva("sertao-frente", t.quadro(4))
    bruma("sertao", ["#4a2218", "#9c5530", "#e0a060"])


# ================================================================ Velho Chico
VERDES_DO_RIO = ("#050c0e", "#0a171b", "#0f2529", "#17343a", "#1c4043", "#285552", "#3d7470", "#5f9a8e", "#8fc4b0", "#c4ead4", "#17301f", "#345434", "#648a52", "#a8c07c")
VERDES_DA_MATA = ("#050b07", "#0a150e", "#11231a", "#182c1a", "#213b28", "#2f4f2a", "#47692f", "#6a8740", "#98a852", "#cdd078", "#17403c", "#3a7466", "#90b896", "#2a2a1a", "#57502f", "#8f8a48")


def chico():
    mais_tons(*VERDES_DO_RIO)
    def rio_no_ceu(t, d, nuvem):
        # O rio também passa lá em cima, de cabeça para baixo.
        borda = 34 + np.sin(t.X / 60) * 7 + (t.fbm(60, 60, 3, 3)[0] - 0.5) * 24
        m = t.Y < borda
        t.put(m, rampa(0.25 + t.fbm(80, 5, 5, 4) * 0.7 - (borda - t.Y) / 90, ["#061016", "#0d2630", "#1d4a54", "#4f8a88", "#a9d8c4"]), 0.85)
        t.put((np.abs(t.Y - borda) < 1.1), "#c8efdc", 0.7)

    ceu("chico", ["#04070c", "#081219", "#0e2028", "#17343a", "#28504f", "#4a7566", "#86a583", "#c9d2a4", "#f4f2cf"], (300, 150, 44), (215, 245, 205), (34, 62, 50), 25, (150, 190, 190), (40, 74, 54), rio_no_ceu)

    AGUAS = ["#081820", "#103340", "#1f5a62", "#4f9490", "#b4e0cc"]
    t = Tela(LARGO, ALTO, volta=True, seed=5)
    # Colunas de água que sobem do rio, e ilhas partidas no meio.
    for i, (x, w) in enumerate(((110, 34), (400, 22), (640, 46), (930, 26), (1150, 38))):
        eixo = t.rel(x) + np.sin(t.Y / 34 + i * 2) * 9
        larg = w * (0.45 + (t.Y / 480) ** 2 * 1.0)
        m = np.abs(eixo) < larg / 2 + (t.fbm(9, 40, 3, i) - 0.5) * 9
        t.put(m & (t.Y < 400), rampa(0.2 + t.fbm(5, 60, 4, i + 5) * 0.75 + eixo / w * 0.3, AGUAS), 0.9)
        t.put(m & ~t.sh(m, -1, 0) & (t.Y < 400), "#c8efdc", 0.6)
    serra(t, 356, [(2, 10), (5, 8), (11, 4)], ["#07141a", "#0f252b", "#1c3f42"], "#86b8a0", 12)
    for i, (x, y, w) in enumerate(((250, 236, 88), (770, 206, 110), (1060, 256, 74))):
        X = t.rel(x)
        ilha = (t.Y > y + (t.fbm(16, 60, 3, i + 40)[0] - 0.5) * 10) & (t.Y < y + 34 * np.clip(1 - (X / w * 2) ** 2, 0, 1) + (t.fbm(7, 30, 3, i + 41)[0] - 0.4) * 34) & (np.abs(X) < w / 2)
        t.put(ilha, rampa(0.6 - (t.Y - y) / 60 + (t.fbm(9, 14, 4, i) - 0.5) * 0.6, ["#07141a", "#142c30", "#2b4c48", "#5a7a62"]))
        t.put(ilha & ~t.sh(ilha, 0, 1), "#b8d8b0", 0.7)
        arvore_seca(t, x - 10, y + 4, 40, i, "#0a1a1e", "#86b8a0", 0.4)
    nevoa(t, 386, 46, "#4f8a80", 0.8, 9)
    salva("chico-longe", t.quadro(11))

    t = Tela(LARGO, ALTO, volta=True, seed=7)
    serra(t, 380, [(3, 5), (7, 4)], ["#04090d", "#0a171b", "#16302f"], "#6a9a80", 14)
    for i, (x, h, w) in enumerate(((90, 250, 15), (340, 196, 12), (600, 268, 17), (860, 210, 12), (1110, 240, 15))):
        r = random.Random(i + 9)
        y0 = 392 - h
        m = np.zeros((t.h, t.w), bool)
        eixo = [(x + math.sin(u * 3 + i) * 11, 396 - h * u) for u in np.linspace(0, 1, 9)]
        m |= t.poligono(membro(eixo, list(np.linspace(w * 1.5, w * 0.6, 9))))
        for k in range(7):
            m |= t.linha([(x + r.uniform(-3, 3), 366), (x - 34 + k * 11, 398)], 3)
        for k in range(8):
            u = 0.42 + k * 0.075
            bx, by = eixo[min(8, int(u * 8))]
            lado = 1 if k % 2 else -1
            L = r.uniform(34, 66)
            p = [(bx, by), (bx + lado * L * 0.5, by - 12), (bx + lado * L, by - r.uniform(14, 30))]
            m |= t.linha(p, 3)
            for j in range(9):
                fx = bx + lado * L * (0.25 + j * 0.09)
                m |= t.linha([(fx, by - 14 - j), (fx + r.uniform(-2, 2), by - 14 + r.uniform(6, 34))])
        t.put(m, rampa(0.1 + t.fbm(6, 20, 3, i) * 0.5, ["#04080b", "#0b191b", "#18302c"]))
        t.put(m & ~t.sh(m, -1, 0), "#7fb09a", 0.45)
        if i % 2 == 0:
            # Barco preso nos galhos.
            bx, by = x + 6, y0 + 66
            casco = [(bx - 46, by - 12), (bx + 48, by - 26), (bx + 34, by + 4), (bx - 26, by + 10)]
            t.figura([(casco, ["#080c0e", "#1f2a2a", "#4a4a40", "#86806a"], 0.1, 0.8), (membro([(bx, by - 16), (bx - 8, by - 62)], [3, 2]), ["#0b0f10", "#2c3430", "#6a6a56"], 0.2, 0.4)], 70 + i, contra="#b8d8b0", forca=0.6)
            for k in (-22, 0, 20):
                t.put(np.hypot(t.rel(bx + k), t.Y - by + 6 + k * 0.14) < 2.2, "#7ff0d8" if k == 0 else "#040809")
    nevoa(t, 388, 30, "#2f6660", 0.9, 10)
    salva("chico-perto", t.quadro(11))

    def muro(t, alto):
        v = t.fbm(26, 9, 5, 22) if not alto else (t.fbm(26, 9, 5, 22) * 0.4 + 0.3)
        d, k = t.rachaduras(100, 24, 0.7, 1.0, alto)
        t.put(t.Y >= 0, rampa(0.3 + (v - 0.5) * 0.8 + ((k * 7919) % 89) / 89 * 0.14, ["#04090c", "#0a171b", "#14282c", "#23403f", "#3a5c52"]))
        t.put(d < 1.8, "#020507", 0.75)
        seixo = (d > 13) & ((k % 5) == 0)
        t.put(seixo, rampa(0.3 + (d - 13) / 16, ["#0c171a", "#2a3c3c", "#5c6e64"]))
        t.put(seixo & ~t.sh(seixo, 0, 1), "#8fb0a0", 0.5)

    def superficie(t):
        dep = t.Y
        c = 9 + (t.fbm(26, 40, 3, 32)[0] - 0.5) * 12
        m = dep < c
        t.put(m, rampa(0.7 - dep / 20 + (t.fbm(5, 3, 3, 33) - 0.5) * 0.7, ["#08140f", "#17301f", "#345434", "#648a52", "#a8c07c"]))
        t.put(dep < 1, "#d8f0b0", 0.7)
        escorre = (dep >= c - 1) & (dep < c + np.clip(t.fbm(6, 60, 3, 34)[0] - 0.45, 0, 1) * 70)
        t.put(escorre, rampa(0.55 - dep / 60, ["#08140f", "#1c3a26", "#416640"]))
        for px, pw in ((120, 60), (430, 40), (700, 76), (930, 34)):
            p = (t.rel(px) / pw) ** 2 + ((dep - 6) / 3.8) ** 2 < 1
            t.put(p, rampa(0.3 + t.fbm(30, 3, 3, 71) * 0.7, ["#081820", "#17404a", "#4f9490", "#c8efdc"]))
            t.put(p & ~t.sh(p, 0, 1), "#e0fff0", 0.6)
        for _ in range(9):
            # Pontas de cavername e âncoras enterradas na lama.
            x, y = t.r.uniform(0, 1024), t.r.uniform(30, 60)
            t.put(t.linha([(x, y), (x + t.r.uniform(18, 40), y + t.r.uniform(-8, 8))], 3), "#2c2a24", 0.9)
        ossos(t, ((210, 50), (560, 44), (840, 62)), ("#14201f", "#3a4a44", "#7e8c7a"))

    terreno("chico", muro, superficie, tabuas_de(["#070d0e", "#1a2422", "#3e4638", "#747258"], "#c8dca0", ["#050c0a", "#17301f", "#48683c"], 81, 48), pontas(["#04090a", "#0d1c1a", "#1f3a30", "#4a6e4c"], "#8fc09a", 41, 1.0), tufos(["#07120d", "#1c3a26", "#46703f", "#9cc070"], "#d8f0b0", 42, 360, 20), "#8fc0a0")

    # Galeria inundada: tijolo molhado, com arcos cegos e a marca da água.
    t = Tela(1024, 608, volta=True, seed=16)
    lin = (t.Y // 12).astype(int)
    x = t.X + (lin % 2) * 16
    k = (x // 32).astype(int) % 32
    t.put(t.Y >= 0, rampa(0.26 + ((k * 7919 + lin * 104729) % 89) / 89 * 0.2 + (t.fbm(30, 22, 5, 53) - 0.5) * 0.7, ["#03080b", "#091519", "#12272b", "#1f3d3d", "#365a52"]))
    t.put((x % 32 < 1.4) | (t.Y % 12 < 1.4), "#020507", 0.75)
    limo = t.fbm(30, 90, 5, 54) > 0.58
    t.put(limo, rampa(0.15 + t.fbm(6, 20, 3, 55) * 0.6, ["#07120d", "#17301f", "#3a5c38"]), 0.8)
    for n in range(4):
        for m0 in range(2):
            X, y0 = t.rel(128 + n * 256 + m0 * 128), 150 + m0 * 256
            dentro = (np.abs(X) < 44) & (t.Y > y0 - 60) & (t.Y < y0 + 74) & (np.hypot(X, np.minimum(t.Y - y0 + 16, 0)) < 44)
            anel = (np.abs(X) < 54) & (t.Y > y0 - 72) & (t.Y < y0 + 74) & (np.hypot(X, np.minimum(t.Y - y0 + 16, 0)) < 54) & ~dentro
            t.put(anel, rampa(0.4 + t.fbm(8, 8, 3, 57) * 0.4, ["#07100f", "#1f302e", "#48605a"]))
            t.put(anel & ~t.sh(anel, 0, 1), "#9fd0b8", 0.45)
            t.put(dentro, rampa(0.05 + t.fbm(14, 30, 4, 58) * 0.4 - (t.Y - y0) / 500, ["#010405", "#06151a", "#103038"]), 0.95)
            if (n + m0) % 3 == 0:
                for dx in (-6, 7):
                    t.put((np.abs(X - dx) < 1.6) & (np.abs(t.Y - y0 - 6) < 0.6), "#7ff0d8")
    t.C *= 0.72
    t.emenda(96)
    salva("chico-parede", t.quadro(9))

    # Igreja Afundada: colunas, nichos e vitrais por onde entra a luz do rio.
    t = Tela(1024, 512, volta=True, seed=18)
    t.put(t.Y >= 0, rampa(0.3 + (t.fbm(40, 60, 5, 61) - 0.5) * 0.8, ["#050a0d", "#101d22", "#24383a", "#48605a", "#7e9484"]))
    for n in range(4):
        X = t.rel(128 + n * 256)
        vitral = (np.abs(X) < 34) & (t.Y > 90) & (t.Y < 300) & (np.hypot(X, np.minimum(t.Y - 134, 0) * 0.8) < 34)
        m = (np.abs(X) < 42) & (t.Y > 78) & (t.Y < 310) & (np.hypot(X, np.minimum(t.Y - 134, 0) * 0.8) < 42)
        t.put(m, rampa(0.4 + t.fbm(9, 9, 3, 62) * 0.5, ["#0b1416", "#2c3e3e", "#6a7e70"]))
        t.put(m & ~t.sh(m, 0, 1), "#c8efdc", 0.6)
        ang = np.arctan2(t.Y - 150, X)
        r = np.hypot(X, t.Y - 150)
        cor_ = ((ang * 3 + 9.5).astype(int) * 5 + (r / 14).astype(int) * 3) % 7 / 7
        t.put(vitral, rampa(cor_ + (t.fbm(8, 8, 2, 63) - 0.5) * 0.3, ["#0c2a34", "#1f5a62", "#5a1219", "#97241f", "#c0883a", "#4f9490", "#c8efdc"]), 0.9)
        t.put(vitral & ((np.abs(ang * 3 % 1) < 0.09) | (r % 14 < 1.3) | (np.abs(X) < 1)), "#04080a")
        t.brilho(128 + n * 256, 200, 60, "#123a38", 0.9)
        C = t.rel(n * 256)
        col = np.abs(C) < 20
        t.put(col, rampa(0.55 - np.abs(C + 5) / 34 + (t.fbm(6, 60, 3, 64) - 0.5) * 0.5, ["#070d10", "#1a2a2c", "#3e5450", "#86a08e"]))
        t.put(col & (np.abs(C) % 8 < 1.2), "#050a0c", 0.6)
        for y in (60, 400):
            cap = (np.abs(C) < 28) & (np.abs(t.Y - y) < 9)
            t.put(cap, rampa(0.6 - (t.Y - y) / 24, ["#0b1416", "#33484a", "#86a08e"]))
            t.put(cap & ~t.sh(cap, 0, 1), "#c8efdc", 0.5)
    t.C *= 0.7
    salva("chico-igreja", t.quadro(9))

    t = Tela(LARGO, 120, volta=True, seed=11)
    m = np.zeros((t.h, t.w), bool)
    for x0 in (140, 520, 930):
        for k in range(16):
            x, h, i = x0 + t.r.uniform(-46, 46), t.r.uniform(40, 104), t.r.uniform(-14, 14)
            m |= t.linha([(x, 124), (x + i * 0.4, 122 - h * 0.6), (x + i, 120 - h)], 2)
            if k % 3 == 0:
                m |= t.poligono(membro([(x + i, 122 - h), (x + i * 1.1, 108 - h)], [5, 4]))
    t.put(m, "#03070a")
    t.put(m & ~t.sh(m, 0, 1), "#2f5a50", 0.7)
    salva("chico-frente", t.quadro(4))
    bruma("chico", ["#17404a", "#3f7a78", "#a0d0bc"], 0.5)
    aguas(AGUAS)


def aguas(AGUAS):
    """As três águas do rio. Cobrem o dobro do tamanho das antigas, em pontos."""
    t = Tela(256, 32, volta=True)
    t.put(t.Y >= 0, rampa(0.62 - t.Y / 46 + (t.fbm(36, 3, 4, 3) - 0.5) * 0.7, AGUAS))
    t.put(t.Y < 1, "#e0fff0")
    t.put((t.Y >= 1) & (t.Y < 3) & (t.fbm(18, 3, 3, 4) > 0.5), "#b4e0cc", 0.8)
    salva("agua-corre", t.quadro(6))
    alta = Tela(192, 384, volta=True)
    fio = alta.fbm(4, 46, 4, 5) * 0.7 + alta.fbm(9, 100, 3, 6) * 0.3 - 0.5
    # Passa aos poucos de uma metade para a outra, para a queda não ter emenda.
    t = Tela(192, 192, volta=True)
    u = t.Y / 192
    fio = (fio[:192] * u + fio[192:] * (1 - u)) / np.hypot(u, 1 - u) + 0.5
    t.put(t.Y >= 0, rampa((fio - 0.3) * 1.9, AGUAS))
    salva("agua-sobe", t.quadro(6))
    t = Tela(192, 224, volta=True)
    t.put(t.Y >= 0, rampa((t.fbm(60, 10, 5, 7) - 0.28) * 1.4, ["#061820", "#0d2c36", "#174c56", "#357a7c"]))
    t.emenda(32)
    salva("agua-funda", t.quadro(6))


# ================================================================ Amazônia
def folhagem(t, m, cores, luz, seed, forca=0.5):
    """Pinta uma massa de folhas: sombra por dentro, brilho nas bordas de cima."""
    t.put(m, rampa(0.25 + (t.fbm(9, 7, 4, seed) - 0.5) * 1.2, cores))
    t.put(m & ~t.sh(m, 0, 1), luz, forca)


def copa(t, topo, seed, solto=26, detalhe=9):
    """Máscara de copa que desce do alto, com beirada recortada em folhas."""
    n = t.fbm(120, 80, 4, seed)[0] * solto * 3 + t.fbm(detalhe, 40, 2, seed + 1)[0] * detalhe * 1.6
    return t.Y < topo + n


def amazonia():
    mais_tons(*VERDES_DA_MATA)
    ceu("amazonia", ["#030605", "#06100b", "#0c1d12", "#163020", "#274a28", "#4d6e34", "#86944a", "#c9c070", "#f6eeb0"], (330, 112, 40), (240, 235, 150), (52, 62, 20), 36, (150, 190, 130), (56, 66, 20))

    t = Tela(LARGO, ALTO, volta=True, seed=5)
    AGUA = ["#0a2020", "#17403c", "#3a7466", "#90b896"]
    # Troncos do tamanho de prédios, com igarapés atravessados no ar.
    for i, (x, w) in enumerate(((60, 74), (300, 44), (520, 96), (800, 56), (1060, 84))):
        X = t.rel(x) + np.sin(t.Y / 70 + i) * 5
        larg = w / 2 + np.clip((t.Y - 270) / 130, 0, 1) ** 2.2 * w * 0.7
        m = np.abs(X) < larg
        t.put(m, rampa(0.3 + X / w * 0.45 + (t.fbm(8, 110, 5, i) - 0.5) * 0.9, ["#07110c", "#11231a", "#213b28", "#3d5a36"]))
        t.put(m & ~t.sh(m, -1, 0), "#a8b860", 0.6)
        for k in range(3):
            ox, oy = x + (k - 1) * w * 0.22, 130 + k * 66 + i * 13
            t.put(np.hypot(t.rel(ox) / 5, (t.Y - oy) / 7) < 1, "#030705")
    for y0, seed in ((196, 3), (292, 8)):
        eixo = y0 + np.sin(t.X[0] / LARGO * 2 * math.pi * 2 + seed) * 16
        m = (t.Y > eixo) & (t.Y < eixo + 13 + t.fbm(50, 50, 3, seed)[0] * 8)
        t.put(m, rampa(0.3 + t.fbm(60, 4, 4, seed) * 0.6 - (t.Y - eixo) / 60, AGUA), 0.95)
        t.put(np.abs(t.Y - eixo) < 1, "#d8efb0", 0.7)
        for _ in range(9):
            x, L = t.r.uniform(0, LARGO), t.r.uniform(24, 90)
            X = t.rel(x)
            q = (np.abs(X + np.sin(t.Y / 8)) < 2.4) & (t.Y > eixo + 10) & (t.Y < eixo + 10 + L)
            t.put(q, "#90b896", 0.5 * np.clip(1 - (t.Y - eixo - 10) / L, 0, 1))
    m = t.Y > 356 + (t.fbm(40, 60, 4, 12)[0] - 0.5) * 50
    folhagem(t, m, ["#050c08", "#0d1c12", "#1b3420"], "#7a8f48", 13)
    m = copa(t, 34, 21)
    folhagem(t, m, ["#040a06", "#0a1810", "#16301c"], "#4a6634", 22, 0.35)
    nevoa(t, 380, 60, "#4a6634", 0.75, 9)
    salva("amazonia-longe", t.quadro(11))

    t = Tela(LARGO, ALTO, volta=True, seed=8)
    for i, (x, w) in enumerate(((190, 30), (470, 22), (730, 38), (1000, 24), (1190, 32))):
        X = t.rel(x) + np.sin(t.Y / 50 + i * 2) * 6
        larg = w / 2 + np.clip((t.Y - 300) / 90, 0, 1) ** 2 * w * 1.1
        m = np.abs(X) < larg
        t.put(m, rampa(0.12 + X / w * 0.4 + (t.fbm(6, 90, 4, i) - 0.5) * 0.7, ["#030705", "#0a150e", "#17281a"]))
        t.put(m & ~t.sh(m, -1, 0), "#8a9a50", 0.5)
    cipo = np.zeros((t.h, t.w), bool)
    for _ in range(26):
        x, L, f = t.r.uniform(0, LARGO), t.r.uniform(90, 300), t.r.uniform(0, 6)
        P = [(x + math.sin(u * 5 + f) * 9 * u, 20 + L * u) for u in np.linspace(0, 1, 14)]
        cipo |= t.linha(P, t.r.choice([1, 2]))
        for px, py in P[4:]:
            if t.r.random() < 0.45:
                cipo |= t.poligono([(px, py), (px + 7, py + 3), (px + 1, py + 11), (px - 4, py + 5)])
    t.put(cipo, "#050c07")
    t.put(cipo & ~t.sh(cipo, 0, 1), "#6a8040", 0.45)
    chao = t.Y > 376 + (t.fbm(60, 60, 4, 14)[0] - 0.5) * 24
    folhas = chao.copy()
    for _ in range(70):
        x, y, L, a = t.r.uniform(0, LARGO), t.r.uniform(368, 392), t.r.uniform(22, 56), t.r.uniform(-2.7, -0.45)
        ponta = (x + math.cos(a) * L, y + math.sin(a) * L)
        mx, my = x + math.cos(a) * L * 0.55, y + math.sin(a) * L * 0.9
        eixo = [(x, y), (mx, my), (ponta[0], ponta[1] + L * 0.25)]
        folhas |= t.linha(eixo, 2)
        for u in np.linspace(0.2, 1, 9):
            fx, fy = (x + (mx - x) * u * 2, y + (my - y) * u * 2) if u < 0.5 else (mx + (eixo[2][0] - mx) * (u * 2 - 1), my + (eixo[2][1] - my) * (u * 2 - 1))
            for lado in (-1, 1):
                folhas |= t.poligono([(fx, fy), (fx + lado * 5, fy + 2), (fx + lado * 9, fy + 9 * (1.2 - u))])
    folhagem(t, folhas, ["#030705", "#08140c", "#122616"], "#7a8f48", 15, 0.45)
    m = copa(t, 12, 25, 22, 13)
    folhagem(t, m, ["#020503", "#071009", "#0f2012"], "#4a6634", 26, 0.35)
    for x, y in ((120, 356), (390, 368), (640, 350), (905, 362), (1130, 354)):
        for dx in (0, 7):
            t.put(np.hypot(t.rel(x + dx), t.Y - y) < 1.5, "#e8f090")
    nevoa(t, 390, 30, "#33502a", 0.8, 10)
    salva("amazonia-perto", t.quadro(11))

    def muro(t, alto):
        d, k = t.rachaduras(110, 24, 0.8, 0.8, alto)
        t.put(t.Y >= 0, rampa(0.28 + ((k * 7919) % 89) / 89 * 0.18 + (t.fbm(8, 8, 4, 22) - 0.5) * 0.7, ["#040705", "#0b120c", "#172014", "#2a3420", "#46502c"]))
        t.put(d < 1.8, "#020302", 0.7)
        # Raízes grossas que atravessam a terra.
        for i in range(7):
            y0 = i * 128 / 7
            eixo = y0 + np.sin(t.X / 1024 * 2 * math.pi * (3 + i % 3) + i * 2) * 11
            q = np.abs((t.Y - eixo + 64) % 128 - 64) if alto else np.abs(t.Y - eixo)
            r = q < 2 + (i % 3)
            t.put(r, rampa(0.5 - (t.Y - eixo) / 14 + (t.fbm(20, 3, 3, i) - 0.5) * 0.4, ["#0b0d08", "#2a2a1a", "#57502f"]))

    def superficie(t):
        dep = t.Y
        c = 9 + (t.fbm(22, 40, 3, 32)[0] - 0.5) * 12
        m = dep < c
        t.put(m, rampa(0.66 - dep / 20 + (t.fbm(4, 3, 3, 33) - 0.5) * 0.9, ["#081008", "#1c3018", "#3f5c26", "#7a8f3c", "#c8d070"]))
        t.put(dep < 1, "#f0f0a0", 0.7)
        t.put((dep >= c) & (dep < c + 2), "#020302", 0.8)
        raiz = np.zeros((t.h, t.w), bool)
        for _ in range(44):
            x, y, w = t.r.uniform(0, 1024), 9, t.r.choice([1, 2, 2, 4])
            fim = t.r.randint(10, 46)
            for s in range(fim):
                nx = x + t.r.uniform(-2.2, 2.2)
                raiz |= t.linha([(x, y), (nx, y + 1.4)], w if s < fim / 2 else 1)
                x, y = nx, y + 1.4
        t.put(raiz, "#15160d")
        t.put(raiz & ~t.sh(raiz, 1, 0), "#6e6a3c", 0.6)
        for _ in range(26):
            x, y = t.r.uniform(0, 1024), t.r.uniform(14, 70)
            q = np.hypot(t.rel(x) / 3, (t.Y - y) / 1.7) < 1
            t.put(q, "#d8ff9a" if t.r.random() < 0.4 else "#7fae4a", 0.85)
        ossos(t, ((330, 56), (800, 48)), ("#14180f", "#3c4430", "#8a8c68"))

    terreno("amazonia", muro, superficie, tabuas_de(["#080b06", "#1f2414", "#4a4a26", "#8f8a48"], "#e8e890", ["#050a05", "#1c3018", "#5c7a34"], 81, 80), pontas(["#040804", "#0f1c0e", "#26401c", "#5c7a34"], "#b0c060", 41, 1.15), tufos(["#081008", "#1f3a1a", "#4f7a2c", "#b0c860"], "#f0f0a0", 42, 420, 18), "#a8b860")

    # Dentro da mata fechada: troncos lado a lado, com frestas por onde passa o céu.
    t = Tela(1024, 608, volta=True, seed=16)
    for camada in range(2):
        for i in range(9):
            x = i * 1024 / 9 + camada * 60 + t.r.uniform(-18, 18)
            w = t.r.uniform(52, 92) if camada else t.r.uniform(66, 104)
            X = t.rel(x) + np.sin(t.Y / 512 * 2 * math.pi + i) * 9
            m = np.abs(X) < w / 2
            t.put(m, rampa(0.16 + camada * 0.08 + X / w * 0.4 + (t.fbm(7, 120, 5, i + camada * 9) - 0.5) * 0.9, ["#030604", "#0a140d", "#17271a", "#2c4028", "#4d5f34"]))
            t.put(m & ~t.sh(m, -1, 0), "#8a9a50", 0.4)
            t.put(m & ~t.sh(m, 1, 0), "#020302", 0.8)
    cip = np.zeros((t.h, t.w), bool)
    for _ in range(12):
        x, f = t.r.uniform(0, 1024), t.r.uniform(0, 6)
        cip |= t.linha([(x + math.sin(u * 12.566 + f) * 10, u * 608 * 1.0) for u in np.linspace(0, 1, 30)], 2)
    t.put(cip, "#060c07")
    t.put(cip & ~t.sh(cip, -1, 0), "#6a8040", 0.4)
    for x, y in ((170, 150), (560, 300), (850, 210), (380, 470)):
        for dx in (-7, 7):
            t.put(np.hypot(t.rel(x + dx) / 3.4, (t.Y - y) / 5) < 1, "#020302")
        t.put(np.hypot(t.rel(x) / 5, (t.Y - y - 17) / 8) < 1, "#020302")
    musgo = t.fbm(24, 60, 5, 54) > 0.63
    t.tinge(musgo, "#2c4a20", 0.6)
    t.C *= 0.74
    t.emenda(96)
    salva("amazonia-parede", t.quadro(9))

    # Maloca Vazia: palha trançada, esteios altos e redes sem ninguém.
    t = Tela(1024, 288, volta=True, seed=17)
    trama = np.sin(t.X / 1024 * 2 * math.pi * 128 + (t.Y // 9 % 2) * math.pi)
    t.put(t.Y >= 0, rampa(0.32 + trama * 0.12 + (t.fbm(40, 30, 5, 61) - 0.5) * 0.7, ["#0a0a06", "#231f12", "#4a3f22", "#80703a"]))
    t.put(t.Y % 36 < 2.4, "#0a0a06", 0.7)
    for n in range(4):
        X = t.rel(60 + n * 256)
        vao = (np.abs(X - 100) < 26) & (t.Y > 100) & (t.Y < 150)
        t.A[vao] = 0
        t.put((np.abs(X - 100) < 31) & (t.Y > 95) & (t.Y < 155) & ~vao, "#5c5030", 0.9)
        est = np.abs(X) < 9
        t.put(est, rampa(0.55 - np.abs(X + 2) / 16 + (t.fbm(4, 70, 3, 62) - 0.5) * 0.6, ["#0a0806", "#2c2114", "#5e4a28", "#9c8248"]))
        t.put(est & ((t.Y - 60) % 88 < 9), "#7a2a1c", 0.85)
        t.put(est & ~t.sh(est, -1, 0), "#e8d890", 0.5)
        rede = np.abs(t.Y - 150 - np.clip(1 - ((X - 128) / 118) ** 2, 0, 1) * 62) < 5 - np.abs(X - 128) / 40
        rede &= np.abs(X - 128) < 118
        t.put(rede, rampa(0.5 + (t.fbm(5, 5, 3, 63) - 0.5), ["#1a140c", "#5a4428", "#a88a50"]))
        t.put(rede & ~t.sh(rede, 0, 1), "#e8d890", 0.5)
    t.C *= np.clip(0.5 + t.Y / 420, 0, 0.95)[..., None]
    salva("amazonia-maloca", t.quadro(9))

    t = Tela(LARGO, 120, volta=True, seed=11)
    m = np.zeros((t.h, t.w), bool)
    for x0 in (130, 480, 800, 1120):
        for k in range(9):
            a = -2.75 + k * 0.28
            L = t.r.uniform(54, 92)
            ponta = (x0 + math.cos(a) * L, 126 + math.sin(a) * L)
            mx, my = x0 + math.cos(a) * L * 0.55, 124 + math.sin(a) * L * 0.86
            px, py = ponta[0], ponta[1] + L * 0.2
            m |= t.linha([(x0, 126), (mx, my), (px, py)], 2)
            for u in np.linspace(0.15, 1, 11):
                fx, fy = (x0 + (mx - x0) * u * 2, 126 + (my - 126) * u * 2) if u < 0.5 else (mx + (px - mx) * (u * 2 - 1), my + (py - my) * (u * 2 - 1))
                for lado in (-1, 1):
                    m |= t.poligono([(fx, fy), (fx + lado * 6, fy + 3), (fx + lado * 12, fy + 13 * (1.2 - u))])
    t.put(m, "#030604")
    t.put(m & ~t.sh(m, 0, 1), "#3a4a24", 0.8)
    salva("amazonia-frente", t.quadro(4))
    bruma("amazonia", ["#1f3a20", "#4a6a38", "#a0b068"], 0.46)


if __name__ == "__main__":
    alvo = sys.argv[1:] or ["sertao", "chico", "amazonia"]
    for nome in alvo:
        {"sertao": sertao, "chico": chico, "amazonia": amazonia}[nome]()
