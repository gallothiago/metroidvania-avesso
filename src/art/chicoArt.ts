import * as Phaser from 'phaser';
import { createSheet, noise, type Pen } from './sheet';

export const REMEIRO = 'remeiro';
export const RemeiroFrames = { walk: [0, 1, 2, 3], raise: [4, 5], chop: 6, sweepBack: [7, 8], sweep: 9, recovery: 10, hurt: 11 };
export const WATER_ACROSS = 'agua-corre';
export const WATER_UP = 'agua-sobe';
export const WATER_DEEP = 'agua-funda';
export const ChicoProps = { boat: 'barco-na-arvore', reeds: 'junco', carranca: 'carranca' } as const;

const OUTLINE = '#040308';
const C = {
  skin: '#6f8a8c',
  skinDark: '#42585e',
  skinLight: '#a3b8b2',
  weed: '#2f5a44',
  weedLight: '#4f8560',
  straw: '#8a7748',
  strawLight: '#b8a368',
  strawDark: '#574a30',
  cloth: '#4a3a44',
  clothDark: '#2b222c',
  wood: '#54402f',
  woodLight: '#806347',
  woodDark: '#33261f',
  hull: '#4b3a34',
  hullDark: '#2a2024',
  paint: '#7a2f2c',
  paintLight: '#a84a3c',
  white: '#c9c2ae',
  glow: '#58e0c8',
  glowLight: '#c8fff0',
  void: '#040609',
};

export function createChicoArt(scene: Phaser.Scene): void {
  createSheet(scene, { key: REMEIRO, width: 112, height: 72, count: 12, outline: OUTLINE, draw: drawRemeiro });

  createSheet(scene, {
    key: WATER_ACROSS,
    width: 64,
    height: 16,
    draw: ({ px }) => {
      px('#17404a', 0, 0, 64, 16);
      px('#0e2b36', 0, 7, 64, 9);
      px('#7fd0c8', 0, 0, 64, 1);
      for (let n = 0; n < 5; n++) px('#d2f5ea', n * 13 + noise(n, 1) * 6, 0, 5, 1);
      for (let n = 0; n < 9; n++) px(n % 3 ? '#2f6f78' : '#58a8a8', noise(n, 2) * 56, 2 + noise(n, 3) * 10, 4 + noise(n, 4) * 6, 1);
    },
  });
  createSheet(scene, {
    key: WATER_UP,
    width: 48,
    height: 64,
    draw: ({ px }) => {
      px('#143a45', 0, 0, 48, 64);
      for (let n = 0; n < 34; n++) {
        const color = ['#1f5560', '#2f6f78', '#58a8a8', '#b8ece0'][n % 9 === 0 ? 3 : n % 3];
        const y = noise(n, 6) * 64;
        const length = 6 + noise(n, 7) * 14;
        const x = noise(n, 5) * 47;
        // O que passa do fim continua no começo, para a repetição não ter emenda.
        px(color, x, y, 1, length);
        px(color, x, y - 64, 1, length);
      }
    },
  });

  createSheet(scene, {
    key: WATER_DEEP,
    width: 96,
    height: 96,
    draw: ({ px }) => {
      px('#0f3442', 0, 0, 96, 96);
      for (let n = 0; n < 60; n++) px(n % 5 === 0 ? '#3f8a90' : n % 2 ? '#174a58' : '#0b2934', noise(n, 21) * 84, noise(n, 22) * 96, 5 + noise(n, 23) * 8, 1);
    },
  });

  const prop = (key: string, width: number, height: number, draw: (pen: Pen) => void) =>
    createSheet(scene, { key, width, height, outline: OUTLINE, draw });

  // Barco encalhado no alto de uma árvore, com a proa apontada para o céu.
  prop(ChicoProps.boat, 96, 104, ({ px, line }) => {
    line(C.woodDark, 46, 102, 44, 62, 7);
    line(C.wood, 47, 102, 46, 62, 3);
    line(C.woodDark, 45, 66, 22, 40, 4);
    line(C.woodDark, 47, 66, 70, 36, 4);
    line(C.woodDark, 24, 44, 12, 28, 2);
    line(C.woodDark, 68, 42, 84, 18, 2);
    line(C.woodDark, 60, 50, 80, 48, 2);
    for (let n = 0; n < 7; n++) line(C.weed, 16 + n * 11, 44 + (n % 3) * 4, 15 + n * 11, 54 + ((n * 5) % 13));
    for (let n = 0; n < 62; n++) {
      const slope = Math.round(n * 0.32);
      const depth = Math.round(Math.sin((n / 61) * Math.PI) * 9) + 5;
      const y = 40 - slope;
      px(C.hullDark, 16 + n, y, 1, depth);
      px(C.hull, 16 + n, y, 1, Math.max(2, depth - 5));
      px(n % 12 === 0 ? C.hullDark : C.paint, 16 + n, y, 1, 2);
    }
    line(C.woodLight, 40, 32, 34, 4, 2);
    // Vela em farrapos.
    for (let n = 0; n < 17; n++) px(n % 4 === 3 ? '#1d1a22' : '#322d38', 37 - n * 0.2, 7 + n, 14 - n * 0.4 + noise(n, 9) * 4, 1);
    px(C.void, 27, 41, 5, 3);
  });
  prop(ChicoProps.reeds, 26, 28, ({ px, line }) => {
    for (let n = 0; n < 9; n++) {
      const x = 3 + n * 2.4;
      const top = 3 + noise(n, 12) * 12;
      line(n % 2 ? C.weed : '#1f3c32', x, 27, x + (noise(n, 13) - 0.5) * 7, top);
      if (n % 3 === 0) px(C.woodLight, x + (noise(n, 13) - 0.5) * 7, top - 2, 2, 5);
    }
    px(C.glow, 13, 14);
  });
  prop(ChicoProps.carranca, 120, 112, drawCarranca);
}

