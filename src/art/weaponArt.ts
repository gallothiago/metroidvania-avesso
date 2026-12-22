import * as Phaser from 'phaser';
import type { WeaponId } from '../systems/Weapons';
import { createSheet, type Pen } from './sheet';

const weaponTexture = (id: WeaponId): string => `arma-${id}`;

/** Cada arma é desenhada já girada em todos estes ângulos, para os pontos nunca ficarem tortos. */
const ANGLES = 48;
const SIZE = 84;
const OUTLINE = '#040308';

/** Quadro da arma apontando para o ângulo dado, em radianos (0 é para a frente). */
export function weaponFrame(angle: number): number {
  return Phaser.Math.Wrap(Math.round((angle / (Math.PI * 2)) * ANGLES), 0, ANGLES);
}

const W = {
  steel: '#5d5f6b',
  steelLight: '#9a9ca6',
  steelDark: '#363742',
  rust: '#5a2f26',
  wood: '#46332b',
  woodDark: '#2a1d1b',
  wrap: '#6e2426',
  bone: '#8f8371',
  boneLight: '#c8bda2',
  woodLight: '#6b4d3c',
  blood: '#8e3029',
  leather: '#6b4128',
  leatherLight: '#a06a3f',
  stone: '#8d8a92',
  glow: '#58e0c8',
};

interface Drawing {
  /** Ponto do desenho que fica na mão. */
  grip: { x: number; y: number };
  draw: (pen: Pen) => void;
}

