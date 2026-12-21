import * as Phaser from 'phaser';

const PICKUP_DISTANCE = 14;

/** Mancha de Saudade deixada no lugar da morte. Só existe uma por vez. */
export class Stain {
  amount = 0;
  private readonly glow: Phaser.GameObjects.Arc;
  private readonly core: Phaser.GameObjects.Rectangle;

  constructor(scene: Phaser.Scene) {
    this.glow = scene.add.circle(0, 0, 11, 0xb58cff, 0.25).setDepth(6).setVisible(false);
    this.core = scene.add.rectangle(0, 0, 6, 6, 0xd9c2ff).setRotation(Math.PI / 4).setDepth(7).setVisible(false);
    scene.tweens.add({ targets: this.glow, scale: 1.35, duration: 700, yoyo: true, repeat: -1 });
  }

  /** Substitui a mancha anterior, que se perde para sempre. */
  place(x: number, y: number, amount: number): void {
    this.amount = amount;
    this.glow.setPosition(x, y);
    this.core.setPosition(x, y);
    this.show(amount > 0);
  }

  /** Devolve a Saudade recuperada, ou 0 se o jogador não está em cima da mancha. */
  collect(x: number, y: number): number {
    if (this.amount === 0 || Phaser.Math.Distance.Between(x, y, this.core.x, this.core.y) > PICKUP_DISTANCE) return 0;
    const amount = this.amount;
    this.amount = 0;
    this.show(false);
    return amount;
  }

  private show(visible: boolean): void {
    this.glow.setVisible(visible);
    this.core.setVisible(visible);
  }
}
