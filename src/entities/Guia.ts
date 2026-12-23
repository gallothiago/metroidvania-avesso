import * as Phaser from 'phaser';
import { addImage, addStrip, artScale } from '../art/imagens';
import { WATER_ACROSS } from '../art/chicoArt';
import { GUIA, GuiaFrames as F, ONCA, OncaFrames, SECOND_SHADOW, SPEAR } from '../art/pantanalArt';
import { audio } from '../audio/engine';
import { BossBase } from './BossBase';
import type { Player } from './Player';

/** Todos os números da Guia de Duas Sombras. Tempos em milissegundos, alturas em unidades acima do chão. */
export const GUIA_STATS = {
  maxHealth: 560,
  introTime: 1800,
  idleTime: 720,
  phaseTwoPace: 0.86,
  walkSpeed: 52,
  /** Distância que ela tenta manter. */
  keeps: 74,
  /** Estocada com a zagaia. Dá para aparar. */
  thrust: { damage: 28, windup: 640, active: 180, recovery: 850, reach: 66, height: 26, lunge: 210 },
  /** Zagaia atirada: pule, atravesse ou apare para devolver. */
  throw: { damage: 24, windup: 780, recovery: 950, speed: 265, height: 24, returned: 45 },
  /** O apito que solta a segunda sombra. */
  whistle: { windup: 520, recovery: 700 },
};

/** A segunda sombra dela, em forma de onça. */
export const ONCA_STATS = {
  /** Bote: um arco até onde o jogador está. Aparar tonteia a Guia também. */
  leap: { damage: 28, windup: 620, time: 520, height: 62, recovery: 520 },
  /** Rastro: corre estendida no chão e sobe embaixo do jogador. */
  trail: { damage: 26, speed: 165, patience: 1700, warn: 460, active: 200, reach: 22, height: 58 },
  /** Na segunda fase, ela vem logo depois de cada golpe da Guia. */
  follows: 480,
  /** Depois de tanto tempo com alguém dentro, a água da poça escurece e não protege mais. */
  pool: { patience: 4200, dark: 8000, width: 58 },
};
const S = GUIA_STATS;
const O = ONCA_STATS;

type Attack = 'thrust' | 'throw' | 'whistle';
type State = 'idle' | Attack;
type JaguarState = 'ronda' | 'crouch' | 'leap' | 'land' | 'trail' | 'warn' | 'bite';

interface Pool {
  left: number;
  right: number;
  water: Phaser.GameObjects.TileSprite;
  shine: Phaser.GameObjects.Rectangle;
  /** Há quanto tempo alguém se esconde nela. */
  used: number;
  /** Quanto falta para ela clarear. */
  dark: number;
}

/**
 * A Guia: protegia onças, e o Hóspede dela tomou a forma da que ela mais amava. São dois corpos: ela, com a zagaia,
 * e a sombra. A sombra tem medo de água limpa.
 */
export class Guia extends BossBase<State> {
  readonly id = 'guia';
  attack: Attack = 'thrust';
  private lastAttack: Attack | null = null;
  private spear: { image: Phaser.GameObjects.Image; direction: number; returned: boolean } | null = null;
  /** Tempo até a onça atacar por conta própria, ou null. */
  private follow: number | null = null;
  private readonly jaguar: Phaser.GameObjects.Sprite;
  private readonly trail: Phaser.GameObjects.Sprite;
  private readonly jaguarWarning: Phaser.GameObjects.Text;
  private jaguarState: JaguarState = 'ronda';
  private jaguarTime = 0;
  private jaguarFacing = -1;
  private jaguarHit = false;
  private lastJaguar: 'leap' | 'trail' = 'trail';
  private from = 0;
  private to = 0;
  private readonly pools: Pool[];

