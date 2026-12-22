import type * as Phaser from 'phaser';
import { createAmazoniaArt } from './amazoniaArt';
import { createCarrancaArt } from './carrancaArt';
import { createChicoArt } from './chicoArt';
import { createSertaoEnemyArt } from './sertaoEnemyArt';
import { createVaqueiroArt } from './vaqueiroArt';
import { createShotArt } from './weaponArt';
import { createWorldArt } from './worldArt';

/** Desenha todas as texturas. Cada uma é criada uma vez só, então pode ser chamada por qualquer cena. */
export function createArt(scene: Phaser.Scene): void {
  const all = [
    createWorldArt,
    createSertaoEnemyArt,
    createChicoArt,
    createCarrancaArt,
    createAmazoniaArt,
    createShotArt,
    createVaqueiroArt,
  ];
  for (const create of all) create(scene);
}
