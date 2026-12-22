"""Orla de Maceió: céu com o sol preto, mar em pé, prédios, calçadão, balaustrada e mercado."""

import math

import numpy as np

from base import Tela, cor, rampa, salva

LARGO = 1280
SOL = (452, 104, 50)
CHAO = 268


def ceu():
    t = Tela(640, 360, seed=4)
    X, Y = t.X, t.Y
    d = np.hypot(X - SOL[0], Y - SOL[1])
    ang = np.arctan2(Y - SOL[1], X - SOL[0])
    # Nuvens puxadas para o sol.
    torto = (X + (SOL[0] - X) * np.exp(-d / 150) * 0.5 + 40 * np.sin(d / 50)).astype(int) % t.w
    nuvem = t.fbm(210, 34, 6, 2)[Y.astype(int), torto]
    v = np.clip(Y / 235, 0, 1) * 0.42 + np.exp(-(d - SOL[2]) / 75) * 0.55 * (d > SOL[2]) + (nuvem - 0.5) * 0.62 * (1 - np.exp(-d / 80) * 0.4)
    t.C[:] = rampa(v, ["#07060f", "#0f0d20", "#1b1733", "#2f2344", "#4b2f52", "#7a4456", "#b06a5c", "#e0a072", "#f8d9a2"])
    t.A[:] = 1
    raios = np.clip(np.sin(ang * 23 + np.sin(ang * 7) * 4) + np.sin(ang * 41 + 2) * 0.5, 0, 2) * np.exp(-(d - SOL[2]) / 48) * (d > SOL[2])
    t.C += raios[..., None] * np.array([70, 40, 30])
    estrelas = (np.random.default_rng(7).random((t.h, t.w)) > 0.9985) & (nuvem < 0.47) & (Y < 150) & (d > 110)
    t.C[estrelas] = [150, 150, 190]
    t.C[d < SOL[2]] = [2, 1, 4]
    anel = np.exp(-np.abs(d - SOL[2] - 1.2) / 1.6) * (d >= SOL[2] - 0.5) * (0.75 + 0.25 * np.sin(ang * 3 + 1))
    t.C += anel[..., None] * np.array([255, 215, 160])
    # Fios de luz caindo para dentro.
    for _ in range(26):
        a, r0 = t.r.uniform(0, 6.28), SOL[2] + t.r.uniform(8, 60)
        for s in range(40):
            r = r0 - (r0 - SOL[2] + 6) * s / 40
            x, y = int(SOL[0] + math.cos(a + s * 0.012) * r), int(SOL[1] + math.sin(a + s * 0.012) * r)
            if 0 <= x < t.w and 0 <= y < t.h:
                t.C[y, x] = t.C[y, x] * 0.6 + np.array([250, 190, 130]) * 0.4
    # O mar em pé.
    crista = 158 + np.sin(X[0] / 37) * 3 + np.sin(X[0] / 13 + 1) * 1.5 + (t.fbm(60, 60, 4, 5)[0] - 0.5) * 14
    mar, fundo = Y > crista, (Y - crista) / 95
    onda = t.fbm(70, 5, 5, 6)
    cores = rampa(
        0.18 + onda * 0.75 - fundo * 0.38 + np.exp(-np.abs(X - SOL[0]) / 70) * 0.33 * (1 - fundo * 0.6),
        ["#070a18", "#0c1428", "#13233d", "#1d3a55", "#35607a", "#7d8f93", "#e6b98a"],
    )
    t.C[mar] = cores[mar]
    espuma = (np.abs(Y - crista - 1) < 1.2) | ((np.abs(Y - crista - 4 - 3 * np.sin(X / 9)) < 1) & (onda > 0.5))
    t.put(espuma & mar, "#b9c6c8", 0.8)
    for _ in range(14):
        x, fio = t.r.randint(0, t.w), t.r.randint(12, 60)
        t.put((np.abs(X - x - np.sin(Y / 9) * 2) < 1) & (Y > crista + 3) & (Y < crista + 3 + fio), "#8fb0b8", 0.4)
    nevoa(t, 250, 30, "#6b4a5e", 0.7, 8)
    # Clarão baixo, que esquenta o horizonte embaixo do sol.
    t.C += (np.exp(-np.hypot((X - SOL[0]) / 1.9, Y - 176) / 52) * (d > SOL[2]))[..., None] * np.array([96, 44, 24])
    t.florescer(9, 0.8, 200)
    t.C[d < SOL[2] - 1] *= 0.35
    salva("maceio-ceu", t.quadro(11))


