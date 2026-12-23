import * as Phaser from 'phaser';
import { REMEIRO, RemeiroFrames } from '../art/chicoArt';
import { SLASH } from '../art/characterArt';
import { audio } from '../audio/engine';
import { Enemy, type EnemySpot } from './Enemy';
import { bodyArea } from './geometry';
import type { Player, Striker } from './Player';
import { pauseOf } from '../systems/Difficulty';
import { DETAIL } from '../ui/view';

/** Todos os números do Remeiro. Tempos em milissegundos. */
export const REMEIRO_STATS = {
  maxHealth: 110,
  reward: 80,
  walkSpeed: 22,
  chaseSpeed: 48,
  sight: 140,
  attackRange: 42,
  /** Dois golpes seguidos: o remo desce e depois volta por baixo. */
  windups: [
    [560, 820],
    [430, 600],
  ],
  attack: { damage: 24, active: 140, reach: 50, height: 24, lunge: 70 },
  recovery: 1000,
  hurt: { duration: 240, knockback: 60 },
};

type State = 'patrol' | 'chase' | 'windup' | 'attack' | 'recovery' | 'hurt';

/** Remeiro: afogou-se com o remo na mão e continua remando, mesmo em terra. */
export class Remeiro extends Enemy<State> {
  private windup = 0;
  /** Qual dos dois golpes da sequência vem agora. */
  private blow = 0;
  private landedHit = false;
  private readonly slash: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, spot: EnemySpot) {
    super(
      scene,
      spot,
      {
        kind: 'remeiro',
        texture: REMEIRO,
        maxHealth: REMEIRO_STATS.maxHealth,
        reward: REMEIRO_STATS.reward,
        body: { width: 14, height: 28 },
        origin: { x: 112, y: 108 },
        headroom: 38,
      },
      'patrol',
    );
    this.slash = scene.add.image(spot.x, spot.floor, SLASH).setDepth(9).setTint(0x58e0c8).setVisible(false);
  }

  tryHit(player: Player): boolean {
    if (this.state !== 'attack' || this.landedHit) return false;
    const { reach, height, damage } = REMEIRO_STATS.attack;
    const x = this.facing > 0 ? this.sprite.x : this.sprite.x - reach;
    const area = new Phaser.Geom.Rectangle(x, this.body.bottom - height, reach, height);
    if (!Phaser.Geom.Intersects.RectangleToRectangle(area, bodyArea(player.body))) return false;
    this.landedHit = player.takeHit(damage, this.sprite.x, () => this.stun());
    return this.landedHit;
  }

  override destroy(): void {
    super.destroy();
    this.slash.destroy();
  }

  protected think(player: Player): void {
    const { sight, attackRange, walkSpeed, chaseSpeed, attack, recovery, hurt } = REMEIRO_STATS;
    const dx = player.sprite.x - this.sprite.x;
    const dy = Math.abs(player.body.bottom - this.body.bottom);
    const seesPlayer = player.isThere && Math.abs(dx) < sight && dy < 50;

    switch (this.state) {
      case 'patrol':
        if (seesPlayer) this.setState('chase');
        else this.patrol(walkSpeed);
        break;
      case 'chase':
        this.facing = Math.sign(dx) || this.facing;
        this.body.setVelocityX(Math.abs(dx) > attackRange ? this.facing * chaseSpeed : 0);
        if (!seesPlayer) this.setState('patrol');
        else if (Math.abs(dx) <= attackRange && dy < 28) this.prepare(0);
        break;
      case 'windup':
        this.body.setVelocityX(0);
        if (this.stateTime >= this.windup) {
          this.landedHit = false;
          this.setState('attack');
          audio.play('remo', { x: this.sprite.x });
        }
        break;
      case 'attack':
        this.body.setVelocityX(this.facing * attack.lunge);
        if (this.stateTime < attack.active) break;
        if (this.blow === 0) {
          // Vira para quem rolou para trás dele.
          this.facing = Math.sign(dx) || this.facing;
          this.prepare(1);
        } else this.setState('recovery');
        break;
      case 'recovery':
        this.body.setVelocityX(0);
        if (this.stateTime >= pauseOf(recovery)) this.setState('chase');
        break;
      case 'hurt':
        if (this.stateTime >= hurt.duration) this.setState('chase');
        break;
    }
    this.stopAtEdge();
  }

  protected onHurt(player: Striker, breaksPoise: boolean): void {
    // No meio da sequência, só armas pesadas o interrompem.
    if (!breaksPoise && (this.state === 'windup' || this.state === 'attack')) return;
    this.body.setVelocityX(player.facing * REMEIRO_STATS.hurt.knockback);
    this.setState('hurt');
  }

  protected strikeIn(): number | null {
    return this.state === 'windup' ? this.windup - this.stateTime : null;
  }

  protected frame(): number {
    const F = RemeiroFrames;
    switch (this.state) {
      case 'windup':
        return (this.blow === 0 ? F.raise : F.sweepBack)[Math.floor(this.stateTime / 90) % 2];
      case 'attack':
        return this.blow === 0 ? F.chop : F.sweep;
      case 'recovery':
        return this.stateTime < pauseOf(REMEIRO_STATS.recovery) * 0.8 ? F.recovery : F.walk[1];
      case 'hurt':
      case 'stunned':
      case 'dead':
        return F.hurt;
      default:
        if (this.body.velocity.x === 0) return F.walk[1];
        return F.walk[Math.floor(this.stateTime / (this.state === 'chase' ? 140 : 240)) % F.walk.length];
    }
  }

  protected override draw(): void {
    super.draw();
    const { reach, active } = REMEIRO_STATS.attack;
    this.slash
      .setVisible(this.state === 'attack')
      .setPosition(this.sprite.x + this.facing * (reach - 12), this.sprite.y + (this.blow === 0 ? -2 : 4))
      .setScale(this.facing / DETAIL, (this.blow === 0 ? 1 : 0.5) / DETAIL)
      .setAlpha(0.8 * (1 - (this.stateTime / active) * 0.6));
  }

  private prepare(blow: number): void {
    this.blow = blow;
    this.windup = Phaser.Utils.Array.GetRandom(REMEIRO_STATS.windups[blow]);
    this.body.setVelocityX(0);
    this.setState('windup');
    if (blow === 0) audio.play('avisoRemeiro', { x: this.sprite.x });
  }
}
