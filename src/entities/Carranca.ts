import * as Phaser from 'phaser';
import { BODY } from '../ui/fonts';
import { CARRANCA, CARRANCA_HEADS, CARRANCA_HEIGHT, CarrancaFrames, WATER_ACROSS, WATER_DEEP } from '../art/chicoArt';
import { addStrip } from '../art/imagens';
import { audio } from '../audio/engine';
import type { Boss } from './Boss';
import { PARRY, showWarning, WARNING_COLOR } from './Enemy';
import { bodyArea } from './geometry';
import type { Player, Striker } from './Player';
import { pauseOf } from '../systems/Difficulty';
import { DETAIL } from '../ui/view';

/** Todos os números da chefe. Tempos em milissegundos, alturas em pixels acima do chão. */
export const CARRANCA_STATS = {
  maxHealth: 420,
  introTime: 1500,
  idleTime: 750,
  /** Na segunda fase, avisos e pausas encolhem para esta fração. */
  phaseTwoPace: 0.78,
  bite: { damage: 30, windup: 640, active: 200, recovery: 850, range: 92 },
  spit: { damage: 18, windup: 620, recovery: 800, drops: 3, dropsPhaseTwo: 5, spread: 34, flight: 950, gravity: 380, returned: 40 },
  /** A cheia cobre o chão inteiro: só as plataformas salvam. */
  tide: { damage: 28, windup: 1250, rise: 260, hold: 650, fall: 450, height: 40, recovery: 500 },
  dive: { damage: 30, sink: 520, lurk: 950, lock: 420, rise: 200, reach: 27, height: 104, recovery: 1050 },
};
const S = CARRANCA_STATS;
/** Água que sempre cobre o fundo da arena. */
const SHALLOW = 5;
/** Altura do desenho da superfície. */
const SURFACE = 16;
/** Corpo da cabeça e do pescoço, para levar golpes. */
const HEAD = { width: 46, height: 44 };
const NECK = { width: 30, height: 52 };

type Attack = 'bite' | 'spit' | 'tide' | 'dive';
type State = 'intro' | 'idle' | 'windup' | 'bite' | 'tide' | 'sink' | 'lurk' | 'burst' | 'recovery' | 'stun' | 'dead';

interface Drop {
  shape: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  returned: boolean;
}

/**
 * A Carranca, a barqueira que virou o barco. Quatro ataques, cada um com uma saída:
 * mordida (role ou apare), cuspe (apare para devolver), cheia (suba numa plataforma)
 * e mergulho (saia de cima das bolhas). Com meia vida ela acelera e mergulha duas vezes.
 */
export class Carranca implements Boss {
  readonly id = 'carranca';
  readonly maxHealth = S.maxHealth;
  readonly sprite: Phaser.GameObjects.Sprite;
  health = S.maxHealth;
  state: State = 'intro';

  private stateTime = 0;
  private facing = -1;
  private attack: Attack = 'bite';
  private lastAttack: Attack | null = null;
  private divesLeft = 0;
  private recoveryTime = 0;
  private flash = 0;
  private bubbleTime = 0;
  private readonly lastSwings = new Map<Striker, number>();
  private landedHit = false;
  private exposed = false;
  private waterLevel = SHALLOW;
  private readonly drops: Drop[] = [];
  /** A superfície, e o que fica embaixo dela quando a água sobe. */
  private readonly water: Phaser.GameObjects.TileSprite;
  private readonly deepWater: Phaser.GameObjects.TileSprite;
  private readonly warning: Phaser.GameObjects.Text;

  constructor(
    private readonly scene: Phaser.Scene,
    x: number,
    private readonly floor: number,
    private readonly roomWidth: number,
  ) {
    // Atrás dos blocos do chão, para ela sumir de verdade quando mergulha.
    this.sprite = scene.add.sprite(x, floor, CARRANCA, 0).setScale(1 / DETAIL).setOrigin(0.5, 1).setDepth(-0.5);
    this.water = addStrip(scene, 16, floor, roomWidth - 32, SURFACE, WATER_ACROSS).setAlpha(0.7).setDepth(13);
    this.deepWater = addStrip(scene, 16, floor, roomWidth - 32, 64, WATER_DEEP).setAlpha(0.7).setDepth(13);
    this.warning = scene.add
      .text(x, floor, '!', { resolution: DETAIL, fontFamily: BODY, fontSize: '16px', color: WARNING_COLOR, fontStyle: 'bold' })
      .setOrigin(0.5)
      .setDepth(83)
      .setVisible(false);
    this.draw();
  }

  get phaseTwo(): boolean {
    return this.health <= S.maxHealth / 2;
  }

