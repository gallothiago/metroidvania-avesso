import * as Phaser from 'phaser';
import type { StainData } from '../systems/Progress';
import { addLight } from '../world/Ambience';

const PICKUP_DISTANCE = 14;

/** Desenho da mancha de Saudade. Só existe uma por vez no mapa todo. */
export class Stain {
  private readonly glow: Phaser.GameObjects.Image;
  private readonly core: Phaser.GameObjects.Rectangle;

  constructor(scene: Phaser.Scene) {
    this.glow = addLight(scene, 0, 0, 0x9a7aff, 0.6, 0.9);
    this.core = scene.add.rectangle(0, 0, 6, 6, 0xd9c2ff).setRotation(Math.PI / 4).setDepth(83);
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
