"""Ferramentas de pintura em pixel art: ruído, rampas de cor, contraluz e a paleta curta do jogo."""

import json
import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

AQUI = Path(__file__).parent
SAIDA = AQUI.parent / "src/art/imagens"
PALETA = np.array(json.loads((AQUI / "paleta.json").read_text()), float)
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16


def mais_tons(*cores):
    """Acrescenta tons à paleta, para as regiões que pedem verdes ou azuis que ela não tem."""
    global PALETA
    PALETA = np.vstack([PALETA, [cor(c) for c in cores]])


def cor(h):
    return np.array([int(h[i : i + 2], 16) for i in (1, 3, 5)], float)


def rampa(v, cores):
    c = np.array([cor(x) for x in cores])
    v = np.clip(v, 0, 1) * (len(c) - 1)
    i = np.minimum(v.astype(int), len(c) - 2)
    f = (v - i)[..., None]
    return c[i] * (1 - f) + c[i + 1] * f


def desloca(m, dx, dy, volta=False):
    """Copia a máscara deslocada. Com `volta`, o que sai por um lado entra pelo outro."""
    o = np.roll(m, dx, axis=1)
    if not volta and dx:
        o[:, :dx if dx > 0 else None] = False if dx > 0 else o[:, :None]
        if dx < 0:
            o[:, dx:] = False
    o = np.roll(o, dy, axis=0)
    if dy > 0:
        o[:dy] = False
    elif dy < 0:
        o[dy:] = False
    return o


def membro(pontos, larguras):
    """Contorno de um braço, perna ou galho que passa pelos pontos e muda de espessura."""
    esq, dir_ = [], []
    n = len(pontos)
    for i, (x, y) in enumerate(pontos):
        ax, ay = pontos[max(0, i - 1)]
        bx, by = pontos[min(n - 1, i + 1)]
        d = math.hypot(bx - ax, by - ay) or 1
        w = larguras[min(i, len(larguras) - 1)] / 2
        nx, ny = -(by - ay) / d * w, (bx - ax) / d * w
        esq.append((x + nx, y + ny))
        dir_.append((x - nx, y - ny))
    return esq + dir_[::-1]


