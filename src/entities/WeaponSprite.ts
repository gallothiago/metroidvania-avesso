import * as Phaser from 'phaser';
import { GRIP, weaponTexture } from '../art/weaponArt';
import { WEAPONS, type Weapon, type WeaponId } from '../systems/Weapons';

const REST_ANGLE = -1.1;
const RAISED_ANGLE = -2.3;
const LOW_ANGLE = 0.35;

/** Desenho da arma, com a origem na mão de quem segura. */
export class WeaponSprite {
  readonly image: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, id: WeaponId) {
    this.image = scene.add.image(0, 0, weaponTexture(id)).setDepth(11);
    this.setWeapon(id);
  }

  setWeapon(id: WeaponId): void {
    this.image.setTexture(weaponTexture(id)).setDisplayOrigin(GRIP.x, GRIP.y);
  }

  /** `time` é o tempo desde o começo do golpe, ou null com a arma em repouso. */
  pose(x: number, y: number, facing: number, id: WeaponId, time: number | null): void {
    const weapon: Weapon = WEAPONS[id];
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
        push = mix(mix(-14 * raise, weapon.reach - weapon.length, strike), 0, recover);
      }
    }
    this.image.setPosition(x + facing * push, y).setScale(facing, 1).setRotation(angle * facing);
  }
}

function mix(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}
