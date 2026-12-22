"""Quem anda pelo jogo: o Intocado, o Hospedeiro, os moradores, e as armas que eles usam."""

import math
import random

import numpy as np

from base import Tela, membro, rampa, salva

MANTO = ["#0a0912", "#191725", "#2c283c", "#494258", "#776a7c"]
VERMELHO = ["#2a0810", "#5a1219", "#97241f", "#d2503a"]
ACO = ["#1b1c28", "#4a4c5c", "#8f929f", "#e4e2dc"]
COURO = ["#1a1016", "#3a2424", "#66443a", "#96705a"]
PELE = ["#1a1118", "#4a2f30", "#8a6248", "#c99a74"]
CARNE = ["#15111a", "#3b3340", "#86787c", "#d6c6b4"]
VIVO = ["#22060e", "#5c0f1a", "#a3242a", "#e85a45"]
TRAPO = ["#0c0b14", "#211c2a", "#3a3140", "#5e4e58"]
OSSO = ["#4a3f40", "#8c7c70", "#d8c8ac", "#fff2d2"]
PAPEL = ["#3d2f2a", "#85705a", "#cdb98a", "#f3e2b8"]
FOGO = ["#a33d18", "#f0852e", "#ffd27a", "#fffbe0"]
MADEIRA_NEGRA = ["#080608", "#1d1413", "#3a2820", "#694c38"]
AGUA = ["#0c1428", "#1d3a55", "#46687a", "#9fc0c0"]

# ---------------------------------------------------------------- Intocado
LARGURA, ALTURA = 104, 72


def cachecol(x, y, comprimento, onda, fase, cai):
    """Pano vermelho que voa para trás: largo no pescoço, ondulado, e partido em duas pontas."""
    cima, baixo = [], []
    for n in range(13):
        u = n / 12
        px = x - comprimento * u
        py = y + math.sin(fase + u * 6.6) * onda * u**0.7 + cai * u**1.4
        meia = 3.6 + math.sin(u * 3.1 + 0.4) * 1.3 - u * 1.4
        cima.append((px, py - meia))
        baixo.append((px, py + meia))
    fx, fy = cima[-1][0], (cima[-1][1] + baixo[-1][1]) / 2
    return cima + [(fx - 7, fy - 4), (fx + 1, fy), (fx - 4, fy + 6)] + baixo[::-1]


