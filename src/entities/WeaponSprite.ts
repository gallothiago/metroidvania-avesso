import * as Phaser from 'phaser';
import { prepareWeapon, weaponFrame } from '../art/weaponArt';
import type { Weapon, WeaponId } from '../systems/Weapons';

/** Posição da mão em relação ao centro do corpo, e ângulo da arma. */
export interface Hold {
  x: number;
  y: number;
  angle: number;
}

const SHOULDER = { x: 0, y: -4 };
const RAISED: Hold = { x: -3, y: -9, angle: -2.35 };
const LANDED: Hold = { x: 9, y: 2, angle: 0.5 };
const DRAWN_BACK: Hold = { x: -5, y: 1, angle: 0 };
const THRUST: Hold = { x: 14, y: 0, angle: 0 };
const AIMING: Hold = { x: 10, y: -3, angle: 0 };
const GUARDING: Hold = { x: 9, y: -3, angle: -1.25 };
const DRINKING: Hold = { x: 7, y: -7, angle: 0 };

const SLEEVE = 0x5b566b;
const SLEEVE_DARK = 0x292635;
const GLOVE = 0x7d6a58;
const OUTLINE = 0x040308;

/** A arma e o braço que a segura, para os dois sempre andarem juntos. */
export class WeaponSprite {
  private readonly image: Phaser.GameObjects.Image;
  private readonly arm: Phaser.GameObjects.Graphics;

  constructor(
    private readonly scene: Phaser.Scene,
    id: WeaponId,
  ) {
    this.image = scene.add.image(0, 0, prepareWeapon(scene, id), 0);
    this.arm = scene.add.graphics().setDepth(12);
  }

  setWeapon(id: WeaponId): void {
    this.image.setTexture(prepareWeapon(this.scene, id), 0);
  }

  setVisible(visible: boolean): void {
    this.image.setVisible(visible);
    this.arm.setVisible(visible);
  }

  setTone(tint: number | null, alpha: number): void {
    if (tint === null) this.image.clearTint();
    else this.image.setTint(tint);
    this.image.setAlpha(alpha);
    this.arm.setAlpha(alpha);
  }

  /** `time` é o tempo desde o começo do golpe, ou null em repouso. `sway` acompanha o passo e a respiração. */
  pose(x: number, y: number, facing: number, weapon: Weapon, time: number | null, sway: number): void {
    const hold = time === null ? { ...weapon.rest, y: weapon.rest.y + sway } : swing(weapon, time);
    this.place(x, y, facing, hold);
    // Em repouso, a arma longa passa por trás do corpo; no golpe, sempre pela frente.
    this.image.setVisible(true).setDepth(time === null && weapon.restBehind ? 9 : 11);
    if (weapon.lash && time !== null) this.lash(x, y, facing, weapon, time);
  }

  /** Corda do chicote, que ondula até a ponta do alcance. */
  private lash(x: number, y: number, facing: number, { windup, active, reach }: Weapon, time: number): void {
    const t = (time - windup) / active;
    if (t < 0 || t > 1.3) return;
    const length = reach * Math.min(1, t * 2.2);
    for (let n = 14; n < length; n++) {
      const wave = Math.sin(n / 6 - time / 30) * 3 * (1 - Math.min(1, t)) * (n / reach);
      this.arm.fillStyle(n > length - 4 ? 0xc8bda2 : n % 4 ? 0x6b4128 : 0xa06a3f).fillRect(Math.round(x + facing * n), Math.round(y + wave), 1, 2);
    }
  }

  /** Arma atravessada na frente do corpo, para aparar. */
  guard(x: number, y: number, facing: number): void {
    this.place(x, y, facing, GUARDING);
    this.image.setVisible(true).setDepth(11);
  }

  /** Só o braço, levando o frasco à altura do rosto. */
  drink(x: number, y: number, facing: number): void {
    this.place(x, y, facing, DRINKING);
    this.image.setVisible(false);
    const [hx, hy] = [Math.round(x + facing * DRINKING.x), Math.round(y + DRINKING.y)];
    this.arm.fillStyle(0x34323e).fillRect(hx - 2, hy - 6, 5, 6);
    this.arm.fillStyle(0xffc766).fillRect(hx - 1, hy - 5, 3, 4);
    this.arm.fillStyle(0xfff0c0).fillRect(hx, hy - 4, 1, 2);
  }

  private place(x: number, y: number, facing: number, hold: Hold): void {
    const hand = { x: Math.round(x + facing * hold.x), y: Math.round(y + hold.y) };
    this.image.setPosition(hand.x, hand.y).setFlipX(facing < 0).setFrame(weaponFrame(hold.angle));

    const { arm } = this;
    const from = { x: Math.round(x + facing * SHOULDER.x), y: Math.round(y + SHOULDER.y) };
    // O cotovelo dobra para baixo quando a mão está perto do ombro.
    const distance = Math.hypot(hand.x - from.x, hand.y - from.y);
    const elbow = { x: (from.x + hand.x) / 2 - facing, y: (from.y + hand.y) / 2 + Math.max(0, 9 - distance) * 0.45 };
    arm.clear();
    const stroke = (color: number, size: number, offset: number) => {
      arm.fillStyle(color);
      for (const [a, b] of [
        [from, elbow],
        [elbow, hand],
      ]) {
        const steps = Math.max(1, Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y))));
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          arm.fillRect(Math.round(a.x + (b.x - a.x) * t) + offset, Math.round(a.y + (b.y - a.y) * t) + offset, size, size);
        }
      }
    };
    stroke(OUTLINE, 4, -2);
    stroke(SLEEVE_DARK, 2, -1);
    stroke(SLEEVE, 1, -1);
    arm.fillStyle(OUTLINE).fillRect(hand.x - 2, hand.y - 2, 4, 4);
    arm.fillStyle(GLOVE).fillRect(hand.x - 1, hand.y - 1, 2, 2);
  }
}

function swing(weapon: Weapon, time: number): Hold {
  const { windup, active, recovery, rest, motion } = weapon;
  const [back, front] = { corte: [RAISED, LANDED], estocada: [DRAWN_BACK, THRUST], tiro: [AIMING, AIMING] }[motion];
  if (time < windup) return blend(rest, back, Phaser.Math.Easing.Quadratic.Out(time / windup));
  if (time < windup + active) return blend(back, front, Math.min(1, (time - windup) / (active * 0.6)));
  // Segura o fim do golpe por um instante antes de voltar, para dar peso.
  const recover = Phaser.Math.Clamp((time - windup - active) / recovery, 0, 1);
  return blend(front, rest, Phaser.Math.Easing.Quadratic.InOut(Math.max(0, (recover - 0.3) / 0.7)));
}

function blend(a: Hold, b: Hold, t: number): Hold {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, angle: a.angle + (b.angle - a.angle) * t };
}