/** A proa da Carranca, adormecida: a chefe que ainda vai acordar. */
function drawCarranca({ px, line }: Pen): void {
  // Casco que sai da lama.
  for (let n = 0; n < 70; n++) {
    const top = 62 + Math.round((n / 70) ** 2 * 26);
    px(C.hullDark, 50 + n, top, 1, 112 - top);
    px(C.hull, 50 + n, top, 1, 14);
    px(C.paint, 50 + n, top, 1, 3);
    if (n % 9 === 0) px(C.void, 50 + n, top + 4, 1, 40);
  }
  // Pescoço e juba.
  for (let n = 0; n < 60; n++) px(n % 6 < 2 ? C.woodDark : C.wood, 40 + n * 0.25, 40 + n, 34 - n * 0.1, 1);
  for (let n = 0; n < 13; n++) {
    const y = 8 + n * 7;
    line(n % 2 ? '#1c1620' : C.hullDark, 62, y, 78 + noise(n, 3) * 12, y + 12, 5);
    line(C.paint, 63, y + 1, 74 + noise(n, 3) * 9, y + 9);
  }
  // Cabeça enorme, meio gente e meio bicho, de olhos fechados.
  for (let y = 0; y < 52; y++) {
    const w = 26 + Math.round(Math.sin((y / 52) * Math.PI) * 18);
    px(C.woodDark, 66 - w, 6 + y, w, 1);
    px(C.wood, 66 - w + 3, 6 + y, w - 8, 1);
  }
  for (const [x, w] of [[26, 14], [46, 14]]) {
    px(C.white, x, 24, w, 7);
    px(C.woodDark, x, 24, w, 5);
    px(C.woodLight, x, 23, w, 1);
    line(C.void, x, 29, x + w - 1, 29);
    line(C.paintLight, x - 1, 19, x + w, 16, 3);
  }
  px(C.woodLight, 34, 28, 11, 9);
  px(C.wood, 36, 26, 7, 8);
  px(C.void, 35, 34, 3, 3);
  px(C.void, 41, 34, 3, 3);
  // Boca cheia de dentes.
  px(C.paint, 22, 40, 38, 13);
  px(C.void, 24, 42, 34, 9);
  for (let n = 0; n < 9; n++) {
    px(C.white, 24 + n * 4, 42, 3, n % 4 === 0 ? 6 : 3);
    px(C.white, 25 + n * 4, 49 - (n % 4 === 3 ? 2 : 0), 3, n % 4 === 3 ? 4 : 2);
  }
  line(C.woodLight, 28, 10, 24, 1, 4);
  line(C.woodLight, 54, 10, 60, 0, 4);
  // Um fio de luz escapa pelas frestas.
  px(C.glow, 29, 30, 4, 1);
  px(C.glow, 50, 30, 4, 1);
  for (let n = 0; n < 6; n++) line(C.weed, 24 + n * 7, 57, 23 + n * 7, 66 + ((n * 5) % 11));
}

/** Remo comprido, com a pá na ponta. */
function oar({ px, line }: Pen, x0: number, y0: number, x1: number, y1: number): void {
  line(C.wood, x0, y0, x1, y1, 2);
  line(C.woodLight, x0, y0, x1, y1);
  const length = Math.hypot(x1 - x0, y1 - y0);
  const [ux, uy] = [(x1 - x0) / length, (y1 - y0) / length];
  for (let n = 0; n < 11; n++) {
    const wide = n < 2 || n > 9 ? 1 : 2;
    line(n > 6 ? C.paint : C.woodLight, x1 + ux * n - uy * wide, y1 + uy * n + ux * wide, x1 + ux * n + uy * wide, y1 + uy * n - ux * wide, 2);
  }
  px(C.woodDark, x0, y0, 2, 2);
}