def intocado(i, vezes=1):
    """Com `vezes`, pinta o mesmo quadro maior e com mais detalhe, para a tela de equipamento."""
    t = Tela(LARGURA * vezes, ALTURA * vezes, seed=i)
    cx, PES, E = LARGURA * vezes / 2, 66 * vezes, 0.9 * vezes
    if i == 12:
        # Rolamento: tudo enrolado em volta do centro do corpo.
        roda = [(math.cos(a) * 17, math.sin(a) * 16) for a in np.linspace(0, 6.28, 18)]
        partes = [
            (cachecol(-6, -8, 20, 3, 1, 10), VERMELHO, 0.2, 0.4),
            (roda, MANTO, 0.14, 0.6),
            ([(-13, 2), (-4, 13), (6, 14), (0, 6), (-6, -3)], MANTO, 0.0, 0.4),
            ([(2, -14), (12, -9), (15, 1), (8, 4), (0, -4)], MANTO, 0.3, 0.4),
            ([(-3, -6), (8, 5), (6, 9), (-6, -1)], VERMELHO, 0.35, 0.4),
            ([(6, 6), (13, 5), (11, 11), (5, 13)], COURO, 0.3, 0.3),
        ]
        t.figura(partes, 60, desl=(cx, PES - 20), escala=E)
        return t.quadro(6)
    if i == 14:
        partes = [
            (cachecol(4, -7, 34, 2, 0.4, 5), VERMELHO, 0.15, 0.4),
            ([(-34, -4), (-26, -9), (-24, -3), (-32, 0)], COURO, 0.2, 0.3),
            ([(-30, -5), (-14, -12), (6, -13), (18, -9), (20, 0), (-28, 0)], MANTO, 0.12, 0.6),
            ([(-12, -11), (4, -14), (14, -11), (4, -7)], MANTO, 0.32, 0.4),
            ([(12, -10), (20, -14), (30, -11), (33, -4), (28, 0), (14, 0)], MANTO, 0.3, 0.4),
            ([(16, -2), (26, -3), (42, 0), (20, 1)], COURO, 0.4, 0.3),
        ]
        t.figura(partes, 60, desl=(cx - 2, PES + 1), escala=E)
        rosto = t.poligono([(cx + 21, PES - 9), (cx + 27, PES - 7), (cx + 27, PES - 2), (cx + 22, PES - 2)])
        t.put(rosto, [5, 3, 9])
        return t.quadro(6)

    correndo = 2 <= i <= 7
    k = i - 2
    f = k / 6 * 2 * math.pi
    lean, bob, tras, sobe = 0, 0, 0, 0
    # Cada perna: (joelho, pé), em relação ao quadril.
    frente, atras = [(3, 9), (4, 18)], [(-4, 9), (-6, 18)]
    pano = (25, 3, i * 1.5, 13)
    if i == 1:
        bob = -1.2
    if correndo:
        lean, tras, sobe = 7, 13 + 3 * math.sin(f * 2), 6 + 2 * math.cos(f * 2)
        bob = -1.6 * abs(math.sin(f + 0.5))

        def perna(a):
            pe_x, pe_y = math.cos(a) * 14, 18 - max(0, -math.sin(a)) * 11
            return [((pe_x * 0.45) + 5, 9 - max(0, -math.sin(a)) * 3), (pe_x, pe_y)]

        frente, atras = perna(f), perna(f + math.pi)
        pano = (40, 5.5, f, -1)
    elif i == 8:
        lean, tras, frente, atras = 3, 4, [(8, 5), (4, 13)], [(-3, 9), (-9, 17)]
        pano = (32, 5, 1, 20)
    elif i == 9:
        lean, tras, sobe, frente, atras = 2, 9, 14, [(7, 7), (8, 16)], [(-5, 8), (-3, 17)]
        pano = (32, 5, 2, -24)
    elif i == 10:
        lean, tras, frente, atras = -5, -2, [(5, 9), (8, 18)], [(-7, 9), (-9, 18)]
        pano = (28, 5, 0.6, 9)
    elif i == 11:
        lean, tras, frente, atras, bob = 10, 13, [(13, 9), (15, 18)], [(-6, 9), (-15, 18)], 2
        pano = (40, 6, 2.4, 0)
    elif i == 13:
        lean, tras, frente, atras = -9, -6, [(6, 8), (10, 17)], [(-3, 9), (-6, 18)]
        pano = (28, 6, 3.4, -9)
    elif i == 15:
        lean, tras = -3, 1
        pano = (25, 3, 0.4, 12)

    q = -18 + bob  # altura do quadril
    s = lambda y: lean * (q - y) / 24  # quanto o corpo já se inclinou nesta altura

    def perna_de(p, x0, cores, tom):
        (jx, jy), (px, py) = p
        pe = (px, q + py) if not bob else (px, min(-0.5, q + py - bob))
        return [
            (membro([(x0, q - 2), (jx + x0 * 0.3, q + jy), (pe[0], pe[1] - 3)], [8, 6.5, 5]), cores, tom, 0.4),
            ([(pe[0] - 3, pe[1] - 6), (pe[0] + 3, pe[1] - 6), (pe[0] + 8, pe[1] - 1), (pe[0] + 8, pe[1] + 1), (pe[0] - 3, pe[1] + 1)], COURO, tom + 0.1, 0.3),
        ]

    b = -36 + bob
    capa = [(-6 + s(b), b - 3), (-13 + s(b + 14), b + 12), (-19 - tras * 0.6, b + 21 - sobe * 0.5)]
    capa += [(-30 - tras, b + 34 - sobe), (-22 - tras * 0.7, b + 30 - sobe * 0.7), (-20 - tras * 0.6, b + 36 - sobe * 0.6)]
    capa += [(-13 - tras * 0.3, b + 30 - sobe * 0.3), (-7 - tras * 0.1, b + 35), (2, b + 18), (5 + s(b), b - 2)]
    corpo = [(-7 + s(b), b - 3), (7 + s(b), b - 4), (10 + s(b + 9), b + 9), (9, b + 21), (5, b + 25), (1, b + 21), (-5, b + 26), (-9, b + 21), (-9 + s(b + 9), b + 9)]
    hx, hy = s(b - 8) * 1.25, b - 10
    if i == 15:
        hy += 0.5
    capuz = [(-9, -6), (-4, -12), (3, -12), (9, -6), (10, 0), (6, 5), (-6, 6), (-11, 2)]
    gola = [(-9 + s(b), b - 6), (8 + s(b), b - 7), (10 + s(b), b - 2), (5 + s(b), b + 1), (-7 + s(b), b + 1), (-11 + s(b), b - 2)]
    partes = [
        (cachecol(-6 + s(b), b - 3, *pano), VERMELHO, 0.2, 0.5),
        *perna_de(atras, -4, COURO, 0.05),
        (capa, MANTO, 0.05, 0.5),
        *perna_de(frente, 4, COURO, 0.2),
        (corpo, MANTO, 0.22, 0.45),
        ([(-8 + s(b + 13), b + 12), (9 + s(b + 13), b + 11), (9 + s(b + 15), b + 14), (-8 + s(b + 15), b + 15)], COURO, 0.3, 0.3),
        ([(hx + x, hy + y) for x, y in capuz], MANTO, 0.3, 0.35),
        (gola, VERMELHO, 0.3, 0.4),
        ([(3 + s(b), b), (9 + s(b), b - 2), (12 + s(b), b + 3), (6 + s(b), b + 6)], MANTO, 0.42, 0.3),
    ]
    t.figura(partes, 60, desl=(cx - 1, PES), escala=E)
    ax, ay = cx - 1 + hx * E, PES + hy * E
    rosto = t.poligono([(ax + x * vezes, ay + y * vezes) for x, y in ((1, -7), (6.5, -6), (7.4, 0), (4, 3.4), (0, 1.6))])
    t.put(rosto, [5, 3, 9])
    if i != 13:
        t.put((np.abs(t.X - round(ax + 4.6 * vezes)) < vezes) & (np.abs(t.Y - round(ay - 2 * vezes)) < 0.6 * vezes), "#ffe2b0")
    # Chama pequena na cintura.
    lx, ly = cx + (1 + s(b + 15)) * E, PES + (b + 15) * E
    t.put(np.hypot(t.X - lx, (t.Y - ly) * 0.9) < 2.5 * vezes, "#ffbf5a")
    t.put(np.hypot(t.X - lx, t.Y - ly) < 1.2 * vezes, "#fff0c0")
    t.brilho(lx, ly, 7 * vezes, "#8a4a14", 0.55)
    if i == 13:
        t.put(np.hypot(t.X - cx - 2, t.Y - PES + 26) < 2.6, "#d2503a")
    return t.quadro(6)


# ---------------------------------------------------------------- Hospedeiro
HL, HA, HPES = 128, 108, 102