  private get pace(): number {
    return this.phaseTwo ? S.phaseTwoPace : 1;
  }

  update(player: Player, delta: number): void {
    this.stateTime += delta;
    this.flash = Math.max(0, this.flash - delta);
    const { x } = player.sprite;
    const dx = x - this.sprite.x;

    switch (this.state) {
      case 'intro':
        this.facing = Math.sign(dx) || this.facing;
        if (this.stateTime >= S.introTime) this.setState('idle');
        break;
      case 'idle':
        this.facing = Math.sign(dx) || this.facing;
        if (this.stateTime >= S.idleTime * this.pace && player.state !== 'dead') this.startAttack(player);
        break;
      case 'windup':
        if (this.stateTime >= this.windup) this.strike(player);
        break;
      case 'bite':
        if (this.stateTime >= S.bite.active) this.recover(S.bite.recovery);
        break;
      case 'tide':
        if (this.stateTime >= S.tide.rise + S.tide.hold + S.tide.fall) this.recover(S.tide.recovery);
        break;
      case 'sink':
        if (this.stateTime >= S.dive.sink) this.setState('lurk');
        break;
      case 'lurk':
        this.lurk(x, delta);
        break;
      case 'burst':
        if (this.stateTime < S.dive.rise + 150) break;
        if (--this.divesLeft > 0) this.sink();
        else this.recover(S.dive.recovery);
        break;
      case 'stun':
        if (this.stateTime >= PARRY.stun) this.setState('idle');
        break;
      case 'recovery':
        if (this.stateTime >= pauseOf(this.recoveryTime) * this.pace) this.setState('idle');
        break;
    }
    this.updateWater(delta);
    this.updateDrops(delta);
    this.draw();
  }

  tryHit(player: Player): boolean {
    const target = bodyArea(player.body);
    for (const drop of this.drops) {
      if (drop.returned || !Phaser.Geom.Intersects.RectangleToRectangle(drop.shape.getBounds(), target)) continue;
      const hit = player.takeHit(S.spit.damage, drop.shape.x, () => this.returnDrop(drop));
      if (!hit) continue;
      this.splash(drop);
      return true;
    }
    if (this.landedHit) return false;
    if (this.state === 'bite') {
      const { x, y } = this.head;
      const area = new Phaser.Geom.Rectangle(x - 27, y - 24, 54, 52);
      if (Phaser.Geom.Intersects.RectangleToRectangle(area, target)) {
        this.landedHit = player.takeHit(S.bite.damage, this.sprite.x, () => this.stun());
      }
    } else if (this.state === 'tide' && this.waterLevel > 20 && player.body.bottom > this.floor - this.waterLevel + 6) {
      this.landedHit = player.takeHit(S.tide.damage, this.sprite.x);
    } else if (this.state === 'burst') {
      const { reach, height, damage } = S.dive;
      const area = new Phaser.Geom.Rectangle(this.sprite.x - reach, this.floor - height, reach * 2, height);
      if (Phaser.Geom.Intersects.RectangleToRectangle(area, target)) this.landedHit = player.takeHit(damage, this.sprite.x);
    }
    return this.landedHit;
  }

  tryTakeHit(player: Striker, damage: number): 'hit' | 'critical' | null {
    const area = player.attackArea;
    if (!area || ['intro', 'sink', 'lurk', 'dead'].includes(this.state) || this.lastSwings.get(player) === player.swingId) return null;
    if (!this.hurtAreas.some((part) => Phaser.Geom.Intersects.RectangleToRectangle(area, part))) return null;
    this.lastSwings.set(player, player.swingId);
    const critical = this.exposed && this.state === 'stun';
    this.exposed = false;
    this.loseHealth(critical ? damage * PARRY.critical : damage);
    return critical ? 'critical' : 'hit';
  }

  get canBeVisited(): boolean {
    return this.exposed && this.state === 'stun';
  }

  suffer(damage: number): void {
    this.exposed = false;
    this.loseHealth(damage);
  }

  destroy(): void {
    this.scene.tweens.killTweensOf(this.sprite);
    this.clearDrops();
    for (const part of [this.sprite, this.water, this.deepWater, this.warning]) part.destroy();
  }

  private get windup(): number {
    return this.attack === 'dive' ? 260 : S[this.attack].windup * this.pace;
  }

