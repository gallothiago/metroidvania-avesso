import * as Phaser from 'phaser';
import type { WeaponId } from '../systems/Weapons';
import { createSheet, type Pen } from './sheet';

export const weaponTexture = (id: WeaponId): string => `arma-${id}`;

/** Cada arma é desenhada já girada em todos estes ângulos, para os pontos nunca ficarem tortos. */
const ANGLES = 48;
const SIZE = 84;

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
};

export function createWeaponArt(scene: Phaser.Scene): void {
  for (const id of Object.keys(DRAW) as WeaponId[]) {
    const { grip, draw } = DRAW[id];
    const source = rasterize(draw);
    createSheet(scene, {
      key: weaponTexture(id),
      width: SIZE,
      height: SIZE,
      count: ANGLES,
      outline: '#040308',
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
  }
}

const key = (x: number, y: number) => x * 1000 + y;

/** Guarda o desenho ponto a ponto, para depois girar sem borrar. */
function rasterize(draw: (pen: Pen) => void): Map<number, string> {
  const pixels = new Map<number, string>();
  const px: Pen['px'] = (color, x, y, w = 1, h = 1) => {
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) pixels.set(key(x + i, y + j), color);
  };
  draw({ px, line: () => undefined });
  return pixels;
}
