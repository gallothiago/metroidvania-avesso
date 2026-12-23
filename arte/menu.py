"""Menus: fundo de pedra, molduras, linhas, espaços do equipamento, ícones e o retrato do Intocado."""

import math

import numpy as np
from PIL import Image

from base import SAIDA, Tela, membro, rampa, salva
from gente import ACO, AGUA, COURO, FOGO, OSSO, PAPEL, PELE, VERMELHO, VIVO, intocado

PEDRA = ["#050308", "#0e0a10", "#1d1720", "#33272f", "#54424a"]
OURO = ["#2e1c14", "#6b4632", "#b98a4c", "#ffd98a"]
CENTRO = 176


def fundo():
    """Nicho de capela, com o sol preto gravado atrás de quem é olhado."""
    t = Tela(640, 360, seed=3)
    X, Y = t.X, t.Y
    d, placa = t.rachaduras(60, 4, 0.8, 1.2)
    t.A[:] = 1
    t.C[:] = rampa(0.32 + (t.fbm(90, 90, 5, 5) - 0.5) * 0.6 + (placa % 5) * 0.025, PEDRA)
    t.put(d < 2.2, "#050308", 0.7)
    t.put((d >= 2.2) & (d < 3.6), "#54424a", 0.25)
    # Arco: colunas e volta de pedra.
    raio = np.hypot(X - CENTRO, Y - 120)
    dentro = ((np.abs(X - CENTRO) < 92) & (Y >= 120) | (raio < 92)) & (Y < 300)
    moldura = ((np.abs(X - CENTRO) < 106) & (Y >= 120) | (raio < 106)) & (Y < 306) & ~dentro
    ang = np.arctan2(Y - 120, X - CENTRO)
    junta = np.where(Y < 120, np.abs((ang * 9) % 1.5 - 0.75) > 0.7, Y.astype(int) % 30 < 2)
    t.put(moldura, rampa(0.45 + (X - CENTRO) / 400 + (t.fbm(20, 20, 4, 6) - 0.5) * 0.5, PEDRA))
    t.put(moldura & junta, "#050308", 0.8)
    t.put(moldura & (t.sh(dentro, 1, 0) | t.sh(dentro, -1, 0) | t.sh(dentro, 0, -1)), "#b98a4c", 0.55)
    t.put(moldura & ~t.sh(moldura, 0, 1) & (Y < 120), "#77666c", 0.6)
    t.put(dentro, rampa(0.14 + np.exp(-np.hypot(X - CENTRO, Y - 128) / 90) * 0.75 + (t.fbm(40, 60, 4, 7) - 0.5) * 0.25, ["#050308", "#120b12", "#2c1a22", "#573134", "#96564a"]))
    # O sol preto e os raios finos.
    s = np.hypot(X - CENTRO, Y - 118)
    a = np.arctan2(Y - 118, X - CENTRO)
    raios = (np.abs((a * 24 / (2 * math.pi)) % 1 - 0.5) < 0.09) & (s > 56) & (s < 70 + 12 * ((a * 24 / (2 * math.pi)).astype(int) % 2)) & dentro
    t.put(raios, "#b98a4c", 0.5)
    t.put((np.abs(s - 51) < 1.4) & dentro, "#e0b070", 0.8)
    t.put((s < 49) & dentro, "#050308", 0.75)
    # Degrau onde ele pisa, e velas dos dois lados.
    degrau = (np.abs(X - CENTRO) < 84) & (Y > 272) & (Y < 300)
    t.put(degrau, rampa(0.5 - (Y - 272) / 60 + (t.fbm(20, 8, 3, 8) - 0.5) * 0.4, PEDRA))
    t.put(degrau & ~t.sh(degrau, 0, 1), "#b98a4c", 0.6)
    for x, h in ((104, 20), (112, 12), (242, 15), (250, 24), (258, 10)):
        t.figura([([(x - 3, 274 - h), (x + 3, 274 - h), (x + 4, 276), (x - 4, 276)], OSSO, 0.2, 0.4)], contra="#ffd27a", forca=0.5)
        t.put(np.hypot((t.X - x) / 1.8, (t.Y - 268 + h) / 4) < 1, "#fffbe0")
        t.brilho(x, 268 - h, 13, "#8a4a14", 0.9)
    t.C *= np.clip(1.15 - np.hypot((X - 250) / 460, (Y - 160) / 290) * 0.75, 0.2, 1.1)[..., None]
    salva("menu-fundo", t.quadro(8))


