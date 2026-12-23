import * as Phaser from 'phaser';
import { ARARA, PIRANHA, VoadorFrames } from '../art/amazoniaArt';
import { audio } from '../audio/engine';
import type { EffectName } from '../audio/effects';
import { Enemy, type EnemySpot } from './Enemy';
import { bodyArea } from './geometry';
import type { Player, Striker } from './Player';
import { pauseOf } from '../systems/Difficulty';

interface VoadorStats {
  texture: string;
  maxHealth: number;
  reward: number;
  damage: number;
  body: { width: number; height: number };
  sight: number;
  /** O aviso varia entre estes dois tempos. */
  windups: [number, number];
  /** Distância do jogador em que ele espera a hora de atacar. */
  hover: { x: number; y: number };
  speed: number;
  swoopSpeed: number;
  sound: { name: EffectName; rate: number };
  /** Vive dentro da água funda e não sai dela. */
  aquatic: boolean;
}

/** Todos os números dos inimigos que não pisam no chão. Tempos em milissegundos. */
export const VOADORES = {
  arara: {
    texture: ARARA, maxHealth: 62, reward: 55, damage: 24, body: { width: 18, height: 14 }, sight: 135, windups: [520, 760],
    hover: { x: 58, y: -42 }, speed: 70, swoopSpeed: 235, sound: { name: 'arara', rate: 1 }, aquatic: false,
  },
  piranha: {
    texture: PIRANHA, maxHealth: 48, reward: 45, damage: 20, body: { width: 20, height: 12 }, sight: 125, windups: [480, 680],
    hover: { x: 46, y: 0 }, speed: 62, swoopSpeed: 205, sound: { name: 'mordida', rate: 1.5 }, aquatic: true,
  },
} satisfies Record<string, VoadorStats>;

const SWOOP = { duration: 480, recovery: 900, again: 440 };
const HURT = 260;

type State = 'idle' | 'approach' | 'windup' | 'swoop' | 'recovery' | 'hurt';

/** Arara Oca e Piranha: rondam o jogador, avisam e se jogam em linha reta. */
export class Voador extends Enemy<State> {
  private readonly stats: VoadorStats;
  private readonly home: Phaser.Math.Vector2;
  private readonly aim = new Phaser.Math.Vector2();
  private windup = 0;
  private landedHit = false;
  private struckTwice = false;

  constructor(
    scene: Phaser.Scene,
    spot: EnemySpot,
    kind: keyof typeof VOADORES,
  ) {
    const stats: VoadorStats = VOADORES[kind];
    const { texture, maxHealth, reward, body } = stats;
    const origin = kind === 'arara' ? { x: 46, y: 40 } : { x: 36, y: 28 };
    super(scene, spot, { kind, texture, maxHealth, reward, body, origin, headroom: 18 }, 'idle');
    this.stats = stats;
    this.body.setAllowGravity(false);
    this.home = new Phaser.Math.Vector2(this.sprite.x, this.sprite.y);
    this.stateTime = spot.x * 7;
  }

  tryHit(player: Player): boolean {
    if (this.state !== 'swoop' || this.landedHit) return false;
    if (!Phaser.Geom.Intersects.RectangleToRectangle(bodyArea(this.body), bodyArea(player.body))) return false;
    this.landedHit = player.takeHit(this.stats.damage, this.sprite.x, () => this.stun());
    return this.landedHit;
  }

