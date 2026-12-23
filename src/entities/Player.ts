import * as Phaser from 'phaser';
import { INTOCADO, PlayerFrames, SLASH } from '../art/characterArt';
import { addImage } from '../art/imagens';
import { audio } from '../audio/engine';
import type { CombatAction, Controls } from '../input/Controls';
import { difficulty } from '../systems/Difficulty';
import { ABSENCE } from '../systems/Powers';
import type { Progress } from '../systems/Progress';
import type { Shot, WeaponId } from '../systems/Weapons';
import { WeaponSprite } from './WeaponSprite';
import { DETAIL } from '../ui/view';

/** Números do combate do jogador. Vida e fôlego vêm de Progress, e os golpes, de Weapons. Tempos em milissegundos. */
export const PLAYER = {
  speed: 110,
  jumpSpeed: 290,
  airJumpSpeed: 270,
  staminaRegenPerSecond: 45,
  staminaRegenDelay: 500,
  /** Um botão apertado um pouco antes da hora ainda vale por este tempo. */
  inputBuffer: 150,
  dodge: { stamina: 25, duration: 340, speed: 190, invulnerable: 260 },
  /** A cura só vem no fim do gole: levar um golpe antes interrompe, mas não gasta o frasco. */
  flask: { duration: 900, healAt: 620, speed: 28 },
  /** Aparar só vale no começo do gesto. Errar a hora deixa o jogador exposto até o fim dele. */
  parry: { stamina: 18, window: 200, duration: 480, invulnerable: 450, refund: 30 },
  /** Por quanto tempo a plataforma de onde se desce deixa de segurar. */
  drop: { duration: 300, speed: 70 },
  /** Nado com o Mergulho. Sem ele, o corpo só boia. */
  swim: { speed: 88, up: 98, down: 105, sink: 16, float: 85 },
  /** Escalada: agarrado à parede, cada segundo gasta fôlego, e subir gasta mais. */
  climb: { speed: 62, slide: 80, drainUp: 20, drainHold: 5, letGo: 180, leap: 300, hop: 175, hopTime: 230, top: 14 },
  /** Passo Avesso: a esquiva fica longa, vale no ar e atravessa golpes e grades. */
  step: { speed: 320, extra: 260, ghost: 38 },
  hurt: { duration: 260, invulnerable: 600, knockback: 130 },
};

/** Distância do centro do corpo até os pés. */
export const PLAYER_FEET = 10;

/** Quem dá golpes: o jogador, ou a sombra dele que chega atrasada. */
export type Striker = Pick<Player, 'attackArea' | 'swingId' | 'facing'> & { readonly sprite: { x: number; y: number } };

type State = 'free' | 'attack' | 'dodge' | 'drink' | 'parry' | 'hurt' | 'visiting' | 'dead';

export class Player {
  readonly sprite: Phaser.GameObjects.Sprite;
  health: number;
  stamina: number;
  /** O que os poderes gastam. Vem de golpes acertados e aparados. */
  absence = ABSENCE.afterRest;
  state: State = 'free';
  facing = 1;
  flasks: number;
  /** Vida recuperada neste quadro por um frasco, para a cena mostrar. */
  healed = 0;
  /** Aparou um golpe neste quadro, para a cena mostrar. */
  parried = false;
  /** Está sobre uma plataforma fina, por onde dá para descer. A cena atualiza a cada quadro. */
  onThinPlatform = false;
  /** Onde fica a superfície da água funda em que ele está, ou null fora dela. A cena atualiza a cada quadro. */
  waterSurface: number | null = null;
  /** Está no meio de uma grade do Avesso. A sala atualiza a cada quadro. */
  inGrate = false;
  /** Há parede neste ponto da sala? A cena troca a cada sala. */
  isWall: (x: number, y: number) => boolean = () => false;
  /** Muda a cada golpe, para cada golpe acertar o mesmo inimigo só uma vez. */
  swingId = 0;

