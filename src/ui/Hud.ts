import * as Phaser from 'phaser';
import { BODY, TITLE } from './fonts';
import { FLASK } from '../art/characterArt';
import { addImage } from '../art/imagens';
import { audio } from '../audio/engine';
import type { Player } from '../entities/Player';
import type { PowerCaster } from '../entities/PowerCaster';
import { ABSENCE } from '../systems/Powers';
import { addIcon, type IconId } from './icons';
import { MAP_ICON, MENU_ICON, POWER_KEYS, SOUND_ICON } from '../input/Controls';
import type { Progress } from '../systems/Progress';
import { WEAPONS, type WeaponId } from '../systems/Weapons';
import { DETAIL } from './view';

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
  private readonly absence: Bar;
  /** Os dois poderes em uso, para quem não tem botões de toque. */
  private readonly powers: { id: IconId | null; image: Phaser.GameObjects.Image | null; key: Phaser.GameObjects.Text }[];
  private readonly saudade: Phaser.GameObjects.Text;
  private readonly weapon: Phaser.GameObjects.Text;
  private readonly spare: Phaser.GameObjects.Text;
  private readonly soundIcon: Phaser.GameObjects.Graphics;
  private readonly flasks: Phaser.GameObjects.Image[] = [];
  private readonly bossParts: Phaser.GameObjects.GameObject[];
  private readonly bossName: Phaser.GameObjects.Text;
  private readonly mapIcon: Phaser.GameObjects.Graphics;
  private readonly bossFill: Phaser.GameObjects.Rectangle;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly progress: Progress,
    private readonly touch: boolean,
  ) {
    this.health = this.addBar(8, 6, 0x9c2a26);
    this.stamina = this.addBar(17, 4, 0x6f7d4e);
    this.absence = this.addBar(23, 3, 0xa98cff);
    this.saudade = scene.add
      .text(312, 13, '', { resolution: DETAIL, fontFamily: BODY, fontSize: '13px', color: '#d9c2ff' })
      .setOrigin(1, 0.5)
      .setScrollFactor(0)
      .setDepth(91);
    this.soundIcon = scene.add.graphics().setScrollFactor(0).setDepth(91);
    this.drawSoundIcon();
    // Três riscos: a ficha do personagem.
    const menuIcon = scene.add.graphics().setScrollFactor(0).setDepth(91).fillStyle(0xa59c94);
    for (const dy of [-4, 0, 4]) menuIcon.fillRect(MENU_ICON.x - 5, MENU_ICON.y + dy - 1, 11, 2);
    // Folha dobrada em três: o mapa.
    this.mapIcon = scene.add.graphics().setScrollFactor(0).setDepth(91);
    for (let i = 0; i < 3; i++) this.mapIcon.fillStyle(i % 2 ? 0x7d7362 : 0xa59c94).fillRect(MAP_ICON.x - 6 + i * 4, MAP_ICON.y - 5 + (i % 2), 4, 9);
    this.mapIcon.fillStyle(0x9c2a26).fillRect(MAP_ICON.x + 3, MAP_ICON.y - 2, 2, 2);
    const label = (color: string) =>
      scene.add.text(7, 44, '', { resolution: DETAIL, fontFamily: BODY, fontSize: '11.5px', color, stroke: '#0b0a12', strokeThickness: 3 }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(91);
    this.powers = POWER_KEYS.map((key, i) => ({ id: null, image: null, key: label('#a98cff').setText(key).setPosition(27 + i * 28, 70).setVisible(false) }));
    this.weapon = label('#ffc766');
    this.spare = label('#8d8276');

    this.bossName = scene.add
      .text(160, 58, '', { resolution: DETAIL, fontFamily: TITLE, fontSize: '11px', color: '#e3d3b4' })
      .setOrigin(0.5);
    const bossBack = scene.add.rectangle(59, 66, 202, 6, 0x000000, 0.6).setOrigin(0);
    this.bossFill = scene.add.rectangle(60, 67, 200, 4, 0x9c2a26).setOrigin(0);
    this.bossParts = [this.bossName, bossBack, this.bossFill];
    for (const part of [this.bossName, bossBack, this.bossFill]) part.setScrollFactor(0).setDepth(91).setVisible(false);
  }

  /** Alto-falante com ondas, ou riscado quando está mudo. */
  drawSoundIcon(): void {
    const { x, y } = SOUND_ICON;
    const g = this.soundIcon.clear().fillStyle(audio.muted ? 0x7d7362 : 0xa59c94);
    g.fillRect(x - 6, y - 1, 3, 3);
    g.fillRect(x - 3, y - 2, 1, 5);
    g.fillRect(x - 2, y - 3, 1, 7);
    g.fillRect(x - 1, y - 4, 1, 9);
    if (audio.muted) {
      g.fillStyle(0x9c2a26);
      for (let i = 0; i < 5; i++) {
        g.fillRect(x + 2 + i, y - 2 + i, 1, 1);
        g.fillRect(x + 6 - i, y - 2 + i, 1, 1);
      }
      return;
    }
    g.fillRect(x + 2, y - 1, 1, 3);
    g.fillRect(x + 4, y - 3, 1, 7);
    g.fillRect(x + 6, y - 4, 1, 9);
  }

  /** Nome e vida do chefe, ou null fora da luta. */
  showBoss(ratio: number | null, name = ''): void {
    for (const part of this.bossParts) (part as Phaser.GameObjects.Rectangle).setVisible(ratio !== null);
    if (ratio === null) return;
    this.bossFill.setScale(ratio, 1);
    this.bossName.setText(name);
  }

  update(player: Player, caster: PowerCaster): void {
    this.setBar(this.health, player.health, this.progress.maxHealth);
    this.setBar(this.stamina, player.stamina, this.progress.maxStamina);
    this.updatePowers(player, caster);
    this.mapIcon.setVisible(this.progress.hasMap);
    this.saudade.setText(`◆ ${this.progress.saudade}`);
    while (this.flasks.length < this.progress.maxFlasks) {
      const x = 12 + this.flasks.length * 11;
      this.flasks.push(addImage(this.scene, x, 30, FLASK).setScrollFactor(0).setDepth(91));
    }
    this.flasks.forEach((image, i) => image.setFrame(i < player.flasks ? 0 : 1));

    // A arma na mão e, apagada, a da troca rápida.
    const { equipped, spare, armed } = this.progress;
    const name = (id: WeaponId) => `${WEAPONS[id].name}${this.progress.weaponLevels[id] ? ` +${this.progress.weaponLevels[id]}` : ''}`;
    this.weapon.setText(armed ? name(equipped) : '');
    this.spare.setText(armed && spare ? `${this.touch ? '⇄' : 'Q'} ${name(spare)}` : '').setX(this.weapon.x + this.weapon.width + 6);
  }

  /** A Ausência só aparece para quem já despertou algum poder. */
  private updatePowers(player: Player, caster: PowerCaster): void {
    const awake = this.progress.powers.length > 0;
    this.setBar(this.absence, player.absence, ABSENCE.max);
    for (const part of [this.absence.back, this.absence.fill]) part.setVisible(awake);
    this.flasks.forEach((image) => image.setY(awake ? 35 : 30));
    this.weapon.setY(awake ? 49 : 44);
    this.spare.setY(awake ? 49 : 44);
    if (this.touch) return;
    this.powers.forEach((slot, i) => {
      const id = this.progress.heldPowers[i];
      if (id !== slot.id) {
        slot.id = id;
        slot.image?.destroy();
        slot.image = id && addIcon(this.scene, 17 + i * 28, 66, id).setScale(0.36).setScrollFactor(0).setDepth(91);
        slot.key.setVisible(id !== null);
      }
      slot.image?.setAlpha(id && caster.canUse(id) ? 1 : 0.35);
    });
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
