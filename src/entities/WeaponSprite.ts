import * as Phaser from 'phaser';
import { showWeapon } from '../art/weaponArt';
import type { Weapon, WeaponId } from '../systems/Weapons';
import { DETAIL } from '../ui/view';

/** Posição da mão em relação ao centro do corpo, e ângulo da arma. */
export interface Hold {
  x: number;
  y: number;
  angle: number;
}

const SHOULDER = { x: 2, y: -5.5 };
const RAISED: Hold = { x: -3, y: -9, angle: -2.35 };
const LANDED: Hold = { x: 9, y: 2, angle: 0.5 };
const DRAWN_BACK: Hold = { x: -5, y: 1, angle: 0 };
const THRUST: Hold = { x: 14, y: 0, angle: 0 };
const AIMING: Hold = { x: 10, y: -3, angle: 0 };
const GUARDING: Hold = { x: 9, y: -3, angle: -1.25 };
const DRINKING: Hold = { x: 7, y: -7, angle: 0 };

const SLEEVE = 0x2c283c;
const SLEEVE_DARK = 0x191725;
const GLOVE = 0x66443a;
const RIM = 0xc98a72;
const OUTLINE = 0x040308;
/** Um ponto de tela, em unidades do jogo. */
const STEP = 1 / DETAIL;
const snap = (value: number): number => Math.round(value * DETAIL) / DETAIL;

/** A arma e o braço que a segura, para os dois sempre andarem juntos. */
export class WeaponSprite {
  private readonly image: Phaser.GameObjects.Image;
  private readonly arm: Phaser.GameObjects.Graphics;

  constructor(
    scene: Phaser.Scene,
    private id: WeaponId,
  ) {
    this.image = scene.add.image(0, 0, '');
    this.arm = scene.add.graphics().setDepth(12);
  }

  setWeapon(id: WeaponId): void {
    this.id = id;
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

  /** As vértebras da Espinha, que se esticam ondulando até a ponta do alcance. */
  private lash(x: number, y: number, facing: number, { windup, active, reach }: Weapon, time: number): void {
    const t = (time - windup) / active;
    if (t < 0 || t > 1.3) return;
    const length = reach * Math.min(1, t * 2.2);
    const { arm } = this;
    const height = (n: number) => snap(y + Math.sin(n / 6 - time / 30) * 3 * (1 - Math.min(1, t)) * (n / reach));
    for (let n = 14; n < length; n += STEP) arm.fillStyle(0xa3242a).fillRect(snap(x + facing * n), height(n), STEP, 1);
    for (let n = 16; n < length; n += 4) {
      const [left, top] = [snap(x + facing * n) - 1, height(n)];
      arm.fillStyle(OUTLINE).fillRect(left - STEP, top - 2, 3, 4.5);
      arm.fillStyle(0x8c7c70).fillRect(left, top - 1.5, 2, 3.5);
      arm.fillStyle(0xfff2d2).fillRect(left, top - 1.5, 1.5, 1.5);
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
    const hand = { x: snap(x + facing * hold.x), y: snap(y + hold.y) };
    showWeapon(this.image.setPosition(hand.x, hand.y), this.id, hold.angle, facing);

    const { arm } = this;
    const from = { x: snap(x + facing * SHOULDER.x), y: snap(y + SHOULDER.y) };
    // O cotovelo dobra para baixo quando a mão está perto do ombro.
    const distance = Math.hypot(hand.x - from.x, hand.y - from.y);
    const elbow = { x: (from.x + hand.x) / 2 - facing, y: (from.y + hand.y) / 2 + Math.max(0, 9 - distance) * 0.45 };
    arm.clear();
    // Do ombro à mão, afinando um pouco, num ponto de tela por vez.
    const stroke = (color: number, width: number, lift = 0) => {
      arm.fillStyle(color);
      for (const [a, b] of [
        [from, elbow],
        [elbow, hand],
      ]) {
        const steps = Math.max(1, Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) / STEP));
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const size = width - (a === elbow ? t : 0) * STEP;
          arm.fillRect(snap(a.x + (b.x - a.x) * t - size / 2), snap(a.y + (b.y - a.y) * t - size / 2 - lift), size, size);
        }
      }
    };
    stroke(OUTLINE, 5);
    stroke(SLEEVE_DARK, 4);
    stroke(SLEEVE, 2.5, 0.5);
    stroke(RIM, 0.5, 2);
    arm.fillStyle(OUTLINE).fillRect(hand.x - 2, hand.y - 2, 4, 4);
    arm.fillStyle(GLOVE).fillRect(hand.x - 1.5, hand.y - 1.5, 3, 3);
    arm.fillStyle(RIM).fillRect(hand.x - 1, hand.y - 1.5, 2, 0.5);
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
