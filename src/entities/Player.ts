import * as Phaser from 'phaser';
import type { CombatAction, Controls } from '../input/Controls';
import type { Progress } from '../systems/Progress';

/** Números do combate do jogador. Vida, fôlego e dano vêm de Progress. Tempos em milissegundos. */
export const PLAYER = {
  speed: 110,
  jumpSpeed: 290,
  staminaRegenPerSecond: 45,
  staminaRegenDelay: 500,
  /** Um botão apertado um pouco antes da hora ainda vale por este tempo. */
  inputBuffer: 150,
  attack: { stamina: 22, windup: 90, active: 100, recovery: 150, reach: 26, height: 18 },
  dodge: { stamina: 25, duration: 340, speed: 190, invulnerable: 260 },
  hurt: { duration: 260, invulnerable: 600, knockback: 130 },
};

const COLOR = 0xe0c38a;

type State = 'free' | 'attack' | 'dodge' | 'hurt' | 'dead';

export class Player {
  readonly sprite: Phaser.GameObjects.Rectangle;
  health: number;
  stamina: number;
  state: State = 'free';
  facing = 1;
  /** Muda a cada golpe, para cada golpe acertar o mesmo inimigo só uma vez. */
  swingId = 0;

  private stateTime = 0;
  private invulnerable = 0;
  private regenDelay = 0;
  private buffered: { action: CombatAction; left: number } | null = null;
  private readonly blade: Phaser.GameObjects.Rectangle;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private readonly progress: Progress,
  ) {
    this.health = progress.maxHealth;
    this.stamina = progress.maxStamina;
    this.sprite = scene.add.rectangle(x, y, 12, 20, COLOR).setDepth(10);
    scene.physics.add.existing(this.sprite);
    this.body.setCollideWorldBounds(true);
    this.blade = scene.add.rectangle(x, y, PLAYER.attack.reach, 3, 0xf4f0ff).setDepth(11).setVisible(false);
  }

  get body(): Phaser.Physics.Arcade.Body {
    return this.sprite.body as Phaser.Physics.Arcade.Body;
  }

  /** Área atingida pela arma neste quadro, ou null se o golpe não está ativo. */
  get attackArea(): Phaser.Geom.Rectangle | null {
    const { windup, active, reach, height } = PLAYER.attack;
    if (this.state !== 'attack' || this.stateTime < windup || this.stateTime >= windup + active) return null;
    const x = this.facing > 0 ? this.sprite.x : this.sprite.x - reach;
    return new Phaser.Geom.Rectangle(x, this.sprite.y - height / 2, reach, height);
  }

  update(controls: Controls, delta: number): void {
    this.stateTime += delta;
    this.invulnerable = Math.max(0, this.invulnerable - delta);
    this.updateBuffer(controls, delta);
    this.updateStamina(delta);

    switch (this.state) {
      case 'free':
        this.updateFree(controls);
        break;
      case 'attack': {
        const { windup, active, recovery } = PLAYER.attack;
        if (this.body.blocked.down) this.body.setVelocityX(0);
        if (this.stateTime >= windup + active + recovery) this.setState('free');
        break;
      }
      case 'dodge':
        this.body.setVelocityX(this.facing * PLAYER.dodge.speed);
        if (this.stateTime >= PLAYER.dodge.duration) this.setState('free');
        break;
      case 'hurt':
        if (this.stateTime >= PLAYER.hurt.duration) this.setState('free');
        break;
      case 'dead':
        if (this.body.blocked.down) this.body.setVelocityX(0);
        break;
    }
    this.draw();
  }

  /** Devolve true se o golpe acertou, e false se a esquiva ou a proteção evitou o dano. */
  takeHit(damage: number, fromX: number): boolean {
    if (this.invulnerable > 0 || this.state === 'dead') return false;
    this.health = Math.max(0, this.health - damage);
    this.buffered = null;
    const away = this.sprite.x < fromX ? -1 : 1;
    this.body.setVelocity(away * PLAYER.hurt.knockback, -90);
    this.invulnerable = PLAYER.hurt.invulnerable;
    this.setState(this.health === 0 ? 'dead' : 'hurt');
    return true;
  }

  rest(): void {
    this.health = this.progress.maxHealth;
    this.stamina = this.progress.maxStamina;
  }

  respawn(x: number, y: number): void {
    this.rest();
    this.body.reset(x, y);
    this.buffered = null;
    this.invulnerable = 0;
    this.facing = 1;
    this.setState('free');
    this.draw();
  }

  private updateFree(controls: Controls): void {
    if (controls.moveX !== 0) this.facing = controls.moveX;
    this.body.setVelocityX(controls.moveX * PLAYER.speed);

    const onGround = this.body.blocked.down;
    const action = this.buffered?.action;
    if (action === 'jump' && onGround) {
      this.buffered = null;
      this.body.setVelocityY(-PLAYER.jumpSpeed);
    } else if (action === 'attack' && this.stamina > 0) {
      this.spend(PLAYER.attack.stamina);
      this.swingId++;
      this.setState('attack');
    } else if (action === 'dodge' && onGround && this.stamina > 0) {
      this.spend(PLAYER.dodge.stamina);
      this.invulnerable = Math.max(this.invulnerable, PLAYER.dodge.invulnerable);
      this.setState('dodge');
    }
  }

  private updateBuffer(controls: Controls, delta: number): void {
    if (this.buffered && (this.buffered.left -= delta) <= 0) this.buffered = null;
    for (const action of ['jump', 'attack', 'dodge'] as const) {
      if (controls.pressed.has(action)) this.buffered = { action, left: PLAYER.inputBuffer };
    }
  }

  private updateStamina(delta: number): void {
    this.regenDelay -= delta;
    if (this.regenDelay > 0 || this.state === 'attack' || this.state === 'dodge') return;
    this.stamina = Math.min(this.progress.maxStamina, this.stamina + (PLAYER.staminaRegenPerSecond * delta) / 1000);
  }

  /** Como em Dark Souls: basta ter um resto de fôlego para agir, mas ele pode zerar. */
  private spend(cost: number): void {
    this.buffered = null;
    this.stamina = Math.max(0, this.stamina - cost);
    this.regenDelay = PLAYER.staminaRegenDelay;
  }

  private setState(state: State): void {
    this.state = state;
    this.stateTime = 0;
  }

  private draw(): void {
    const { sprite, blade } = this;
    const rolling = this.state === 'dodge';
    sprite.setRotation(
      rolling ? this.facing * (this.stateTime / PLAYER.dodge.duration) * Math.PI * 2 : this.state === 'dead' ? Math.PI / 2 : 0,
    );
    sprite.setFillStyle(this.state === 'hurt' || this.state === 'dead' ? 0xd9534f : COLOR);
    sprite.setAlpha(this.invulnerable > 0 && this.state !== 'dead' ? 0.55 : 1);

    // A lâmina recua na preparação, avança no golpe e some na recuperação.
    const { windup, active, reach } = PLAYER.attack;
    blade.setVisible(this.state === 'attack' && this.stateTime < windup + active);
    if (blade.visible) {
      const striking = this.stateTime >= windup;
      blade.setPosition(sprite.x + this.facing * (striking ? reach / 2 : -4), sprite.y - (striking ? 0 : 9));
      blade.setRotation(striking ? 0 : this.facing * 0.7);
    }
  }
}