def moldura():
    """Painel que estica: os cantos têm 24 pontos e o meio se repete."""
    t = Tela(96, 96, seed=5)
    X, Y = t.X, t.Y
    b = np.minimum(np.minimum(X, 95 - X), np.minimum(Y, 95 - Y))
    t.put(b >= 0, "#050308")
    t.put(b >= 5, "#0e0a10")
    t.put((b >= 1) & (b < 4), rampa(0.45 + (47 - Y) / 120, OURO))
    t.put(b == 1, "#d9a861", 0.35)
    t.put(b == 7, "#6b4632", 0.7)
    canto = lambda r: np.minimum(X, 95 - X) + np.minimum(Y, 95 - Y) < r
    t.put(canto(13) & (b >= 1), "#050308")
    t.put(canto(12) & (b >= 1), "#6b4632")
    dx, dy = np.minimum(X, 95 - X), np.minimum(Y, 95 - Y)
    losango = np.abs(dx - 7) + np.abs(dy - 7)
    t.put(losango < 9, "#050308")
    t.put(losango < 7.5, "#b98a4c")
    t.put(losango < 5, "#2e1c14")
    t.put(losango < 2.5, "#d2503a")
    for a, c in ((dx, dy), (dy, dx)):
        t.put((np.abs(c - 9 - (a - 14) * 0.0) < 1) & (a > 13) & (a < 22), "#b98a4c")
        t.put((np.hypot(a - 22, c - 9) < 1.8), "#ffd98a")
    salva("menu-painel", t.quadro(0))


def linhas():
    """Linha de lista: comum e escolhida."""
    q = []
    for viva in (0, 1):
        t = Tela(64, 32, seed=6)
        X, Y = t.X, t.Y
        b = np.minimum(np.minimum(X, 63 - X), np.minimum(Y, 31 - Y))
        t.put(b >= 0, "#050308")
        if viva:
            t.put(b >= 1, rampa(0.75 - np.abs(Y - 14) / 26, ["#2a0810", "#5a1219", "#97241f"]))
            t.put(b == 1, "#ffc766")
            for x in (4, 59):
                t.put(np.abs(X - x) + np.abs(Y - 15.5) < 3.6, "#ffd98a")
        else:
            t.put(b >= 1, "#1d1720")
            t.put(b == 1, "#33272f")
            t.put((Y == 1) & (b >= 1), "#54424a")
        q.append(t.quadro(0))
    salva("menu-linha", *q)


def espacos():
    """Espaço de item: comum, escolhido e adormecido."""
    q = []
    for tipo in range(3):
        t = Tela(60, 60, seed=7)
        X, Y = t.X, t.Y
        b = np.minimum(np.minimum(X, 59 - X), np.minimum(Y, 59 - Y))
        corte = np.minimum(X, 59 - X) + np.minimum(Y, 59 - Y)
        m = corte >= 7
        aro = m & ((b < 4) | (corte < 11))
        t.put(m, "#050308")
        t.put(m & ~aro, rampa(0.55 - np.hypot(X - 30, Y - 30) / 60 + (t.fbm(14, 14, 3, 8) - 0.5) * 0.3, [["#050308", "#15101a", "#2c2028"], ["#14060a", "#3a1218", "#6b2420"], ["#050308", "#0b0810", "#16121c"]][tipo]))
        t.put(aro & (b >= 1) & (corte >= 8), rampa(0.5 + (30 - Y) / 80, [OURO[:3], OURO[1:] + ["#fff2d2"], PEDRA[1:]][tipo]))
        t.put(m & ~aro & (t.sh(aro, 0, 1) | t.sh(aro, 1, 0)), "#050308")
        if tipo == 1:
            for x, y in ((30, 2), (30, 57), (2, 30), (57, 30)):
                t.put(np.abs(X - x) + np.abs(Y - y) < 4.5, "#fff2d2")
        q.append(t.quadro(0))
    salva("menu-espaco", *q)


