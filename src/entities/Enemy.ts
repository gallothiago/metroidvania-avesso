import * as Phaser from 'phaser';
import { audio } from '../audio/engine';
import { bodyArea } from './geometry';
import type { Player } from './Player';

/** Onde o inimigo nasce e o que ele sabe da sala. */
export interface EnemySpot {
  x: number;
  floor: number;
  /** Identifica o inimigo, para ele continuar morto até o jogador descansar. */
  key: string;
  /** Há onde pisar neste ponto? */
  hasGround: (x: number, y: number) => boolean;
  /** Há parede neste ponto? */
  isWall: (x: number, y: number) => boolean;
}

interface EnemyLook {
  texture: string;
  maxHealth: number;
  /** Saudade que ele deixa. */
  reward: number;
  /** Corpo que ocupa espaço e leva os golpes. */
  body: { width: number; height: number };
  /** Ponto do desenho que fica no centro do corpo. */
  origin: { x: number; y: number };
  /** Altura do aviso de ataque e da barra de vida, acima do centro. */
  headroom: number;
}

/** O que aconteceu com um golpe do jogador: tirou vida, parou no escudo ou abriu a guarda. */
export type HitResult = 'hit' | 'blocked' | 'broken';

/** O que todos os inimigos comuns têm: vida, aviso de ataque, morte e reação aos golpes. */
export abstract class Enemy<State extends string = string> {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly key: string;
  readonly reward: number;
  health: number;
  state: State | 'dead';

  protected stateTime = 0;
  protected facing = -1;
  private flash = 0;
  private lastSwingId = 0;
  private readonly warning: Phaser.GameObjects.Text;
  private readonly bar: Phaser.GameObjects.Rectangle;

  constructor(
    protected readonly scene: Phaser.Scene,
    protected readonly spot: EnemySpot,
    private readonly look: EnemyLook,
    initial: State,
  ) {
    const { texture, maxHealth, reward, body, origin } = look;
    const x = spot.x;
    const y = spot.floor - body.height / 2 - 1;
    this.state = initial;
    this.key = spot.key;
    this.reward = reward;
    this.health = maxHealth;
    this.sprite = scene.add.sprite(x, y, texture, 0).setDepth(8).setDisplayOrigin(origin.x, origin.y);
    scene.physics.add.existing(this.sprite);
    this.body.setSize(body.width, body.height, false).setOffset(origin.x - body.width / 2, origin.y - body.height / 2);
    this.body.setCollideWorldBounds(true);
    this.warning = scene.add
      .text(x, y, '!', { fontFamily: 'monospace', fontSize: '14px', color: '#ff6b5e', fontStyle: 'bold' })
      .setOrigin(0.5)
      .setDepth(83)
      .setVisible(false);
    this.bar = scene.add.rectangle(x, y, 20, 2, 0xd9534f).setOrigin(0, 0.5).setDepth(83).setVisible(false);
  }

  get body(): Phaser.Physics.Arcade.Body {
    return this.sprite.body as Phaser.Physics.Arcade.Body;
  }

  update(player: Player, delta: number): void {
    this.stateTime += delta;
    this.flash = Math.max(0, this.flash - delta);
    if (this.state === 'dead') this.body.setVelocityX(0);
    else this.think(player);
    this.draw();
  }

  /** Devolve true se o inimigo tirou vida do jogador neste quadro. */
  abstract tryHit(player: Player): boolean;

  /** Diz o que o golpe do jogador fez neste quadro, ou null se não acertou. */
  tryTakeHit(player: Player, damage: number, breaksPoise: boolean): HitResult | null {
    const area = player.attackArea;
    if (!area || this.state === 'dead' || this.lastSwingId === player.swingId) return null;
    if (!Phaser.Geom.Intersects.RectangleToRectangle(area, bodyArea(this.body))) return null;

    this.lastSwingId = player.swingId;
    if (this.isGuarding(player)) {
      if (!breaksPoise) return 'blocked';
      this.onGuardBroken();
      return 'broken';
    }
    this.health = Math.max(0, this.health - damage);
    this.flash = 90;
    if (this.health === 0) {
      this.setState('dead');
      audio.play('morteHospedeiro', { x: this.sprite.x, vary: 0.12 });
    } else this.onHurt(player, breaksPoise);
    return 'hit';
  }

  destroy(): void {
    for (const part of [this.sprite, this.warning, this.bar]) part.destroy();
  }

  /** Decide o que fazer neste quadro. Não roda depois da morte. */
  protected abstract think(player: Player): void;
  protected abstract frame(): number;
  protected abstract isWarning(): boolean;
  protected abstract onHurt(player: Player, breaksPoise: boolean): void;

  protected isGuarding(_player: Player): boolean {
    return false;
  }

  protected onGuardBroken(): void {}

  protected setState(state: State | 'dead'): void {
    this.state = state;
    this.stateTime = 0;
  }

  /** Vai e volta perto do lugar onde nasceu. */
  protected patrol(speed: number): void {
    const offset = this.sprite.x - this.spot.x;
    const blocked = this.facing > 0 ? this.body.blocked.right : this.body.blocked.left;
    if (Math.abs(offset) > 30) this.facing = -Math.sign(offset);
    else if (blocked) this.facing = -this.facing;
    this.body.setVelocityX(this.facing * speed);
    if (this.stopAtEdge()) this.facing = -this.facing;
  }

  /** Para antes de cair num abismo. Devolve true se parou. */
  protected stopAtEdge(): boolean {
    const direction = Math.sign(this.body.velocity.x);
    if (direction === 0 || !this.body.blocked.down) return false;
    if (this.spot.hasGround(this.sprite.x + direction * 10, this.body.bottom + 4)) return false;
    this.body.setVelocityX(0);
    return true;
  }

  protected draw(): void {
    const { sprite, facing } = this;
    const { x, y } = sprite;
    const { maxHealth, headroom } = this.look;
    const dead = this.state === 'dead';
    sprite.setFrame(this.frame()).setFlipX(facing < 0);
    if (this.flash > 0) sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    sprite.setAlpha(dead ? Math.max(0, 1 - this.stateTime / 700) : 1);
    this.warning.setVisible(!dead && this.isWarning()).setPosition(x, y - headroom - 7);
    this.bar
      .setVisible(!dead && this.health < maxHealth)
      .setPosition(x - 10, y - headroom)
      .setScale(this.health / maxHealth, 1);
  }
}
