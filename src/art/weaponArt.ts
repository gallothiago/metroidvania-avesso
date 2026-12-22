import * as Phaser from 'phaser';
import type { WeaponId } from '../systems/Weapons';
import { artScale } from './imagens';

/** Aponta a arma para um ângulo em radianos (0 é para a frente), com a mão no centro da imagem. */
export function showWeapon(image: Phaser.GameObjects.Image, id: WeaponId, angle: number, facing = 1): void {
  const key = `arma-${id}`;
  if (image.texture.key !== key) image.setTexture(key).setScale(artScale(key));
  image.setFlipX(facing < 0).setRotation(facing * angle);
}
