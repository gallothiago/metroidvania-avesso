import * as Phaser from 'phaser';
import { BODY } from '../ui/fonts';
import { audio } from '../audio/engine';
import { bodyArea } from './geometry';
import { LOANS, type EnemyKind, type Loan } from './Kinds';
import type { Player, Striker } from './Player';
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
  /** Há água funda neste ponto? */
  isDeep: (x: number, y: number) => boolean;
  /** Do Pantanal em diante, cada inimigo comum tem um segundo golpe. */
  fierce: boolean;
}

interface EnemyLook {
  kind: EnemyKind;
  texture: string;
  maxHealth: number;
  /** Saudade que ele deixa. */
  reward: number;
  /** Corpo que ocupa espaço e leva os golpes. */
  body: { width: number; height: number };
  /** Ponto do desenho que fica no centro do corpo, em pontos da imagem. */
  origin: { x: number; y: number };
  /** Altura do aviso de ataque e da barra de vida, acima do centro. */
  headroom: number;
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
/** Tempos do golpe de um corpo visitado, em milissegundos. */
const BORROWED = { windup: 170, active: 150, recovery: 200 };
/** Quem foi ferido enquanto seguia uma voz não cai nela de novo tão cedo. */
const DEAF = 3000;
export const WARNING_COLOR = '#ff6b5e';
export const PARRY_COLOR = '#ffd24a';

/** Estados que qualquer inimigo pode ter: tonto, com o jogador dentro, seguindo uma voz e morto. */
type Shared = 'stunned' | 'visited' | 'lured' | 'dead';

/** O que todos os inimigos comuns têm: vida, aviso de ataque, morte e reação aos golpes. */
export abstract class Enemy<State extends string = string> {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly key: string;
  readonly reward: number;
  health: number;
  state: State | Shared;

  protected stateTime = 0;
  protected facing = -1;
  private flash = 0;
  private exposed = false;
  /** Último golpe que já contou, de cada um que bate. */
  private readonly lastSwings = new Map<Striker, number>();
  /** Tempo do golpe em andamento quando o jogador está dentro, ou null. */
  private swing: number | null = null;
  private voice = { x: 0, y: 0, left: 0 };
  private deaf = 0;
  private readonly warning: Phaser.GameObjects.Text;
  private readonly bar: Phaser.GameObjects.Rectangle;

  constructor(
    protected readonly scene: Phaser.Scene,
    protected readonly spot: EnemySpot,
    private readonly look: EnemyLook,
    private readonly initial: State,
  ) {
    const { texture, maxHealth, reward, body, origin } = look;
    const x = spot.x;
    const y = spot.floor - body.height / 2 - 1;
    this.state = initial;
    this.key = spot.key;
    this.reward = reward;
    this.health = maxHealth;
    this.sprite = scene.add.sprite(x, y, texture, 0).setDepth(8).setScale(1 / DETAIL).setDisplayOrigin(origin.x, origin.y);
    scene.physics.add.existing(this.sprite);
    this.body.setSize(body.width * DETAIL, body.height * DETAIL, false).setOffset(origin.x - (body.width * DETAIL) / 2, origin.y - (body.height * DETAIL) / 2);
    this.body.setCollideWorldBounds(true);
    this.warning = scene.add
      .text(x, y, '!', { resolution: DETAIL, fontFamily: BODY, fontSize: '14px', color: WARNING_COLOR, fontStyle: 'bold' })
      .setOrigin(0.5)
      .setDepth(83)
      .setVisible(false);
    this.bar = scene.add.rectangle(x, y, 20, 2, 0xd9534f).setOrigin(0, 0.5).setDepth(83).setVisible(false);
  }

  get body(): Phaser.Physics.Arcade.Body {
    return this.sprite.body as Phaser.Physics.Arcade.Body;
  }

  get kind(): EnemyKind {
    return this.look.kind;
  }

  /** O corpo e o golpe que ele empresta a quem o visita. */
  get loan(): Loan {
    return LOANS[this.look.kind];
  }

  get canBeVisited(): boolean {
    return this.state === 'stunned' && this.exposed;
  }

  update(player: Player, delta: number): void {
    this.stateTime += delta;
    this.flash = Math.max(0, this.flash - delta);
    this.deaf = Math.max(0, this.deaf - delta);
    if (this.state === 'dead') this.body.setVelocityX(0);
    else if (this.state === 'stunned') {
      this.body.setVelocityX(0);
      if (this.stateTime >= PARRY.stun) this.setState(this.initial);
    } else if (this.state === 'lured') this.follow(delta);
    // Visitado, quem decide é o jogador, em `drive`.
    else if (this.state !== 'visited') this.think(player);
    this.draw();
  }

  /** Devolve true se o inimigo tirou vida do jogador neste quadro. */
  abstract tryHit(player: Player): boolean;