const DRAW: Record<WeaponId, Drawing> = {
  // Lâmina gasta, quebrada na ponta.
  espada: {
    grip: { x: 2, y: 9 },
    draw: ({ px }) => {
      px(W.bone, 0, 9, 1, 1);
      px(W.wrap, 1, 9, 4, 1);
      px(W.steelDark, 5, 7, 1, 5);
      px(W.steel, 6, 9, 17, 1);
      px(W.steelDark, 6, 10, 15, 1);
      px(W.steelLight, 9, 9, 5, 1);
      px(W.steelLight, 18, 9, 4, 1);
      px(W.rust, 14, 9, 2, 2);
      px(W.rust, 7, 10, 2, 1);
    },
  },
  // Machado de lenha amarrado com pano, fio lascado.
  machado: {
    grip: { x: 5, y: 7 },
    draw: ({ px }) => {
      px(W.wood, 0, 7, 25, 1);
      px(W.woodDark, 0, 8, 25, 1);
      px(W.wrap, 3, 7, 4, 2);
      px(W.wrap, 17, 6, 2, 4);
      px(W.steelDark, 19, 5, 5, 5);
      px(W.steel, 19, 10, 6, 2);
      px(W.steel, 18, 12, 8, 1);
      px(W.steelLight, 18, 13, 3, 1);
      px(W.steelLight, 22, 13, 4, 1);
      px(W.rust, 20, 9, 3, 2);
      px(W.steelDark, 20, 3, 3, 2);
    },
  },
  // Vara comprida com ponta de ferro batido e um trapo.
  lanca: {
    grip: { x: 14, y: 9 },
    draw: ({ px }) => {
      px(W.wood, 0, 9, 35, 1);
      for (let n = 0; n < 6; n++) px(W.woodDark, 2 + n * 6, 9, 2, 1);
      px(W.wrap, 12, 9, 5, 1);
      px(W.wrap, 32, 8, 3, 3);
      px(W.wrap, 30, 11, 2, 2);
      px(W.steelDark, 35, 8, 2, 3);
      px(W.steel, 37, 8, 3, 3);
      px(W.steelLight, 38, 9, 5, 1);
      px(W.steel, 40, 10, 1, 1);
    },
  },
  // Lâmina larga, com a ponta mais pesada.
  facao: {
    grip: { x: 2, y: 9 },
    draw: ({ px }) => {
      px(W.woodDark, 0, 8, 6, 3);
      px(W.wood, 1, 9, 4, 1);
      px(W.steel, 6, 8, 16, 3);
      px(W.steel, 14, 11, 9, 1);
      px(W.steelLight, 8, 8, 13, 1);
      px(W.steelDark, 6, 10, 9, 1);
      px(W.rust, 11, 9, 3, 2);
      px(W.steelLight, 21, 9, 2, 2);
    },
  },
  // Duas facas de peixe presas na mesma mão, em V.
  peixeiras: {
    grip: { x: 2, y: 9 },
    draw: ({ px, line }) => {
      px(W.bone, 0, 8, 5, 3);
      px(W.wrap, 2, 8, 1, 3);
      line(W.steelLight, 5, 7, 18, 3);
      line(W.steel, 5, 8, 17, 5);
      line(W.steelLight, 5, 11, 18, 14);
      line(W.steelDark, 5, 10, 17, 12);
    },
  },
  // Osso afiado, amarrado com couro.
  faca: {
    grip: { x: 2, y: 9 },
    draw: ({ px }) => {
      px(W.boneLight, 0, 8, 2, 3);
      px(W.wrap, 2, 9, 4, 1);
      px(W.bone, 6, 8, 4, 3);
      px(W.boneLight, 7, 8, 9, 1);
      px(W.bone, 10, 9, 6, 1);
      px(W.boneLight, 16, 9, 2, 1);
      px(W.blood, 12, 9, 3, 1);
    },
  },
  // Cabo comprido e lâmina em gancho.
  foice: {
    grip: { x: 8, y: 6 },
    draw: ({ px, line }) => {
      px(W.wood, 0, 6, 31, 1);
      px(W.woodDark, 0, 7, 31, 1);
      px(W.wrap, 6, 6, 4, 2);
      px(W.steelDark, 29, 4, 3, 5);
      line(W.steel, 32, 5, 36, 10, 2);
      line(W.steel, 36, 10, 35, 17, 2);
      line(W.steelLight, 34, 6, 38, 11);
      line(W.steelLight, 37, 12, 35, 19);
      px(W.rust, 33, 7, 2, 2);
    },
  },
  enxada: {
    grip: { x: 6, y: 6 },
    draw: ({ px }) => {
      px(W.wood, 0, 6, 29, 1);
      px(W.woodDark, 2, 7, 27, 1);
      px(W.wrap, 4, 6, 3, 2);
      px(W.steelDark, 26, 4, 4, 5);
      px(W.steel, 25, 9, 6, 6);
      px(W.steelDark, 25, 9, 2, 5);
      px(W.steelLight, 24, 15, 8, 1);
      px(W.rust, 28, 10, 2, 3);
    },
  },
  forcado: {
    grip: { x: 13, y: 9 },
    draw: ({ px, line }) => {
      px(W.wood, 0, 9, 32, 1);
      px(W.woodDark, 3, 10, 27, 1);
      px(W.wrap, 11, 9, 4, 2);
      px(W.steelDark, 32, 5, 2, 9);
      px(W.steel, 34, 9, 8, 1);
      px(W.steelLight, 38, 9, 5, 1);
      px(W.steel, 34, 5, 7, 1);
      line(W.steel, 34, 13, 40, 15);
      px(W.rust, 34, 13, 2, 1);
    },
  },
  // Enrolado na mão; a corda só se estica no golpe.
  chicote: {
    grip: { x: 2, y: 7 },
    draw: ({ px, line }) => {
      px(W.woodDark, 0, 6, 8, 3);
      px(W.wrap, 1, 7, 6, 1);
      line(W.leather, 8, 7, 13, 11, 2);
      line(W.leather, 13, 11, 9, 16, 2);
      line(W.leatherLight, 9, 16, 4, 13);
      line(W.leather, 4, 13, 7, 10);
      px(W.boneLight, 7, 10);
    },
  },
  marreta: {
    grip: { x: 5, y: 9 },
    draw: ({ px }) => {
      px(W.wood, 0, 9, 24, 2);
      px(W.woodDark, 0, 10, 24, 1);
      px(W.wrap, 3, 9, 4, 2);
      px(W.steelDark, 20, 2, 11, 16);
      px(W.steel, 21, 3, 9, 14);
      px(W.steelLight, 21, 3, 9, 2);
      px(W.steelLight, 21, 15, 9, 1);
      px(W.rust, 23, 7, 4, 5);
      px(W.stone, 27, 13, 3, 2);
    },
  },
  espadao: {
    grip: { x: 5, y: 9 },
    draw: ({ px }) => {
      px(W.woodDark, 0, 9, 9, 2);
      px(W.wrap, 2, 9, 5, 2);
      px(W.steelDark, 9, 5, 2, 10);
      px(W.steel, 11, 7, 29, 6);
      px(W.steelDark, 11, 10, 26, 2);
      px(W.steelLight, 11, 7, 27, 1);
      for (let n = 0; n < 5; n++) px(W.steelLight, 14 + n * 6, 13, 3, 1);
      px(W.rust, 17, 8, 5, 2);
      px(W.rust, 31, 9, 3, 2);
      px(W.steel, 40, 8, 2, 4);
    },
  },
  // Forquilha com elástico de câmara de ar.
  baladeira: {
    grip: { x: 3, y: 9 },
    draw: ({ px, line }) => {
      px(W.wood, 0, 9, 7, 2);
      line(W.wood, 7, 9, 12, 4, 2);
      line(W.wood, 7, 10, 12, 15, 2);
      px(W.leather, 12, 3, 2, 2);
      px(W.leather, 12, 15, 2, 2);
      line(W.blood, 12, 5, 4, 7);
      line(W.blood, 12, 15, 4, 12);
      px(W.leather, 3, 8, 2, 4);
    },
  },
  remo: {
    grip: { x: 11, y: 8 },
    draw: ({ px }) => {
      px(W.wood, 0, 8, 29, 1);
      px(W.woodDark, 0, 9, 29, 1);
      px(W.wrap, 9, 8, 4, 2);
      px(W.wood, 27, 5, 13, 7);
      px(W.woodLight, 28, 5, 11, 2);
      px(W.blood, 34, 5, 2, 7);
      px(W.woodDark, 28, 11, 12, 1);
      px(W.wood, 40, 7, 1, 3);
    },
  },
  arpao: {
    grip: { x: 13, y: 9 },
    draw: ({ px, line }) => {
      px(W.woodDark, 0, 9, 28, 1);
      px(W.woodLight, 4, 9, 6, 1);
      line(W.bone, 14, 10, 28, 11);
      px(W.steel, 28, 9, 12, 1);
      px(W.steelLight, 33, 9, 9, 1);
      line(W.steelLight, 40, 9, 36, 6);
      line(W.steel, 40, 9, 36, 12);
      px(W.glow, 30, 8, 2, 3);
    },
  },
  // Tambor inteiro na ponta de um cabo.
  alfaia: {
    grip: { x: 5, y: 10 },
    draw: ({ px, line }) => {
      px(W.wood, 0, 10, 20, 2);
      px(W.wrap, 3, 10, 4, 2);
      px(W.blood, 17, 3, 16, 16);
      px(W.wrap, 17, 14, 16, 5);
      px(W.boneLight, 16, 2, 2, 18);
      px(W.boneLight, 32, 2, 2, 18);
      px(W.bone, 34, 4, 1, 14);
      for (let n = 0; n < 3; n++) {
        line(W.bone, 18, 4 + n * 5, 25, 8 + n * 5);
        line(W.bone, 25, 8 + n * 5, 31, 4 + n * 5);
      }
    },
  },
  borduna: {
    grip: { x: 5, y: 8 },
    draw: ({ px }) => {
      px(W.woodDark, 0, 8, 14, 2);
      for (let n = 0; n < 4; n++) px(n % 2 ? W.boneLight : W.blood, 3 + n * 2, 8, 2, 2);
      px(W.woodDark, 13, 6, 18, 6);
      px(W.wood, 13, 6, 18, 3);
      px(W.woodLight, 16, 6, 13, 1);
      for (let n = 0; n < 5; n++) px(W.boneLight, 15 + n * 3, 9 + (n % 2), 1, 1);
      px(W.wood, 31, 7, 1, 4);
    },
  },
  arco: {
    grip: { x: 11, y: 17 },
    draw: ({ px, line }) => {
      line(W.bone, 3, 1, 3, 33);
      line(W.wood, 3, 1, 9, 6, 2);
      line(W.wood, 9, 6, 11, 14, 2);
      line(W.woodLight, 11, 14, 11, 20, 2);
      line(W.wood, 11, 20, 9, 28, 2);
      line(W.wood, 9, 28, 3, 33, 2);
      px(W.wrap, 10, 15, 4, 5);
      px(W.glow, 4, 2, 2, 1);
      px(W.glow, 4, 32, 2, 1);
    },
  },
};

