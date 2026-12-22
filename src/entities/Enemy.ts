import * as Phaser from 'phaser';
import { audio } from '../audio/engine';
import { bodyArea } from './geometry';
import type { Player } from './Player';
import { DETAIL } from '../ui/view';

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
  /** Pontos de desenho por unidade do jogo, quando é mais de um. */
  detail?: number;
}

/** O que aconteceu com um golpe do jogador: tirou vida, acertou em cheio, parou no escudo ou abriu a guarda. */
export type HitResult = 'hit' | 'critical' | 'blocked' | 'broken';

/** O que acontece com quem tem o golpe aparado. Vale também para o chefe. */
export const PARRY = {
  stun: 1500,
  /** O primeiro golpe depois do aparo multiplica o dano. */
  critical: 2,
  /** O aviso fica dourado quando falta este tempo para o golpe: é a hora de reagir. */
  cue: 320,
};
export const WARNING_COLOR = '#ff6b5e';
export const PARRY_COLOR = '#ffd24a';

/** O que todos os inimigos comuns têm: vida, aviso de ataque, morte e reação aos golpes. */
export abstract class Enemy<State extends string = string> {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly key: string;
  readonly reward: number;
  health: number;
  state: State | 'stunned' | 'dead';

  protected stateTime = 0;
  protected facing = -1;
  private flash = 0;
  private exposed = false;
  private lastSwingId = 0;
  private readonly warning: Phaser.GameObjects.Text;
  private readonly bar: Phaser.GameObjects.Rectangle;

  constructor(
    protected readonly scene: Phaser.Scene,
    protected readonly spot: EnemySpot,
    private readonly look: EnemyLook,
    private readonly initial: State,
  ) {
    const { texture, maxHealth, reward, body, origin, detail = 1 } = look;
    const x = spot.x;
    const y = spot.floor - body.height / 2 - 1;
    this.state = initial;
    this.key = spot.key;
    this.reward = reward;
    this.health = maxHealth;
    this.sprite = scene.add.sprite(x, y, texture, 0).setDepth(8).setScale(1 / detail).setDisplayOrigin(origin.x, origin.y);
    scene.physics.add.existing(this.sprite);
    this.body.setSize(body.width * detail, body.height * detail, false).setOffset(origin.x - (body.width * detail) / 2, origin.y - (body.height * detail) / 2);
    this.body.setCollideWorldBounds(true);
    this.warning = scene.add
      .text(x, y, '!', { resolution: DETAIL, fontFamily: 'monospace', fontSize: '14px', color: WARNING_COLOR, fontStyle: 'bold' })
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
    else if (this.state === 'stunned') {
      this.body.setVelocityX(0);
      if (this.stateTime >= PARRY.stun) this.setState(this.initial);
    }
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
    const stunned = this.state === 'stunned';
    const critical = stunned && this.exposed;
    this.exposed = false;
    if (this.loseHealth(critical ? damage * PARRY.critical : damage) && !stunned) this.onHurt(player, breaksPoise);
    return critical ? 'critical' : 'hit';
  }

  /** Tira vida. Devolve false se foi o fim dele. */
  protected loseHealth(damage: number): boolean {
    this.health = Math.max(0, this.health - damage);
    this.flash = 90;
    if (this.health > 0) return true;
    this.setState('dead');
    audio.play('morteHospedeiro', { x: this.sprite.x, vary: 0.12 });
    return false;
  }

  /** O jogador aparou o golpe: fica tonto, e o próximo golpe que levar dói mais. */
  protected stun(): void {
    this.exposed = true;
    this.setState('stunned');
  }

  destroy(): void {
    for (const part of [this.sprite, this.warning, this.bar]) part.destroy();
  }

  /** Decide o que fazer neste quadro. Não roda depois da morte. */
  protected abstract think(player: Player): void;
  protected abstract frame(): number;
  /** Tempo que falta para o golpe, ou null se ele não está prestes a atacar. */
  protected abstract strikeIn(): number | null;
  protected abstract onHurt(player: Player, breaksPoise: boolean): void;

  protected isGuarding(_player: Player): boolean {
    return false;
  }

  protected onGuardBroken(): void {}

  protected setState(state: State | 'stunned' | 'dead'): void {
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
    showWarning(this.warning, dead ? null : this.strikeIn(), x, y - headroom - 7);
    this.bar
      .setVisible(!dead && this.health < maxHealth)
      .setPosition(x - 10, y - headroom)
      .setScale(this.health / maxHealth, 1);
  }
}

/** O `!` do ataque, que fica dourado e maior na hora de aparar. */
export function showWarning(warning: Phaser.GameObjects.Text, strikeIn: number | null, x: number, y: number): void {
  warning.setVisible(strikeIn !== null).setPosition(x, y);
  const parryable = strikeIn !== null && strikeIn <= PARRY.cue;
  warning.setColor(parryable ? PARRY_COLOR : WARNING_COLOR).setScale(parryable ? 1.5 : 1);
}