  private get frame(): number {
    const F = CarrancaFrames;
    switch (this.state) {
      case 'windup':
        return { bite: F.biteUp, spit: this.stateTime > this.windup - 200 ? F.spit : F.idle[1], tide: F.roar, dive: F.idle[1] }[this.attack];
      case 'bite':
        return F.bite;
      case 'tide':
        return F.roar;
      case 'burst':
      case 'intro':
        return F.burst;
      case 'recovery':
        // Depois da mordida, a cabeça fica um instante ao alcance do jogador.
        return this.attack === 'bite' && this.stateTime < 450 ? F.bite : F.idle[Math.floor(this.stateTime / 420) % 2];
      case 'stun':
      case 'dead':
        return F.stunned;
      default:
        return F.idle[Math.floor(this.stateTime / 420) % 2];
    }
  }

  private get head(): { x: number; y: number } {
    const { x, y } = CARRANCA_HEADS[this.frame];
    return { x: this.sprite.x + x * this.facing, y: this.floor + y };
  }

  private get hurtAreas(): Phaser.Geom.Rectangle[] {
    const { x, y } = this.head;
    return [
      new Phaser.Geom.Rectangle(x - HEAD.width / 2, y - HEAD.height / 2, HEAD.width, HEAD.height),
      new Phaser.Geom.Rectangle(this.sprite.x - NECK.width / 2, this.floor - NECK.height, NECK.width, NECK.height),
    ];
  }

  private loseHealth(damage: number): void {
    this.health = Math.max(0, this.health - damage);
    this.flash = 90;
    if (this.health > 0) return;
    this.setState('dead');
    this.clearDrops();
    audio.play('morteCarranca', { vary: 0 });
    this.scene.tweens.add({ targets: this.sprite, y: this.floor + CARRANCA_HEIGHT, delay: 700, duration: 2600, ease: 'Quad.easeIn' });
  }

  private startAttack(player: Player): void {
    const distance = Math.abs(player.sprite.x - this.sprite.x);
    const perched = player.body.bottom < this.floor - 30;
    const options: Attack[] = perched ? ['spit', 'dive'] : distance < S.bite.range ? ['bite', 'bite', 'tide', 'dive'] : ['spit', 'tide', 'dive'];
    this.attack = this.lastAttack = Phaser.Utils.Array.GetRandom(options.filter((a) => a !== this.lastAttack));
    this.divesLeft = this.phaseTwo ? 2 : 1;
    this.landedHit = false;
    this.setState('windup');
    audio.play(this.attack === 'tide' ? 'rugidoCarranca' : 'avisoCarranca', { x: this.sprite.x });
  }

  private strike(player: Player): void {
    const { x } = this.sprite;
    if (this.attack === 'spit') {
      this.spit(player);
      this.recover(S.spit.recovery);
    } else if (this.attack === 'dive') this.sink();
    else {
      this.setState(this.attack);
      audio.play(this.attack === 'bite' ? 'mordida' : 'cheia', { x });
      this.scene.cameras.main.shake(this.attack === 'bite' ? 120 : 700, 0.0025);
    }
  }

  private spit(player: Player): void {
    const count = this.phaseTwo ? S.spit.dropsPhaseTwo : S.spit.drops;
    const from = { x: this.head.x + this.facing * 16, y: this.head.y + 12 };
    const time = S.spit.flight / 1000;
    for (let i = 0; i < count; i++) {
      const goal = player.sprite.x + (i - (count - 1) / 2) * S.spit.spread;
      const shape = this.scene.add.circle(from.x, from.y, 5, 0x58e0c8).setStrokeStyle(1, 0xd4fff4).setDepth(14);
      this.drops.push({ shape, vx: (goal - from.x) / time, vy: (player.sprite.y - from.y - (S.spit.gravity * time * time) / 2) / time, returned: false });
    }
    audio.play('cuspe', { x: from.x });
  }

  /** A gota aparada volta para a boca dela. */
  private returnDrop(drop: Drop): void {
    const { x, y } = this.head;
    drop.returned = true;
    drop.vx = (x - drop.shape.x) / 0.35;
    drop.vy = (y - drop.shape.y) / 0.35;
    drop.shape.setFillStyle(0xffd98a);
  }

  private updateDrops(delta: number): void {
    const seconds = delta / 1000;
    for (const drop of [...this.drops]) {
      const { shape } = drop;
      if (!drop.returned) drop.vy += S.spit.gravity * seconds;
      shape.x += drop.vx * seconds;
      shape.y += drop.vy * seconds;
      const underwater = this.state === 'sink' || this.state === 'lurk';
      if (drop.returned && !underwater && this.hurtAreas.some((area) => area.contains(shape.x, shape.y))) {
        this.splash(drop);
        audio.play('acertoPesado', { x: shape.x });
        this.loseHealth(S.spit.returned);
      } else if (shape.y > this.floor - 4 || shape.y < -40 || shape.x < 16 || shape.x > this.roomWidth - 16) this.splash(drop);
    }
  }