def hospedeiro(i):
    t = Tela(HL, HA, seed=30 + i)
    cx = HL / 2
    andando = i < 4
    aviso = i in (4, 5)
    golpe, volta, dor = i == 6, i == 7, i == 8
    lean = {4: -5, 5: -6, 6: 14, 7: 17, 8: -10}.get(i, 4)
    desce = {6: 3, 7: 10}.get(i, 1.2 if i in (1, 3) else 0)
    q = -26 + desce
    s = lambda y: lean * (q - y) / 26
    f = i / 4 * 2 * math.pi
    if andando:
        pes = [(math.cos(f) * 11, max(0, math.sin(f)) * 4), (-math.cos(f) * 11, max(0, -math.sin(f)) * 4)]
    else:
        pes = [(13, 0), (-11, 0)] if golpe or volta else [(8, 0), (-9, 0)]

    def perna(n, tom):
        px, alto = pes[n]
        x0 = (3, -3)[n]
        joelho = (x0 + px * 0.5 + 4, q + 12)
        return [
            (membro([(x0, q - 3), joelho, (px, -3 - alto)], [9, 6, 4.5]), CARNE, tom, 0.6),
            ([(px - 3, -5 - alto), (px + 2, -5 - alto), (px + 9, 0 - alto), (px - 3, 0 - alto)], CARNE, tom - 0.05, 0.4),
        ]

    o = -50 + desce  # altura dos ombros
    os_ = s(o)

    def braco(ombro, cotovelo, mao, tom, garra):
        partes = [(membro([ombro, cotovelo, mao], [7, 5.5, 4]), CARNE, tom, 0.5)]
        for n in range(4):
            a = garra + (n - 1.5) * 0.3
            L = 17 - abs(n - 1.5) * 3
            ponta = (mao[0] + math.cos(a) * L, mao[1] + math.sin(a) * L)
            partes.append((membro([mao, ((mao[0] + ponta[0]) / 2 + 1, (mao[1] + ponta[1]) / 2 - 1), ponta], [2.6, 2, 0.6]), OSSO, tom * 0.6, 0.3))
        return partes

    pend = math.sin(f) * 4 if andando else 0
    longe = braco((os_ - 8, o + 3), (os_ - 14 - pend, o + 18), (os_ - 12 - pend * 1.6, o + 32), 0.0, 1.7)
    if aviso:
        perto = braco((os_ + 9, o + 3), (os_ - 5, o - 15), (os_ - 12 + (i - 4) * 2, o - 30), 0.3, -2.4)
    elif golpe:
        perto = braco((os_ + 9, o + 3), (os_ + 21, o + 7), (os_ + 33, o + 14), 0.3, 0.35)
    elif volta:
        perto = braco((os_ + 9, o + 3), (os_ + 15, o + 18), (os_ + 19, o + 31), 0.25, 1.2)
    elif dor:
        perto = braco((os_ + 9, o + 3), (os_ + 21, o - 4), (os_ + 28, o - 14), 0.25, -0.9)
    else:
        perto = braco((os_ + 9, o + 3), (os_ + 16 + pend, o + 16), (os_ + 17 + pend * 1.6, o + 31), 0.25, 1.35)

    saia = [(-9 + s(q - 12), q - 12), (9 + s(q - 12), q - 13), (11, q + 2), (13, q + 14), (6, q + 7), (3, q + 17), (-2, q + 8), (-7, q + 16), (-10, q + 5)]
    tronco = [(os_ - 10, o + 1), (os_ - 1, o - 4), (os_ + 10, o), (os_ + 12, o + 9), (s(q - 6) + 8, q - 5), (s(q - 6) - 6, q - 5), (os_ - 12, o + 13)]
    hx, hy = os_ * 1.2 + 2, o - 8
    cabeca = [(-8, 5), (-9, -3), (-5, -9), (1, -8), (3, -4), (6, -8), (9, -3), (8, 3), (4, 8), (-3, 9)]
    partes = [*longe, *perna(1, 0.0), *perna(0, 0.15), (tronco, CARNE, 0.18, 0.6), (saia, TRAPO, 0.12, 0.6), ([(hx + x, hy + y) for x, y in cabeca], CARNE, 0.28, 0.4), *perto]
    esc = 0.86
    ox = cx
    tot = t.figura(partes, 63, contra="#e0b090", forca=0.7, desl=(ox, HPES), escala=esc)
    P = lambda x, y: (ox + x * esc, HPES + y * esc)

    # O Hóspede sai pela cabeça aberta.
    aberto = 1.25 if aviso or golpe else 0.75 if volta else 1.0
    chifre = np.zeros((t.h, t.w), bool)
    r = random.Random(i)
    for a, L, b in ((-2.3, 13, -1.6), (-1.95, 27, -0.5), (-1.5, 17, 0.9), (-1.0, 22, 1.3)):
        x, y = P(hx + (a + 1.55) * 5, hy - 6)
        a += math.sin(i * 1.7 + a * 3) * 0.14 - lean * 0.012
        for n in range(int(L * aberto)):
            curva = a + b * n / L + math.sin(n * 0.42 + a * 5 + i) * 0.55
            nx, ny = x + math.cos(curva), y + math.sin(curva)
            chifre |= t.linha([(x, y), (nx, ny)], 3 if n < L * 0.45 else 2 if n < L * 0.8 else 1)
            x, y = nx, ny
    t.contorno(chifre, "#040208", 0.9)
    topo = P(0, hy - 6)[1]
    t.put(chifre, rampa(0.12 + (t.fbm(4, 6, 2, 65) - 0.4) + (topo - t.Y) / 40, VIVO))
    t.put(chifre & ~t.sh(chifre, -1, 0), "#ff9a6a", 0.45)
    fenda = t.poligono([P(hx - 2, hy - 7), P(hx + 4, hy - 6), P(hx + 2.5, hy + 2), P(hx, hy + 2)])
    t.put(fenda, "#5c0f1a")
    olho = P(hx + 4.5, hy + 0.5)
    t.put(np.hypot(t.X - olho[0], t.Y - olho[1]) < (2.1 if aviso or golpe else 1.5), "#ffdf90")
    # Peito aceso entre as costelas.
    px, py = P(s(o + 11) + 2, o + 11)
    peito = np.hypot((t.X - px) / 5, (t.Y - py) / 6.6)
    t.put(peito < 1, rampa(1.02 - peito, VIVO + ["#ffe0a0"]))
    for n in range(4):
        t.put((np.abs(t.Y - (py - 5 + n * 3.3) - np.abs(t.X - px) * 0.35) < 0.6) & (np.abs(t.X - px) < 6), "#cdb9a0", 0.85)
    veia = np.zeros((t.h, t.w), bool)
    for _ in range(9):
        x, y = px + r.uniform(-6, 8), py + r.uniform(-4, 8)
        for _ in range(13):
            nx, ny = x + r.uniform(-1.6, 1.6), y + 1.3
            veia |= t.linha([(x, y), (nx, ny)])
            x, y = nx, ny
    t.put(veia & tot, "#a52a2c", 0.75)
    luz = 1.6 if aviso or golpe else 1.0
    t.brilho(olho[0], olho[1], 9, "#78220e", luz)
    t.brilho(px, py, 13, "#4a0a06", luz)
    return t.quadro(6)


# ---------------------------------------------------------------- Moradores
ML, MA, MPES = 88, 88, 86