class Tela:
    """Quadro onde se pinta. Com `volta`, o desenho se repete sem emenda na horizontal."""

    def __init__(self, w, h, volta=False, seed=1):
        self.w, self.h, self.volta = w, h, volta
        self.Y, self.X = np.mgrid[0:h, 0:w].astype(float)
        self.C = np.zeros((h, w, 3))
        self.A = np.zeros((h, w))
        self.r = random.Random(seed)

    def fbm(self, sx, sy, oitavas=5, seed=0):
        r = np.random.default_rng(seed)
        out, a, t = np.zeros((self.h, self.w)), 1.0, 0.0
        for k in range(oitavas):
            gw, gh = max(2, round(self.w / sx * 2**k)), max(2, int(self.h / sy * 2**k) + 2)
            g = r.random((gh, gw)) * 255
            passo = self.w / gw
            borda = 3
            g = np.concatenate([g[:, -borda:], g, g[:, :borda]], 1) if gw >= borda else np.tile(g, (1, 3))
            sobra = borda if gw >= borda else gw
            largura = round(g.shape[1] * passo)
            im = np.asarray(Image.fromarray(g.astype("uint8")).resize((largura, self.h), Image.BICUBIC), float)
            x0 = round(sobra * passo)
            out += a * im[:, x0 : x0 + self.w] / 255
            t += a
            a *= 0.5
        return out / t

    def rachaduras(self, n, seed=1, sx=1.0, sy=1.0, alto=None):
        """Placas de barro ou pedra: distância até a rachadura mais próxima e o número de cada placa.

        Com `alto`, o desenho também se repete na vertical a cada tantos pontos.
        """
        r = np.random.default_rng(seed)
        px, py = r.random(n) * self.w, r.random(n) * (alto or self.h)
        d1 = np.full((self.h, self.w), 1e9)
        d2, quem = d1.copy(), np.zeros((self.h, self.w), int)
        torto = (self.fbm(24, 24, 3, seed + 1) - 0.5) * 10 if not alto else 0
        for k in range(n):
            dx = np.abs(self.X + torto - px[k])
            dx = np.minimum(dx, self.w - dx) if self.volta else dx
            dy = np.abs(self.Y - py[k])
            dy = np.minimum(dy % alto, alto - dy % alto) if alto else dy
            d = np.hypot(dx * sx, dy * sy)
            mais = d < d1
            d2 = np.where(mais, d1, np.minimum(d2, d))
            quem = np.where(mais, k, quem)
            d1 = np.where(mais, d, d1)
        return d2 - d1, quem

    def emenda(self, sobra):
        """Corta as últimas `sobra` linhas e as mistura com as primeiras, para repetir na vertical sem emenda."""
        h = self.h - sobra
        m = (self.fbm(12, 12, 3, 99)[:sobra] * 0.5 + 0.25) > (self.Y[:sobra] / sobra)
        for a in (self.C, self.A):
            a[:sobra][m] = a[h : h + sobra][m]
        self.C, self.A = self.C[:h], self.A[:h]
        self.h, self.Y, self.X = h, self.Y[:h], self.X[:h]

    def rel(self, x0):
        """Distância horizontal até x0, dando a volta quando o quadro se repete."""
        d = self.X - x0
        return (d + self.w / 2) % self.w - self.w / 2 if self.volta else d

    def mascara(self, fn):
        im = Image.new("L", (self.w * 3 if self.volta else self.w, self.h), 0)
        fn(ImageDraw.Draw(im))
        m = np.asarray(im) > 127
        if not self.volta:
            return m
        w = self.w
        return m[:, w : 2 * w] | m[:, :w] | m[:, 2 * w :]

    def pontos(self, pts):
        return [(x + self.w, y) for x, y in pts] if self.volta else [tuple(p) for p in pts]

    def poligono(self, pts):
        return self.mascara(lambda q: q.polygon(self.pontos(pts), fill=255))

    def linha(self, pts, largura=1):
        return self.mascara(lambda q: q.line(self.pontos(pts), fill=255, width=largura))

    def sh(self, m, dx, dy):
        return desloca(m, dx, dy, self.volta)

    def put(self, m, c, a=1.0):
        """Pinta a cor (ou o quadro de cores) onde a máscara deixa. Mantém o que já é transparente fora dela."""
        c = cor(c) if isinstance(c, str) else np.asarray(c, float)
        k = np.clip(m.astype(float) * a, 0, 1)
        novo = k + self.A * (1 - k)
        peso = np.where(novo > 0, k / np.maximum(novo, 1e-6), 0)[..., None]
        self.C = self.C * (1 - peso) + c * peso
        self.A = novo

    def tinge(self, m, c, a=1.0):
        """Como `put`, mas só sobre o que já foi pintado."""
        self.C = self.C * (1 - (np.clip(m * a, 0, 1))[..., None]) + (cor(c) if isinstance(c, str) else c) * np.clip(m * a, 0, 1)[..., None]

    def contorno(self, m, c="#040308", a=1.0):
        s = self.sh
        self.put((s(m, 1, 0) | s(m, -1, 0) | s(m, 0, 1) | s(m, 0, -1)) & ~m, c, a)

    def figura(self, partes, seed=60, luz=1, contra="#ffb068", forca=0.85, contorno=True, desl=(0, 0), escala=1.0, espelho=False):
        """Pinta partes (pontos, rampa, tom, textura) com volume, e o contraluz em volta do conjunto.

        A textura negativa em `partes` marca o que brilha sozinho e não recebe sombra.
        """
        ox, oy = desl
        total = np.zeros((self.h, self.w), bool)
        prontas = []
        for pts, cores, tom, tex in partes:
            P = [(ox + (-x if espelho else x) * escala, oy + y * escala) for x, y in pts]
            m = self.poligono(P)
            xs, ys = [p[0] for p in P], [p[1] for p in P]
            gx = (self.X - min(xs)) / (max(xs) - min(xs) + 1)
            gy = (self.Y - min(ys)) / (max(ys) - min(ys) + 1)
            prontas.append((m, cores, tom, tex, gx, gy))
            total |= m
        if contorno:
            self.contorno(total)
        ruido = self.fbm(5, 9, 3, seed)
        for m, cores, tom, tex, gx, gy in prontas:
            lado = gx if luz > 0 else 1 - gx
            if tex < 0:
                self.put(m, rampa(tom + (1 - np.hypot(gx - 0.5, gy - 0.5) * 2) * 0.7, cores))
                continue
            v = tom + lado * 0.42 - gy * 0.22 + (ruido - 0.5) * tex
            self.put(m, rampa(v, cores))
            self.put(m & ~self.sh(m, 0, 1), rampa(np.full((1, 1), 0.8), cores), 0.5)
            self.put(m & ~self.sh(m, -luz, 0), rampa(np.full((1, 1), 0.95), cores), 0.45)
            self.put(m & ~self.sh(m, 0, -1), rampa(np.zeros((1, 1)), cores), 0.5)
        if contra:
            self.put(total & ~self.sh(total, -luz, 0), contra, forca)
            self.put(total & ~self.sh(total, 0, 1), contra, forca * 0.55)
        return total

    def brilho(self, x, y, raio, c, forca=1.0):
        """Luz quente que só clareia o que já está pintado."""
        d = np.hypot(self.rel(x), self.Y - y)
        self.C += np.exp(-d / raio)[..., None] * cor(c) * forca

    def florescer(self, raio=7, forca=0.75, corte=205):
        """O que é muito claro vaza luz para a vizinhança."""
        fonte = np.clip(np.where(self.C.max(-1, keepdims=True) > corte, self.C, 0), 0, 255).astype("uint8")
        self.C += np.asarray(Image.fromarray(fonte).filter(ImageFilter.GaussianBlur(raio)), float) * forca

    def quadro(self, pontilhado=8.0, niveis=1):
        """RGBA já na paleta do jogo. A transparência é pontilhada entre os `niveis` permitidos."""
        b = np.tile(BAYER, (self.h // 4 + 1, self.w // 4 + 1))[: self.h, : self.w]
        q = np.clip(self.C + (b[..., None] - 0.47) * pontilhado, 0, 255).reshape(-1, 3)
        idx = np.empty(len(q), int)
        for i in range(0, len(q), 20000):
            idx[i : i + 20000] = ((q[i : i + 20000, None] - PALETA[None]) ** 2 * np.array([0.3, 0.59, 0.25])).sum(-1).argmin(1)
        rgb = PALETA[idx].reshape(self.h, self.w, 3)
        alfa = np.clip(np.floor(self.A * niveis + b * 0.98 + 0.005), 0, niveis) / niveis * 255
        return np.dstack([np.where(alfa[..., None] > 0, rgb, 0), alfa]).astype("uint8")


def salva(nome, *quadros):
    """Grava os quadros lado a lado, num PNG de poucas cores."""
    im = Image.fromarray(np.concatenate(quadros, 1), "RGBA")
    cores = im.getcolors(256)
    if cores:
        tabela = [c for _, c in sorted(cores, key=lambda c: (c[1][3], -c[0]))]
        indice = {c: i for i, c in enumerate(tabela)}
        a = np.asarray(im)
        chave = (a.astype(np.uint32) * np.array([1, 256, 65536, 16777216], np.uint32)).sum(-1)
        unicos, inv = np.unique(chave, return_inverse=True)
        mapa = np.array([indice[tuple(int(u >> s & 255) for s in (0, 8, 16, 24))] for u in unicos], "uint8")
        p = Image.fromarray(mapa[inv].reshape(a.shape[:2]), "P")
        p.putpalette([v for c in tabela for v in c[:3]])
        opcoes = {"transparency": bytes(c[3] for c in tabela)} if tabela[0][3] < 255 else {}
        p.save(SAIDA / f"{nome}.png", optimize=True, **opcoes)
    else:
        im.save(SAIDA / f"{nome}.png", optimize=True)
    print(nome, im.size, (SAIDA / f"{nome}.png").stat().st_size // 1024, "KB")
