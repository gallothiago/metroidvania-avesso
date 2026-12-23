import * as Phaser from 'phaser';
import { PORTEIRO, PorteiroFrames } from '../art/sertaoArt';
import { audio } from '../audio/engine';
import { Enemy, type EnemySpot } from './Enemy';
import { bodyArea } from './geometry';
import type { Player, Striker } from './Player';
import { pauseOf } from '../systems/Difficulty';

/** Todos os números do Porteiro. Tempos em milissegundos. */
export const PORTEIRO_STATS = {
  maxHealth: 150,
  reward: 100,
  walkSpeed: 14,
  chaseSpeed: 36,
  sight: 130,
  attackRange: 36,
  /** Quanto espera atrás da porta antes de erguê-la para bater. */
  guards: [500, 1000],
  windups: [650, 950],
  attack: { damage: 40, active: 150, recovery: 1250, reach: 44, height: 34 },
  /** Demora a se virar: é a chance de quem passou por ele. */
  turn: 500,
  /** Tempo indefeso depois que um golpe pesado abre a guarda. */
  broken: 1100,
};

type State = 'patrol' | 'chase' | 'guard' | 'turn' | 'windup' | 'attack' | 'recovery' | 'broken';

/** Porteiro: arrancou a porta da própria casa e a usa de escudo, para não deixar ninguém entrar. */
export class Porteiro extends Enemy<State> {
  private guard = PORTEIRO_STATS.guards[0];
  private windup = PORTEIRO_STATS.windups[0];
  private landedHit = false;

  constructor(scene: Phaser.Scene, spot: EnemySpot) {
    super(
      scene,
      spot,
      {
        kind: 'porteiro',
        texture: PORTEIRO,
        maxHealth: PORTEIRO_STATS.maxHealth,
        reward: PORTEIRO_STATS.reward,
        body: { width: 20, height: 34 },
        origin: { x: 100, y: 89 },
        headroom: 43,
      },
      'patrol',
    );
  }

  tryHit(player: Player): boolean {
    if (this.state !== 'attack' || this.landedHit) return false;
    const { reach, height, damage } = PORTEIRO_STATS.attack;
    const x = this.facing > 0 ? this.sprite.x : this.sprite.x - reach;
    const area = new Phaser.Geom.Rectangle(x, this.body.bottom - height, reach, height);
    if (!Phaser.Geom.Intersects.RectangleToRectangle(area, bodyArea(player.body))) return false;
    this.landedHit = player.takeHit(damage, this.sprite.x, () => this.stun());
    return this.landedHit;
  }

  protected think(player: Player): void {
    const { sight, attackRange, guards, windups, attack, turn, broken, walkSpeed, chaseSpeed } = PORTEIRO_STATS;
    const dx = player.sprite.x - this.sprite.x;
    const dy = Math.abs(player.body.bottom - this.body.bottom);
    const seesPlayer = player.isThere && Math.abs(dx) < sight && dy < 56;
    const behind = dx * this.facing < 0;

    switch (this.state) {
      case 'patrol':
        if (seesPlayer) this.setState('chase');
        else this.patrol(walkSpeed);
        break;
      case 'chase':
        this.body.setVelocityX(0);
        if (!seesPlayer) this.setState('patrol');
        else if (behind) this.setState('turn');
        else if (Math.abs(dx) > attackRange) this.body.setVelocityX(this.facing * chaseSpeed);
        else if (dy < 30) {
          this.guard = Phaser.Utils.Array.GetRandom(guards);
          this.setState('guard');
        }
        break;
      case 'guard':
        this.body.setVelocityX(0);
        if (behind) this.setState('turn');
        else if (!seesPlayer || Math.abs(dx) > attackRange + 16) this.setState('chase');
        else if (this.stateTime >= this.guard) {
          this.windup = Phaser.Utils.Array.GetRandom(windups);
          this.setState('windup');
          audio.play('avisoPorteiro', { x: this.sprite.x });
        }
        break;
      case 'turn':
        this.body.setVelocityX(0);
        if (this.stateTime >= turn) {
          this.facing = Math.sign(dx) || this.facing;
          this.setState('chase');
        }
        break;
      case 'windup':
        this.body.setVelocityX(0);
        if (this.stateTime >= this.windup) {
          this.landedHit = false;
          this.setState('attack');
          audio.play('pisada', { x: this.sprite.x, volume: 0.8 });
          this.scene.cameras.main.shake(140, 0.003);
        }
        break;
      case 'attack':
        if (this.stateTime >= attack.active) this.setState('recovery');
        break;
      case 'recovery':
        if (this.stateTime >= pauseOf(attack.recovery)) this.setState('chase');
        break;
      case 'broken':
        if (this.stateTime >= broken) this.setState('chase');
        break;
    }
    this.stopAtEdge();
  }

  /** A porta só cobre a frente, e só enquanto não está sendo usada para bater. */
  protected override isGuarding(player: Striker): boolean {
    const raised = ['patrol', 'chase', 'guard', 'turn'].includes(this.state);
    return raised && (player.sprite.x - this.sprite.x) * this.facing >= 0;
  }

  protected override onGuardBroken(): void {
    this.body.setVelocityX(0);
    this.setState('broken');
  }

  protected onHurt(): void {
    // Pesado demais para recuar, mas um golpe pelas costas chama a atenção dele.
    if (this.state === 'patrol') this.setState('chase');
  }

  protected strikeIn(): number | null {
    return this.state === 'windup' ? this.windup - this.stateTime : null;
  }

  protected frame(): number {
    const F = PorteiroFrames;
    switch (this.state) {
      case 'windup':
        return F.windup[Math.floor(this.stateTime / 110) % 2];
      case 'attack':
      case 'recovery':
        // Nos últimos instantes ele já está erguendo a porta de novo.
        return this.state === 'recovery' && this.stateTime > PORTEIRO_STATS.attack.recovery - 200 ? F.walk[1] : F.slam;
      case 'broken':
      case 'stunned':
      case 'dead':
        return F.broken;
      default:
        if (this.body.velocity.x === 0) return F.walk[1];
        return F.walk[Math.floor(this.stateTime / (this.state === 'chase' ? 190 : 320)) % F.walk.length];
    }
  }
}
