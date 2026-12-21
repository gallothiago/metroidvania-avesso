import * as Phaser from 'phaser';
import { PLAYER, type Player } from '../entities/Player';

const WIDTH = 90;

/** Barras de vida e de fôlego, fixas no canto da tela. */
export class Hud {
  private readonly health: Phaser.GameObjects.Rectangle;
  private readonly stamina: Phaser.GameObjects.Rectangle;

  constructor(private readonly scene: Phaser.Scene) {
    this.health = this.addBar(8, 6, 0xb83a3a);
    this.stamina = this.addBar(17, 4, 0x4f9d5b);
  }

  update(player: Player): void {
    this.health.setScale(player.health / PLAYER.maxHealth, 1);
    this.stamina.setScale(player.stamina / PLAYER.maxStamina, 1);
  }

  private addBar(y: number, height: number, color: number): Phaser.GameObjects.Rectangle {
    this.scene.add.rectangle(7, y - 1, WIDTH + 2, height + 2, 0x000000, 0.6).setOrigin(0).setScrollFactor(0).setDepth(90);
    return this.scene.add.rectangle(8, y, WIDTH, height, color).setOrigin(0).setScrollFactor(0).setDepth(91);
  }
}