  constructor(scene: Phaser.Scene, x: number, floor: number, roomWidth: number) {
    super(scene, x, floor, roomWidth, { texture: GUIA, maxHealth: S.maxHealth, origin: { x: 124, y: 174 }, phaseTwoPace: S.phaseTwoPace, headroom: 70, dying: 'morteGuia' });
    const scale = artScale(ONCA);
    this.jaguar = scene.add.sprite(x + 34, floor, ONCA, 0).setScale(scale).setDepth(6);
    this.trail = scene.add.sprite(x, floor + 1, SECOND_SHADOW, 0).setOrigin(0.5, 1).setScale(scale * 1.25, scale * 2).setDepth(8).setVisible(false);
    this.jaguarWarning = scene.add.text(x, floor, '!', { fontFamily: 'sans-serif', fontSize: '16px', color: '#ffd24a', fontStyle: 'bold', resolution: 2 }).setOrigin(0.5).setDepth(83).setVisible(false);
    this.pools = [0.27, 0.73].map((at) => {
      const left = roomWidth * at - O.pool.width / 2;
      const water = addStrip(scene, left, floor - 5, O.pool.width, 9, WATER_ACROSS).setAlpha(0.8).setDepth(11);
      const shine = scene.add.rectangle(left, floor - 5, O.pool.width, 1, 0xfff4d0).setOrigin(0).setDepth(11);
      return { left, right: left + O.pool.width, water, shine, used: 0, dark: 0 };
    });
  }

  override update(player: Player, delta: number): void {
    super.update(player, delta);
    this.updatePools(player, delta);
    this.updateSpear(delta);
    if (this.state === 'dead') {
      this.jaguar.setAlpha(Math.max(0, 1 - this.stateTime / 1200));
      this.trail.setVisible(false);
      this.jaguarWarning.setVisible(false);
      return;
    }
    if (this.follow !== null && (this.follow -= delta) <= 0) {
      this.follow = null;
      this.unleash(player);
    }
    this.updateJaguar(player, delta);
    this.drawJaguar();
  }

  tryHit(player: Player): boolean {
    if (this.state === 'dead') return false;
    const { spear } = this;
    if (spear && !spear.returned && this.touches(player, new Phaser.Geom.Rectangle(spear.image.x - 20, spear.image.y - 4, 40, 8))) {
      const hit = player.takeHit(S.throw.damage, spear.image.x - spear.direction * 20, () => {
        spear.returned = true;
        spear.direction = -spear.direction;
        spear.image.setFlipX(spear.direction < 0);
      });
      if (hit) {
        this.dropSpear();
        return true;
      }
    }
    if (this.tryJaguar(player)) return true;
    if (this.landedHit || this.state !== 'thrust') return false;
    if (!this.touches(player, this.ahead(S.thrust.reach, S.thrust.height, 6))) return false;
    this.landedHit = player.takeHit(S.thrust.damage, this.sprite.x, () => this.stun());
    return this.landedHit;
  }

  override destroy(): void {
    super.destroy();
    this.jaguar.destroy();
    this.trail.destroy();
    this.jaguarWarning.destroy();
    this.pools.forEach(({ water, shine }) => {
      water.destroy();
      shine.destroy();
    });
  }

  protected think(player: Player, delta: number): void {
    const dx = player.sprite.x - this.sprite.x;
    switch (this.state) {
      case 'intro':
        if (this.stateTime >= S.introTime) this.setState('idle');
        break;
      case 'idle': {
        this.faceTo(player.sprite.x);
        const gap = Math.abs(dx) - S.keeps;
        if (Math.abs(gap) > 12) this.walk(this.facing * Math.sign(gap) * S.walkSpeed * (gap < 0 ? 0.7 : 1), delta);
        if (this.stateTime >= S.idleTime * this.pace && player.isThere) this.choose(Math.abs(dx));
        break;
      }
      case 'windup':
        if (this.stateTime < this.windup * 0.6) this.faceTo(player.sprite.x);
        if (this.stateTime >= this.windup) this.strike(player);
        break;
      case 'thrust':
        this.walk(this.facing * S.thrust.lunge, delta);
        if (this.stateTime >= S.thrust.active) this.recover(S.thrust.recovery);
        break;
      default:
        this.recover(S[this.attack].recovery);
    }
  }

