import * as Phaser from 'phaser';
import type { Player } from '../entities/Player';
import type { Progress } from '../systems/Progress';

const PIXELS_PER_POINT = 0.9;
const MAX_WIDTH = 210;

interface Bar {
  back: Phaser.GameObjects.Rectangle;
  fill: Phaser.GameObjects.Rectangle;
}

/** Vida, fôlego e Saudade, fixos no topo da tela. */
export class Hud {
  private readonly health: Bar;
  private readonly stamina: Bar;
  private readonly saudade: Phaser.GameObjects.Text;
  private readonly weapon: Phaser.GameObjects.Text;
  private readonly bossParts: Phaser.GameObjects.GameObject[];
  private readonly bossFill: Phaser.GameObjects.Rectangle;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly progress: Progress,
    private readonly touch: boolean,
  ) {
    this.health = this.addBar(8, 6, 0x9c2a26);
    this.stamina = this.addBar(17, 4, 0x6f7d4e);
    this.saudade = scene.add
      .text(312, 13, '', { fontFamily: 'monospace', fontSize: '12px', color: '#d9c2ff' })
      .setOrigin(1, 0.5)
      .setScrollFactor(0)
      .setDepth(91);
    this.weapon = scene.add
      .text(7, 30, '', { fontFamily: 'monospace', fontSize: '10px', color: '#ffffff' })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(91);

    const bossName = scene.add
      .text(160, 42, 'Vaqueiro de Couro Vivo', { fontFamily: 'serif', fontSize: '11px', color: '#e3d3b4' })
      .setOrigin(0.5);
    const bossBack = scene.add.rectangle(59, 50, 202, 6, 0x000000, 0.6).setOrigin(0);
    this.bossFill = scene.add.rectangle(60, 51, 200, 4, 0x9c2a26).setOrigin(0);
    this.bossParts = [bossName, bossBack, this.bossFill];
    for (const part of [bossName, bossBack, this.bossFill]) part.setScrollFactor(0).setDepth(91).setVisible(false);
  }

  /** Nome e vida do chefe, ou null fora da luta. */
  showBoss(ratio: number | null): void {
    for (const part of this.bossParts) (part as Phaser.GameObjects.Rectangle).setVisible(ratio !== null);
    if (ratio !== null) this.bossFill.setScale(ratio, 1);
  }

  update(player: Player): void {
    this.setBar(this.health, player.health, this.progress.maxHealth);
    this.setBar(this.stamina, player.stamina, this.progress.maxStamina);
    this.saudade.setText(`◆ ${this.progress.saudade}`);
    const { weapon, weapons } = this.progress;
    const hint = weapons.length > 1 && !this.touch ? '  Q: trocar' : '';
    this.weapon.setText(weapon.name + hint);
  }

  /** A barra cresce junto com o atributo. */
  private setBar(bar: Bar, value: number, max: number): void {
    const width = Math.min(MAX_WIDTH, max * PIXELS_PER_POINT);
    bar.back.setScale(width + 2, 1);
    bar.fill.setScale((width * value) / max, 1);
  }

  private addBar(y: number, height: number, color: number): Bar {
    const back = this.scene.add.rectangle(7, y - 1, 1, height + 2, 0x000000, 0.6);
    const fill = this.scene.add.rectangle(8, y, 1, height, color);
    for (const part of [back, fill]) part.setOrigin(0).setScrollFactor(0).setDepth(part === back ? 90 : 91);
    return { back, fill };
  }
}
