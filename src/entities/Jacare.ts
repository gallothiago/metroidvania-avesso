import * as Phaser from 'phaser';
import { JACARE, JacareFrames } from '../art/pantanalArt';
import { audio } from '../audio/engine';
import { pauseOf } from '../systems/Difficulty';
import { Enemy, type EnemySpot } from './Enemy';
import { bodyArea } from './geometry';
import type { Player, Striker } from './Player';

/** Todos os números do Jacaré. Tempos em milissegundos. */
export const JACARE_STATS = {
  maxHealth: 120,
  reward: 80,
  swimSpeed: 26,
  huntSpeed: 58,
  sight: 170,
  /** Distância em que ele para de nadar e se prepara para saltar. */
  leapFrom: 84,
  windups: [620, 860],
  leap: { damage: 32, rise: 215, maxSpeed: 200 },
  /** Já em terra, ele ainda dá uma mordida. */
  snap: { damage: 24, windup: 470, active: 150, reach: 40, height: 20, recovery: 1300 },
  /** Quanto do corpo aparece na superfície. */
  float: 3,
};
const S = JACARE_STATS;

type State = 'lurk' | 'hunt' | 'windup' | 'leap' | 'snapUp' | 'attack' | 'recovery' | 'return';

/** Jacaré: só os olhos na superfície, até a água tremer e ele saltar em cima de quem está na margem ou nas folhas. */
export class Jacare extends Enemy<State> {
  private windup = 0;
  private landedHit = false;
  private readonly home: number;
  private readonly surface: number;

  constructor(scene: Phaser.Scene, spot: EnemySpot) {
    super(
      scene,
      spot,
      { kind: 'jacare', texture: JACARE, maxHealth: S.maxHealth, reward: S.reward, body: { width: 44, height: 14 }, origin: { x: 84, y: 48 }, headroom: 18 },
      'lurk',
    );
    this.home = spot.x;
    this.surface = spot.floor - 16;
    this.sprite.setDepth(15);
    this.body.setAllowGravity(false).reset(spot.x, this.surface + S.float);
  }

  /** Está dentro d'água agora? */
  private get isWet(): boolean {
    return this.spot.isDeep(this.sprite.x, this.sprite.y + 6);
  }

  tryHit(player: Player): boolean {
    if (this.landedHit) return false;
    if (this.state === 'leap') {
      if (!Phaser.Geom.Intersects.RectangleToRectangle(bodyArea(this.body), bodyArea(player.body))) return false;
      this.landedHit = player.takeHit(S.leap.damage, this.sprite.x, () => this.stun());
      return this.landedHit;
    }
    if (this.state !== 'attack') return false;
    const { reach, height, damage } = S.snap;
    const area = new Phaser.Geom.Rectangle(this.facing > 0 ? this.sprite.x : this.sprite.x - reach, this.body.bottom - height, reach, height);
    if (!Phaser.Geom.Intersects.RectangleToRectangle(area, bodyArea(player.body))) return false;
    this.landedHit = player.takeHit(damage, this.sprite.x, () => this.stun());
    return this.landedHit;
  }

  override update(player: Player, delta: number): void {
    super.update(player, delta);
    const flying = this.state === 'leap' || this.state === 'return';
    const floats = this.isWet && (!flying || this.stateTime > 150);
    this.body.setAllowGravity(!floats);
    if (floats) {
      const goal = this.surface + (this.state === 'dead' ? 16 : S.float + Math.sin(this.scene.time.now / 420) * 1.2);
      this.body.setVelocityY((goal - this.sprite.y) * 7);
      // A margem e o fundo não o deixam sair nadando.
      const ahead = Math.sign(this.body.velocity.x);
      if (ahead !== 0 && !this.spot.isDeep(this.sprite.x + ahead * 24, this.sprite.y + 8)) this.body.setVelocityX(0);
    }
  }