  private splash(drop: Drop): void {
    const index = this.drops.indexOf(drop);
    if (index < 0) return;
    this.drops.splice(index, 1);
    const { x, y } = drop.shape;
    drop.shape.destroy();
    for (let i = 0; i < 5; i++) this.bubble(x + (i - 2) * 3, Math.min(y, this.floor - 4), 10 + (i % 3) * 6);
  }

  private clearDrops(): void {
    this.drops.splice(0).forEach(({ shape }) => shape.destroy());
  }

  private sink(): void {
    this.landedHit = false;
    this.setState('sink');
    audio.play('mergulho', { x: this.sprite.x });
  }

  /** Embaixo d'água ela segue o jogador, trava no lugar e sobe de boca aberta. */
  private lurk(playerX: number, delta: number): void {
    const { lurk, lock } = S.dive;
    const following = this.stateTime < lurk * this.pace;
    if (following) this.sprite.x = Phaser.Math.Clamp(playerX, 48, this.roomWidth - 48);
    this.bubbleTime += delta;
    if (this.bubbleTime > (following ? 90 : 30)) {
      this.bubbleTime = 0;
      this.bubble(this.sprite.x + Phaser.Math.Between(-20, 20), this.floor - 3, following ? 14 : 34);
    }
    // O recuo do aviso não encolhe: é ele que dá tempo de sair.
    if (this.stateTime < lurk * this.pace + lock) return;
    this.setState('burst');
    this.scene.cameras.main.shake(180, 0.005);
    audio.play('rugidoCarranca', { x: this.sprite.x });
  }

  private bubble(x: number, y: number, rise: number): void {
    const bubble = this.scene.add.circle(x, y, Phaser.Math.Between(1, 2), 0xb8ece0, 0.9).setDepth(14);
    this.scene.tweens.add({ targets: bubble, y: y - rise, alpha: 0, duration: 380, onComplete: () => bubble.destroy() });
  }

  private stun(): void {
    this.exposed = true;
    this.setState('stun');
  }

  private recover(time: number): void {
    this.recoveryTime = time;
    this.setState('recovery');
  }

  private setState(state: State): void {
    this.state = state;
    this.stateTime = 0;
  }

  private updateWater(delta: number): void {
    const { rise, hold, fall, height } = S.tide;
    let level = SHALLOW;
    if (this.state === 'windup' && this.attack === 'tide') level += (this.stateTime / this.windup) * 7;
    else if (this.state === 'tide') {
      const t = this.stateTime;
      level = t < rise ? 12 + (height - 12) * (t / rise) : t < rise + hold ? height : height - (height - SHALLOW) * Math.min(1, (t - rise - hold) / fall);
    }
    this.waterLevel = level;
    const width = this.roomWidth - 32;
    const top = this.floor - Math.round(level);
    const surface = Math.min(SURFACE, Math.round(level));
    this.water.setPosition(16, top).setSize(width, surface);
    this.deepWater.setPosition(16, top + surface).setSize(width, Math.max(1, this.floor - top - surface)).setVisible(level > SURFACE);
    this.water.tilePositionX += delta * (this.state === 'tide' ? 0.32 : 0.04);
  }

  /** Quanto ela está afundada, em pixels. */
  private get depth(): number {
    const height = CARRANCA_HEIGHT;
    switch (this.state) {
      case 'intro':
        return height * Math.max(0, 1 - this.stateTime / 900);
      case 'sink':
        return height * Math.min(1, this.stateTime / S.dive.sink);
      case 'lurk':
        return height;
      case 'burst':
        return height * Math.max(0, 1 - this.stateTime / S.dive.rise);
      default:
        return 0;
    }
  }

  private draw(): void {
    const { sprite } = this;
    sprite.setFrame(this.frame).setFlipX(this.facing < 0);
    // Ao morrer, quem a afunda é a animação.
    if (this.state !== 'dead') sprite.setY(this.floor + Math.round(this.depth));
    if (this.flash > 0) sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else if (this.phaseTwo && this.state !== 'dead') sprite.setTint(0xffa394).setTintMode(Phaser.TintModes.MULTIPLY);
    else sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);

    const locking = this.state === 'lurk' && this.stateTime >= S.dive.lurk * this.pace;
    const warned = this.state === 'windup' && this.attack !== 'dive';
    // Só a mordida acerta na hora, então só ela pede o aparo com o aviso dourado.
    const strikeIn = warned && this.attack === 'bite' ? this.windup - this.stateTime : warned || locking ? Infinity : null;
    showWarning(this.warning, strikeIn, sprite.x, locking ? this.floor - 40 : this.floor - 118);
  }
}