  protected rest(): void {
    this.setState('idle');
  }

  protected get hurtArea(): Phaser.Geom.Rectangle {
    const height = this.state === 'stun' ? 36 : 54;
    return new Phaser.Geom.Rectangle(this.sprite.x - 11, this.floor - height, 22, height);
  }

  protected get frame(): number {
    switch (this.state) {
      case 'windup':
        return { thrust: F.thrustUp, throw: F.aim, whistle: F.whistle }[this.attack];
      case 'thrust':
        return F.thrust;
      case 'recovery':
        // O braço demora a voltar: é a hora de bater.
        if (this.attack === 'thrust' && this.stateTime < 420) return F.thrust;
        if (this.attack === 'throw' && this.stateTime < 700) return F.thrown;
        return F.walk[0];
      case 'stun':
      case 'dead':
        return F.stunned;
      default:
        return F.walk[Math.floor(this.stateTime / 170) % F.walk.length];
    }
  }

  protected get strikeIn(): number | null {
    if (this.state !== 'windup') return null;
    return this.attack === 'whistle' ? Infinity : this.windup - this.stateTime;
  }

  protected clear(): void {
    this.dropSpear();
    this.follow = null;
    this.setJaguar('ronda');
  }

  protected override stun(): void {
    super.stun();
    // Tonta, ela não segura a outra.
    this.follow = null;
    if (this.jaguarState !== 'ronda') this.setJaguar('land');
  }

  private get windup(): number {
    return S[this.attack].windup * this.pace;
  }

  private walk(speed: number, delta: number): void {
    this.sprite.x = Phaser.Math.Clamp(this.sprite.x + (speed * delta) / 1000, 34, this.roomWidth - 34);
  }

  private choose(distance: number): void {
    const near = distance < S.thrust.reach + 34;
    const options: Attack[] = near ? ['thrust', 'thrust', 'whistle', 'throw'] : ['throw', 'whistle'];
    // Só apita quando a onça está livre.
    const free = options.filter((a) => a !== this.lastAttack && (a !== 'whistle' || this.jaguarState === 'ronda'));
    this.attack = this.lastAttack = Phaser.Utils.Array.GetRandom(free.length > 0 ? free : options);
    this.landedHit = false;
    this.setState('windup');
    audio.play(this.attack === 'whistle' ? 'apito' : 'avisoGuia', { x: this.sprite.x, vary: 0.08 });
  }

  private strike(player: Player): void {
    const { x } = this.sprite;
    this.setState(this.attack);
    if (this.attack === 'whistle') {
      this.unleash(player);
      return;
    }
    audio.play('garra', { x, rate: this.attack === 'throw' ? 1.3 : 0.9 });
    if (this.attack === 'throw') {
      this.dropSpear();
      const image = addImage(this.scene, x + this.facing * 26, this.floor - S.throw.height, SPEAR).setDepth(12).setFlipX(this.facing < 0);
      this.spear = { image, direction: this.facing, returned: false };
    }
    if (this.phaseTwo) this.follow = O.follows;
  }

  private updateSpear(delta: number): void {
    const { spear } = this;
    if (!spear) return;
    spear.image.x += (spear.direction * S.throw.speed * (spear.returned ? 1.3 : 1) * delta) / 1000;
    const { x } = spear.image;
    if (spear.returned && this.state !== 'dead' && Math.abs(x - this.sprite.x) < 16) {
      this.dropSpear();
      this.loseHealth(S.throw.returned);
      audio.play('acertoPesado', { x });
      return;
    }
    if (x < 20 || x > this.roomWidth - 20) this.dropSpear();
  }

  private dropSpear(): void {
    this.spear?.image.destroy();
    this.spear = null;
  }

  // ---------------------------------------------------------------- A onça

  private setJaguar(state: JaguarState): void {
    this.jaguarState = state;
    this.jaguarTime = 0;
    this.jaguarHit = false;
  }