  private stateTime = 0;
  private invulnerable = 0;
  private regenDelay = 0;
  private airJumpUsed = false;
  private airStepUsed = false;
  private ghostTime = 0;
  /** Lado da parede em que está agarrado, ou 0. */
  private grip = 0;
  /** Há quanto tempo ele puxa para longe da parede. */
  private pulling = 0;
  /** Impulso para o lado depois de largar a parede. */
  private push = { direction: 0, left: 0 };
  private drank = false;
  private dropTime = 0;
  private dropY = 0;
  private wasOnGround = true;
  private stepTime = 0;
  private soundedSwing = 0;
  /** Quantos acertos este golpe já abriu, para armas que ferem duas vezes. */
  private strikes = 0;
  private shot: { image: Phaser.GameObjects.Image; data: Shot; vx: number; vy: number; left: number; returning: boolean } | null = null;
  /** Troca pedida no meio de um golpe, feita assim que ele termina. */
  private pendingWeapon: WeaponId | null = null;
  private buffered: { action: CombatAction; left: number } | null = null;
  private animTime = 0;
  private readonly weaponSprite: WeaponSprite;
  private readonly slash: Phaser.GameObjects.Image;

  constructor(
    private readonly scene: Phaser.Scene,
    x: number,
    y: number,
    private readonly progress: Progress,
  ) {
    this.health = progress.maxHealth;
    this.stamina = progress.maxStamina;
    this.flasks = progress.maxFlasks;
    // A origem fica no centro do corpo, não no centro do desenho.
    this.sprite = scene.add.sprite(x, y, INTOCADO, 0).setDepth(10).setScale(1 / DETAIL).setDisplayOrigin(52, 46);
    scene.physics.add.existing(this.sprite);
    this.body.setSize(12 * DETAIL, 20 * DETAIL, false).setOffset(52 - 6 * DETAIL, 46 - 10 * DETAIL);
    this.slash = scene.add.image(x, y, SLASH).setDepth(12).setTint(0xd6d9e0).setVisible(false);
    this.weaponSprite = new WeaponSprite(scene, progress.equipped);
  }

  get body(): Phaser.Physics.Arcade.Body {
    return this.sprite.body as Phaser.Physics.Arcade.Body;
  }

  /** Os inimigos podem vê-lo? Morto ou dentro de alguém, não. */
  get isThere(): boolean {
    return this.state !== 'dead' && this.state !== 'visiting';
  }

  /** Área atingida pela arma neste quadro, ou null se o golpe não está ativo. */
  get attackArea(): Phaser.Geom.Rectangle | null {
    if (this.shot) {
      const { x, y } = this.shot.image;
      return new Phaser.Geom.Rectangle(x - 7, y - 4, 14, 8);
    }
    const { windup, active, reach, height, shot, around } = this.progress.weapon;
    if (shot) return null;
    if (this.state !== 'attack' || this.stateTime < windup || this.stateTime >= windup + active) return null;
    if (around) return new Phaser.Geom.Rectangle(this.sprite.x - reach, this.sprite.y - height / 2, reach * 2, height);
    const x = this.facing > 0 ? this.sprite.x : this.sprite.x - reach;
    return new Phaser.Geom.Rectangle(x, this.sprite.y - height / 2, reach, height);
  }

  /** Está atravessando para o outro lado: as grades não o seguram. */
  get isSlipping(): boolean {
    return this.state === 'dodge' && this.progress.step;
  }

  /** Só o começo do gesto apara. */
  private get isParrying(): boolean {
    return this.state === 'parry' && this.stateTime < PLAYER.parry.window;
  }

  /** A plataforma nesta altura está deixando o jogador passar? */
  isDroppingThrough(platformY: number): boolean {
    return this.dropTime > 0 && platformY === this.dropY;
  }

