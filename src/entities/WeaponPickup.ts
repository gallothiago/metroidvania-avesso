import * as Phaser from 'phaser';
import { WEAPONS, type WeaponId } from '../systems/Weapons';
import { WeaponSprite } from './WeaponSprite';

/** Arma caída no cenário, que o jogador pega ao encostar. */
export class WeaponPickup {
  private readonly glow: Phaser.GameObjects.Arc;
  private readonly sprite: WeaponSprite;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly x: number,
    private readonly y: number,
    readonly id: WeaponId,
  ) {
    this.glow = scene.add.circle(x, y, 14, 0xf4f0ff, 0.15).setDepth(5);
    this.sprite = new WeaponSprite(scene, WEAPONS[id]);
    const half = WEAPONS[id].look.length / 2;
    this.sprite.container.setDepth(6).setPosition(x - half * 0.7, y + half * 0.7).setRotation(-Math.PI / 4);
    scene.tweens.add({ targets: this.glow, scale: 1.3, duration: 800, yoyo: true, repeat: -1 });
  }

  isTouching(x: number, y: number): boolean {
    return Phaser.Math.Distance.Between(x, y, this.x, this.y) <= 18;
  }

  destroy(): void {
    this.scene.tweens.killTweensOf(this.glow);
    this.glow.destroy();
    this.sprite.container.destroy();
  }
}
