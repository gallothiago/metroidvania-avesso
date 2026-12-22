import * as Phaser from 'phaser';
import { createSheet } from './sheet';

/** Textura vazia do mapa que só segura os corpos. */
export const BLOCKS = 'blocos';

export const Props = {
  lamp: 'candeeiro',
  cactus: 'mandacaru',
  tree: 'arvore',
  bones: 'ossada',
  shadow: 'sombra',
  lever: 'alavanca',
  gate: 'portao',
  door: 'porta',
} as const;

/** Onde fica a chama do Candeeiro, a partir do pé do poste. */
export const LANTERN = { x: 12.5, y: 29 };

/** A única textura que não vem de imagem. Pode ser chamada por qualquer cena. */
export function createBlocks(scene: Phaser.Scene): void {
  createSheet(scene, { key: BLOCKS, width: 32, height: 16, draw: () => {} });
}
