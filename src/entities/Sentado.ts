import * as Phaser from 'phaser';
import { addImage } from '../art/imagens';
import { MaceioProps, SENTADO, SentadoFrames as F, WAVE } from '../art/maceioArt';
import { audio } from '../audio/engine';
import { BossBase } from './BossBase';
import type { Player } from './Player';

/** Todos os números do Sentado. Tempos em milissegundos, alturas em unidades acima do chão. */
export const SENTADO_STATS = {
  maxHealth: 260,
  introTime: 1700,
  /** Pausa entre os ataques. */
  idleTime: 800,
  phaseTwoPace: 0.85,
  /** O braço que se estica demais. Dá para aparar. */
  hand: { damage: 20, windup: 720, active: 170, recovery: 1050, reach: 82, height: 30 },
  /** Uma onda do mar em pé atravessa o chão: pule. */
  wave: { damage: 20, windup: 900, recovery: 900, speed: 118, width: 16, height: 17 },
  /** Cadeiras caem em cima das marcas: saia de baixo. */
  chairs: { damage: 22, windup: 850, recovery: 850, count: 3, spread: 52, warn: 750, fall: 330, settle: 90 },
  /** De pé, na segunda fase, ele anda e estoca com o guarda-sol. */
  thrust: { damage: 26, windup: 620, active: 160, recovery: 900, reach: 74, height: 26 },
  walkSpeed: 34,
  rise: 1300,
};
const S = SENTADO_STATS;

type Attack = 'hand' | 'wave' | 'chairs' | 'thrust';
type State = 'idle' | 'hand' | 'thrust' | 'raise' | 'rise';

interface FallingChair {
  image: Phaser.GameObjects.Image;
  mark: Phaser.GameObjects.Ellipse;
  time: number;
  landed: boolean;
}

/**
 * O Sentado: espera, no alto da cadeira gigante, alguém que vem do horizonte. Luta sem se levantar,
 * com o braço comprido, o mar e as cadeiras vazias. Com meia vida, levanta-se.
 */
export class Sentado extends BossBase<State> {
  readonly id = 'sentado';
  private attack: Attack = 'hand';
  private lastAttack: Attack | null = null;
  private standing = false;
  private waves: { image: Phaser.GameObjects.Image; direction: number; hit: boolean }[] = [];
  private chairs: FallingChair[] = [];

  constructor(scene: Phaser.Scene, x: number, floor: number, roomWidth: number) {
    super(scene, x, floor, roomWidth, { texture: SENTADO, maxHealth: S.maxHealth, origin: { x: 112, y: 190 }, phaseTwoPace: S.phaseTwoPace, headroom: 78, dying: 'morteSentado' });
  }

  override update(player: Player, delta: number): void {
    super.update(player, delta);
    this.updateWaves(delta);
    this.updateChairs(delta);
  }

  tryHit(player: Player): boolean {
    for (const wave of this.waves) {
      const { x } = wave.image;
      if (wave.hit || !this.touches(player, new Phaser.Geom.Rectangle(x - S.wave.width / 2, this.floor - S.wave.height, S.wave.width, S.wave.height))) continue;
      wave.hit = player.takeHit(S.wave.damage, x);
      if (wave.hit) return true;
    }
    for (const { image, time } of this.chairs) {
      if (time < S.chairs.warn + S.chairs.fall * 0.5) continue;
      if (this.touches(player, new Phaser.Geom.Rectangle(image.x - 13, image.y - 36, 26, 36)) && player.takeHit(S.chairs.damage, image.x)) return true;
    }
    if (this.landedHit || (this.state !== 'hand' && this.state !== 'thrust')) return false;
    const { reach, height, damage } = S[this.state];
    if (!this.touches(player, this.ahead(reach, height, 4))) return false;
    this.landedHit = player.takeHit(damage, this.sprite.x, () => this.stun());
    return this.landedHit;
  }

  protected think(player: Player, delta: number): void {
    const dx = player.sprite.x - this.sprite.x;
    switch (this.state) {
      case 'intro':
        if (this.stateTime >= S.introTime) this.setState('idle');
        break;
      case 'idle':
        if (this.phaseTwo && !this.standing) {
          this.standing = true;
          this.setState('rise');
          audio.play('risoSentado', { x: this.sprite.x, rate: 0.8 });
          this.scene.cameras.main.shake(700, 0.003);
          break;
        }
        this.faceTo(player.sprite.x);
        if (this.standing && Math.abs(dx) > 52) {
          const x = this.sprite.x + (this.facing * S.walkSpeed * delta) / 1000;
          this.sprite.x = Phaser.Math.Clamp(x, 30, this.roomWidth - 30);
        }
        if (this.stateTime >= S.idleTime * this.pace && player.isThere) this.choose(Math.abs(dx));
        break;
      case 'rise':
        if (this.stateTime >= S.rise) this.setState('idle');
        break;
      case 'windup':
        if (this.stateTime >= this.windup) this.strike(player);
        break;
      case 'hand':
        if (this.stateTime >= S.hand.active) this.recover(S.hand.recovery);
        break;
      case 'thrust':
        if (this.stateTime >= S.thrust.active) this.recover(S.thrust.recovery);
        break;
      case 'raise':
        if (this.stateTime >= 450) this.recover(S[this.attack].recovery);
        break;
    }
  }

  protected rest(): void {
    this.setState('idle');
  }

  protected get hurtArea(): Phaser.Geom.Rectangle {
    const height = this.standing && this.state !== 'stun' ? 64 : 50;
    return new Phaser.Geom.Rectangle(this.sprite.x - 12, this.floor - height, 28, height);
  }

