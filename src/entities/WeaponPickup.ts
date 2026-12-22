import * as Phaser from 'phaser';
import { prepareWeapon, weaponFrame } from '../art/weaponArt';
import type { WeaponId } from '../systems/Weapons';
import { addLight } from '../world/Ambience';

/** Arma caída no cenário, que o jogador pega ao encostar. */
export class WeaponPickup {
  private readonly glow: Phaser.GameObjects.Image;
  private readonly image: Phaser.GameObjects.Image;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly x: number,
    private readonly y: number,
    readonly id: WeaponId,
  ) {
    this.glow = addLight(scene, x, y, 0xb8c4e0, 0.5, 0.6);
    this.image = scene.add.image(x - 8, y + 8, prepareWeapon(scene, id), weaponFrame(-Math.PI / 4)).setDepth(6);
  }

  isTouching(x: number, y: number): boolean {
    return Phaser.Math.Distance.Between(x, y, this.x, this.y) <= 18;
  }

  destroy(): void {
    this.scene.tweens.killTweensOf(this.glow);
    this.glow.destroy();
    this.image.destroy();
  }
}
