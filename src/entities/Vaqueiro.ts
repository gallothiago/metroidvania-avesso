import * as Phaser from 'phaser';
import { BODY } from '../ui/fonts';
import { VAQUEIRO, VaqueiroFrames as Frames } from '../art/sertaoArt';
import { audio } from '../audio/engine';
import type { Boss } from './Boss';
import { PARRY, showWarning, WARNING_COLOR } from './Enemy';
import { bodyArea } from './geometry';
import type { Player, Striker } from './Player';
import { pauseOf } from '../systems/Difficulty';
import { DETAIL } from '../ui/view';

/** Todos os números do chefe. Tempos em milissegundos. */
export const BOSS = {
  maxHealth: 340,
  introTime: 1100,
  walkSpeed: 38,
  walkTime: 800,
  /** Na segunda fase, avisos e pausas encolhem para esta fração. */
  phaseTwoPace: 0.75,
  charge: { damage: 34, windup: 750, speed: 230, stun: 1500, stunBetween: 450 },
  whip: { damage: 24, windup: 600, active: 170, recovery: 750, reach: 104, height: 10 },
  stomp: { damage: 26, windup: 600, recovery: 850, range: 46, waveSpeed: 125, waveWidth: 10, waveHeight: 14 },
};

type Attack = 'charge' | 'whip' | 'stomp';
type State = 'intro' | 'walk' | 'windup' | 'charge' | 'stun' | 'whip' | 'recovery' | 'dead';

interface Wave {
  shape: Phaser.GameObjects.Rectangle;
  direction: number;
}

/**
 * Vaqueiro de Couro Vivo. Três ataques, cada um com um aviso e uma saída:
 * investida (role através e puna quando ele bate na parede), laço (pule ou role)
 * e pisada (pule as ondas). Com meia vida ele acelera e investe duas vezes.
 */
export class Vaqueiro implements Boss {
  readonly id = 'vaqueiro';
  readonly maxHealth = BOSS.maxHealth;
  readonly sprite: Phaser.GameObjects.Sprite;
  health = BOSS.maxHealth;
  state: State = 'intro';

  private stateTime = 0;
  private facing = -1;
  private attack: Attack = 'charge';
  private lastAttack: Attack | null = null;
  private chargesLeft = 0;
  private stunTime = 0;
  private recoveryTime = 0;
  private flash = 0;
  private hoofTime = 0;
  private readonly lastSwings = new Map<Striker, number>();
  private landedHit = false;
  private exposed = false;
  private readonly waves: Wave[] = [];
  private readonly rope: Phaser.GameObjects.Rectangle;
  private readonly warning: Phaser.GameObjects.Text;

  constructor(
    private readonly scene: Phaser.Scene,
    x: number,
    private readonly floor: number,
  ) {
    this.sprite = scene.add.sprite(x, floor - 34, VAQUEIRO, Frames.walk[0]).setScale(1 / DETAIL).setDepth(8).setFlipX(true);
    scene.physics.add.existing(this.sprite);
    this.body.setSize(44 * DETAIL, 34 * DETAIL, false).setOffset(14 * DETAIL, 33 * DETAIL);
    this.rope = scene.add.rectangle(x, floor - 10, 1, 2, 0xc9ab70).setDepth(9).setVisible(false);
    this.warning = scene.add
      .text(x, floor, '!', { resolution: DETAIL, fontFamily: BODY, fontSize: '16px', color: WARNING_COLOR, fontStyle: 'bold' })
      .setOrigin(0.5)
      .setDepth(83)
      .setVisible(false);
  }

  get body(): Phaser.Physics.Arcade.Body {
    return this.sprite.body as Phaser.Physics.Arcade.Body;
  }

  get phaseTwo(): boolean {
    return this.health <= BOSS.maxHealth / 2;
  }

  private get pace(): number {
    return this.phaseTwo ? BOSS.phaseTwoPace : 1;
  }