function drawRemeiro(pen: Pen, i: number): void {
  const { px, line } = pen;
  const F = RemeiroFrames;
  const walking = i < 4;
  const raising = i === 4 || i === 5;
  const back = i === 7 || i === 8;
  const legs = walking ? [[4, -4], [1, 0], [-4, 4], [0, 1]][i] : i === F.chop || i === F.sweep ? [8, -5] : [3, -5];
  const lean = i === F.chop ? 6 : i === F.sweep ? 5 : raising ? -3 : back ? -2 : i === F.hurt ? -5 : i === F.recovery ? 5 : 1;
  const sink = i === F.recovery ? 4 : back || i === F.sweep ? 3 : walking && i % 2 ? 1 : 0;
  const tremble = i === 5 || i === 8 ? 1 : 0;
  // Centrado no quadro, para virar de lado sem sair do lugar.
  const x = 53;
  const y = 40 + sink;

  // Remo atrás do corpo, enquanto prepara o golpe.
  if (raising) oar(pen, x + 6, y + 3, x - 16 + tremble, y - 24);
  if (back) oar(pen, x + 8, y + 10, x - 27 + tremble, y + 17);

  legs.forEach((dx, n) => {
    const color = n ? C.skinDark : C.skin;
    line(n ? C.clothDark : C.cloth, x + 1 + n * 3, y + 14, x + 1 + dx * 0.5 + n * 2, y + 20, 4);
    line(color, x + 1 + dx * 0.5 + n * 2, y + 20, x + dx + n, 67, 2);
    px(color, x + dx + n, 67, 5, 2);
  });

  // Corpo magro e inchado de água, com algas penduradas.
  for (let n = 0; n < 16; n++) {
    const shift = lean * (1 - n / 16);
    px(C.skinDark, x - 2 + shift, y + n, 4, 1);
    px(C.skin, x + 2 + shift, y + n, 6, 1);
    if (n % 3 === 1 && n < 10) px(C.skinDark, x + 4 + shift, y + n, 4, 1);
  }
  px(C.clothDark, x - 2, y + 12, 11, 5);
  px(C.cloth, x + 2, y + 12, 7, 4);
  for (let n = 0; n < 5; n++) line(n % 2 ? C.weed : C.weedLight, x - 1 + n * 2 + lean * 0.7, y + 1, x - 2 + n * 2 + lean * 0.4, y + 7 + ((n * 3 + i) % 5));
  px(C.glow, x + 4 + lean * 0.6, y + 6, 2, 2);

  // Cabeça escondida pelo chapéu de palha; no escuro só se vê o brilho do Hóspede.
  const hx = x + 1 + lean * 1.2;
  px(C.skinDark, hx, y - 8, 8, 8);
  px(C.skin, hx + 3, y - 6, 5, 6);
  px(C.void, hx + 2, y - 7, 6, 3);
  px(C.glow, hx + 5, y - 6, 2, 1);
  if (raising || back) px(C.glowLight, hx + 4, y - 6, 3, 2);
  for (let n = 0; n < 4; n++) line(C.weed, hx + 3 + n * 1.5, y - 1, hx + 2 + n * 1.6, y + 3 + ((n + i) % 3));
  px(C.strawDark, hx - 7, y - 9, 21, 2);
  px(C.straw, hx - 6, y - 10, 19, 1);
  px(C.straw, hx - 1, y - 14, 9, 4);
  px(C.strawLight, hx, y - 14, 6, 1);
  px(C.paint, hx - 1, y - 11, 9, 1);

  const sx = x + 5 + lean;
  const sy = y + 3;
  const arms = (ax: number, ay: number, bx: number, by: number) => {
    line(C.skinDark, sx - 5, sy, ax, ay, 2);
    line(C.skinLight, sx, sy, bx, by, 2);
  };
  if (raising) arms(x + 1, y - 7, x + 5, y - 1);
  else if (back) arms(x - 5, y + 11, x + 6, y + 10);
  else if (i === F.chop) {
    oar(pen, x + 9, y + 5, x + 38, y + 18);
    arms(x + 12, y + 7, x + 18, y + 9);
  } else if (i === F.sweep) {
    oar(pen, x + 6, y + 8, x + 39, y + 6);
    arms(x + 12, y + 8, x + 17, y + 8);
  } else if (i === F.recovery) {
    oar(pen, x + 6, y + 2, x + 34, y + 21);
    arms(x + 10, y + 6, x + 14, y + 8);
  } else if (i === F.hurt) {
    oar(pen, x + 12, y + 14, x + 25, y - 16);
    arms(x + 14, y + 6, x + 16, y + 2);
  } else {
    // Em repouso, usa o remo como cajado.
    oar(pen, x + 14, y + 26 - sink, x + 13, y - 17);
    arms(x + 13, y + 5, x + 14, y + 1);
  }
}