  protected think(player: Player): void {
    const { stats, sprite, body } = this;
    const dx = player.sprite.x - sprite.x;
    const dy = player.sprite.y - sprite.y;
    const reachable = !stats.aquatic || player.waterSurface !== null;
    const sees = player.isThere && reachable && Math.hypot(dx, dy) < stats.sight;

    switch (this.state) {
      case 'idle':
        // Volta para casa e fica boiando em volta dela.
        this.glide(this.home.x + Math.sin(this.stateTime / 900) * 22, this.home.y + Math.sin(this.stateTime / 430) * 5, stats.speed * 0.7);
        if (Math.abs(body.velocity.x) > 4) this.facing = Math.sign(body.velocity.x);
        if (sees) this.setState('approach');
        break;
      case 'approach': {
        if (!sees) {
          this.setState('idle');
          break;
        }
        this.facing = Math.sign(dx) || this.facing;
        const goal = { x: player.sprite.x - this.facing * stats.hover.x, y: player.sprite.y + stats.hover.y };
        this.glide(goal.x, goal.y, stats.speed);
        const ready = Math.hypot(goal.x - sprite.x, goal.y - sprite.y) < 16 || this.stateTime > 1500;
        if (ready && this.stateTime > 500) {
          this.struckTwice = !this.spot.fierce;
          this.windup = Phaser.Utils.Array.GetRandom(stats.windups);
          this.setState('windup');
          audio.play(stats.sound.name, { x: sprite.x, vary: 0.1, rate: stats.sound.rate });
        }
        break;
      }
      case 'windup':
        this.facing = Math.sign(dx) || this.facing;
        body.setVelocity(-this.facing * 14, -8);
        this.aim.set(dx, dy).normalize();
        if (this.stateTime >= this.windup) {
          this.landedHit = false;
          this.setState('swoop');
          audio.play('garra', { x: sprite.x, rate: 1.25 });
        }
        break;
      case 'swoop':
        body.setVelocity(this.aim.x * stats.swoopSpeed, this.aim.y * stats.swoopSpeed);
        if (this.stateTime >= SWOOP.duration || body.blocked.down || body.blocked.left || body.blocked.right) {
          // Do Pantanal em diante, ele emenda um segundo mergulho.
          if (this.struckTwice || !sees) this.setState('recovery');
          else {
            this.struckTwice = true;
            this.windup = SWOOP.again;
            this.setState('windup');
          }
        }
        break;
      case 'recovery':
        // Cansado e parado: é a hora de bater.
        body.setVelocity(0, Math.sin(this.stateTime / 160) * 8);
        if (this.stateTime >= pauseOf(SWOOP.recovery)) this.setState('approach');
        break;
      case 'hurt':
        body.setVelocity(body.velocity.x * 0.9, body.velocity.y * 0.9);
        if (this.stateTime >= HURT) this.setState('approach');
        break;
    }
    if (stats.aquatic) this.stayInWater();
  }

  override update(player: Player, delta: number): void {
    super.update(player, delta);
    if (this.stats.aquatic && (this.state === 'visited' || this.state === 'lured')) this.stayInWater();
    // Tonto ou morto, cai devagar em vez de ficar parado no ar.
    if (this.state !== 'stunned' && this.state !== 'dead') return;
    const sinking = this.stats.aquatic ? 12 : 70;
    this.body.setVelocityY(this.body.blocked.down ? 0 : sinking);
    if (this.stats.aquatic) this.stayInWater();
  }

  protected onHurt(player: Striker, breaksPoise: boolean): void {
    if (!breaksPoise && (this.state === 'windup' || this.state === 'swoop')) return;
    this.body.setVelocity(player.facing * 90, -20);
    this.setState('hurt');
  }

  protected strikeIn(): number | null {
    return this.state === 'windup' ? this.windup - this.stateTime : null;
  }

  protected frame(): number {
    const F = VoadorFrames;
    switch (this.state) {
      case 'windup':
        return F.windup[Math.floor(this.stateTime / 80) % 2];
      case 'swoop':
        return F.strike;
      case 'hurt':
      case 'stunned':
      case 'dead':
        return F.hurt;
      default:
        return F.move[Math.floor(this.stateTime / (this.state === 'recovery' ? 170 : 105)) % F.move.length];
    }
  }

  private glide(x: number, y: number, speed: number): void {
    const dx = x - this.sprite.x;
    const dy = y - this.sprite.y;
    const distance = Math.hypot(dx, dy);
    const pace = Math.min(speed, distance * 4);
    if (distance < 1) this.body.setVelocity(0, 0);
    else this.body.setVelocity((dx / distance) * pace, (dy / distance) * pace);
  }

  /** Barra a velocidade que levaria para fora da água. */
  private stayInWater(): void {
    const { x, y } = this.sprite;
    const { velocity, halfWidth, halfHeight } = this.body;
    if (!this.spot.isDeep(x + Math.sign(velocity.x) * (halfWidth + 4), y)) this.body.setVelocityX(0);
    if (!this.spot.isDeep(x, y + Math.sign(velocity.y) * (halfHeight + 4))) this.body.setVelocityY(0);
  }
}