  /** Diz o que o golpe do jogador fez neste quadro, ou null se não acertou. */
  tryTakeHit(player: Striker, damage: number, breaksPoise: boolean): HitResult | null {
    const area = player.attackArea;
    if (!area || this.state === 'dead' || this.lastSwings.get(player) === player.swingId) return null;
    if (!Phaser.Geom.Intersects.RectangleToRectangle(area, bodyArea(this.body))) return null;

    this.lastSwings.set(player, player.swingId);
    if (this.isGuarding(player)) {
      if (!breaksPoise) return 'blocked';
      this.onGuardBroken();
      return 'broken';
    }
    const stunned = this.state === 'stunned';
    const lured = this.state === 'lured';
    const critical = lured || (stunned && this.exposed);
    this.exposed = false;
    if (lured) {
      this.deaf = DEAF;
      this.setState(this.initial);
    }
    if (this.loseHealth(critical ? damage * PARRY.critical : damage) && !stunned) this.onHurt(player, breaksPoise);
    return critical ? 'critical' : 'hit';
  }

  /** O jogador entra: daqui em diante, só `drive` mexe neste corpo. */
  enter(): void {
    this.exposed = false;
    this.swing = null;
    this.setState('visited');
  }

  /** Anda e bate com o corpo visitado. */
  drive(moveX: number, moveY: number, strikes: boolean, delta: number): void {
    const { speed, lunge, free, sound } = this.loan;
    if (this.swing === null && strikes) this.swing = 0;
    else if (this.swing !== null) {
      const before = this.swing;
      this.swing += delta;
      if (before < BORROWED.windup && this.swing >= BORROWED.windup) audio.play(sound, { x: this.sprite.x });
      if (this.swing >= BORROWED.windup + BORROWED.active + BORROWED.recovery) this.swing = null;
    }
    if (this.swing === null) {
      if (moveX !== 0) this.facing = moveX;
      this.body.setVelocityX(moveX * speed);
      if (free) this.body.setVelocityY(moveY * speed * 0.8);
    } else {
      this.body.setVelocityX(this.isStriking ? this.facing * lunge : 0);
      if (free) this.body.setVelocityY(0);
    }
    if (!free) this.stopAtEdge();
  }

  private get isStriking(): boolean {
    return this.swing !== null && this.swing >= BORROWED.windup && this.swing < BORROWED.windup + BORROWED.active;
  }

  /** Onde o golpe do corpo visitado acerta neste quadro, ou null. */
  get borrowedArea(): Phaser.Geom.Rectangle | null {
    if (this.state !== 'visited' || !this.isStriking) return null;
    const { reach, height } = this.loan;
    const x = this.facing > 0 ? this.sprite.x : this.sprite.x - reach;
    return new Phaser.Geom.Rectangle(x, this.body.bottom - height, reach, height);
  }

  get direction(): number {
    return this.facing;
  }

  /** O jogador sai, e o corpo fica tonto por um tempo. */
  leave(damage: number): void {
    this.swing = null;
    this.setState('stunned');
    this.loseHealth(damage);
  }

  /** Ferido por um poder, e não pela arma. Passa por qualquer escudo. */
  suffer(player: Player, damage: number): void {
    if (this.state === 'dead' || this.state === 'visited') return;
    const steady = this.state === 'stunned';
    if (this.state === 'lured') this.setState(this.initial);
    if (this.loseHealth(damage) && !steady) this.onHurt(player, true);
  }

  /** Uma voz conhecida chama daquele ponto. Quem já está atacando não escuta. */
  hear(x: number, y: number, time: number): void {
    const busy = ['dead', 'stunned', 'visited', 'attack', 'swoop', 'leap', 'cast', 'hurt'].includes(this.state) || this.strikeIn() !== null;
    if (busy || this.deaf > 0) return;
    this.voice = { x, y, left: time };
    if (this.state !== 'lured') this.setState('lured');
  }

  /** Vai até a voz e fica procurando de onde ela vem. */
  private follow(delta: number): void {
    const { speed, free } = this.loan;
    const dx = this.voice.x - this.sprite.x;
    const dy = this.voice.y - this.sprite.y;
    const close = Math.abs(dx) < 10;
    if (!close) this.facing = Math.sign(dx);
    this.body.setVelocityX(close ? 0 : this.facing * speed);
    if (free) this.body.setVelocityY(Math.abs(dy) < 6 ? 0 : Math.sign(dy) * speed * 0.7);
    else this.stopAtEdge();
    if ((this.voice.left -= delta) <= 0) this.setState(this.initial);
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
  protected abstract onHurt(player: Striker, breaksPoise: boolean): void;

  protected isGuarding(_player: Striker): boolean {
    return false;
  }

  protected onGuardBroken(): void {}

  protected setState(state: State | Shared): void {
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

  /** Em cima de quem o aviso de ataque aparece. */
  protected get striker(): { x: number; y: number } {
    return this.sprite;
  }

  protected draw(): void {
    const { sprite, facing } = this;
    const { x, y } = sprite;
    const { maxHealth, headroom } = this.look;
    const dead = this.state === 'dead';
    const { windup, strike } = this.loan.frames;
    const borrowed = this.swing === null ? null : this.swing < BORROWED.windup ? windup[Math.floor(this.swing / 90) % windup.length] : strike;
    sprite.setFrame(borrowed ?? this.frame()).setFlipX(facing < 0);
    if (this.flash > 0) sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else if (this.state === 'visited') sprite.setTint(0xc3a8ff).setTintMode(Phaser.TintModes.MULTIPLY);
    else sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    sprite.setAlpha(dead ? Math.max(0, 1 - this.stateTime / 700) : 1);
    showWarning(this.warning, dead ? null : this.strikeIn(), this.striker.x, this.striker.y - headroom - 7);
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