def reduz(nome, lado, giro):
    """Encolhe e gira um desenho pronto, sem perder as beiradas."""
    im = Image.open(SAIDA / f"{nome}.png").convert("RGBA")
    im = im.crop(im.getbbox()).resize([v * 4 for v in im.crop(im.getbbox()).size], Image.NEAREST).rotate(giro, expand=True, resample=Image.BICUBIC)
    im = im.crop(im.getbbox())
    k = (lado - 6) / max(im.size)
    im = im.resize([max(1, round(v * k)) for v in im.size], Image.BOX)
    t = Tela(lado, lado)
    a = np.asarray(im, float)
    y, x = (lado - a.shape[0]) // 2, (lado - a.shape[1]) // 2
    t.C[y : y + a.shape[0], x : x + a.shape[1]] = np.clip((a[..., :3] - 10) * 1.25 + 14, 0, 255)
    forte = np.zeros((lado, lado), bool)
    forte[y : y + a.shape[0], x : x + a.shape[1]] = a[..., 3] > 100
    t.A[:] = forte
    t.contorno(forte)
    return t.quadro(4)


def dobra(q):
    """Dobra um desenho arredondando os degraus (Scale2x)."""
    P = np.pad(q, ((1, 1), (1, 1), (0, 0)), "edge")
    c, u, d, l, r = P[1:-1, 1:-1], P[:-2, 1:-1], P[2:, 1:-1], P[1:-1, :-2], P[1:-1, 2:]
    ig = lambda a, b: (a == b).all(-1)
    s = np.zeros((q.shape[0] * 2, q.shape[1] * 2, 4), "uint8")
    for oy, ox, a, b, e, f in ((0, 0, l, u, d, r), (0, 1, u, r, l, d), (1, 0, d, l, r, u), (1, 1, r, d, u, l)):
        s[oy::2, ox::2] = np.where((ig(a, b) & ~ig(a, e) & ~ig(b, f))[..., None], a, c)
    return s


ARMAS = ["espada", "machado", "lanca", "foice", "faca", "arpao", "chicote", "arco", "forcado", "espadao", "borduna", "peixeiras", "marreta", "baladeira", "remo"]


def armas():
    salva("icones-armas", *[reduz(f"arma-{a}", 52, 45) for a in ARMAS])
    for a in ARMAS:
        salva(f"grande-{a}", dobra(np.asarray(Image.open(SAIDA / f"arma-{a}.png").convert("RGBA"))))