  private unleash(player: Player): void {
    if (this.jaguarState !== 'ronda' || !player.isThere) return;
    this.lastJaguar = this.lastJaguar === 'leap' ? 'trail' : 'leap';
    this.jaguarFacing = Math.sign(player.sprite.x - this.jaguar.x) || 1;
    this.setJaguar(this.lastJaguar === 'leap' ? 'crouch' : 'trail');
    this.trail.x = this.jaguar.x;
    audio.play('rosnado', { x: this.jaguar.x, vary: 0.08 });
  }

  /** O lugar mais perto do alvo em que a sombra aceita pisar: ela não entra em água limpa. */
  private shoreFor(target: number, from: number): number {
    const pool = this.pools.find((p) => p.dark <= 0 && target > p.left && target < p.right);
    if (!pool) return target;
    return from < (pool.left + pool.right) / 2 ? pool.left - 16 : pool.right + 16;
  }

  private updateJaguar(player: Player, delta: number): void {
    const { jaguar, trail } = this;
    const target = player.sprite.x;
    this.jaguarTime += delta;
    switch (this.jaguarState) {
      case 'ronda': {
        // Anda atrás da Guia, colada nela como sombra que é.
        const goal = Phaser.Math.Clamp(this.sprite.x - this.facing * 34, 40, this.roomWidth - 40);
        const gap = goal - jaguar.x;
        const step = (110 * delta) / 1000;
        jaguar.x += Math.abs(gap) < step ? gap : Math.sign(gap) * step;
        this.jaguarFacing = Math.abs(gap) > 6 ? Math.sign(gap) : this.facing;
        break;
      }
      case 'crouch':
        this.jaguarFacing = Math.sign(target - jaguar.x) || this.jaguarFacing;
        if (this.jaguarTime >= O.leap.windup * this.pace) {
          this.from = jaguar.x;
          this.to = Phaser.Math.Clamp(this.shoreFor(target, jaguar.x), 34, this.roomWidth - 34);
          this.setJaguar('leap');
          audio.play('garra', { x: jaguar.x, rate: 0.7 });
        }
        break;
      case 'leap':
        jaguar.x = Phaser.Math.Linear(this.from, this.to, Math.min(1, this.jaguarTime / O.leap.time));
        if (this.jaguarTime >= O.leap.time) {
          this.setJaguar('land');
          audio.play('pisada', { x: jaguar.x, volume: 0.5 });
        }
        break;
      case 'land':
        if (this.jaguarTime >= O.leap.recovery) this.setJaguar('ronda');
        break;
      case 'trail': {
        const goal = this.shoreFor(target, trail.x);
        const gap = goal - trail.x;
        this.jaguarFacing = Math.sign(gap) || this.jaguarFacing;
        const x = trail.x + (this.jaguarFacing * O.trail.speed * delta) / 1000;
        const blocked = this.pools.some((p) => p.dark <= 0 && x > p.left - 8 && x < p.right + 8 && Math.abs(x - (p.left + p.right) / 2) < Math.abs(trail.x - (p.left + p.right) / 2));
        if (!blocked) trail.x = x;
        if (Math.abs(gap) < 9 || this.jaguarTime > O.trail.patience) this.setJaguar('warn');
        break;
      }
      case 'warn':
        if (this.jaguarTime >= O.trail.warn) {
          this.setJaguar('bite');
          audio.play('mordida', { x: trail.x, rate: 0.8 });
        }
        break;
      case 'bite':
        jaguar.x = trail.x;
        if (this.jaguarTime >= O.trail.active) this.setJaguar('land');
        break;
    }
  }

