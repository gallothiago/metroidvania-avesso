import * as Phaser from 'phaser';
import type { StainData } from '../systems/Progress';

const PICKUP_DISTANCE = 14;

/** Desenho da mancha de Saudade. Só existe uma por vez no mapa todo. */
export class Stain {
  private readonly glow: Phaser.GameObjects.Arc;
  private readonly core: Phaser.GameObjects.Rectangle;

  constructor(scene: Phaser.Scene) {
    this.glow = scene.add.circle(0, 0, 11, 0xb58cff, 0.25).setDepth(6);
    this.core = scene.add.rectangle(0, 0, 6, 6, 0xd9c2ff).setRotation(Math.PI / 4).setDepth(7);
    scene.tweens.add({ targets: this.glow, scale: 1.35, duration: 700, yoyo: true, repeat: -1 });
    this.show(null);
  }

  /** Mostra a mancha, ou esconde com null. */
  show(data: StainData | null): void {
    for (const part of [this.glow, this.core]) {
      part.setVisible(data !== null);
      if (data) part.setPosition(data.x, data.y);
    }
  }

  isTouching(x: number, y: number): boolean {
    return this.core.visible && Phaser.Math.Distance.Between(x, y, this.core.x, this.core.y) <= PICKUP_DISTANCE;
  }
}