  update(player: Player, delta: number): void {
    this.stateTime += delta;
    this.flash = Math.max(0, this.flash - delta);
    const dx = player.sprite.x - this.sprite.x;

    switch (this.state) {
      case 'intro':
        if (this.stateTime >= BOSS.introTime) this.setState('walk');
        break;
      case 'walk':
        this.facing = Math.sign(dx) || this.facing;
        this.body.setVelocityX(Math.abs(dx) > 34 ? this.facing * BOSS.walkSpeed : 0);
        if (this.stateTime >= BOSS.walkTime * this.pace && player.state !== 'dead') this.startAttack(Math.abs(dx));
        break;
      case 'windup':
        this.body.setVelocityX(0);
        if (this.stateTime >= BOSS[this.attack].windup * this.pace) this.strike();
        break;
      case 'charge':
        this.body.setVelocityX(this.facing * BOSS.charge.speed);
        if (this.facing > 0 ? this.body.blocked.right : this.body.blocked.left) this.hitWall();
        break;
      case 'stun':
        this.body.setVelocityX(0);
        if (this.stateTime < this.stunTime) break;
        if (this.chargesLeft > 0) {
          this.facing = Math.sign(dx) || this.facing;
          this.landedHit = false;
          this.warn();
        } else this.setState('walk');
        break;
      case 'whip':
        if (this.stateTime >= BOSS.whip.active) this.recover(BOSS.whip.recovery);
        break;
      case 'recovery':
        if (this.stateTime >= pauseOf(this.recoveryTime) * this.pace) this.setState('walk');
        break;
      case 'dead':
        this.body.setVelocityX(0);
        break;
    }
    this.updateHooves(delta);
    this.updateWaves(delta);
    this.draw();
  }

  /** Devolve true se algum ataque tirou vida do jogador neste quadro. */
  tryHit(player: Player): boolean {
    const target = bodyArea(player.body);
    const touches = (area: Phaser.Geom.Rectangle) => Phaser.Geom.Intersects.RectangleToRectangle(area, target);

    for (const { shape } of this.waves) {
      if (touches(shape.getBounds()) && player.takeHit(BOSS.stomp.damage, shape.x)) return true;
    }
    if (this.landedHit) return false;
    if (this.state === 'charge' && touches(bodyArea(this.body))) {
      this.landedHit = player.takeHit(BOSS.charge.damage, this.sprite.x, () => this.parried());
    } else if (this.state === 'whip') {
      const { reach, height, damage } = BOSS.whip;
      const x = this.facing > 0 ? this.sprite.x : this.sprite.x - reach;
      if (touches(new Phaser.Geom.Rectangle(x, this.floor - 5 - height, reach, height))) {
        this.landedHit = player.takeHit(damage, this.sprite.x, () => this.parried());
      }
    }
    return this.landedHit;
  }