  private tryJaguar(player: Player): boolean {
    if (this.jaguarHit || (this.jaguarState !== 'leap' && this.jaguarState !== 'bite')) return false;
    const leaping = this.jaguarState === 'leap';
    const { x } = leaping ? this.jaguar : this.trail;
    const area = leaping ? new Phaser.Geom.Rectangle(x - 26, this.jaguar.y - 34, 52, 28) : new Phaser.Geom.Rectangle(x - O.trail.reach, this.floor - O.trail.height, O.trail.reach * 2, O.trail.height);
    if (!this.touches(player, area)) return false;
    const hit = player.takeHit(leaping ? O.leap.damage : O.trail.damage, x, () => {
      // As duas são uma só: ferir uma derruba a outra.
      this.setJaguar('land');
      this.stun();
    });
    // Se o golpe foi aparado, o estado já mudou.
    if (hit) this.jaguarHit = true;
    return hit;
  }

  private drawJaguar(): void {
    const { jaguar, trail, jaguarFacing: side, jaguarState: state, jaguarTime: time } = this;
    const flat = state === 'trail' || state === 'warn';
    const rising = state === 'bite';
    trail.setVisible(flat || rising).setFrame(Math.floor(time / 90) % 2).setFlipX(side < 0);
    trail.setAlpha(state === 'warn' ? 0.6 + Math.sin(time / 25) * 0.4 : 1);
    let frame: number = OncaFrames.walk[Math.floor(this.scene.time.now / 150) % 4];
    let lift = 0;
    let turn = 0;
    if (state === 'crouch') frame = OncaFrames.crouch;
    else if (state === 'leap') {
      const t = Math.min(1, time / O.leap.time);
      lift = Math.sin(t * Math.PI) * O.leap.height;
      frame = OncaFrames.leap;
      turn = side * (t - 0.4) * 0.7;
    } else if (rising) {
      frame = OncaFrames.leap;
      turn = -side * 1.1;
      lift = 12 + Math.sin(Math.min(1, time / O.trail.active) * Math.PI) * 18;
    } else if (state === 'land') frame = this.state === 'stun' ? OncaFrames.hurt : OncaFrames.land;
    jaguar
      .setVisible(!flat)
      .setFrame(frame)
      .setFlipX(side < 0)
      .setDisplayOrigin(side < 0 ? 224 - 104 : 104, 122)
      .setRotation(turn)
      .setPosition(jaguar.x + (rising ? side * 25 : 0), this.floor - lift)
      .setDepth(state === 'ronda' ? 6 : 9)
      .setAlpha(state === 'ronda' ? 0.75 : 1);
    const warns = state === 'crouch' || state === 'warn';
    const left = state === 'crouch' ? O.leap.windup * this.pace - time : O.trail.warn - time;
    this.jaguarWarning.setVisible(warns).setPosition(state === 'warn' ? trail.x : jaguar.x, this.floor - 48).setColor(left < 320 ? '#ffd24a' : '#ff6b5e').setScale(left < 320 ? 1.5 : 1);
  }

  // ---------------------------------------------------------------- As poças

  private updatePools(player: Player, delta: number): void {
    const { x } = player.sprite;
    for (const pool of this.pools) {
      const inside = x > pool.left && x < pool.right && player.body.bottom > this.floor - 8;
      if (pool.dark > 0) pool.dark -= delta;
      else {
        pool.used = Math.max(0, pool.used + (inside ? delta : -delta * 0.5));
        if (pool.used >= O.pool.patience) {
          pool.used = 0;
          pool.dark = O.pool.dark;
          audio.play('sombraSolta', { x: (pool.left + pool.right) / 2 });
        }
      }
      const dirty = pool.dark > 0 ? 1 : pool.used / O.pool.patience;
      const shade = Phaser.Display.Color.Interpolate.ColorWithColor(new Phaser.Display.Color(255, 255, 255), new Phaser.Display.Color(24, 14, 34), 100, Math.round(dirty * 100));
      const tint = Phaser.Display.Color.GetColor(shade.r, shade.g, shade.b);
      pool.water.setTint(tint).tilePositionX += delta * 0.012;
      pool.shine.setFillStyle(pool.dark > 0 ? 0xff7a3c : 0xfff4d0, pool.dark > 0 ? 0.8 : 1 - dirty * 0.7);
    }
  }
}
