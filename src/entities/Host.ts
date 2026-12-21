import * as Phaser from 'phaser';
import type { Player } from './Player';

/** Todos os números do Hospedeiro. Tempos em milissegundos. */
export const HOST = {
  maxHealth: 80,
  walkSpeed: 25,
  chaseSpeed: 55,
  sight: 120,
  attackRange: 30,
  /** O aviso varia entre estes dois tempos, para não dar para esquivar no automático. */
  windups: [480, 780],
  attack: { damage: 28, active: 140, recovery: 750, reach: 34, height: 20, lunge: 90 },
  hurt: { duration: 220, knockback: 70 },
};

const COLOR = 0x7b5ea7;

type State = 'patrol' | 'chase' | 'windup' | 'attack' | 'recovery' | 'hurt' | 'dead';

/** Hospedeiro: sobrevivente já quase tomado pelo Hóspede. Inimigo básico. */
export class Host {
  readonly sprite: Phaser.GameObjects.Rectangle;
  health = HOST.maxHealth;
  state: State = 'patrol';

  private stateTime = 0;
  private facing = -1;
  private windup = HOST.windups[0];
  private flash = 0;
  private lastSwingId = 0;
  private landedHit = false;
  private readonly warning: Phaser.GameObjects.Text;
  private readonly claw: Phaser.GameObjects.Rectangle;
  private readonly bar: Phaser.GameObjects.Rectangle;

  constructor(
    scene: Phaser.Scene,
    private readonly homeX: number,
    homeY: number,
    /** Identifica o inimigo, para ele continuar morto até o jogador descansar. */
    readonly key: string,
    /** Diz se há chão num ponto, para o inimigo não cair nos abismos. */
    private readonly hasGround: (x: number, y: number) => boolean,
  ) {
    this.sprite = scene.add.rectangle(homeX, homeY, 14, 24, COLOR).setDepth(8);
    scene.physics.add.existing(this.sprite);
    this.body.setCollideWorldBounds(true);
    this.claw = scene.add.rectangle(homeX, homeY, HOST.attack.reach, 6, 0xff6b5e).setDepth(9).setVisible(false);
    this.warning = scene.add
      .text(homeX, homeY, '!', { fontFamily: 'monospace', fontSize: '14px', color: '#ff6b5e', fontStyle: 'bold' })
      .setOrigin(0.5)
      .setDepth(12)
      .setVisible(false);
    this.bar = scene.add.rectangle(homeX, homeY, 20, 2, 0xd9534f).setOrigin(0, 0.5).setDepth(12).setVisible(false);
  }

  get body(): Phaser.Physics.Arcade.Body {
    return this.sprite.body as Phaser.Physics.Arcade.Body;
  }

  update(player: Player, delta: number): void {
    this.stateTime += delta;
    this.flash = Math.max(0, this.flash - delta);
    const dx = player.sprite.x - this.sprite.x;
    const dy = Math.abs(player.sprite.y - this.sprite.y);
    const seesPlayer = player.state !== 'dead' && Math.abs(dx) < HOST.sight && dy < 50;

    switch (this.state) {
      case 'patrol':
        if (seesPlayer) this.setState('chase');
        else this.patrol();
        break;
      case 'chase':
        if (!seesPlayer) {
          this.setState('patrol');
        } else if (Math.abs(dx) <= HOST.attackRange) {
          this.facing = Math.sign(dx) || this.facing;
          this.body.setVelocityX(0);
          if (dy < 24) {
            this.windup = Phaser.Math.RND.pick(HOST.windups);
            this.setState('windup');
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
        }
        break;
      case 'attack':
        this.body.setVelocityX(this.facing * HOST.attack.lunge);
        if (this.stateTime >= HOST.attack.active) this.setState('recovery');
        break;
      case 'recovery':
        this.body.setVelocityX(0);
        if (this.stateTime >= HOST.attack.recovery) this.setState('chase');
        break;
      case 'hurt':
        if (this.stateTime >= HOST.hurt.duration) this.setState('chase');
        break;
      case 'dead':
        this.body.setVelocityX(0);
        break;
    }
    this.stopAtEdge();
    this.draw();
  }

  /** Devolve true se o golpe do Hospedeiro tirou vida do jogador neste quadro. */
  tryHit(player: Player): boolean {
    if (this.state !== 'attack' || this.landedHit) return false;
    const { reach, height, damage } = HOST.attack;
    const x = this.facing > 0 ? this.sprite.x : this.sprite.x - reach;
    const area = new Phaser.Geom.Rectangle(x, this.sprite.y - height / 2, reach, height);
    if (!Phaser.Geom.Intersects.RectangleToRectangle(area, bodyArea(player.body))) return false;
    this.landedHit = player.takeHit(damage, this.sprite.x);
    return this.landedHit;
  }

  /** Devolve true se o golpe do jogador acertou neste quadro. */
  tryTakeHit(player: Player, damage: number, breaksPoise: boolean): boolean {
    const area = player.attackArea;
    if (!area || this.state === 'dead' || this.lastSwingId === player.swingId) return false;
    if (!Phaser.Geom.Intersects.RectangleToRectangle(area, bodyArea(this.body))) return false;

    this.lastSwingId = player.swingId;
    this.health = Math.max(0, this.health - damage);
    this.flash = 90;
    if (this.health === 0) {
      this.setState('dead');
    } else if (breaksPoise || (this.state !== 'windup' && this.state !== 'attack')) {
      // Quem já começou a atacar só é interrompido por armas pesadas.
      this.body.setVelocityX(player.facing * HOST.hurt.knockback);
      this.setState('hurt');
    }
    return true;
  }

  destroy(): void {
    for (const part of [this.sprite, this.claw, this.warning, this.bar]) part.destroy();
  }

  private stopAtEdge(): void {
    const direction = Math.sign(this.body.velocity.x);
    if (direction === 0 || !this.body.blocked.down) return;
    if (this.hasGround(this.sprite.x + direction * 10, this.body.bottom + 4)) return;
    this.body.setVelocityX(0);
    if (this.state === 'patrol') this.facing = -direction;
  }

  private patrol(): void {
    const offset = this.sprite.x - this.homeX;
    const blocked = this.facing > 0 ? this.body.blocked.right : this.body.blocked.left;
    if (Math.abs(offset) > 30) this.facing = -Math.sign(offset);
    else if (blocked) this.facing = -this.facing;
    this.body.setVelocityX(this.facing * HOST.walkSpeed);
  }

  private setState(state: State): void {
    this.state = state;
    this.stateTime = 0;
  }

  private draw(): void {
    const { x, y } = this.sprite;
    const dead = this.state === 'dead';
    this.sprite.setFillStyle(this.flash > 0 ? 0xffffff : this.state === 'windup' ? 0xb0527a : COLOR);
    this.sprite.setAlpha(dead ? Math.max(0, 1 - this.stateTime / 500) : 1);
    this.warning.setVisible(this.state === 'windup').setPosition(x, y - 26);
    this.claw.setVisible(this.state === 'attack').setPosition(x + (this.facing * HOST.attack.reach) / 2, y);
    this.bar
      .setVisible(!dead && this.health < HOST.maxHealth)
      .setPosition(x - 10, y - 17)
      .setScale(this.health / HOST.maxHealth, 1);
  }
}

function bodyArea(body: Phaser.Physics.Arcade.Body): Phaser.Geom.Rectangle {
  return new Phaser.Geom.Rectangle(body.x, body.y, body.width, body.height);
}
