import type * as Phaser from 'phaser';
import { addImage } from '../art/imagens';
import type { AmuletId } from '../systems/Items';
import { WEAPON_ORDER, type WeaponId } from '../systems/Weapons';

/** Na ordem em que arte/menu.py pinta. */
const ITEMS = ['figa', 'santinho', 'concha', 'patua', 'medalha', 'frasco', 'fragmento', 'salto', 'mergulho', 'mapa', 'olho', 'bilhete', 'visita', 'sombra', 'voz', 'escalada', 'atraso', 'passo'] as const;
const WEAPONS_DRAWN = ['espada', 'machado', 'lanca', 'foice', 'faca', 'arpao', 'chicote', 'arco', 'forcado', 'espadao', 'borduna', 'peixeiras', 'marreta', 'baladeira', 'remo'];

export type IconId = WeaponId | AmuletId | (typeof ITEMS)[number];

export function addIcon(scene: Phaser.Scene, x: number, y: number, id: IconId): Phaser.GameObjects.Image {
  const isWeapon = (WEAPON_ORDER as readonly string[]).includes(id);
  return addImage(scene, x, y, isWeapon ? 'icones-armas' : 'icones-itens', isWeapon ? WEAPONS_DRAWN.indexOf(id) : ITEMS.indexOf(id as (typeof ITEMS)[number]));
}

/** Lado do espaço de item, em unidades da tela. */
export const SLOT = 30;

/** Espaço de item com o desenho no meio. Os quadros são: comum, escolhido e adormecido. */
export function addSlot(scene: Phaser.Scene, x: number, y: number, id: IconId | null, look: 'comum' | 'escolhido' | 'adormecido' = 'comum', side = SLOT): Phaser.GameObjects.Image[] {
  const back = addImage(scene, x, y, 'menu-espaco', { comum: 0, escolhido: 1, adormecido: 2 }[look]).setOrigin(0);
  back.setDisplaySize(side, side);
  return id ? [back, addIcon(scene, x + side / 2, y + side / 2, id)] : [back];
}