  protected get frame(): number {
    const beat = Math.floor(this.stateTime / 480) % 2;
    const calm = this.standing ? F.stand[Math.floor(this.stateTime / 190) % F.stand.length] : F.sit[beat];
    switch (this.state) {
      case 'windup':
        if (this.attack === 'thrust') return F.thrustUp;
        return this.attack === 'hand' ? F.handBack : this.standing ? F.thrustUp : F.raise;
      case 'raise':
        return this.standing ? F.thrustUp : F.raise;
      case 'hand':
        return F.hand;
      case 'thrust':
        return F.thrust;
      case 'recovery':
        // O braço demora a voltar: é a hora de bater.
        if (this.stateTime < 420 && this.attack === 'hand') return F.hand;
        if (this.stateTime < 420 && this.attack === 'thrust') return F.thrust;
        return this.standing ? F.stand[0] : F.sit[beat];
      case 'rise':
        return this.stateTime < S.rise * 0.6 ? F.kneel : F.stand[0];
      case 'stun':
      case 'dead':
        return F.kneel;
      default:
        return calm;
    }
  }

  protected get strikeIn(): number | null {
    if (this.state !== 'windup') return null;
    return this.attack === 'hand' || this.attack === 'thrust' ? this.windup - this.stateTime : Infinity;
  }

  protected clear(): void {
    this.waves.splice(0).forEach(({ image }) => image.destroy());
    for (const { image, mark } of this.chairs.splice(0)) {
      this.scene.tweens.killTweensOf(image);
      image.destroy();
      mark.destroy();
    }
  }

  private get windup(): number {
    return S[this.attack].windup * this.pace;
  }

  private choose(distance: number): void {
    const near: Attack = this.standing ? 'thrust' : 'hand';
    const options: Attack[] = distance < S[near].reach ? [near, near, 'wave', 'chairs'] : ['wave', 'chairs'];
    this.attack = this.lastAttack = Phaser.Utils.Array.GetRandom(options.filter((a) => a !== this.lastAttack));
    this.landedHit = false;
    this.setState('windup');
    audio.play(this.attack === 'wave' ? 'ondas' : 'risoSentado', { x: this.sprite.x, vary: 0.1 });
  }

  private strike(player: Player): void {
    const { x } = this.sprite;
    if (this.attack === 'hand' || this.attack === 'thrust') {
      this.setState(this.attack);
      audio.play('garra', { x, rate: 0.75 });
      return;
    }
    this.setState('raise');
    if (this.attack === 'chairs') this.dropChairs(player.sprite.x);
    else {
      this.sendWave(x, this.facing);
      // De pé, ele chama o mar pelos dois lados.
      if (this.standing) this.sendWave(this.facing > 0 ? this.roomWidth - 14 : 14, -this.facing);
    }
  }

  private sendWave(x: number, direction: number): void {
    const image = addImage(this.scene, x + direction * 16, this.floor + 1, WAVE).setOrigin(0.5, 1).setDepth(12).setFlipX(direction < 0);
    this.waves.push({ image, direction, hit: false });
    audio.play('cheia', { x, volume: 0.6, rate: 1.3 });
  }

  private updateWaves(delta: number): void {
    for (const wave of [...this.waves]) {
      const { image, direction } = wave;
      image.x += (direction * S.wave.speed * delta) / 1000;
      image.setFrame(Math.floor(this.scene.time.now / 110) % 3);
      const speck = this.scene.add.circle(image.x + Phaser.Math.Between(-12, 12), image.y - 24, 1, 0xd4fff4, 0.8).setDepth(12);
      this.scene.tweens.add({ targets: speck, y: speck.y - 9, alpha: 0, duration: 260, onComplete: () => speck.destroy() });
      if (image.x > 24 && image.x < this.roomWidth - 24) continue;
      image.destroy();
      this.waves.splice(this.waves.indexOf(wave), 1);
    }
  }

  private dropChairs(target: number): void {
    const { count, spread } = S.chairs;
    const total = count + (this.standing ? 2 : 0);
    for (let i = 0; i < total; i++) {
      // A do meio cai onde o jogador está.
      const x = Phaser.Math.Clamp(target + (i - (total - 1) / 2) * spread, 28, this.roomWidth - 28);
      const mark = this.scene.add.ellipse(x, this.floor - 1, 30, 5, 0x000000, 0.65).setStrokeStyle(1, 0xff6b5e, 0.8).setDepth(6);
      const image = addImage(this.scene, x, -60, MaceioProps.beachChair).setOrigin(0.5, 1).setDepth(9).setAngle((i - 1) * 14);
      this.chairs.push({ image, mark, time: -Math.abs(i - (total - 1) / 2) * 140, landed: false });
    }
  }

  private updateChairs(delta: number): void {
    const { warn, fall, settle } = S.chairs;
    for (const chair of [...this.chairs]) {
      const { image, mark } = chair;
      chair.time += delta;
      mark.setScale(Phaser.Math.Clamp(chair.time / warn, 0.3, 1), 1);
      const t = (chair.time - warn) / fall;
      if (t < 0) continue;
      image.y = -60 + (this.floor + 60) * Math.min(1, t * t);
      if (t < 1) continue;
      if (!chair.landed) {
        chair.landed = true;
        audio.play('guardaAberta', { x: image.x, volume: 0.6 });
        this.scene.cameras.main.shake(90, 0.002);
      }
      // Ainda machuca por um instante depois de bater no chão.
      if (chair.time < warn + fall + settle) continue;
      this.chairs.splice(this.chairs.indexOf(chair), 1);
      mark.destroy();
      this.scene.tweens.add({ targets: image, alpha: 0, angle: image.angle * 3, y: image.y + 6, delay: 180, duration: 320, onComplete: () => image.destroy() });
    }
  }
}
