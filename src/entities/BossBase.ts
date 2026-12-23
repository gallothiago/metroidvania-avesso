import * as Phaser from 'phaser';
import { audio } from '../audio/engine';
import type { EffectName } from '../audio/effects';
import { pauseOf } from '../systems/Difficulty';
import { BODY } from '../ui/fonts';
import { DETAIL } from '../ui/view';
import type { Boss, BossId } from './Boss';
import { PARRY, showWarning, WARNING_COLOR } from './Enemy';
import { bodyArea } from './geometry';
import type { Player, Striker } from './Player';

interface BossLook {
  texture: string;
  maxHealth: number;
  /** Ponto do desenho que fica no chão, embaixo do corpo, em pontos da imagem. */
  origin: { x: number; y: number };
  /** Na segunda fase, avisos e pausas encolhem para esta fração. */
  phaseTwoPace: number;
  /** Altura do aviso de ataque, acima do chão. */
  headroom: number;
  dying: EffectName;
}

/** Estados que todo chefe tem. */
type Shared = 'intro' | 'windup' | 'recovery' | 'stun' | 'dead';

/** Vida, aviso, tontura e morte dos chefes que ficam sempre no chão da arena. */
export abstract class BossBase<State extends string> implements Boss {
  abstract readonly id: BossId;
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly maxHealth: number;
  health: number;
  state: State | Shared = 'intro';

  protected stateTime = 0;
  protected facing = -1;
  protected landedHit = false;
  private recoveryTime = 0;
  private exposed = false;
  private flash = 0;
  private readonly lastSwings = new Map<Striker, number>();
  private readonly warning: Phaser.GameObjects.Text;

  constructor(
    protected readonly scene: Phaser.Scene,
    x: number,
    protected readonly floor: number,
    protected readonly roomWidth: number,
    private readonly look: BossLook,
  ) {
    const { texture, maxHealth, origin } = look;
    this.maxHealth = this.health = maxHealth;
    this.sprite = scene.add.sprite(x, floor, texture, 0).setScale(1 / DETAIL).setDisplayOrigin(origin.x, origin.y).setDepth(7).setFlipX(true);
    this.warning = scene.add
      .text(x, floor, '!', { resolution: DETAIL, fontFamily: BODY, fontSize: '16px', color: WARNING_COLOR, fontStyle: 'bold' })
      .setOrigin(0.5)
      .setDepth(83)
      .setVisible(false);
  }

  get phaseTwo(): boolean {
    return this.health <= this.maxHealth / 2;
  }

  protected get pace(): number {
    return this.phaseTwo ? this.look.phaseTwoPace : 1;
  }

  get canBeVisited(): boolean {
    return this.exposed && this.state === 'stun';
  }

  update(player: Player, delta: number): void {
    this.stateTime += delta;
    this.flash = Math.max(0, this.flash - delta);
    if (this.state === 'stun') {
      if (this.stateTime >= PARRY.stun) this.rest();
    } else if (this.state === 'recovery') {
      if (this.stateTime >= pauseOf(this.recoveryTime) * this.pace) this.rest();
    } else if (this.state !== 'dead') this.think(player, delta);
    this.draw();
  }

  abstract tryHit(player: Player): boolean;

  tryTakeHit(player: Striker, damage: number): 'hit' | 'critical' | null {
    const area = player.attackArea;
    if (!area || this.state === 'intro' || this.state === 'dead' || this.lastSwings.get(player) === player.swingId) return null;
    if (!this.hurtArea || !Phaser.Geom.Intersects.RectangleToRectangle(area, this.hurtArea)) return null;
    this.lastSwings.set(player, player.swingId);
    const critical = this.exposed && this.state === 'stun';
    this.exposed = false;
    this.loseHealth(critical ? damage * PARRY.critical : damage);
    return critical ? 'critical' : 'hit';
  }

  suffer(damage: number): void {
    this.exposed = false;
    this.loseHealth(damage);
  }

  destroy(): void {
    this.scene.tweens.killTweensOf(this.sprite);
    this.clear();
    this.sprite.destroy();
    this.warning.destroy();
  }

  /** Decide o que fazer neste quadro. Não roda tonto, em pausa nem morto. */
  protected abstract think(player: Player, delta: number): void;
  /** Volta ao estado de quem escolhe o próximo ataque. */
  protected abstract rest(): void;
  /** Onde os golpes acertam, ou null quando ninguém o alcança. */
  protected abstract get hurtArea(): Phaser.Geom.Rectangle | null;
  protected abstract get frame(): number;
  /** Tempo que falta para um golpe que se apara, Infinity para outro aviso, ou null sem aviso. */
  protected abstract get strikeIn(): number | null;
  /** Some com projéteis e marcas. */
  protected abstract clear(): void;

  protected touches(player: Player, area: Phaser.Geom.Rectangle): boolean {
    return Phaser.Geom.Intersects.RectangleToRectangle(area, bodyArea(player.body));
  }

  /** Área que sai do corpo para a frente. */
  protected ahead(reach: number, height: number, above = 0): Phaser.Geom.Rectangle {
    const { x } = this.sprite;
    return new Phaser.Geom.Rectangle(this.facing > 0 ? x : x - reach, this.floor - above - height, reach, height);
  }

  protected faceTo(x: number): void {
    this.facing = Math.sign(x - this.sprite.x) || this.facing;
  }

  protected stun(): void {
    this.exposed = true;
    this.setState('stun');
  }

  protected recover(time: number): void {
    this.recoveryTime = time;
    this.setState('recovery');
  }

  protected setState(state: State | Shared): void {
    this.state = state;
    this.stateTime = 0;
  }

  protected loseHealth(damage: number): void {
    this.health = Math.max(0, this.health - damage);
    this.flash = 90;
    if (this.health > 0) return;
    this.setState('dead');
    this.clear();
    audio.play(this.look.dying, { vary: 0 });
    this.scene.tweens.add({ targets: this.sprite, alpha: 0, delay: 900, duration: 1800 });
  }

  private draw(): void {
    const { sprite } = this;
    sprite.setFrame(this.frame).setFlipX(this.facing < 0);
    if (this.flash > 0) sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else if (this.phaseTwo && this.state !== 'dead') sprite.setTint(0xffb0a0).setTintMode(Phaser.TintModes.MULTIPLY);
    else sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    showWarning(this.warning, this.state === 'dead' ? null : this.strikeIn, sprite.x, this.floor - this.look.headroom);
  }
}