/** O que voa das armas de longe. */
export function createShotArt(scene: Phaser.Scene): void {
  createSheet(scene, {
    key: 'flecha',
    width: 18,
    height: 7,
    outline: OUTLINE,
    draw: ({ px }) => {
      px(W.woodLight, 2, 3, 11, 1);
      px(W.steelLight, 13, 2, 2, 3);
      px(W.steelLight, 15, 3, 1, 1);
      px(W.blood, 1, 2, 3, 1);
      px(W.blood, 1, 4, 3, 1);
    },
  });
  createSheet(scene, { key: 'pedra', width: 7, height: 7, outline: OUTLINE, draw: ({ px }) => px(W.stone, 2, 2, 3, 3) });
}

/** Desenha uma arma em todos os ângulos, na primeira vez em que ela aparece. Devolve a chave da textura. */
export function prepareWeapon(scene: Phaser.Scene, id: WeaponId): string {
  const texture = weaponTexture(id);
  if (scene.textures.exists(texture)) return texture;
  const { grip, draw } = DRAW[id];
  const source = rasterize(draw);
  createSheet(scene, {
    key: texture,
    width: SIZE,
    height: SIZE,
    count: ANGLES,
    outline: OUTLINE,
    draw: ({ px }, i) => {
      const angle = (i / ANGLES) * Math.PI * 2;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) {
          const [dx, dy] = [x - SIZE / 2, y - SIZE / 2];
          const color = source.get(key(Math.round(dx * cos + dy * sin) + grip.x, Math.round(dy * cos - dx * sin) + grip.y));
          if (color) px(color, x, y);
        }
      }
    },
  });
  return texture;
}

const key = (x: number, y: number) => x * 1000 + y;

/** Guarda o desenho ponto a ponto, para depois girar sem borrar. */
function rasterize(draw: (pen: Pen) => void): Map<number, string> {
  const pixels = new Map<number, string>();
  const px: Pen['px'] = (color, x, y, w = 1, h = 1) => {
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) pixels.set(key(x + i, y + j), color);
  };
  const line: Pen['line'] = (color, x0, y0, x1, y1, size = 1) => {
    const steps = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= steps; i++) px(color, Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), size, size);
  };
  draw({ px, line });
  return pixels;
}