def morador(quem, folego):
    t = Tela(ML, MA, seed=quem)
    cx = ML / 2
    r = folego * 1.3
    if quem == 3:
        radio(t, folego)
        return t.quadro(6)
    botas = lambda c: [
        ([(-9, -26), (-1, -26), (-2, -3), (-9, -3)], c, 0.05, 0.4),
        ([(1, -26), (9, -26), (8, -3), (2, -3)], c, 0.2, 0.4),
        ([(-10, -6), (-1, -6), (0, 0), (-10, 0)], COURO, 0.05, 0.3),
        ([(2, -6), (9, -6), (13, 0), (2, 0)], COURO, 0.2, 0.3),
    ]
    if quem == 0:
        # Ferreira: ombros largos, avental queimado, martelo no ombro, brasa no pano da cabeça.
        partes = [
            *botas(TRAPO),
            (membro([(-13, -47 + r), (-18, -36 + r), (-13, -25 + r)], [9, 8, 6]), PELE, 0.1, 0.4),
            ([(-13, -52 + r), (12, -53 + r), (14, -40 + r), (11, -22), (-11, -22), (-14, -40 + r)], ["#0b1018", "#182836", "#2c4654", "#5a7880"], 0.15, 0.5),
            ([(-8, -46 + r), (9, -47 + r), (12, -26), (10, -8), (4, -11), (0, -7), (-6, -11), (-10, -8), (-11, -26)], COURO, 0.12, 0.6),
            ([(-8, -30 + r), (10, -31 + r), (10, -28 + r), (-8, -27 + r)], COURO, 0.5, 0.3),
            ([(-7, -57 + r), (-6, -66 + r), (0, -70 + r), (7, -67 + r), (9, -60 + r), (6, -53 + r), (-3, -52 + r)], PELE, 0.2, 0.35),
            ([(-9, -62 + r), (-7, -71 + r), (1, -75 + r), (8, -71 + r), (9, -65 + r), (0, -67 + r)], VERMELHO, 0.25, 0.4),
            ([(-9, -65 + r), (-17, -62 + r), (-21, -54 + r), (-14, -57 + r), (-8, -60 + r)], VERMELHO, 0.15, 0.4),
            (membro([(18, -40 + r), (22, -78 + r)], [3.2, 3.2]), COURO, 0.4, 0.3),
            ([(13, -84 + r), (33, -81 + r), (32, -71 + r), (12, -74 + r)], ACO, 0.12, 0.5),
            (membro([(12, -48 + r), (21, -42 + r), (20, -53 + r)], [9, 8, 6]), PELE, 0.32, 0.4),
        ]
        t.figura(partes, 71, desl=(cx - 3, MPES), escala=0.98)
        rosto(t, cx + 1, MPES - 60 + r)
        for x, y in ((-3, 20), (4, 33), (-5, 41)):
            t.put((np.abs(t.X - cx - x) < 1) & (np.abs(t.Y - 86 + y) < 0.6), "#ff9a4a")
        t.brilho(cx + 24, 40, 20, "#4a1c08", 0.7)
    elif quem == 1:
        # Mercador: um vulto alto, só chapéu e casacão, com a mercadoria pendurada por dentro.
        partes = [
            ([(-16, -54 + r), (13, -56 + r), (17, -34 + r), (20, 0), (12, -3), (7, 0), (1, -4), (-6, 0), (-12, -4), (-20, 0), (-19, -30 + r)], ["#08060e", "#171223", "#2c2340", "#4f4166"], 0.12, 0.6),
            ([(-4, -50 + r), (9, -51 + r), (12, -28), (11, -7), (1, -9), (-6, -7), (-6, -30)], ["#120a10", "#2e1a20", "#52302e", "#875844"], 0.1, 0.5),
            ([(-12, -56 + r), (-8, -66 + r), (8, -67 + r), (13, -57 + r), (6, -50 + r), (-6, -49 + r)], ["#08060e", "#171223", "#2c2340", "#4f4166"], 0.3, 0.4),
            ([(-21, -64 + r), (-8, -69 + r), (9, -70 + r), (23, -66 + r), (12, -62 + r), (-10, -61 + r)], COURO, 0.15, 0.5),
            ([(-9, -67 + r), (-7, -81 + r), (0, -84 + r), (4, -80 + r), (9, -82 + r), (10, -68 + r)], COURO, 0.2, 0.5),
            ([(-9, -70 + r), (10, -72 + r), (10, -68 + r), (-9, -66 + r)], VERMELHO, 0.2, 0.3),
            (membro([(14, -48 + r), (24, -36 + r), (25, -25 + r)], [9, 8, 6]), ["#08060e", "#171223", "#2c2340", "#4f4166"], 0.35, 0.4),
            ([(17, -25 + r), (34, -26 + r), (36, -10 + r), (30, -4 + r), (19, -5 + r), (15, -12 + r)], COURO, 0.2, 0.6),
        ]
        t.figura(partes, 72, contra="#c98ab0", forca=0.6, desl=(cx - 4, MPES), escala=1)
        t.put(t.poligono([(cx - 9, 86 - 62 + r), (cx + 8, 86 - 63 + r), (cx + 6, 86 - 54 + r), (cx - 6, 86 - 53 + r)]), [3, 2, 6])
        for x in (-3, 3):
            t.put((np.abs(t.X - cx - x) < 1.1) & (np.abs(t.Y - round(86 - 59 + r)) < 0.6), "#ffd27a")
        for x, y, c in ((-6, 42, "#ffd27a"), (-2, 34, "#9fc0c0"), (3, 40, "#d2503a"), (0, 24, "#d8c8ac"), (4, 27, "#ffd27a"), (-5, 18, "#9fc0c0")):
            t.put((np.abs(t.X - cx - x) < 0.6) & (t.Y > 86 - y - 5) & (t.Y < 86 - y), "#050308")
            t.put(np.hypot(t.X - cx - x, t.Y - 86 + y - 1) < 2, c)
    else:
        # Cartógrafa: óculos, trança, lenço e um mapa que não termina.
        roupa = ["#120d18", "#2e2436", "#5a4a5e", "#93809a"]
        partes = [
            ([(-7, -62 + r), (-13, -50 + r), (-13, -34 + r), (-17, -26 + r), (-9, -31 + r), (-6, -46 + r)], ["#07060d", "#15121d", "#2a2430", "#4e4048"], 0.15, 0.6),
            *botas(["#0f0a10", "#2c1f1c", "#4f3a2c", "#7d614a"]),
            ([(-10, -49 + r), (9, -50 + r), (11, -36 + r), (12, -18), (5, -15), (0, -18), (-6, -14), (-12, -18), (-11, -36 + r)], roupa, 0.18, 0.5),
            ([(-10, -31 + r), (11, -32 + r), (11, -29 + r), (-10, -28 + r)], COURO, 0.3, 0.3),
            ([(-5, -53 + r), (-5, -62 + r), (1, -66 + r), (7, -63 + r), (8, -56 + r), (5, -50 + r), (-2, -49 + r)], ["#2a1a1c", "#6a4638", "#b58a68", "#ecc79a"], 0.25, 0.3),
            ([(-9, -56 + r), (-9, -66 + r), (-2, -72 + r), (6, -70 + r), (9, -64 + r), (3, -65 + r), (-3, -61 + r), (-5, -53 + r)], ["#07060d", "#15121d", "#2a2430", "#4e4048"], 0.25, 0.5),
            ([(-9, -51 + r), (9, -53 + r), (11, -47 + r), (0, -43 + r), (-10, -46 + r)], ["#4a2a10", "#9a5f24", "#ffc766", "#fff0c0"], 0.1, 0.4),
            ([(7, -42 + r), (30, -45 + r), (32, -25 + r), (28, -22 + r), (30, -6), (24, -1), (19, -6), (20, -21 + r), (8, -20 + r)], PAPEL, 0.22, 0.45),
            (membro([(9, -46 + r), (15, -36 + r), (12, -30 + r)], [7, 6, 5]), roupa, 0.4, 0.4),
        ]
        t.figura(partes, 73, desl=(cx - 5, MPES), escala=0.98)
        for x in (0, 5):
            t.put(np.hypot(t.X - cx - x, t.Y - round(86 - 57 + r)) < 2.3, "#050308")
            t.put(np.hypot(t.X - cx - x, t.Y - round(86 - 57 + r)) < 1.3, "#9fc0c0")
        for x0, y0, x1, y1, c in ((8, 38, 16, 34, "#97241f"), (16, 34, 20, 27, "#97241f"), (10, 27, 15, 29, "#35607a"), (19, 40, 23, 36, "#35607a"), (17, 19, 21, 10, "#97241f")):
            t.put(t.linha([(cx + x0, 86 - y0 + r), (cx + x1, 86 - y1 + r)]), c, 0.85)
    return t.quadro(6)