  update(controls: Controls, delta: number): void {
    if (this.state === 'visiting') return;
    // Dentro da água funda, quem manda na altura é o nado.
    this.body.setGravityY(this.waterSurface === null ? 0 : -this.scene.physics.world.gravity.y);
    if (this.waterSurface !== null) this.swim(controls, this.waterSurface, delta);
    this.stateTime += delta;
    this.animTime += delta;
    this.invulnerable = Math.max(0, this.invulnerable - delta);
    this.healed = 0;
    this.parried = false;
    this.dropTime = Math.max(0, this.dropTime - delta);
    this.updateBuffer(controls, delta);
    this.updateWeaponChoice(controls);
    this.updateStamina(delta);
    this.updateFootsteps(delta);
    this.updateShot(delta);

    switch (this.state) {
      case 'free':
        this.updateFree(controls, delta);
        break;
      case 'attack': {
        const { windup, active, recovery, swingSound, hits = 1, lunge = 0 } = this.progress.weapon;
        const swinging = this.stateTime >= windup && this.stateTime < windup + active;
        if (this.stateTime >= windup && this.soundedSwing !== this.swingId) {
          this.soundedSwing = this.swingId;
          audio.play(swingSound);
          this.shoot();
        }
        if (swinging && this.strikes < Math.floor(((this.stateTime - windup) / active) * hits)) {
          // Cada acerto do mesmo golpe conta como um golpe novo para o inimigo.
          this.strikes++;
          this.soundedSwing = ++this.swingId;
          audio.play(swingSound, { volume: 0.7 });
        }
        if (swinging && lunge > 0) this.body.setVelocityX(this.facing * lunge);
        else if (this.body.blocked.down) this.body.setVelocityX(0);
        if (this.stateTime >= windup + active + recovery) this.setState('free');
        break;
      }
      case 'dodge':
        this.updateDodge(delta);
        break;
      case 'drink':
        this.updateDrink(controls);
        break;
      case 'parry':
        if (this.body.blocked.down) this.body.setVelocityX(0);
        if (this.stateTime >= PLAYER.parry.duration) this.setState('free');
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

  /**
   * Devolve true se o golpe acertou, e false se a esquiva ou a proteção evitou o dano.
   * `onParry` diz o que acontece com quem atacou se o golpe for aparado.
   */
  takeHit(damage: number, fromX: number, onParry?: () => void): boolean {
    if (this.invulnerable > 0 || !this.isThere) return false;
    if (this.isParrying && (fromX - this.sprite.x) * this.facing >= -4) {
      this.parried = true;
      this.invulnerable = PLAYER.parry.invulnerable;
      this.stamina = Math.min(this.progress.maxStamina, this.stamina + PLAYER.parry.refund);
      this.gainAbsence(ABSENCE.perParry);
      // Livre na hora, para dar tempo de revidar.
      this.setState('free');
      this.health = Math.min(this.progress.maxHealth, this.health + this.progress.parryHeal);
      onParry?.();
      return false;
    }
    this.health = Math.max(0, this.health - Math.round(damage * difficulty().enemyDamage * this.progress.damageTaken));
    this.buffered = null;
    const away = this.sprite.x < fromX ? -1 : 1;
    this.body.setVelocity(away * PLAYER.hurt.knockback, -90);
    this.invulnerable = PLAYER.hurt.invulnerable;
    this.setState(this.health === 0 ? 'dead' : 'hurt');
    if (this.health === 0) this.absence = 0;
    audio.play('ferido');
    return true;
  }

  /** Cair num abismo tira vida e devolve o jogador ao último chão firme. */
  fallIntoPit(damage: number, x: number, y: number): void {
    this.body.reset(x, y);
    this.health = Math.max(0, this.health - damage);
    this.buffered = null;
    this.invulnerable = PLAYER.hurt.invulnerable;
    this.setState(this.health === 0 ? 'dead' : 'hurt');
    audio.play('ferido');
  }

  /** Empurrão da água rasa. Só desloca, para não virar embalo quando ela muda de lado. */
  drift(pixels: number): void {
    const { blocked } = this.body;
    if (pixels > 0 ? blocked.right : blocked.left) return;
    this.sprite.x += pixels;
  }

  /** A água que sobe leva o corpo até a velocidade dela, aos poucos. */
  lift(speed: number, delta: number): void {
    const { y } = this.body.velocity;
    this.body.setVelocityY(y + (-speed - y) * Math.min(1, delta / 130));
    this.airJumpUsed = false;
  }

  private dropDown(): void {
    this.dropTime = PLAYER.drop.duration;
    this.dropY = Math.round(this.body.bottom);
    this.body.setVelocityY(PLAYER.drop.speed);
  }

  private swim(controls: Controls, surface: number, delta: number): void {
    const { swim } = PLAYER;
    const below = this.sprite.y - surface;
    let goal = swim.sink;
    if (!this.progress.dive) goal = below > 5 ? -swim.float : Math.sin(this.animTime / 350) * 5;
    else if (this.state === 'free' && controls.moveY !== 0) goal = controls.moveY < 0 ? -swim.up : swim.down;
    // Nadando, basta ir para baixo para atravessar uma plataforma fina.
    if (goal > swim.sink && this.body.blocked.down && this.onThinPlatform) this.dropDown();
    // Na superfície, ele não passa para fora da água sem pular.
    if (goal < 0 && below < 3) goal = 0;
    const { y } = this.body.velocity;
    this.body.setVelocityY(y + (goal - y) * Math.min(1, delta / 110));
    this.airJumpUsed = false;
  }

  gainAbsence(amount: number): void {
    // Sem poder nenhum, ele ainda não sabe que ela existe.
    if (this.progress.powers.length > 0) this.absence = Math.min(ABSENCE.max, this.absence + amount);
  }

  /** Some de onde está: o corpo só volta em `leaveBody`. */
  enterBody(): void {
    this.endShot();
    this.buffered = null;
    this.setState('visiting');
    this.body.reset(this.sprite.x, this.sprite.y);
    this.body.enable = false;
    this.sprite.setVisible(false);
    this.weaponSprite.setVisible(false);
    this.slash.setVisible(false);
  }

  /** Dentro de alguém, acompanha o corpo dele. */
  ride(x: number, bottom: number, facing: number): void {
    this.sprite.setPosition(x, bottom - PLAYER_FEET);
    this.facing = facing;
  }

  leaveBody(protection: number): void {
    this.body.enable = true;
    this.sprite.setVisible(true);
    this.appear(this.sprite.x, this.sprite.y, protection);
    this.body.setVelocityY(-120);
  }

  /** Surge neste ponto, por um instante fora do alcance de tudo. */
  appear(x: number, y: number, protection: number): void {
    this.body.reset(x, y);
    this.buffered = null;
    this.invulnerable = Math.max(this.invulnerable, protection);
    this.setState('free');
    this.draw();
  }

  /** A arma cura quem acerta com ela. */
  mend(): void {
    this.health = Math.min(this.progress.maxHealth, this.health + (this.progress.weapon.heal ?? 0));
  }

  rest(): void {
    this.flasks = this.progress.maxFlasks;
    this.health = this.progress.maxHealth;
    this.stamina = this.progress.maxStamina;
    this.absence = Math.max(this.absence, ABSENCE.afterRest);
  }

  respawn(x: number, y: number): void {
    this.push.left = 0;
    this.rest();
    this.body.reset(x, y);
    this.buffered = null;
    this.invulnerable = 0;
    this.facing = 1;
    this.wasOnGround = true;
    this.setState('free');
    this.draw();
  }

  /** Chamado quando a arma equipada muda. */
  refreshWeapon(): void {
    this.endShot();
    this.weaponSprite.setWeapon(this.progress.equipped);
  }

  /** Agarra-se à parede e sobe por ela. Devolve true enquanto a parede manda no corpo. */
  private updateClimb(controls: Controls, delta: number): boolean {
    const { climb } = PLAYER;
    const { x, y } = this.sprite;
    const { moveX, moveY } = controls;
    const beside = (side: number, dy: number) => this.isWall(x + side * 8, y + dy);
    this.push.left = Math.max(0, this.push.left - delta);
    if (this.grip === 0) {
      const wants = this.progress.climb && moveX !== 0 && !this.body.blocked.down && this.waterSurface === null && this.push.left === 0;
      if (!wants || this.stamina <= 0 || this.body.velocity.y < -60 || y < climb.top || !beside(moveX, -6) || !beside(moveX, 6)) return false;
      this.grip = this.facing = moveX;
      this.pulling = 0;
      this.airJumpUsed = this.airStepUsed = false;
      audio.play('passo', { vary: 0.2 });
    }
    const side = this.grip;
    const away = moveX === -side;
    this.pulling = away ? this.pulling + delta : 0;
    if (away && this.buffered?.action === 'jump') {
      this.letGo(-side, climb.hopTime);
      this.buffered = null;
      this.facing = -side;
      this.body.setVelocity(-side * PLAYER.speed, -PLAYER.jumpSpeed);
      audio.play('pulo');
      return false;
    }
    if (this.pulling > climb.letGo || this.stamina <= 0 || (this.body.blocked.down && moveY >= 0)) {
      this.letGo(0, this.stamina <= 0 ? 400 : 0);
      return false;
    }
    const up = moveY < 0 && !away;
    if (up && !beside(side, 7)) {
      // Chegou à beirada: um impulso o põe de pé lá em cima.
      this.letGo(side, climb.hopTime);
      this.body.setVelocity(side * PLAYER.speed * 0.7, -climb.hop);
      this.buffered = null;
      return false;
    }
    if (!beside(side, -8) && !beside(side, 7)) {
      this.letGo(0, 0);
      return false;
    }
    const speed = up && y > climb.top ? -climb.speed : moveY > 0 ? climb.slide : 0;
    this.body.setGravityY(-this.scene.physics.world.gravity.y);
    this.body.setVelocity(0, speed);
    this.stamina = Math.max(0, this.stamina - ((speed < 0 ? climb.drainUp : climb.drainHold) * delta) / 1000);
    this.regenDelay = PLAYER.staminaRegenDelay;
    // Só o pulo para longe interessa aqui; o resto se perde.
    if (this.buffered?.action !== 'jump') this.buffered = null;
    this.stepTime += speed === 0 ? 0 : delta;
    if (this.stepTime > 420) {
      this.stepTime = 0;
      audio.play('passo', { vary: 0.25, volume: 0.7 });
    }
    return true;
  }

  private letGo(direction: number, time: number): void {
    this.grip = 0;
    this.push = { direction, left: time };
  }

  private updateFree(controls: Controls, delta: number): void {
    if (this.updateClimb(controls, delta)) return;
    if (controls.moveX !== 0) this.facing = controls.moveX;
    const swimming = this.waterSurface !== null;
    const pushed = this.push.left > 0 ? this.push.direction : 0;
    this.body.setVelocityX((pushed || controls.moveX) * (swimming ? PLAYER.swim.speed : PLAYER.speed));

    const onGround = this.body.blocked.down;
    // Perto da superfície, dá para pular para fora da água.
    const canLeap = this.waterSurface !== null && this.sprite.y - this.waterSurface < 9;
    // Subindo encostado na margem, ele sai da água sozinho.
    const climbing = canLeap && controls.moveY < 0 && (this.facing > 0 ? this.body.blocked.right : this.body.blocked.left);
    if (onGround) this.airJumpUsed = false;
    if (onGround || swimming) this.airStepUsed = false;
    const dropping = onGround && this.onThinPlatform;
    // Fora de uma plataforma fina, baixo e pulo juntos são só um pulo.
    const action = this.buffered?.action === 'drop' && !dropping && !swimming ? 'jump' : this.buffered?.action;
    if (action === 'drop' && dropping) {
      this.buffered = null;
      this.dropDown();
    } else if (climbing || (action === 'jump' && (swimming ? canLeap : onGround))) {
      this.buffered = null;
      this.body.setVelocityY(-PLAYER.jumpSpeed);
      audio.play('pulo');
    } else if (action === 'jump' && !swimming && this.progress.doubleJump && !this.airJumpUsed) {
      this.buffered = null;
      this.airJumpUsed = true;
      this.body.setVelocityY(-PLAYER.airJumpSpeed);
      this.puff();
      audio.play('puloDuplo');
    } else if (action === 'attack' && this.stamina > 0 && this.progress.armed) {
      this.strikes = 0;
      this.spend(this.progress.weapon.stamina);
      this.swingId++;
      this.setState('attack');
    } else if (action === 'dodge' && (onGround || (swimming && this.progress.dive) || (this.progress.step && !this.airStepUsed)) && this.stamina > 0) {
      this.airStepUsed = !onGround;
      this.spend(PLAYER.dodge.stamina * this.progress.dodgeCost);
      this.invulnerable = Math.max(this.invulnerable, this.progress.step ? PLAYER.dodge.duration + 60 : PLAYER.dodge.invulnerable);
      this.setState('dodge');
      audio.play(this.progress.step ? 'passoAvesso' : 'esquiva');
    } else if (action === 'parry' && this.stamina > 0 && this.progress.armed) {
      this.spend(PLAYER.parry.stamina);
      this.setState('parry');
      audio.play('guarda');
    } else if (action === 'flask' && onGround && this.flasks > 0 && this.health < this.progress.maxHealth) {
      this.buffered = null;
      this.drank = false;
      this.setState('drink');
      audio.play('gole');
    }
  }

  private updateDodge(delta: number): void {
    const { dodge, step } = PLAYER;
    if (!this.progress.step) {
      this.body.setVelocityX(this.facing * dodge.speed);
      if (this.stateTime >= dodge.duration) this.setState('free');
      return;
    }
    this.body.setGravityY(-this.scene.physics.world.gravity.y);
    this.body.setVelocity(this.facing * step.speed, 0);
    if ((this.ghostTime += delta) >= step.ghost) {
      this.ghostTime = 0;
      this.leaveTrace();
    }
    // Ninguém para no meio de uma grade.
    if (this.stateTime >= dodge.duration + (this.inGrate ? step.extra : 0)) {
      this.body.setVelocityX(this.facing * PLAYER.speed);
      this.setState('free');
    }
  }

  /** O corpo que ficou para trás por um instante. */
  private leaveTrace(): void {
    const { scene, sprite } = this;
    const trace = scene.add
      .sprite(sprite.x, sprite.y, INTOCADO, sprite.frame.name)
      .setDisplayOrigin(sprite.displayOriginX, sprite.displayOriginY)
      .setScale(sprite.scaleX, sprite.scaleY)
      .setFlipX(this.facing < 0)
      .setTint(0xa98cff)
      .setTintMode(Phaser.TintModes.FILL)
      .setAlpha(0.5)
      .setDepth(9);
    scene.tweens.add({ targets: trace, alpha: 0, duration: 260, onComplete: () => trace.destroy() });
  }

  private updateDrink(controls: Controls): void {
    const { duration, healAt, speed } = PLAYER.flask;
    this.body.setVelocityX(controls.moveX * speed);
    if (!this.drank && this.stateTime >= healAt) {
      this.drank = true;
      this.flasks--;
      this.healed = Math.min(this.progress.flaskHeal, this.progress.maxHealth - this.health);
      this.health += this.healed;
      audio.play('cura');
    }
    if (this.stateTime >= duration) this.setState('free');
  }

  /** Q alterna entre a arma na mão e a outra que está à mão. */
  private updateWeaponChoice(controls: Controls): void {
    if (controls.pressed.has('swap')) this.pendingWeapon = this.progress.spare;
    if (!this.pendingWeapon || this.state === 'attack') return;
    audio.play('arma');
    this.progress.equip(this.pendingWeapon);
    this.pendingWeapon = null;
    this.refreshWeapon();
  }

  /** Solta a flecha ou o dente, um por vez. */
  private shoot(): void {
    const { shot } = this.progress.weapon;
    if (!shot) return;
    this.endShot();
    const image = addImage(this.scene, this.sprite.x + this.facing * 12, this.sprite.y - 3, shot.texture).setDepth(11);
    this.shot = { image, data: shot, vx: this.facing * shot.speed, vy: 0, left: shot.life, returning: false };
  }

  private updateShot(delta: number): void {
    const { shot } = this;
    if (!shot) return;
    const seconds = delta / 1000;
    if (shot.returning) {
      const dx = this.sprite.x - shot.image.x;
      const dy = this.sprite.y - shot.image.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 10) {
        this.endShot();
        return;
      }
      shot.vx = (dx / distance) * shot.data.speed;
      shot.vy = (dy / distance) * shot.data.speed;
    } else shot.vy += shot.data.gravity * seconds;
    shot.image.x += shot.vx * seconds;
    shot.image.y += shot.vy * seconds;
    shot.image.setRotation(Math.atan2(shot.vy, shot.vx));
    shot.left -= delta;
    // Na volta, passa pelas paredes: nada segura um dente que quer voltar.
    if (!shot.returning && (shot.left <= 0 || this.isWall(shot.image.x, shot.image.y))) this.landShot();
  }

  /** A flecha acertou, bateu ou chegou ao fim. O dente dá meia-volta e pode ferir outra vez. */
  landShot(): void {
    const { shot } = this;
    if (!shot?.data.returns) {
      this.endShot();
      return;
    }
    if (shot.returning) return;
    shot.returning = true;
    // Conta como outro golpe, mas não atira de novo.
    this.soundedSwing = ++this.swingId;
  }

  /** Some com o que estiver voando. */
  endShot(): void {
    this.shot?.image.destroy();
    this.shot = null;
  }

  /** Anel de poeira embaixo do segundo pulo. */
  private puff(): void {
    const { scene, x } = this.sprite;
    const ring = scene.add.ellipse(x, this.body.bottom, 14, 5, 0xd5ecf2, 0.7).setDepth(9);
    scene.tweens.add({ targets: ring, scaleX: 2, alpha: 0, duration: 260, onComplete: () => ring.destroy() });
  }

  private updateBuffer(controls: Controls, delta: number): void {
    if (this.buffered && (this.buffered.left -= delta) <= 0) this.buffered = null;
    for (const action of ['jump', 'attack', 'dodge', 'flask', 'parry', 'drop'] as const) {
      if (controls.pressed.has(action)) this.buffered = { action, left: PLAYER.inputBuffer };
    }
  }

  private updateFootsteps(delta: number): void {
    const onGround = this.body.blocked.down;
    if (onGround && !this.wasOnGround && this.state !== 'dead') audio.play('queda');
    this.wasOnGround = onGround;
    this.stepTime += delta;
    if (this.state !== 'free' || !onGround || this.body.velocity.x === 0) this.stepTime = 160;
    else if (this.stepTime >= 240) {
      this.stepTime = 0;
      audio.play('passo', { vary: 0.2 });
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
    this.grip = 0;
    this.state = state;
    this.stateTime = 0;
  }

  private frame(): number {
    const F = PlayerFrames;
    const { x: vx, y: vy } = this.body.velocity;
    switch (this.state) {
      case 'dodge':
        return F.roll;
      case 'hurt':
        return F.hurt;
      case 'dead':
        return F.dead;
      case 'drink':
        return F.drink;
      case 'parry':
        return this.isParrying ? F.strike : F.windup;
      case 'attack':
        return this.stateTime < this.progress.weapon.windup ? F.windup : F.strike;
      default:
        if (this.grip !== 0) return this.body.velocity.y < 0 && Math.floor(this.animTime / 170) % 2 ? F.fall : F.rise;
        if (this.waterSurface !== null && !this.body.blocked.down) return vx === 0 && vy > -30 ? F.fall : F.run[Math.floor(this.animTime / 160) % F.run.length];
        if (!this.body.blocked.down && Math.abs(vy) > 20) return vy < 0 ? F.rise : F.fall;
        if (vx !== 0) return F.run[Math.floor(this.animTime / 80) % F.run.length];
        return F.idle[Math.floor(this.animTime / 600) % F.idle.length];
    }
  }

  private draw(): void {
    const { sprite, facing } = this;
    const { weapon } = this.progress;
    const rolling = this.state === 'dodge';
    sprite.setFrame(this.frame());
    sprite.setFlipX(facing < 0);
    // No Passo Avesso ele não rola: já está quase do outro lado.
    if (this.isSlipping) sprite.setFrame(PlayerFrames.run[1]);
    sprite.setRotation(rolling && !this.isSlipping ? facing * (this.stateTime / PLAYER.dodge.duration) * Math.PI * 2 : 0);
    const tint = this.state === 'hurt' ? 0xff7a70 : null;
    const alpha = this.invulnerable > 0 && this.state !== 'dead' ? 0.6 : 1;
    if (tint === null) sprite.clearTint();
    else sprite.setTint(tint);
    sprite.setAlpha(alpha);

    const swing = this.state === 'attack' ? this.stateTime : null;
    const { weaponSprite } = this;
    weaponSprite.setTone(tint, alpha);
    weaponSprite.setVisible(this.progress.armed && !rolling && this.grip === 0 && this.state !== 'dead');
    if (this.isParrying) weaponSprite.guard(sprite.x, sprite.y, facing);
    else if (this.state === 'drink' && !this.drank) weaponSprite.drink(sprite.x, sprite.y, facing);
    else if (this.progress.armed && !rolling && this.state !== 'dead') {
      // A mão sobe e desce junto com o corpo desenhado em cada quadro.
      const moving = this.body.velocity.x !== 0;
      const beat = moving ? Math.floor(this.animTime / 80) % 3 === 1 : Math.floor(this.animTime / 600) % 2 === 1;
      weaponSprite.pose(sprite.x, sprite.y, facing, weapon, swing, beat ? (moving ? -1 : 1) : 0);
    }

    const active = this.attackArea !== null && weapon.motion === 'corte';
    this.slash.setVisible(active || this.isParrying).setTint(this.isParrying ? 0xffd98a : 0xd6d9e0);
    if (this.isParrying) {
      // O brilho dura exatamente o tempo em que aparar funciona.
      this.slash.setPosition(sprite.x + facing * 7, sprite.y - 3).setScale((facing * 0.6) / DETAIL, 0.8 / DETAIL).setAlpha(0.9);
    }
    if (active && swing !== null) {
      const progress = (swing - weapon.windup) / weapon.active;
      this.slash
        .setPosition(sprite.x + facing * (weapon.around ? 0 : weapon.reach - 13), sprite.y - 1)
        .setScale((weapon.around ? facing * (weapon.reach / 14) : facing) / DETAIL, (weapon.height + 6) / 32 / DETAIL)
        .setAlpha(0.85 * (1 - progress));
    }
  }
}