  protected think(player: Player): void {
    const { body, sprite } = this;
    const dx = player.sprite.x - sprite.x;
    const sees = player.isThere && Math.abs(dx) < S.sight && Math.abs(player.sprite.y - sprite.y) < 70;

    switch (this.state) {
      case 'lurk': {
        const offset = sprite.x - this.home;
        if (Math.abs(offset) > 26) this.facing = -Math.sign(offset);
        body.setVelocityX(this.facing * S.swimSpeed);
        if (sees) this.setState('hunt');
        break;
      }
      case 'hunt':
        if (!sees) {
          this.setState('lurk');
          break;
        }
        this.facing = Math.sign(dx) || this.facing;
        body.setVelocityX(Math.abs(dx) > S.leapFrom * 0.7 ? this.facing * S.huntSpeed : 0);
        if (Math.abs(dx) <= S.leapFrom && this.stateTime > 450) this.prepare();
        // Se a margem não deixa chegar mais perto, salta de onde está, se ainda alcança.
        else if (this.stateTime > 2200 && Math.abs(dx) < S.leapFrom * 1.5) this.prepare();
        break;
      case 'windup':
        body.setVelocityX(0);
        this.facing = Math.sign(dx) || this.facing;
        if (this.stateTime % 160 < 20) this.ripple();
        if (this.stateTime >= this.windup) this.jump(dx, 'leap');
        break;
      case 'leap':
        if (this.stateTime < 150) break;
        if (this.isWet) this.setState('recovery');
        else if (body.blocked.down) {
          body.setVelocityX(0);
          if (this.spot.fierce) this.setState('snapUp');
          else this.setState('recovery');
        }
        break;
      case 'snapUp':
        if (this.stateTime >= S.snap.windup) {
          this.landedHit = false;
          this.setState('attack');
          audio.play('mordida', { x: sprite.x });
        } else if (this.stateTime < S.snap.windup * 0.4) this.facing = Math.sign(dx) || this.facing;
        break;
      case 'attack':
        if (this.stateTime >= S.snap.active) this.setState('recovery');
        break;
      case 'recovery':
        // Fora d'água, ele é só peso: é a hora de bater.
        body.setVelocityX(0);
        if (this.stateTime < pauseOf(S.snap.recovery)) break;
        if (this.isWet) this.setState('hunt');
        else this.jump(this.home - sprite.x, 'return');
        break;
      case 'return':
        if (this.stateTime < 150) break;
        if (this.isWet) this.setState('lurk');
        else if (body.blocked.down && this.stateTime > 300) this.jump(this.home - sprite.x, 'return');
        break;
    }
  }

  private prepare(): void {
    this.windup = Phaser.Utils.Array.GetRandom(S.windups);
    this.setState('windup');
    audio.play('avisoJacare', { x: this.sprite.x, vary: 0.1 });
  }

  /** Salto em arco que cai a esta distância. */
  private jump(distance: number, state: 'leap' | 'return'): void {
    const time = (S.leap.rise * 2) / this.scene.physics.world.gravity.y;
    this.facing = Math.sign(distance) || this.facing;
    this.landedHit = false;
    this.setState(state);
    this.body.setAllowGravity(true).setVelocity(Phaser.Math.Clamp(distance / time, -S.leap.maxSpeed, S.leap.maxSpeed), -S.leap.rise);
    audio.play('mergulho', { x: this.sprite.x, rate: 0.8 });
    if (this.isWet) for (let i = 0; i < 3; i++) this.ripple();
  }

  private ripple(): void {
    const ring = this.scene.add.ellipse(this.sprite.x + Phaser.Math.Between(-10, 10), this.surface, 26, 5).setStrokeStyle(1, 0xfff4d0, 0.8).setDepth(14);
    this.scene.tweens.add({ targets: ring, scaleX: 2.4, scaleY: 1.6, alpha: 0, duration: 420, onComplete: () => ring.destroy() });
  }

  protected onHurt(_player: Striker, breaksPoise: boolean): void {
    if (breaksPoise && this.state === 'snapUp') this.setState('recovery');
  }

  protected strikeIn(): number | null {
    if (this.state === 'windup') return this.windup - this.stateTime;
    return this.state === 'snapUp' ? S.snap.windup - this.stateTime : null;
  }

  protected frame(): number {
    const F = JacareFrames;
    switch (this.state) {
      case 'windup':
        return F.windup;
      case 'leap':
      case 'return':
        return this.isWet && this.stateTime > 150 ? F.lurk[0] : F.leap;
      case 'attack':
        return F.leap;
      case 'snapUp':
        return F.snap;
      case 'stunned':
      case 'dead':
        return F.hurt;
      case 'recovery':
        return this.isWet ? F.lurk[0] : F.rest;
      case 'visited':
      case 'lured':
        return this.isWet ? F.windup : F.snap;
      default:
        return F.lurk[Math.floor(this.stateTime / 420) % 2];
    }
  }
}
