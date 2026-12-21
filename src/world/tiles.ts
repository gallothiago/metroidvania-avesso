import * as Phaser from 'phaser';
import { TILE } from './rooms';

export const TILESET = 'sertao';
export const Tiles = { earth: 0, surface: 1, platform: 2 } as const;

/** Desenha os blocos do Sertão numa textura: terra, chão rachado com sal e plataforma. */
export function createTileset(scene: Phaser.Scene): void {
  if (scene.textures.exists(TILESET)) return;
  const g = scene.make.graphics({}, false);
  const rect = (color: number, x: number, y: number, w: number, h: number) => g.fillStyle(color).fillRect(x, y, w, h);

  for (const tile of [Tiles.earth, Tiles.surface]) {
    const x = tile * TILE;
    rect(0x6b3d2e, x, 0, TILE, TILE);
    rect(0x5a3227, x + 3, 6, 4, 1);
    rect(0x5a3227, x + 7, 7, 1, 4);
    rect(0x5a3227, x + 11, 11, 3, 1);
  }
  rect(0xe3d3b4, TILE, 0, TILE, 2);
  rect(0xa8664a, TILE, 2, TILE, 2);
  rect(0x5a3227, TILE + 5, 0, 1, 5);
  rect(0x5a3227, TILE + 12, 0, 1, 3);

  rect(0xe3d3b4, TILE * 2, 0, TILE, 2);
  rect(0x8a5340, TILE * 2, 2, TILE, 3);

  g.generateTexture(TILESET, TILE * 3, TILE);
  g.destroy();
}

/** Céu fixo atrás de todas as salas: o sol é um buraco preto que puxa a luz. */
export function createSky(scene: Phaser.Scene): void {
  const far = (object: Phaser.GameObjects.Shape, factor: number) => object.setScrollFactor(factor, factor / 3).setDepth(-10);
  far(scene.add.circle(232, 52, 40, 0xe8b872, 0.1), 0.05);
  far(scene.add.circle(232, 52, 29, 0xe8b872, 0.25), 0.05);
  far(scene.add.circle(232, 52, 23, 0x0b0608), 0.05);
  for (let i = 0; i < 9; i++) {
    const height = 40 + ((i * 37) % 45);
    far(scene.add.rectangle(i * 72, 190, 58 + ((i * 23) % 30), height * 2, 0x3f272a), 0.2);
  }
}
