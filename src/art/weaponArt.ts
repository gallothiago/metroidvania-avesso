import * as Phaser from 'phaser';
import type { WeaponId } from '../systems/Weapons';
import { createSheet, type Pen } from './sheet';

export const weaponTexture = (id: WeaponId): string => `arma-${id}`;
/** A mão fica neste ponto do desenho, com a arma apontando para a direita. */
export const GRIP = { x: 4, y: 9 };
const HEIGHT = 18;

const W = {
  steel: '#8b8f9c',
  steelLight: '#d6d9e0',
  steelDark: '#4b4d5a',
  rust: '#6e3b2a',
  wood: '#5a4032',
  woodDark: '#35251f',
  wrap: '#8e2b2c',
};

const DRAW: Record<WeaponId, { width: number; draw: (pen: Pen) => void }> = {
  espada: {
    width: 32,
    draw: ({ px }) => {
      px(W.woodDark, 1, 8, 6, 2);
      px(W.wrap, 3, 8, 1, 2);
      px(W.steelDark, 7, 6, 2, 6);
      px(W.steel, 9, 8, 18, 2);
      px(W.steelLight, 9, 8, 20, 1);
      px(W.rust, 13, 9, 3, 1);
      px(W.rust, 21, 9, 2, 1);
      // Fio lascado.
      px(W.steelDark, 18, 9);
      px(W.steelLight, 28, 9);
    },
  },
  machado: {
    width: 33,
    draw: ({ px }) => {
      px(W.wood, 1, 8, 28, 2);
      px(W.woodDark, 1, 9, 28, 1);
      px(W.wrap, 4, 8, 4, 2);
      px(W.steelDark, 22, 5, 7, 7);
      px(W.steel, 22, 10, 8, 3);
      px(W.steel, 21, 13, 10, 2);
      px(W.steelLight, 20, 15, 12, 1);
      px(W.rust, 24, 11, 4, 2);
      px(W.steelDark, 24, 3, 3, 3);
    },
  },
  lanca: {
    width: 48,
    draw: ({ px }) => {
      px(W.wood, 1, 8, 35, 2);
      px(W.woodDark, 1, 9, 35, 1);
      px(W.wrap, 33, 7, 3, 4);
      px(W.wrap, 31, 11, 2, 3);
      px(W.steelDark, 36, 7, 3, 4);
      px(W.steel, 38, 7, 4, 4);
      px(W.steelLight, 39, 8, 7, 1);
      px(W.steel, 42, 9, 3, 1);
    },
  },
};

export function createWeaponArt(scene: Phaser.Scene): void {
  for (const id of Object.keys(DRAW) as WeaponId[]) {
    createSheet(scene, { key: weaponTexture(id), height: HEIGHT, outline: '#040308', ...DRAW[id] });
  }
}
