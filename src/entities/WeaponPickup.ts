import * as Phaser from 'phaser';
import { WEAPONS, type WeaponId } from '../systems/Weapons';
import { addLight } from '../world/Ambience';
import { WeaponSprite } from './WeaponSprite';

/** Arma caída no cenário, que o jogador pega ao encostar. */
export class WeaponPickup {
  private readonly glow: Phaser.GameObjects.Image;
  private readonly sprite: WeaponSprite;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly x: number,
    private readonly y: number,
    readonly id: WeaponId,
  ) {
    this.glow = addLight(scene, x, y, 0xb8c4e0, 0.5, 0.6);
    this.sprite = new WeaponSprite(scene, id);
    const half = WEAPONS[id].length / 2;
    this.sprite.image.setDepth(6).setPosition(x - half * 0.7, y + half * 0.7).setRotation(-Math.PI / 4);
  }

  isTouching(x: number, y: number): boolean {
    return Phaser.Math.Distance.Between(x, y, this.x, this.y) <= 18;
  }

  destroy(): void {
    this.scene.tweens.killTweensOf(this.glow);
    this.glow.destroy();
    this.sprite.image.destroy();
  }
}