def rosto(t, x, y):
    for dx in (0, 4):
        t.put((np.abs(t.X - x - dx) < 0.6) & (np.abs(t.Y - round(y)) < 1.1), "#050308")
    t.put((np.abs(t.X - x - 2) < 2) & (np.abs(t.Y - round(y + 5)) < 0.6), "#2a1016", 0.8)


def radio(t, aceso):
    cx = ML / 2
    madeira = ["#0f0a10", "#2c1a18", "#5a3a2c", "#96694a"]
    partes = [
        ([(-26, -30), (26, -30), (26, 0), (-26, 0)], madeira, 0.0, 0.6),
        ([(-22, -62), (-17, -66), (17, -66), (22, -62), (22, -30), (-22, -30)], ["#14080c", "#3e1a18", "#7a3a28", "#c27a4c"], 0.1, 0.5),
        (membro([(14, -66), (31, -86)], [1.4, 0.9]), ACO, 0.6, 0.2),
    ]
    t.figura(partes, 74, desl=(cx, MPES))
    X, Y = t.X - cx, t.Y - MPES
    for y in (-20, -10):
        t.put((np.abs(X) < 26) & (np.abs(Y - y) < 0.6), "#050308", 0.9)
    for x in (-24, 0, 24):
        t.put((np.abs(X - x) < 1) & (Y > -30) & (Y < 0), "#050308", 0.6)
    fala = (np.hypot(X + 9, (Y + 47)) < 10)
    t.put(fala, "#0b0810")
    t.put(fala & (Y.astype(int) % 3 == 0), "#6b4a3c", 0.8)
    mostrador = (X > 4) & (X < 19) & (Y > -57) & (Y < -46)
    t.put(mostrador, rampa(0.55 + aceso * 0.25 - np.abs(X - 11) / 26, FOGO))
    t.put(mostrador & (X.astype(int) % 4 == 0) & (Y > -50), "#5a2a14")
    t.put((np.abs(X - 9 - aceso * 5) < 0.6) & (Y > -57) & (Y < -46), "#97241f")
    for x in (7, 15):
        t.put(np.hypot(X - x, Y + 38) < 3.2, "#050308")
        t.put(np.hypot(X - x, Y + 38) < 2.2, "#d8c8ac")
    t.brilho(cx + 11, MPES - 51, 11, "#8a4a14", 0.5 + aceso * 0.3)


# ---------------------------------------------------------------- Armas
AL = 132


def arma(nome, partes, detalhes=None):
    """A mão fica no centro do quadro e a arma aponta para a direita."""
    t = Tela(AL, AL, seed=3)
    t.figura(partes, 61, contra="#ffe0b0", forca=0.5, desl=(AL / 2, AL / 2))
    if detalhes:
        detalhes(t)
    # Corta as sobras, mantendo a mão no centro.
    q = t.quadro(6)
    salva(f"arma-{nome}", q)