  /** Diz o que o golpe do jogador fez neste quadro. Só um aparo interrompe o chefe. */
  tryTakeHit(player: Striker, damage: number): 'hit' | 'critical' | null {
    const area = player.attackArea;
    if (!area || this.state === 'dead' || this.state === 'intro' || this.lastSwings.get(player) === player.swingId) return null;
    if (!Phaser.Geom.Intersects.RectangleToRectangle(area, bodyArea(this.body))) return null;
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

  private loseHealth(damage: number): void {
    this.health = Math.max(0, this.health - damage);
    this.flash = 90;
    if (this.health > 0) return;
    this.setState('dead');
    this.clearWaves();
    audio.play('morteVaqueiro', { vary: 0 });
    this.scene.tweens.add({ targets: this.sprite, alpha: 0, delay: 500, duration: 1400 });
  }

  destroy(): void {
    this.scene.tweens.killTweensOf(this.sprite);
    this.clearWaves();
    for (const part of [this.sprite, this.rope, this.warning]) part.destroy();
  }

  private startAttack(distance: number): void {
    const options: Attack[] =
      distance < BOSS.stomp.range ? ['stomp', 'stomp', 'whip'] : distance < BOSS.whip.reach ? ['whip', 'charge'] : ['charge'];
    const fresh = options.filter((a) => a !== this.lastAttack);
    this.attack = this.lastAttack = Phaser.Utils.Array.GetRandom(fresh.length > 0 ? fresh : options);
    this.chargesLeft = this.attack === 'charge' ? (this.phaseTwo ? 2 : 1) : 0;
    this.landedHit = false;
    this.warn();
  }

  private warn(): void {
    this.setState('windup');
    audio.play(this.attack === 'whip' ? 'laco' : 'bufada', { x: this.sprite.x });
  }

  private updateHooves(delta: number): void {
    const moving = this.body.velocity.x !== 0 && (this.state === 'walk' || this.state === 'charge');
    this.hoofTime += delta;
    if (!moving || this.hoofTime < (this.state === 'charge' ? 115 : 280)) return;
    this.hoofTime = 0;
    audio.play('casco', { x: this.sprite.x, volume: this.state === 'charge' ? 1 : 0.5, vary: 0.15 });
  }

  private strike(): void {
    if (this.attack === 'stomp') {
      this.stomp();
      this.recover(BOSS.stomp.recovery);
    } else {
      this.setState(this.attack);
      if (this.attack === 'whip') audio.play('estalo', { x: this.sprite.x });
    }
  }

  private stomp(): void {
    const { waveWidth, waveHeight } = BOSS.stomp;
    for (const direction of [-1, 1]) {
      const shape = this.scene.add
        .rectangle(this.sprite.x + direction * 24, this.floor - waveHeight / 2, waveWidth, waveHeight, 0x39435a)
        .setStrokeStyle(1, 0xa9c4d4)
        .setDepth(9);
      this.waves.push({ shape, direction });
    }
    this.scene.cameras.main.shake(160, 0.004);
    audio.play('pisada', { x: this.sprite.x });
  }

  /** Aparar o laço ou a investida derruba o ritmo dele. */
  private parried(): void {
    this.chargesLeft = 0;
    this.stunTime = PARRY.stun;
    this.exposed = true;
    this.body.setVelocityX(0);
    this.setState('stun');
  }

  private hitWall(): void {
    this.chargesLeft--;
    const { stun, stunBetween } = BOSS.charge;
    this.stunTime = this.chargesLeft > 0 ? stunBetween : stun;
    this.scene.cameras.main.shake(200, 0.006);
    audio.play('parede', { x: this.sprite.x });
    this.setState('stun');
  }

  private recover(time: number): void {
    this.recoveryTime = time;
    this.setState('recovery');
  }

  private updateWaves(delta: number): void {
    const { width } = this.scene.physics.world.bounds;
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const { shape, direction } = this.waves[i];
      shape.x += (direction * BOSS.stomp.waveSpeed * delta) / 1000;
      if (shape.x > 20 && shape.x < width - 20) continue;
      shape.destroy();
      this.waves.splice(i, 1);
    }
  }

  private clearWaves(): void {
    this.waves.splice(0).forEach(({ shape }) => shape.destroy());
  }

  private setState(state: State): void {
    this.state = state;
    this.stateTime = 0;
  }

  private frame(): number {
    const cycle = (frames: number[], time: number) => frames[Math.floor(this.stateTime / time) % frames.length];
    switch (this.state) {
      case 'walk':
        return this.body.velocity.x === 0 ? Frames.walk[0] : cycle(Frames.walk, 140);
      case 'windup':
        return this.attack === 'charge' ? cycle(Frames.scrape, 130) : this.attack === 'stomp' ? Frames.rear : Frames.whipUp;
      case 'charge':
        return cycle(Frames.gallop, 70);
      case 'whip':
        return Frames.whipOut;
      case 'stun':
      case 'dead':
        return Frames.stunned;
      default:
        return Frames.walk[0];
    }
  }

  private draw(): void {
    const { sprite } = this;
    const { x } = sprite;
    sprite.setFrame(this.frame()).setFlipX(this.facing < 0);
    // Na pisada, o boi empina antes de bater as patas no chão.
    const rearing = this.state === 'windup' && this.attack === 'stomp';
    sprite.setRotation(rearing ? -this.facing * 0.3 * Math.min(1, this.stateTime / 200) : 0);
    if (this.flash > 0) sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else if (this.phaseTwo && this.state !== 'dead') sprite.setTint(0xff9a88).setTintMode(Phaser.TintModes.MULTIPLY);
    else sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);

    // Só o laço acerta na hora: a investida ainda precisa chegar, e a pisada não dá para aparar.
    const strikeIn = this.attack === 'whip' ? BOSS.whip.windup * this.pace - this.stateTime : Infinity;
    showWarning(this.warning, this.state === 'windup' ? strikeIn : null, x, this.floor - 74);
    const reach = BOSS.whip.reach - 14;
    this.rope
      .setVisible(this.state === 'whip')
      .setPosition(x + this.facing * (14 + reach / 2), this.floor - 10)
      .setScale(reach, 1);
  }
}
