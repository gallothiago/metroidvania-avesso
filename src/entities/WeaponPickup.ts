import * as Phaser from 'phaser';
import { WEAPONS, type WeaponId } from '../systems/Weapons';
import { WeaponSprite } from './WeaponSprite';

/** Arma caída no cenário, que o jogador pega ao encostar. */
export class WeaponPickup {
  private taken = false;
  private readonly glow: Phaser.GameObjects.Arc;
  private readonly sprite: WeaponSprite;

  constructor(
    scene: Phaser.Scene,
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

  /** Devolve true no quadro em que o jogador pega a arma. */
  collect(x: number, y: number): boolean {
    if (this.taken || Phaser.Math.Distance.Between(x, y, this.x, this.y) > 18) return false;
    this.taken = true;
    this.glow.setVisible(false);
    this.sprite.container.setVisible(false);
    return true;
  }
}
