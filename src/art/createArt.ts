import type * as Phaser from 'phaser';
import { createCarrancaArt } from './carrancaArt';
import { createFlaskArt, createHostArt, createPlayerArt, createSlashArt } from './characterArt';
import { createChicoArt } from './chicoArt';
import { createMaceioArt } from './maceioArt';
import { createSertaoEnemyArt } from './sertaoEnemyArt';
import { createVaqueiroArt } from './vaqueiroArt';
import { createWeaponArt } from './weaponArt';
import { createWorldArt } from './worldArt';

/** Desenha todas as texturas. Cada uma é criada uma vez só, então pode ser chamada por qualquer cena. */
export function createArt(scene: Phaser.Scene): void {
  const all = [
    createWorldArt,
    createPlayerArt,
    createHostArt,
    createSertaoEnemyArt,
    createChicoArt,
    createCarrancaArt,
    createMaceioArt,
    createSlashArt,
    createFlaskArt,
    createWeaponArt,
    createVaqueiroArt,
  ];
  for (const create of all) create(scene);
}