def armas():
    c = AL / 2
    em = lambda pts: [(c + x, c + y) for x, y in pts]

    def ferrugem(t, desde, quanto=0.64, cor="#5a2420"):
        t.put((t.fbm(6, 4, 3, 5) > quanto) & (t.A > 0) & (t.X > c + desde), cor, 0.75)

    def olho(t, x, y, w, aberto=0.0):
        """Olho gravado no metal: um risco fechado, com um fio de brasa."""
        for k in (-1, 0, 1):
            t.put(t.linha(em([(x + k * w, y - 1), (x + k * w * 0.6, y + 3)])), "#0a0810")
        t.put(t.linha(em([(x - w, y - 1), (x, y + 1.4), (x + w, y - 1)])), "#0a0810")
        t.put(t.linha(em([(x - w + 1, y - 2), (x, y + 0.4), (x + w - 1, y - 2)])), "#d2503a", 0.8)

    # Vigília: espada escurecida com cera de vela. Não reflete rosto nenhum.
    PRETO = ["#07060b", "#17151f", "#2f2d3c", "#6a6878"]
    CERA = ["#4a3a30", "#a08a6a", "#e0cfa0", "#fff6da"]

    def vigilia(t):
        t.put(t.linha(em([(12, 0), (46, -1)])), "#07060b", 0.9)
        lamina = (t.X > c + 11) & (t.A > 0)
        t.put(lamina & ~t.sh(lamina, 0, -1), "#8f929f", 0.8)
        for x, y in ((21, 1), (33, -3), (42, 1)):
            t.put(t.linha(em([(x, y - 2), (x + 5, y + 2)])), "#8f929f", 0.35)

    arma("espada", [
        (membro([(-9, 0), (7, 0)], [4, 4]), COURO, 0.2, 0.4),
        ([(-14, -3.4), (-8, -3), (-8, 3), (-14, 3.4), (-16, 0)], PRETO, 0.4, 0.3),
        ([(9, -3.8), (46, -4.4), (62, 0), (46, 3.8), (9, 3.8)], PRETO, 0.12, 0.6),
        ([(5, -11), (9, -9), (9, 9), (5, 11), (7, 4), (7, -4)], PRETO, 0.5, 0.4),
        # Cera que escorreu e endureceu sobre a guarda e a lâmina.
        ([(8, -6), (17, -5.4), (27, -5), (20, -2), (19, 3), (16, -1), (13, 5), (11, 0), (9, 8), (7, 2)], CERA, 0.12, 0.5),
    ], vigilia)

    # Carrasco: fio gasto, cabo enrolado em pano de luto.
    def carrasco(t):
        for x in range(-10, 24, 5):
            t.put(t.linha(em([(x, -3), (x + 3, 3)])), "#3a3140")
        for x, y in ((24, 21), (33, 24), (43, 21)):
            t.put(t.poligono(em([(x - 2, y + 4), (x, y - 1), (x + 2, y + 4)])), "#040308")
        ferrugem(t, 24, 0.6, "#5a1219")
        t.put(t.linha(em([(27, 10), (34, 13), (43, 11)])), "#0a0810", 0.8)

    arma("machado", [
        ([(-6, 2), (2, 2), (4, 13), (0, 10), (-1, 19), (-4, 12), (-8, 15)], TRAPO, 0.1, 0.7),
        (membro([(-14, 1), (10, 0), (37, -1)], [5, 5, 5]), TRAPO, 0.2, 0.7),
        ([(26, 3), (24, 11), (16, 20), (22, 26), (33, 28), (45, 25), (52, 17), (46, 13), (41, 9), (40, 3)], ACO, 0.12, 0.8),
        ([(28, -4), (29, -9), (33, -14), (36, -9), (38, -4)], ACO, 0.0, 0.5),
        ([(26, -5), (40, -5), (40, 5), (26, 5)], PRETO, 0.2, 0.4),
    ], carrasco)

    # Estaca: ferro de grade de cemitério, com a ponta torta.
    def estaca(t):
        ferrugem(t, -50, 0.62)
        for x in (-20, -15, 16, 21):
            t.put(t.linha(em([(x, -3), (x + 2, 3)])), "#97241f")

    arma("lanca", [
        (membro([(-46, 1), (-10, 0), (36, 0)], [4, 4.4, 4.4]), PRETO, 0.3, 0.8),
        (membro([(33, 0), (30, -7), (37, -11), (42, -7)], [3.4, 3, 3, 1.4]), PRETO, 0.35, 0.5),
        (membro([(33, 0), (30, 7), (37, 11), (42, 7)], [3.4, 3, 3, 1.4]), PRETO, 0.25, 0.5),
        ([(34, -3), (41, -5), (52, -4), (64, 3), (51, 2), (41, 5), (34, 3)], ACO, 0.2, 0.6),
        ([(-46, -3), (-42, -5), (-38, 0), (-42, 5), (-46, 4)], PRETO, 0.4, 0.4),
        ([(14, 2), (21, 2), (19, 11), (16, 8), (14, 14)], VERMELHO, 0.15, 0.5),
    ], estaca)

    # Ceifa: foice com olhos fechados ao longo da lâmina.
    def ceifa(t):
        for x, y in ((43, -2), (54, 6), (58, 18)):
            olho(t, x, y, 4)
        ferrugem(t, 30, 0.7)

    arma("foice", [
        (membro([(-32, 3), (-6, 0), (16, 1), (36, -2)], [4, 4.4, 4.4, 5]), MADEIRA_NEGRA, 0.25, 0.8),
        ([(32, -8), (44, -9), (55, -4), (63, 8), (62, 22), (55, 38), (56, 24), (52, 12), (44, 4), (33, 2)], ACO, 0.1, 0.7),
        ([(30, -9), (37, -9), (38, 4), (31, 4)], PRETO, 0.3, 0.4),
        (membro([(-8, 0), (2, 0)], [6, 6]), VERMELHO, 0.1, 0.6),
    ], ceifa)

    # Cutelo de Osso: serrado de uma costela grande demais.
    def cutelo(t):
        for k in range(8):
            t.put(t.poligono(em([(11 + k * 4, 13.5), (13 + k * 4, 8.5), (15 + k * 4, 13.5)])), "#040308")
        t.put(np.hypot(t.X - c - 40, t.Y - c + 3) < 2.6, "#040308")
        for x, y in ((18, -3), (25, 2), (31, -1)):
            t.put(t.linha(em([(x, y), (x + 5, y + 1)])), "#8c7c70", 0.9)
        sangue = (t.fbm(7, 6, 3, 4) > 0.55) & (t.A > 0) & (t.Y > c + 4) & (t.X > c + 9)
        t.put(sangue, "#97241f", 0.85)

    arma("faca", [
        (membro([(-10, 0), (9, 0)], [6, 5]), OSSO, 0.0, 0.5),
        ([(-15, -5), (-10, -4), (-9, 4), (-15, 5), (-13, 0)], OSSO, 0.2, 0.4),
        ([(8, -5), (22, -7), (40, -9), (48, -5), (47, 6), (42, 13), (10, 13), (8, 6)], OSSO, 0.15, 0.7),
        (membro([(-5, 0), (4, 0)], [7, 7]), COURO, 0.2, 0.7),
    ], cutelo)

    # Âncora Afogada: a haste de uma âncora, com a corrente ainda presa.
    def ancora(t):
        ferrugem(t, -50, 0.56)
        for k in range(8):
            x, y = -34 + k * 5.4, 5 + math.sin(k * 0.8) * 5
            d = np.hypot((t.X - c - x) / 3.4, (t.Y - c - y) / (2.4 if k % 2 else 1.6))
            t.put(np.abs(d - 0.8) < 0.34, "#8f929f" if k % 2 else "#4a4c5c")
        for x, y, L in ((46, 13, 7), (40, 15, 4), (12, 3, 5)):
            t.put(t.linha(em([(x, y), (x, y + L)])), "#7ff0d8", 0.9)
        t.put(t.A * (t.fbm(8, 5, 3, 3) > 0.62) * (t.X > c + 20), "#34543c", 0.9)

    arma("arpao", [
        (membro([(-40, 0), (0, 0), (44, 0)], [4.4, 5, 5.4]), ACO, 0.05, 0.8),
        (membro([(43, 0), (46, -8), (38, -16), (28, -17)], [6, 5.4, 4.4, 1]), ACO, 0.1, 0.7),
        (membro([(43, 0), (46, 8), (38, 16), (28, 17)], [6, 5.4, 4.4, 1]), ACO, 0.05, 0.7),
        ([(42, -5), (52, -4), (65, 0), (52, 4), (42, 5)], ACO, 0.3, 0.6),
        (membro([(-44, -5), (-48, 0), (-44, 5), (-40, 0), (-44, -5)], [2.6, 2.6, 2.6, 2.6]), ACO, 0.2, 0.5),
    ], ancora)

    # Espinha: vértebras num fio vivo, enroladas na mão.
    volta = [(8, 0), (17, 2), (25, 8), (27, 17), (21, 24), (11, 25), (4, 19), (6, 11), (13, 10)]

    def espinha(t):
        for k, (x, y) in enumerate(volta):
            t.put(np.hypot(t.X - c - x, t.Y - c - y) < 1.2, "#040308")
        t.put(t.linha(em([(13, 10), (17, 12), (16, 15)])), "#e85a45")

    vert = []
    for k, (x, y) in enumerate(volta):
        r = 4.6 - k * 0.32
        a = math.atan2(volta[min(k + 1, 8)][1] - volta[max(k - 1, 0)][1], volta[min(k + 1, 8)][0] - volta[max(k - 1, 0)][0])
        p = lambda u, v: (x + math.cos(a) * u - math.sin(a) * v, y + math.sin(a) * u + math.cos(a) * v)
        vert.append(([p(-r * 0.6, -r * 0.7), p(0, -r * 1.6), p(r * 0.6, -r * 0.7), p(r * 0.6, r * 0.7), p(0, r * 1.2), p(-r * 0.6, r * 0.7)], OSSO, 0.2, 0.5))
    arma("chicote", [
        (membro(volta, [2.4, 2.4]), VIVO, 0.4, 0.4),
        *vert,
        (membro([(-13, 0), (6, 0)], [6, 5]), COURO, 0.15, 0.7),
        ([(-18, -5), (-12, -4), (-12, 4), (-18, 5), (-20, 0)], OSSO, 0.2, 0.4),
    ], espinha)

    # Arco de Tendão: a corda é um nervo, e geme quando estica.
    def arco(t):
        t.put(t.linha(em([(-17, -43), (-12, 0), (-17, 43)]), 2), "#97241f")
        t.put(t.linha(em([(-16, -43), (-11, 0), (-16, 43)])), "#ff9a6a", 0.8)
        for y in (-27, -20, 20, 27):
            t.put(t.linha(em([(-3 - abs(y) * 0.14 + 3, y - 1), (-3 - abs(y) * 0.14 + 9, y + 2)])), "#97241f")

    arma("arco", [
        (membro([(-18, -45), (-7, -36), (2, -22), (3, -6)], [2, 4.4, 6, 6]), OSSO, 0.12, 0.7),
        (membro([(-18, 45), (-7, 36), (2, 22), (3, 6)], [2, 4.4, 6, 6]), OSSO, 0.05, 0.7),
        (membro([(2, -9), (3, 0), (2, 9)], [7, 7, 7]), VIVO, 0.1, 0.8),
        (membro([(-18, -45), (-24, -41), (-22, -36)], [3, 2.4, 1]), OSSO, 0.3, 0.4),
        (membro([(-18, 45), (-24, 41), (-22, 36)], [3, 2.4, 1]), OSSO, 0.2, 0.4),
    ], arco)

    # Garfo de Três Almas: um rosto em cada dente.
    def garfo(t):
        for y in (-13, 0, 13):
            x = 41 if y else 46
            for dx in (-1.8, 1.8):
                t.put(np.hypot(t.X - c - x - dx, t.Y - c - y + 1.4) < 1.1, "#040308")
            t.put(np.hypot((t.X - c - x) / 1.2, (t.Y - c - y - 2.4) / 2) < 1, "#040308")
        ferrugem(t, 30, 0.72)
        t.put(t.linha(em([(-2, -3), (1, 3)])) | t.linha(em([(3, -3), (6, 3)])), "#97241f")

    rosto_de = lambda x, y: [(x - 5, y - 1), (x - 3, y - 5), (x + 3, y - 5), (x + 5, y - 1), (x + 3, y + 5), (x - 3, y + 5)]
    arma("forcado", [
        (membro([(-42, 0), (0, 0), (32, 0)], [4, 4.4, 4.6]), MADEIRA_NEGRA, 0.25, 0.8),
        (membro([(30, 0), (31, -10), (40, -13)], [5, 5, 5]), ACO, 0.05, 0.6),
        (membro([(30, 0), (31, 10), (40, 13)], [5, 5, 5]), ACO, 0.05, 0.6),
        (membro([(44, -13), (52, -14), (62, -11)], [5, 4, 0.8]), ACO, 0.3, 0.5),
        (membro([(48, 0), (56, 0), (66, 0)], [5, 4, 0.8]), ACO, 0.3, 0.5),
        (membro([(44, 13), (52, 15), (60, 18)], [5, 4, 0.8]), ACO, 0.3, 0.5),
        (rosto_de(41, -13), OSSO, 0.15, 0.4), (rosto_de(46, 0), OSSO, 0.2, 0.4), (rosto_de(41, 13), OSSO, 0.1, 0.4),
    ], garfo)

    # Lápide: uma laje afiada, com o nome raspado.
    LAJE = ["#15141c", "#33323e", "#626472", "#a5a8ac"]

    def lapide(t):
        t.put(t.linha(em([(22, -6), (34, -6)])), "#15141c")
        for k in range(9):
            t.put(t.linha(em([(22 + k * 2.4, -2 + k % 3), (26 + k * 2.4, 4 - k % 2)])), "#15141c", 0.85)
        cruz = t.linha(em([(47, -6), (47, 6)]), 2) | t.linha(em([(43, 0), (55, 0)]), 2)
        t.put(cruz, "#15141c")
        t.put((t.fbm(9, 6, 4, 6) > 0.62) & (t.A > 0) & (t.X > c + 11), "#34543c", 0.7)
        t.put(t.linha(em([(30, -11), (33, -5), (31, 0), (35, 6), (34, 11)])), "#07060b")

    arma("espadao", [
        (membro([(-16, 0), (11, 0)], [5, 5]), COURO, 0.15, 0.7),
        ([(-21, -4), (-15, -4), (-15, 4), (-21, 4)], ACO, 0.2, 0.4),
        ([(11, -11), (54, -11), (62, -7), (65, 0), (62, 8), (54, 12), (40, 10), (28, 12), (11, 11)], LAJE, 0.2, 0.9),
        ([(8, -13), (13, -13), (13, 13), (8, 13)], PRETO, 0.3, 0.5),
    ], lapide)

    # Porrete de Pregos: madeira queimada, um prego por dívida.
    def porrete(t):
        for x, y in ((17, -3), (24, 3), (31, -2), (39, 4), (45, -3), (52, 2)):
            t.put(np.hypot(t.X - c - x, t.Y - c - y) < 1.8, "#8f929f")
            t.put(np.hypot(t.X - c - x + 0.6, t.Y - c - y + 0.6) < 0.8, "#e4e2dc")
        brasa = (t.fbm(8, 4, 3, 8) > 0.66) & (t.A > 0) & (t.X > c + 12)
        t.put(brasa, "#d2503a", 0.8)

    pregos = [(membro([(x, y * 0.5), (x + dx, y)], [2.4, 0.8]), ACO, 0.45, 0.3) for x, y, dx in ((18, -15, -1), (27, 16, 2), (34, -17, 1), (43, 17, 0), (48, -15, 4), (55, 12, 5))]
    arma("borduna", [
        *pregos,
        (membro([(-16, 0), (6, 0), (26, 0), (46, 0), (59, 0)], [5, 6, 13, 17, 12]), ["#050406", "#15100f", "#2e211c", "#5a4236"], 0.2, 0.9),
        (membro([(-10, 0), (3, 0)], [7, 7]), TRAPO, 0.25, 0.7),
    ], porrete)

    # Gêmeas Caladas: duas lâminas finas, com a boca costurada no cabo.
    def gemeas(t):
        for y in (-3, 3):
            t.put(t.linha(em([(-7, y), (4, y)])), "#040308")
        for k in range(4):
            t.put(t.linha(em([(-6 + k * 3, -6), (-5 + k * 3, 6)])), "#d8c8ac", 0.9)
        ferrugem(t, 12, 0.7, "#97241f")

    arma("peixeiras", [
        ([(8, -6), (28, -13), (47, -21), (39, -12), (24, -5), (9, -1)], ACO, 0.3, 0.5),
        ([(8, 1), (24, 5), (39, 12), (47, 21), (28, 13), (8, 6)], ACO, 0.15, 0.5),
        (membro([(-10, 0), (8, 0)], [11, 11]), COURO, 0.15, 0.7),
        ([(6, -9), (10, -8), (10, 8), (6, 9)], PRETO, 0.4, 0.4),
    ], gemeas)

    # Sino Rachado: dobra para os dois lados.
    BRONZE = ["#150d0b", "#3e2415", "#7a4f28", "#c8944a", "#ffdc96"]

    def sino(t):
        t.put(t.linha(em([(42, 22), (40, 13), (44, 8), (41, 1), (43, -4)]), 2), "#040308")
        t.put(t.linha(em([(44, 21), (42, 13), (46, 8)])), "#ff9a4a", 0.7)
        for y in (-15, 15):
            faixa = t.linha(em([(24, y * 0.72), (50, y)]), 1) & (t.A > 0)
            t.put(faixa, "#150d0b", 0.8)
        t.put((t.fbm(7, 7, 4, 4) > 0.62) & (t.A > 0) & (t.X > c + 20), "#3f6463", 0.75)

    arma("marreta", [
        (membro([(-20, 0), (10, 0), (26, 0)], [5, 5, 6]), MADEIRA_NEGRA, 0.3, 0.8),
        (membro([(50, 2), (59, 4)], [4, 9]), ACO, 0.2, 0.5),
        ([(20, -8), (27, -12), (38, -14), (47, -19), (55, -25), (56, 25), (47, 19), (38, 14), (27, 12), (20, 8)], BRONZE, 0.12, 0.8),
        ([(52, -26), (57, -26), (57, 26), (52, 26)], BRONZE, 0.35, 0.5),
        ([(16, -6), (22, -6), (22, 6), (16, 6)], PRETO, 0.4, 0.4),
        (membro([(-12, 0), (0, 0)], [7, 7]), TRAPO, 0.2, 0.7),
    ], sino)

    # Estilingue de Dentes: forquilha de osso, com dentes na malha.
    def estilingue(t):
        for s in (-1, 1):
            t.put(t.linha(em([(27, 17 * s), (10, 13 * s), (-8, 4 * s)]), 2), "#97241f")
            t.put(t.linha(em([(27, 16 * s), (10, 12 * s), (-8, 3 * s)])), "#ff9a6a", 0.6)
        for x, y in ((12, -7), (17, -11), (12, 7), (17, 11)):
            t.put(t.poligono(em([(x - 2, y), (x + 2, y - 1), (x + 1, y + (4 if y < 0 else -4))])), "#fff2d2")

    arma("baladeira", [
        (membro([(-6, 0), (8, 0)], [7, 7]), COURO, 0.2, 0.7),
        (membro([(6, 0), (16, -8), (28, -18)], [8, 6, 5]), OSSO, 0.2, 0.6),
        (membro([(6, 0), (16, 8), (28, 18)], [8, 6, 5]), OSSO, 0.1, 0.6),
        ([(25, -22), (32, -21), (31, -14), (25, -15)], OSSO, 0.35, 0.4),
        ([(25, 22), (32, 21), (31, 14), (25, 15)], OSSO, 0.25, 0.4),
        ([(-13, -5), (-7, -4), (-6, 4), (-13, 5), (-11, 0)], COURO, 0.4, 0.5),
    ], estilingue)

    # Remo do Barqueiro: madeira preta, com as moedas dos olhos dos mortos.
    def remo(t):
        t.put(t.linha(em([(34, 0), (62, 0)])), "#050406")
        for y in (-4.6, 4.6):
            t.put(np.hypot(t.X - c - 44, t.Y - c - y) < 3.2, "#8a5a20")
            t.put(np.hypot(t.X - c - 44, t.Y - c - y) < 2.2, "#ffd27a")
            t.put(np.hypot(t.X - c - 44, t.Y - c - y) < 0.8, "#5a3420")
        for k in range(5):
            t.put(t.linha(em([(52 + k * 2, -8 + k), (54 + k * 2, -3 + k)])), "#3a5560", 0.8)
        for x in (18, 23):
            t.put(t.linha(em([(x, -3), (x + 2, 3)])), "#d8c8ac")

    arma("remo", [
        (membro([(-34, 0), (0, 0), (34, 0)], [4.4, 5, 5]), ["#050406", "#131018", "#29242e", "#5a5260"], 0.35, 0.8),
        ([(30, -3), (37, -10), (56, -12), (65, -6), (66, 6), (56, 12), (37, 10), (30, 3)], ["#050406", "#131018", "#29242e", "#5a5260"], 0.3, 0.9),
        ([(-39, -4), (-34, -4), (-34, 4), (-39, 4)], OSSO, 0.1, 0.4),
        (membro([(-5, 0), (5, 0)], [7, 7]), TRAPO, 0.3, 0.7),
    ], remo)


def corte():
    """Rastro do golpe, claro para ser tingido na cor de quem ataca."""
    t = Tela(64, 64)
    fora, dentro = np.hypot(t.X - 14, t.Y - 32), np.hypot(t.X - 1, t.Y - 32)
    lua = (fora <= 45) & (dentro > 45)
    fio = np.clip((fora - 30) / 15, 0, 1)
    risco = t.fbm(5, 40, 3, 4)
    a = np.where(lua & (np.abs(t.Y - 32) < 30), np.clip(fio**1.6 * 1.25 * (0.55 + risco * 0.7), 0, 1), 0)
    cinza = np.where(a > 0.8, 255, np.where(a > 0.45, 214, 168))
    nivel = np.round(a * 6) / 6 * 255
    salva("corte", np.dstack([cinza, cinza, cinza, nivel]).astype("uint8"))


if __name__ == "__main__":
    salva("intocado", *[intocado(i) for i in range(16)])
    salva("hospedeiro", *[hospedeiro(i) for i in range(9)])
    salva("moradores", *[morador(q, f) for q in range(4) for f in range(2)])
    armas()
    corte()