def nevoa(t, y0, h, c, a, seed, so_pintado=False):
    n = t.fbm(190, 24, 4, seed)
    forca = np.clip(np.exp(-(((t.Y - y0) / h) ** 2)) * (n * 1.7 - 0.35) * a, 0, 1)
    (t.tinge if so_pintado else t.put)(forca, c)


def predio(t, x, w, topo, inclina, c0, c1, seed, acesas=0.12, escala=1.0):
    r = __import__("random").Random(seed)
    base = t.h
    h = CHAO - topo
    desvio = lambda y: inclina * (max(0, CHAO - y) / h) ** 1.6
    O = np.array([desvio(y) for y in range(t.h)])[:, None]
    X, Y = t.rel(x + w / 2) + w / 2 - O, t.Y
    m = (X >= 0) & (X < w) & (Y >= topo) & (Y < base)
    # Topo quebrado.
    perfil = np.array([r.randint(0, int(14 * escala)) for _ in range(w // 5 + 2)])
    m &= Y > topo + perfil[np.clip(X // 5, 0, len(perfil) - 1).astype(int)]
    u = X / w
    lado = np.clip(u, 0, 1)
    t.put(m, rampa(0.02 + lado**2 * 0.7 + t.fbm(30, 50, 4, seed) * 0.3, [c0, c1]))
    g, k = int(7 * escala), int(9 * escala)
    col, lin = (X // g).astype(int), ((Y - topo) // k).astype(int)
    janela = m & (X % g >= 2) & ((Y - topo) % k >= 3) & ((Y - topo) % k < 3 + 4 * escala) & (u > 0.06) & (u < 0.94) & (Y > topo + 14)
    sorte = ((col * 73856093) ^ (lin * 19349663) ^ (seed * 83492791)) % 997 / 997
    t.put(janela, "#05060d", 0.65)
    t.put(janela & (sorte < acesas), "#e59a4c", 0.9)
    t.put(janela & (sorte < acesas * 0.3), "#ffd98a", 0.9)
    t.put(m & ~t.sh(m, -1, 0), "#d58f6e", 0.55)
    t.put(m & ~t.sh(m, 0, 1), "#c98a72", 0.5)
    t.put(m & (t.fbm(9, 70, 3, seed + 3) > 0.62), "#05050c", 0.4)
    # Rombo na parede, por onde se vê o outro lado.
    for _ in range(r.randint(0, 1)):
        bx, by, br = r.uniform(4, w - 4), topo + r.uniform(20, max(24, h * 0.6)), r.uniform(4, 9) * escala
        rombo = m & (np.hypot(X - bx, (Y - by) * 0.8) < br + (t.fbm(6, 6, 2, seed + 9) - 0.5) * 8)
        t.put(rombo, "#07060d", 0.9)
        t.put(rombo & ~t.sh(rombo, 0, -1), "#c98a72", 0.45)
    for _ in range(3):
        xa = x + desvio(topo) + r.uniform(3, w - 3)
        t.put(t.linha([(xa, topo + 12), (xa + r.uniform(-4, 6), topo - r.uniform(3, 9) * escala)]), "#0a0912")


def coqueiro(t, x, topo, curva, s, seed, c="#0b0a14", luz="#a86a58"):
    r = __import__("random").Random(seed)
    P = [(x + curva * (k / 20) ** 2, CHAO + 30 - (CHAO + 30 - topo) * k / 20) for k in range(21)]
    m = np.zeros((t.h, t.w), bool)
    for k in range(20):
        m |= t.linha([P[k], P[k + 1]], max(2, int((6 - k * 0.18) * s)))
    t.put(m, c)
    t.put(m & ~t.sh(m, -1, 0), luz, 0.5)
    t.put(m & (t.Y.astype(int) % 5 == 0), "#1d1826")
    tx, ty = P[-1]
    folhas = np.zeros((t.h, t.w), bool)
    for a in np.linspace(-3.5, 0.4, 10):
        L = r.uniform(30, 46) * s
        pts = [(tx + math.cos(a) * L * u, ty + math.sin(a) * L * u * 0.75 + u * u * 24 * s) for u in np.linspace(0, 1, 13)]
        folhas |= t.linha(pts, 2)
        for k in range(2, 13):
            px, py = pts[k]
            for e in (-1, 1):
                folhas |= t.linha([(px, py), (px + math.cos(a) * 3 + e * 2, py + (9 - abs(k - 7) * 0.8) * s)])
    t.put(folhas, "#0d0f16")
    t.put(folhas & ~t.sh(folhas, 0, 1), "#8c5d58" if luz != "#a86a58" else luz, 0.6)


def longe():
    t = Tela(LARGO, 360, volta=True, seed=5)
    # A orla de verdade não passa de sete andares.
    lista = [(6, 40, 210, 6), (58, 52, 222, -4), (122, 38, 205, 7), (176, 58, 226, 3), (250, 40, 208, -6), (306, 50, 218, 5)]
    lista += [(372, 42, 206, -7), (430, 60, 228, 4), (506, 40, 212, 6), (560, 48, 205, -5), (628, 56, 224, 4), (700, 40, 209, 7)]
    lista += [(756, 54, 219, -5), (826, 42, 206, 5), (884, 58, 230, -3), (960, 40, 211, -7), (1016, 50, 205, 6), (1084, 44, 221, 4)]
    lista += [(1144, 54, 208, -6), (1214, 46, 217, 5)]
    for i, (x, w, topo, l) in enumerate(lista):
        predio(t, x, w, topo, l, "#17142a", "#3f2f4b", i + 20, 0.1, 0.85)
    nevoa(t, 262, 34, "#7a5263", 0.95, 9, True)
    salva("maceio-longe", t.quadro(11))


def perto():
    t = Tela(LARGO, 360, volta=True, seed=6)
    # Muro baixo de entulho que amarra os prédios ao calçadão.
    entulho = t.Y > CHAO - 14 - t.fbm(70, 40, 5, 12)[0] * 46
    t.put(entulho, rampa(0.1 + t.fbm(16, 9, 4, 13) * 0.6, ["#0a0914", "#1a1526", "#33283a"]))
    t.put(entulho & ~t.sh(entulho, 0, 1), "#b58270", 0.6)
    lista = [(-20, 84, 166, 10), (248, 70, 192, -8), (556, 96, 164, -12), (838, 74, 180, 10), (1082, 88, 170, -9)]
    for i, (x, w, topo, l) in enumerate(lista):
        predio(t, x, w, topo, l, "#0a0a16", "#2c2138", i + 50, 0.12, 1.5)
    for x, topo, curva, s, seed in [(180, 158, -34, 1, 1), (470, 146, 40, 1.1, 2), (760, 164, 30, 0.9, 3), (1010, 150, -42, 1.1, 4)]:
        coqueiro(t, x, topo, curva, s, seed)
    nevoa(t, 266, 26, "#8a5b60", 0.8, 10, True)
    salva("maceio-perto", t.quadro(11))


def balaustrada():
    t = Tela(1024, 64, volta=True)
    F = 60

    def desenha(q):
        for o in (0, 1024, 2048):
            q.rectangle([o, F - 24, o + 1024, F - 21], fill=255)
            q.rectangle([o, F - 4, o + 1024, F + 4], fill=255)
            for n in range(64):
                x = o + n * 16 + 5
                q.polygon([(x, F - 21), (x + 7, F - 21), (x + 5, F - 15), (x + 8, F - 8), (x + 6, F - 3), (x + 1, F - 3), (x - 1, F - 8), (x + 2, F - 15)], fill=255)
            for n in range(8):
                x = o + n * 128 + 60
                q.rectangle([x, F - 30, x + 11, F + 4], fill=255)
                q.rectangle([x - 2, F - 33, x + 13, F - 31], fill=255)

    m = t.mascara(desenha)
    a, b = t.fbm(8, 8, 2, 3) * 16, t.fbm(8, 8, 2, 4) * 16
    # Trechos arrancados.
    for x0, x1 in ((92, 170), (300, 330), (470, 580), (742, 790), (905, 930)):
        m &= ~((t.X > x0 + a) & (t.X < x1 - b) & (t.Y < F - 3 - a * 0.3))
    t.put(m, rampa(t.fbm(12, 12, 4, 40) * 0.9 - 0.02, ["#0a0812", "#1c1726", "#3a3042"]))
    t.put(m & ~t.sh(m, 0, 1), "#d59a78", 0.85)
    t.put(m & ~t.sh(m, -1, 0), "#8a6262", 0.45)
    mato = np.zeros((t.h, t.w), bool)
    for _ in range(330):
        x = t.r.choice([t.r.gauss(130, 40), t.r.gauss(520, 50), t.r.gauss(765, 30), t.r.uniform(0, 1024)])
        mato |= t.linha([(x, F + 3), (x + t.r.uniform(-4, 4), F - t.r.uniform(2, 13))])
    t.put(mato, "#1a2028")
    t.put(mato & (t.Y < F - 6), "#6f5a58", 0.6)
    salva("maceio-balaustrada", t.quadro(9))


def pedra(t, dep, tom=0.34, escurece=1.0):
    """Muro de blocos de 16 pontos de altura, que se repete a cada 32."""
    lin = (dep // 16).astype(int)
    x = t.X + (lin % 2) * 21
    col = (x // 42.6667).astype(int) % 24
    fx, fy = x % 42.6667, dep % 16
    sorte = ((col * 7919 + lin * 104729) % 89) / 89
    s = tom + sorte * 0.2 + (t.fbm(9, 7, 5, 48) - 0.5) * 0.62 - np.clip(dep - 16, 0, 80) / 150 * escurece
    t.put(t.Y >= 0, rampa(s, ["#07060d", "#110f1a", "#221c2a", "#392e3b", "#5a4850"]))
    junta = (fx < 1.7 + (t.fbm(6, 6, 2, 46) - 0.4) * 3) | (fy < 1.6)
    t.put(junta, "#030208", 0.9)
    claro = (fy >= 1.6) & (fy < 2.8) & (fx > 2)
    t.put(claro, "#8a6a68", 0.36 * np.clip(1 - (dep - 16) / 60 * escurece, 0.12, 1))
    return junta


def chao():
    """32 colunas por 5 linhas de blocos de 32 pontos: calçadão, muro, muro, fundo que se repete, e tábuas finas."""
    t = Tela(1024, 128, volta=True, seed=8)
    dep = t.Y
    pedra(t, dep)
    calcada = dep < 17
    onda = np.sin(t.X / 1024 * 2 * math.pi * 18 + np.log1p(dep) * 3.4)
    tom = np.where(onda > 0, 0.62, 0.17) + (t.fbm(5, 3, 3, 44) - 0.5) * 0.5 - dep * 0.012
    t.put(calcada, rampa(tom, ["#0c0a14", "#1e1a28", "#3b3340", "#6b5b60", "#9c8478"]))
    lustro = (t.fbm(40, 2.4, 4, 45) > 0.56) & (dep < 13)
    t.put(lustro, "#f0a672", 0.32)
    t.put(dep < 1, "#e8ac84", 0.8)
    t.put((dep >= 15) & (dep < 18), "#030208", 0.85)
    # Poças que guardam o céu.
    for px, pw in ((150, 46), (398, 30), (640, 58), (890, 38)):
        p = (t.rel(px) / pw) ** 2 + ((dep - 8) / 4.2) ** 2 < 1
        t.put(p, rampa(0.25 + t.fbm(30, 3, 3, 71) * 0.7, ["#10162c", "#1d3a55", "#46687a", "#c08a76"]))
        t.put(p & ~t.sh(p, 0, 1), "#f0b890", 0.7)
    raiz = np.zeros((t.h, t.w), bool)
    for _ in range(30):
        x, y, w = t.r.uniform(0, 1024), 17, t.r.choice([1, 1, 2, 3])
        fim = t.r.randint(10, 44)
        for s in range(fim):
            nx = x + t.r.uniform(-1.7, 1.7)
            raiz |= t.linha([(x, y), (nx, y + 1.5)], w if s < fim / 2 else 1)
            x, y = nx, y + 1.5
    t.put(raiz, "#1c1118")
    t.put(raiz & ~t.sh(raiz, 1, 0), "#6a3a3c", 0.6)
    # Caveiras no muro.
    for x, y in ((92, 54), (402, 66), (706, 44), (930, 70)):
        m = t.mascara(lambda q: (q.ellipse([x + 1024, y, x + 1039, y + 12], fill=255), q.rectangle([x + 1028, y + 10, x + 1036, y + 16], fill=255), q.line([(x + 1043, y + 13), (x + 1062, y + 9)], fill=255, width=2)))
        t.put(m, rampa(t.fbm(8, 8, 3, 50) * 0.9, ["#241e27", "#4a3f46", "#75665f"]))
        t.put((np.hypot(t.X - x - 10, t.Y - y - 6) < 2.4) | (np.hypot(t.X - x - 4, t.Y - y - 6) < 2), [5, 3, 8])

    p = Tela(1024, 32, volta=True, seed=9)
    tabua = p.Y < 9
    p.put(tabua, rampa(0.55 - p.Y / 14 + (p.fbm(40, 2.5, 4, 81) - 0.5) * 0.9, ["#120b10", "#2c1c20", "#573a34", "#96705a"]))
    p.put(tabua & (p.X % 64 < 1.5), "#050308", 0.9)
    p.put(p.Y < 1, "#e8ac84", 0.75)
    p.put((p.Y >= 8) & (p.Y < 10), "#050308")
    franja = (p.Y >= 9) & (p.Y < 10 + (p.fbm(7, 40, 4, 82)[0] - 0.42) * 46)
    p.put(franja, rampa(p.fbm(5, 9, 3, 83), ["#0a0a10", "#1d2226", "#4a4a44"]))
    pregos = (np.abs(p.X % 64 - 6) < 1.1) & (np.abs(p.Y - 4) < 1.1)
    p.put(pregos, "#c98a72")
    salva("maceio-chao", np.concatenate([t.quadro(9), p.quadro(9)], 0))

    b = Tela(8, 32)
    b.put(b.X < 1, "#c98a72", 0.7)
    b.put((b.X >= 1) & (b.X < 5 - (b.Y % 16 < 2) * 2), "#050308", 0.45)
    salva("maceio-borda", b.quadro(0))


def frente():
    """Silhuetas borradas pela distância, coladas na frente da câmera e só na faixa do muro."""
    t = Tela(LARGO, 120, volta=True, seed=11)
    m = np.zeros((t.h, t.w), bool)
    for x0 in (120, 760):
        for k in range(15):
            a = -2.7 + k * 0.17
            pts = [(x0 + math.cos(a) * 96 * u, 128 + math.sin(a) * 88 * u + u * u * 46) for u in np.linspace(0, 1, 12)]
            m |= t.linha(pts, 4)
            for p in pts[3:]:
                m |= t.linha([p, (p[0] + 7, p[1] + 15)], 2)
    for x0 in (440, 1090):
        m |= t.poligono([(x0, 60), (x0 + 15, 62), (x0 + 24, 80), (x0 + 40, 88), (x0 + 58, 108), (x0 + 90, 120), (x0 - 60, 120), (x0 - 34, 98), (x0 - 12, 84)])
        for k in range(5):
            x = x0 - 6 + k * 9
            m |= t.linha([(x, 80 + k * 6), (x - 5 + k * 2, 34 + k * 11)], 3)
    t.put(m, "#05040a")
    t.put(m & ~t.sh(m, 0, 1), "#5a3a44", 0.55)
    salva("maceio-frente", t.quadro(4))


def bruma():
    """Névoa rasteira, que corre por cima do calçadão."""
    t = Tela(1024, 72, volta=True)
    n = t.fbm(170, 20, 5, 70)
    forma = np.exp(-(((t.Y - 46) / 17) ** 2)) * np.clip(n * 2.4 - 0.8, 0, 1)
    t.put(np.clip(forma, 0, 1) * 0.42, rampa(n, ["#5a3f52", "#a06a5e", "#d9a07c"]))
    salva("maceio-bruma", t.quadro(6, 12))


def mercado():
    """Parede de dentro do Mercado do Jaraguá: arcos sem vidro, por onde o céu entra."""
    t = Tela(1024, 288, volta=True, seed=14)
    pedra(t, t.Y + 60, 0.3, 0.0)
    reboco = t.fbm(60, 40, 5, 15) > 0.5
    t.put(reboco, rampa(0.16 + t.fbm(14, 14, 4, 16) * 0.55, ["#0b0912", "#1f1826", "#3d2f3a", "#6a4c4c"]), 0.92)
    t.put(reboco & ~t.sh(reboco, 0, 1), "#8a6262", 0.4)
    vao = np.zeros((t.h, t.w), bool)
    for n in range(8):
        x = t.rel(64 + n * 128)
        arco = (np.abs(x) < 34) & (t.Y > 84) & (t.Y < 218) & ~((t.Y < 118) & (np.hypot(x, t.Y - 118) > 34))
        moldura = (np.abs(x) < 42) & (t.Y > 76) & (t.Y < 224) & ~((t.Y < 118) & (np.hypot(x, t.Y - 118) > 42))
        t.put(moldura, rampa(0.4 + t.fbm(9, 9, 3, 17) * 0.4 - np.abs(x) / 200, ["#0f0b14", "#2c2230", "#5c4448", "#9c7468"]))
        t.put(moldura & ~t.sh(moldura, 0, 1), "#d59a78", 0.6)
        vao |= arco
        for dx in (-13, 13):
            vao &= ~(np.abs(x - dx) < 1.6)
        if n % 3 != 1:
            vao &= ~((np.abs(t.Y - 160) < 1.6) & (np.abs(x) < 34))
    grade = ~vao & np.zeros_like(vao)
    t.A[vao] = 0
    borda = ~vao & (t.sh(vao, 1, 0) | t.sh(vao, 0, 1))
    t.put(borda, "#e8ac84", 0.6)
    # Lambris de azulejo na altura das bancas.
    faixa = (t.Y >= 226) & (t.Y < 288)
    az = ((t.X // 16 + (t.Y - 226) // 16) % 2 == 0)
    t.put(faixa & (t.fbm(26, 26, 4, 18) < 0.62), rampa(np.where(az, 0.55, 0.25) + (t.fbm(5, 5, 3, 19) - 0.5) * 0.5, ["#0b1020", "#1d3348", "#46687a", "#8a9a98"]), 0.85)
    t.put(faixa & ((t.X % 16 < 1) | ((t.Y - 226) % 16 < 1)), "#07060d", 0.7)
    t.put((t.Y >= 224) & (t.Y < 227), "#b58270", 0.6)
    # Cordas e ganchos do teto.
    for n in range(15):
        x, fim = t.r.uniform(0, 1024), t.r.uniform(20, 74)
        c = t.linha([(x, 0), (x + t.r.uniform(-2, 2), fim)])
        t.put(c, "#050308")
        t.put(t.mascara(lambda q: q.arc([x + 1021, fim - 1, x + 1028, fim + 7], 0, 200, fill=255, width=2)), "#6b5b60")
    t.C *= np.clip(0.62 + t.Y / 500, 0, 1)[..., None]
    salva("maceio-mercado", t.quadro(9))


if __name__ == "__main__":
    for pinta in (ceu, longe, perto, balaustrada, chao, frente, bruma, mercado):
        pinta()
