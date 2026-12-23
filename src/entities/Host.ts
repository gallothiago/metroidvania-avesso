import * as Phaser from 'phaser';
import { HOSPEDEIRO, HostFrames, SLASH } from '../art/characterArt';
import { audio } from '../audio/engine';
import { Enemy, type EnemySpot } from './Enemy';
import { bodyArea } from './geometry';
import type { Player, Striker } from './Player';
import { pauseOf } from '../systems/Difficulty';
import { DETAIL } from '../ui/view';

/** Todos os números do Hospedeiro. Tempos em milissegundos. */
export const HOST = {
  maxHealth: 80,
  reward: 40,
  walkSpeed: 25,
  chaseSpeed: 55,
  sight: 120,
  attackRange: 30,
  /** O aviso varia entre estes dois tempos, para não dar para esquivar no automático. */
  windups: [480, 780],
  /** O segundo golpe, dos que passaram do Pantanal, vem quase colado. */
  again: 430,
  attack: { damage: 28, active: 140, recovery: 750, reach: 34, height: 20, lunge: 90 },
  hurt: { duration: 220, knockback: 70 },
};

type State = 'patrol' | 'chase' | 'windup' | 'attack' | 'recovery' | 'hurt';

/** Hospedeiro: sobrevivente já quase tomado pelo Hóspede. Inimigo básico. */
export class Host extends Enemy<State> {
  private windup = HOST.windups[0];
  private landedHit = false;
  private struckTwice = false;
  private readonly slash: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, spot: EnemySpot) {
    super(
      scene,
      spot,
      {
        kind: 'hospedeiro',
        texture: HOSPEDEIRO,
        maxHealth: HOST.maxHealth,
        reward: HOST.reward,
        body: { width: 14, height: 24 },
        // Em pontos do desenho novo, que tem dois por unidade.
        origin: { x: 64, y: 78 },
        headroom: 36,
      },
      'patrol',
    );
    this.slash = scene.add.image(spot.x, spot.floor, SLASH).setDepth(9).setTint(0xff5a3c).setVisible(false);
  }

  tryHit(player: Player): boolean {
    if (this.state !== 'attack' || this.landedHit) return false;
    const { reach, height, damage } = HOST.attack;
    const x = this.facing > 0 ? this.sprite.x : this.sprite.x - reach;
    const area = new Phaser.Geom.Rectangle(x, this.sprite.y - height / 2, reach, height);
    if (!Phaser.Geom.Intersects.RectangleToRectangle(area, bodyArea(player.body))) return false;
    this.landedHit = player.takeHit(damage, this.sprite.x, () => this.stun());
    return this.landedHit;
  }

  override destroy(): void {
    super.destroy();
    this.slash.destroy();
  }

  protected think(player: Player): void {
    const dx = player.sprite.x - this.sprite.x;
    const dy = Math.abs(player.sprite.y - this.sprite.y);
    const seesPlayer = player.isThere && Math.abs(dx) < HOST.sight && dy < 50;

    switch (this.state) {
      case 'patrol':
        if (seesPlayer) this.setState('chase');
        else this.patrol(HOST.walkSpeed);
        break;
      case 'chase':
        if (!seesPlayer) {
          this.setState('patrol');
        } else if (Math.abs(dx) <= HOST.attackRange) {
          this.facing = Math.sign(dx) || this.facing;
          this.body.setVelocityX(0);
          if (dy < 24) {
            this.struckTwice = !this.spot.fierce;
            this.windup = Phaser.Utils.Array.GetRandom(HOST.windups);
            this.setState('windup');
            audio.play('avisoHospedeiro', { x: this.sprite.x, vary: 0.12 });
          }
        } else {
          this.facing = Math.sign(dx);
          this.body.setVelocityX(this.facing * HOST.chaseSpeed);
        }
        break;
      case 'windup':
        this.body.setVelocityX(0);
        if (this.stateTime >= this.windup) {
          this.landedHit = false;
          this.setState('attack');
          audio.play('garra', { x: this.sprite.x });
        }
        break;
      case 'attack':
        this.body.setVelocityX(this.facing * HOST.attack.lunge);
        if (this.stateTime < HOST.attack.active) break;
        if (this.struckTwice) this.setState('recovery');
        else {
          this.struckTwice = true;
          this.facing = Math.sign(dx) || this.facing;
          this.windup = HOST.again;
          this.setState('windup');
        }
        break;
      case 'recovery':
        this.body.setVelocityX(0);
        if (this.stateTime >= pauseOf(HOST.attack.recovery)) this.setState('chase');
        break;
      case 'hurt':
        if (this.stateTime >= HOST.hurt.duration) this.setState('chase');
        break;
    }
    this.stopAtEdge();
  }

  protected onHurt(player: Striker, breaksPoise: boolean): void {
    // Quem já começou a atacar só é interrompido por armas pesadas.
    if (!breaksPoise && (this.state === 'windup' || this.state === 'attack')) return;
    this.body.setVelocityX(player.facing * HOST.hurt.knockback);
    this.setState('hurt');
  }

  protected strikeIn(): number | null {
    return this.state === 'windup' ? this.windup - this.stateTime : null;
  }

  protected frame(): number {
    const F = HostFrames;
    switch (this.state) {
      case 'windup':
        return F.windup[Math.floor(this.stateTime / 90) % 2];
      case 'attack':
        return F.strike;
      case 'recovery':
        // Fica caído para a frente na maior parte da pausa: é a hora de bater.
        return this.stateTime < pauseOf(HOST.attack.recovery) * 0.75 ? F.recovery : F.walk[1];
      case 'hurt':
      case 'stunned':
      case 'dead':
        return F.hurt;
      default: {
        if (this.body.velocity.x === 0) return F.walk[1];
        return F.walk[Math.floor(this.stateTime / (this.state === 'chase' ? 130 : 220)) % F.walk.length];
      }
    }
  }

  protected override draw(): void {
    super.draw();
    const { x, y } = this.sprite;
    this.slash
      .setVisible(this.state === 'attack')
      .setPosition(x + this.facing * (HOST.attack.reach - 13), y - 2)
      .setScale(this.facing / DETAIL, 0.8 / DETAIL)
      .setAlpha(1 - (this.stateTime / HOST.attack.active) * 0.6);
  }
}
