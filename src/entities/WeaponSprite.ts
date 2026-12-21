import * as Phaser from 'phaser';
import type { Weapon } from '../systems/Weapons';

const REST_ANGLE = -1.1;
const RAISED_ANGLE = -2.3;
const LOW_ANGLE = 0.35;

/** Desenho simples da arma, com a origem na mão de quem segura. */
export class WeaponSprite {
  readonly container: Phaser.GameObjects.Container;
  private readonly shaft: Phaser.GameObjects.Rectangle;
  private readonly head: Phaser.GameObjects.Rectangle;

  constructor(scene: Phaser.Scene, weapon: Weapon) {
    this.shaft = scene.add.rectangle(0, 0, 1, 3, 0xffffff).setOrigin(0, 0.5);
    this.head = scene.add.rectangle(0, 0, 1, 1, 0xdfe3ee).setOrigin(1, 0.5);
    this.container = scene.add.container(0, 0, [this.shaft, this.head]).setDepth(11);
    this.setWeapon(weapon);
  }

  setWeapon({ look }: Weapon): void {
    this.shaft.setScale(look.length, 1).setFillStyle(look.shaft);
    this.head.setPosition(look.length, 0).setScale(look.headLength, look.headWidth).setVisible(look.headLength > 0);
  }

  /** `time` é o tempo desde o começo do golpe, ou null com a arma em repouso. */
  pose(x: number, y: number, facing: number, weapon: Weapon, time: number | null): void {
    let angle = REST_ANGLE;
    let push = 0;
    if (time !== null) {
      const raise = Phaser.Math.Clamp(time / weapon.windup, 0, 1);
      const strike = Phaser.Math.Clamp((time - weapon.windup) / (weapon.active * 0.6), 0, 1);
      const recover = Phaser.Math.Clamp((time - weapon.windup - weapon.active) / weapon.recovery, 0, 1);
      if (weapon.motion === 'corte') {
        angle = mix(mix(mix(REST_ANGLE, RAISED_ANGLE, raise), LOW_ANGLE, strike), REST_ANGLE, recover);
      } else {
        angle = mix(mix(REST_ANGLE, 0, raise), REST_ANGLE, recover);
        push = mix(mix(-14 * raise, weapon.reach - weapon.look.length, strike), 0, recover);
      }
    }
    this.container.setPosition(x + facing * push, y).setScale(facing, 1).setRotation(angle * facing);
  }
}

function mix(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}