def itens():
    quadros = []

    def novo(partes, extra=None, **k):
        t = Tela(52, 52, seed=len(quadros))
        if partes:
            t.figura(partes, 80 + len(quadros), contra="#ffe0b0", forca=0.6, desl=(26, 26), **k)
        if extra:
            extra(t, t.X - 26, t.Y - 26)
        quadros.append(t.quadro(5))

    cordao = (membro([(-9, -10), (-13, -20), (0, -23), (13, -20), (9, -10)], [1.6, 1.6]), COURO, 0.4, 0.3)
    elipse = lambda x, y, a, b, n=22: [(x + math.cos(k) * a, y + math.sin(k) * b) for k in np.linspace(0, 6.28, n)]
    MOGNO = ["#1a0c0a", "#4a221a", "#8a4a30", "#d08a58"]

    # Figa: o punho fechado, com o polegar entre os dedos.
    def figa(t, X, Y):
        for x in (-6, -1, 5):
            t.put((np.abs(X - x) < 0.7) & (Y > -6) & (Y < 4), "#1a0c0a")
        t.figura([(elipse(-3, -8, 3.4, 5), MOGNO, 0.5, 0.2)], 3, contra="#ffe0b0", desl=(26, 26))

    novo([cordao, ([(-7, 5), (7, 5), (6, 21), (-6, 21)], MOGNO, 0.2, 0.5), ([(-11, -6), (-6, -11), (8, -11), (11, -5), (10, 6), (5, 10), (-8, 10), (-12, 3)], MOGNO, 0.25, 0.5), ([(-7, 13), (7, 13), (7, 16), (-7, 16)], OSSO, 0.3, 0.3)], figa)

    # Santinho: o rosto apagou.
    def santinho(t, X, Y):
        t.put((np.abs(X) < 11) & (np.abs(Y) < 16), "#5a3a2c")
        t.put((np.abs(X) < 10) & (np.abs(Y) < 15), rampa(0.9 - np.hypot(X, Y + 5) / 26, ["#22343a", "#5a6a5c", "#cdb98a"]))
        t.put(np.abs(np.hypot(X, Y + 6) - 8) < 1, "#ffd98a")
        t.put(np.hypot(X / 0.8, Y + 5) < 5, "#f3e2b8")
        t.put((np.abs(X) < 3 + (Y + 1) * 0.45) & (Y > 0) & (Y < 15), "#97241f")

    novo([([(-14, -19), (13, -20), (14, 19), (-13, 20)], PAPEL, 0.4, 0.4)], santinho)

    # Concha espiralada.
    def concha(t, X, Y):
        a, r = np.arctan2(Y - 2, X - 2), np.hypot(X - 2, Y - 2)
        t.put((np.abs((r / 5 - a / 6.28) % 1 - 0.5) < 0.1) & (t.A > 0) & (r < 17), "#6b4a5e", 0.85)

    novo([([(-19, 13), (-12, -6), (0, -16), (13, -12), (18, 2), (12, 15), (-2, 19)], ["#4a3448", "#9c7c84", "#e0c4b0", "#fff2e2"], 0.2, 0.4)], concha)

    # Patuá: saquinho costurado.
    def patua(t, X, Y):
        for k in range(-3, 4):
            t.put((np.abs(X - k * 4) < 0.7) & (np.abs(Y + 5 + (k % 2)) < 2), "#d8c8ac")
        t.put((np.abs(X) + np.abs(Y - 7) < 6) & (np.abs(X) + np.abs(Y - 7) > 3.6), "#d2503a")

    novo([cordao, ([(-13, -9), (13, -10), (15, 14), (8, 20), (-9, 20), (-15, 13)], COURO, 0.2, 0.7)], patua)

    def medalha(t, X, Y):
        t.put(np.abs(np.hypot(X, Y - 4) - 11) < 0.9, "#6b4632")
        t.put((np.abs(X) < 1.6) & (np.abs(Y - 4) < 8) | (np.abs(Y - 1) < 1.6) & (np.abs(X) < 5), "#2e1c14")

    novo([cordao, (elipse(0, 4, 15, 15), OURO, 0.35, 0.5)], medalha)

    def luz(t, X, Y):
        m = (np.hypot(X / 1.1, Y - 7) < 10) & (Y > -1)
        t.put(m, rampa(1.1 - np.hypot(X, Y - 9) / 13, FOGO))
        t.put((np.abs(X + 6) < 1) & (np.abs(Y - 6) < 5), "#ffffff", 0.8)
        t.brilho(26, 34, 16, "#8a4a14", 0.5)

    novo([(elipse(0, 7, 14, 14), ["#1d2c34", "#46687a", "#9fc0c0", "#e4f0ec"], 0.1, 0.3), ([(-5, -14), (5, -14), (5, -5), (-5, -5)], ["#1d2c34", "#46687a", "#9fc0c0", "#e4f0ec"], 0.3, 0.3), ([(-6, -20), (6, -20), (5, -13), (-5, -13)], COURO, 0.4, 0.4)], luz)

    def fragmento(t, X, Y):
        for p in (((-4, -18), (0, 2), (-9, 14)), ((0, 2), (12, 4))):
            t.put(t.linha([(26 + x, 26 + y) for x, y in p]), "#e4f7f0", 0.8)
        t.brilho(26, 26, 14, "#1d5a55", 0.6)

    novo([([(-4, -21), (9, -12), (15, 5), (4, 20), (-10, 16), (-14, -3)], ["#0a1a22", "#1d4a50", "#4a9a90", "#c0f0e0"], 0.2, 0.7)], fragmento)

    # Salto: duas pegadas de vento subindo.
    def salto(t, X, Y):
        for k, c in ((8, "#5a8c98"), (-4, "#b9d0c8")):
            t.put((np.abs(Y - k - np.abs(X) * 0.7 + 6) < 2.2) & (np.abs(X) < 14), c)
        for x in (-9, 0, 9):
            t.put((np.abs(X - x) < 0.8) & (Y > 13) & (Y < 20 - abs(x) * 0.3), "#5a8c98")

    novo([], salto)

    def mergulho(t, X, Y):
        for k in range(3):
            t.put((np.abs(Y + 9 - k * 10 - np.sin(X / 4 + k) * 2.4) < 1.7) & (np.abs(X) < 19 - k * 3), ["#b9d0c8", "#5a8c98", "#24465a"][k])
        for x, y, r in ((-6, -18, 2.4), (5, -16, 1.6), (9, -21, 1.8)):
            t.put(np.abs(np.hypot(X - x, Y - y) - r) < 0.8, "#b9d0c8")

    novo([], mergulho)

    def mapa(t, X, Y):
        for p, c in ((((-13, 8), (-5, 2), (2, 6), (12, -8)), "#97241f"), (((-12, -9), (-4, -6), (3, -11)), "#35607a")):
            t.put(t.linha([(26 + x, 26 + y) for x, y in p], 2), c)
        for x in (-6, 6):
            t.put((np.abs(X - x) < 0.7) & (t.A > 0), "#85705a", 0.8)

    novo([([(-19, -14), (-6, -17), (6, -13), (19, -16), (19, 14), (6, 17), (-6, 13), (-19, 16)], PAPEL, 0.3, 0.5)], mapa)

    # Olho fechado: poder que ainda dorme.
    def olho(t, X, Y):
        curva = 4 - (X / 17) ** 2 * 9
        t.put((np.abs(Y - curva) < 1.4) & (np.abs(X) < 17), "#54424a")
        for x in (-11, -5, 1, 7, 12):
            base = 4 - (x / 17) ** 2 * 9
            t.put(t.linha([(26 + x, 27 + base), (26 + x * 1.2, 33 + base)]), "#54424a")

    novo([], olho)

    def bilhete(t, X, Y):
        for k in range(6):
            t.put((np.abs(Y + 10 - k * 4) < 0.7) & (X > -9) & (X < 9 - (k * 5) % 7), "#5a3a2c", 0.8)

    novo([([(-14, -18), (10, -19), (15, -13), (13, 18), (-13, 19)], PAPEL, 0.3, 0.5)], bilhete)
    # Visita: um corpo aberto no peito, com alguém espiando de dentro.
    def visita(t, X, Y):
        dentro = np.hypot(X / 0.62, Y - 4) < 11
        t.put(dentro, rampa(1.15 - np.hypot(X, Y - 4) / 14, ["#1a0a3a", "#4a2a8a", "#a98cff", "#f0e6ff"]))
        for x in (-3, 3):
            t.put(np.hypot((X - x) / 0.8, Y - 2) < 1.8, "#050308")
        t.brilho(26, 30, 17, "#4a2a8a", 0.8)

    novo([([(-15, 21), (-14, 0), (-7, -7), (7, -7), (14, 0), (15, 21)], ["#0a0812", "#241c34", "#4a3c62", "#8a78a8"], 0.12, 0.5), (elipse(0, -14, 7, 8), ["#0a0812", "#241c34", "#4a3c62", "#8a78a8"], 0.25, 0.5)], visita)

    # Sombra: o contorno de alguém na parede, com a borda ainda em brasa.
    def sombra(t, X, Y):
        corpo = (np.hypot(X, Y + 11) < 6.5) | ((np.abs(X) < 6 + np.clip(Y + 6, 0, 8) * 0.5) & (Y > -6) & (Y < 20))
        borda = t.sh(corpo, 2, 0) | t.sh(corpo, -2, 0) | t.sh(corpo, 0, -2) | t.sh(corpo, 1, -1)
        t.put(borda & (Y < 20), rampa(0.35 + (20 - Y) / 60 + t.fbm(4, 4, 3, 5) * 0.4, FOGO))
        t.put(corpo, "#050308")
        t.brilho(26, 26, 20, "#7a2a0a", 0.7)

    novo([([(-19, -20), (19, -20), (19, 21), (-19, 21)], ["#1a1014", "#33242a", "#54424a"], 0.1, 0.5)], sombra)

    # Voz: uma boca aberta, e a onda que sai dela.
    def voz(t, X, Y):
        t.put(np.hypot((X + 9) / 1.0, Y / 1.25) < 8.5, "#97241f")
        t.put(np.hypot((X + 9) / 1.0, Y / 1.25) < 5.6, "#12060a")
        t.put((np.abs(Y + 5.4) < 1.4) & (np.abs(X + 9) < 4), "#e4e2dc")
        for k, c in ((10, "#f0e6ff"), (17, "#a98cff"), (24, "#4a2a8a")):
            t.put((np.abs(np.hypot(X + 9, Y) - k - 3) < 1.3) & (X > -4) & (np.abs(Y) < (X + 9) * 0.75), c)
        t.brilho(30, 26, 18, "#2e1a5a", 0.6)

    novo([], voz)

    # Escalada: três sulcos de unha descendo a pedra.
    def escalada(t, X, Y):
        for k in range(4):
            x = -10 + k * 6
            t.put(t.linha([(26 + x, 10 + abs(k - 1) * 2), (26 + x - 3, 26), (26 + x - 2, 42 - k * 3)], 2), "#050308")
            t.put(t.linha([(27.5 + x, 10 + abs(k - 1) * 2), (27.5 + x - 3, 26)]), "#b9d0c8")

    novo([([(-19, -20), (17, -21), (20, 6), (15, 21), (-17, 20), (-21, -4)], ["#0e1a12", "#24382a", "#4a6a4a", "#8aa87a"], 0.15, 0.5)], escalada)

    # Sombra Atrasada: alguém que golpeia, e a sombra que ainda vai golpear.
    def atraso(t, X, Y):
        for dx, c, luz in ((9, "#2e1a5a", "#a98cff"), (-7, "#d8c8ac", "#fff2d2")):
            corpo = (np.hypot(X - dx, Y + 10) < 5) | ((np.abs(X - dx) < 4 + np.clip(Y + 5, 0, 7) * 0.4) & (Y > -5) & (Y < 19))
            corpo |= t.linha([(26 + dx, 24), (26 + dx - 10, 15)], 3)
            t.put(corpo, c)
            t.put(corpo & ~t.sh(corpo, 1, 0), luz)
            t.put(t.linha([(26 + dx - 10, 15), (26 + dx - 13, 4)], 2), luz)
        t.brilho(35, 27, 16, "#4a2a8a", 0.7)

    novo([], atraso)

    # Passo Avesso: o pé que já está do outro lado da grade.
    def passo(t, X, Y):
        for k in range(3):
            c = ("#2e1a5a", "#6a4ab8", "#f0e6ff")[k]
            dx = -13 + k * 11
            m = (np.hypot(X - dx, Y + 11) < 4.5) | t.linha([(26 + dx, 20), (24 + dx, 31)], 7) | t.linha([(24 + dx, 31), (31 + dx, 38), (29 + dx, 46)], 3) | t.linha([(24 + dx, 31), (16 + dx, 38), (10 + dx, 37)], 3)
            t.put(m, c)
        for x in (-4, 4):
            t.put(np.abs(X - x) < 1.6, "#050308")
            t.put(np.abs(X - x) < 0.6, "#a98cff")

    novo([], passo)
    salva("icones-itens", *quadros)


def retrato():
    salva("intocado-grande", intocado(0, 3), intocado(1, 3))


if __name__ == "__main__":
    fundo()
    moldura()
    linhas()
    espacos()
    armas()
    itens()
    retrato()
