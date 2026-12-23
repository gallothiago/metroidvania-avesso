import * as Phaser from 'phaser';
import { COLETOR, ColetorFrames as F } from '../art/amazoniaArt';
import { audio } from '../audio/engine';
import { BossBase } from './BossBase';
import type { Player } from './Player';

/** Todos os números do Coletor de Vozes. Tempos em milissegundos, alturas em unidades acima do chão. */
export const COLETOR_STATS = {
  maxHealth: 480,
  introTime: 1700,
  walkTime: 900,
  walkSpeed: 36,
  phaseTwoPace: 0.82,
  /** Vara do microfone, de longe. Dá para aparar. */
  pole: { damage: 28, windup: 640, active: 170, recovery: 850, reach: 92, height: 34 },
  /** Grito que anda pelo ar, na altura do peito: pule, role ou apare para devolver. */
  shout: { damage: 22, windup: 780, recovery: 850, speed: 165, radius: 13, altitude: 16, returned: 45 },
  /** Ele grava onde você passou, e o som estoura ali. Não pare de andar. */
  record: { damage: 24, windup: 700, recovery: 950, marks: 4, every: 330, delay: 880, radius: 21 },
  /** A fita o puxa para o alto, e ele cai em cima de você. */
  drop: { damage: 32, windup: 520, climb: 380, hang: 900, lock: 380, fall: 190, reach: 26, recovery: 1150 },
};
const S = COLETOR_STATS;
/** Altura em que ele some, içado. */
const ALOFT = 230;
/** De quão longe uma Voz Emprestada o confunde. */
const HEARS = 200;
const SOUND = 0x7ff0d8;

type Attack = 'pole' | 'shout' | 'record' | 'drop';
type State = 'walk' | 'pole' | 'shout' | 'record' | 'climb' | 'hang' | 'fall';

interface Shout {
  parts: Phaser.GameObjects.Arc[];
  x: number;
  y: number;
  direction: number;
  returned: boolean;
}

/**
 * O Coletor de Vozes: gravava a mata até ela começar a falar pela boca dele. Com meia vida,
 * a arena vira gravador: cada grito volta sozinho pelo outro lado, um instante depois.
 */
export class Coletor extends BossBase<State> {
  readonly id = 'coletor';
  readonly lends = 'arara';
  private attack: Attack = 'pole';
  private lastAttack: Attack | null = null;
  private readonly shouts: Shout[] = [];
  /** Gritos que a arena ainda vai repetir. */
  private echoes: { left: number; direction: number }[] = [];
  private marks: { ring: Phaser.GameObjects.Arc; core: Phaser.GameObjects.Arc; time: number; burst: boolean; hit: boolean }[] = [];
  private marksLeft = 0;
  private sinceMark = 0;
  private readonly shadow: Phaser.GameObjects.Ellipse;

  constructor(scene: Phaser.Scene, x: number, floor: number, roomWidth: number) {
    super(scene, x, floor, roomWidth, { texture: COLETOR, maxHealth: S.maxHealth, origin: { x: 150, y: 238 }, phaseTwoPace: S.phaseTwoPace, headroom: 104, dying: 'morteColetor' });
    this.shadow = scene.add.ellipse(x, floor - 1, 48, 6, 0x000000, 0.7).setStrokeStyle(1, 0xff6b5e, 0.8).setDepth(6).setVisible(false);
  }

  override update(player: Player, delta: number): void {
    super.update(player, delta);
    if (this.state === 'dead') return;
    this.updateShouts(delta);
    this.updateMarks(player, delta);
  }

  override destroy(): void {
    super.destroy();
    this.shadow.destroy();
  }

  tryHit(player: Player): boolean {
    const { radius } = S.shout;
    for (const shout of this.shouts) {
      if (shout.returned || !this.touches(player, new Phaser.Geom.Rectangle(shout.x - 6, shout.y - radius, 12, radius * 2))) continue;
      if (player.takeHit(S.shout.damage, shout.x, () => this.sendBack(shout))) {
        this.endShout(shout);
        return true;
      }
    }
    for (const mark of this.marks) {
      const { x, y } = mark.ring;
      const r = S.record.radius;
      if (!mark.burst || mark.hit || !this.touches(player, new Phaser.Geom.Rectangle(x - r * 0.8, y - r * 0.8, r * 1.6, r * 1.6))) continue;
      mark.hit = player.takeHit(S.record.damage, x);
      if (mark.hit) return true;
    }
    if (this.landedHit) return false;
    if (this.state === 'pole') {
      if (this.touches(player, this.ahead(S.pole.reach, S.pole.height, 2))) this.landedHit = player.takeHit(S.pole.damage, this.sprite.x, () => this.stun());
    } else if (this.state === 'fall') {
      const { reach, damage } = S.drop;
      const area = new Phaser.Geom.Rectangle(this.sprite.x - reach, this.sprite.y - 60, reach * 2, 60);
      if (this.touches(player, area)) this.landedHit = player.takeHit(damage, this.sprite.x);
    }
    return this.landedHit;
  }

  /** O chefe que imita todo mundo não resiste a uma voz que ainda não tem. */
  hear(x: number): boolean {
    if (this.hurtArea === null || this.state === 'stun' || this.state === 'intro' || this.state === 'dead') return false;
    if (Math.abs(x - this.sprite.x) > HEARS) return false;
    this.clear();
    this.stun();
    return true;
  }

  protected think(player: Player, delta: number): void {
    const { x } = player.sprite;
    const dx = Math.abs(x - this.sprite.x);
    switch (this.state) {
      case 'intro':
        if (this.stateTime >= S.introTime) this.setState('walk');
        break;
      case 'walk':
        this.faceTo(x);
        if (dx > 40) this.moveTo(this.sprite.x + (this.facing * S.walkSpeed * delta) / 1000);
        if (this.stateTime >= S.walkTime * this.pace && player.isThere) this.choose(dx);
        break;
      case 'windup':
        if (this.stateTime >= this.windup) this.strike();
        break;
      case 'pole':
        if (this.stateTime >= S.pole.active) this.recover(S.pole.recovery);
        break;
      case 'shout':
        if (this.stateTime >= 420) this.recover(S.shout.recovery);
        break;
      case 'record':
        if (this.marksLeft === 0) this.recover(S.record.recovery);
        break;
      case 'climb':
        this.sprite.y = this.floor - ALOFT * Math.min(1, (this.stateTime / S.drop.climb) ** 2);
        if (this.stateTime >= S.drop.climb) this.setState('hang');
        break;
      case 'hang':
        this.hang(x);
        break;
      case 'fall': {
        const t = Math.min(1, this.stateTime / S.drop.fall);
        this.sprite.y = this.floor - ALOFT * (1 - t * t);
        if (t < 1) break;
        this.shadow.setVisible(false);
        this.scene.cameras.main.shake(220, 0.006);
        audio.play('pisada', { x: this.sprite.x });
        this.recover(S.drop.recovery);
        break;
      }
    }
  }

  protected rest(): void {
    this.setState('walk');
  }

  protected get hurtArea(): Phaser.Geom.Rectangle | null {
    const { x, y } = this.sprite;
    if (this.state === 'hang' || y < this.floor - 60) return null;
    const height = this.state === 'stun' ? 48 : 68;
    return new Phaser.Geom.Rectangle(x - 19, y - height, 38, height);
  }

  protected get frame(): number {
    switch (this.state) {
      case 'windup':
        return { pole: F.poleUp, shout: F.breathe, record: F.listen, drop: F.listen }[this.attack];
      case 'pole':
        return F.pole;
      case 'shout':
        return F.shout;
      case 'record':
        return F.listen;
      case 'climb':
      case 'hang':
      case 'fall':
        return F.hang;
      case 'recovery':
        if (this.attack === 'pole' && this.stateTime < 380) return F.pole;
        return this.attack === 'drop' && this.stateTime < 700 ? F.stunned : F.walk[1];
      case 'stun':
      case 'dead':
        return F.stunned;
      case 'walk':
        return F.walk[Math.floor(this.stateTime / 190) % F.walk.length];
      default:
        return F.walk[1];
    }
  }

  protected get strikeIn(): number | null {
    if (this.state !== 'windup') return null;
    return this.attack === 'pole' ? this.windup - this.stateTime : Infinity;
  }

  protected clear(): void {
    this.sprite.y = this.floor;
    this.shadow.setVisible(false);
    [...this.shouts].forEach((s) => this.endShout(s));
    this.echoes = [];
    this.marksLeft = 0;
    this.marks.splice(0).forEach(({ ring, core }) => {
      ring.destroy();
      core.destroy();
    });
  }

  private get windup(): number {
    return S[this.attack].windup * this.pace;
  }

  private moveTo(x: number): void {
    this.sprite.x = Phaser.Math.Clamp(x, 36, this.roomWidth - 36);
  }

  private choose(distance: number): void {
    const options: Attack[] = distance < S.pole.reach - 8 ? ['pole', 'pole', 'record', 'drop'] : ['shout', 'shout', 'record', 'drop'];
    this.attack = this.lastAttack = Phaser.Utils.Array.GetRandom(options.filter((a) => a !== this.lastAttack));
    this.landedHit = false;
    this.setState('windup');
    audio.play(this.attack === 'record' ? 'chiado' : 'avisoColetor', { x: this.sprite.x, vary: 0.1 });
  }

  private strike(): void {
    const { x } = this.sprite;
    if (this.attack === 'drop') {
      this.setState('climb');
      audio.play('arma', { x, rate: 0.6 });
      return;
    }
    this.setState(this.attack);
    if (this.attack === 'pole') audio.play('remo', { x });
    else if (this.attack === 'shout') {
      this.sendShout(x + this.facing * 24, this.facing);
      if (this.phaseTwo) this.echoes.push({ left: 900, direction: -this.facing });
    } else {
      this.marksLeft = S.record.marks + (this.phaseTwo ? 2 : 0);
      this.sinceMark = S.record.every;
    }
  }

  /** Lá em cima, a sombra segue o jogador, trava no lugar, e ele cai. */
  private hang(playerX: number): void {
    const { hang, lock } = S.drop;
    const following = this.stateTime < hang * this.pace;
    if (following) this.moveTo(playerX);
    this.shadow.setVisible(true).setPosition(this.sprite.x, this.floor - 1).setScale(following ? 0.7 : 1.15, 1);
    if (this.stateTime < hang * this.pace + lock) return;
    this.landedHit = false;
    this.setState('fall');
    audio.play('gritoColetor', { x: this.sprite.x, rate: 1.4, volume: 0.6 });
  }

  // ---------------------------------------------------------------- Gritos

  private sendShout(x: number, direction: number): void {
    const y = this.floor - S.shout.altitude;
    const parts = [0, 1, 2].map((i) => this.scene.add.circle(x, y, S.shout.radius - i * 3.5).setStrokeStyle(1.5, i === 1 ? 0xd4fff4 : SOUND, 0.95 - i * 0.2).setDepth(12));
    this.shouts.push({ parts, x, y, direction, returned: false });
    audio.play('gritoColetor', { x });
  }

  /** O grito aparado volta para ele, venha de onde vier. */
  private sendBack(shout: Shout): void {
    shout.returned = true;
    shout.direction = Math.sign(this.sprite.x - shout.x) || 1;
    shout.parts.forEach((p) => p.setStrokeStyle(1.5, 0xffd98a));
  }

  private updateShouts(delta: number): void {
    for (const echo of [...this.echoes]) {
      echo.left -= delta;
      if (echo.left > 0) continue;
      this.echoes.splice(this.echoes.indexOf(echo), 1);
      this.sendShout(echo.direction > 0 ? 22 : this.roomWidth - 22, echo.direction);
    }
    for (const shout of [...this.shouts]) {
      shout.x += (shout.direction * S.shout.speed * (shout.returned ? 1.6 : 1) * delta) / 1000;
      const beat = Math.sin(shout.x / 9);
      shout.parts.forEach((p, i) => p.setPosition(shout.x - shout.direction * i * 5, shout.y).setScale(0.45, 1 + beat * 0.12));
      if (shout.returned && this.hurtArea?.contains(shout.x, shout.y)) {
        this.endShout(shout);
        audio.play('acertoPesado', { x: shout.x });
        this.loseHealth(S.shout.returned);
        return;
      }
      if (shout.x < 14 || shout.x > this.roomWidth - 14) this.endShout(shout);
    }
  }

  private endShout(shout: Shout): void {
    const index = this.shouts.indexOf(shout);
    if (index < 0) return;
    this.shouts.splice(index, 1);
    shout.parts.forEach((p) => p.destroy());
  }

  // ---------------------------------------------------------------- Gravação

  private updateMarks(player: Player, delta: number): void {
    const { every, delay, radius } = S.record;
    this.sinceMark += delta;
    if (this.marksLeft > 0 && this.sinceMark >= every) {
      this.sinceMark = 0;
      this.marksLeft--;
      const { x, y } = player.sprite;
      const ring = this.scene.add.circle(x, y, radius).setStrokeStyle(1, 0xff6b5e, 0.8).setDepth(6);
      const core = this.scene.add.circle(x, y, radius, 0xff6b5e, 0.14).setDepth(6).setScale(0.05);
      this.marks.push({ ring, core, time: 0, burst: false, hit: false });
      audio.play('menu', { x, rate: 0.7 });
    }
    for (const mark of [...this.marks]) {
      mark.time += delta;
      const { ring, core } = mark;
      if (!mark.burst) {
        core.setScale(Math.min(1, mark.time / delay));
        if (mark.time < delay) continue;
        mark.burst = true;
        ring.setStrokeStyle(2, 0xd4fff4, 1);
        core.setFillStyle(SOUND, 0.6).setScale(1);
        audio.play('gritoColetor', { x: ring.x, volume: 0.45, rate: 1.7 });
      }
      const gone = (mark.time - delay) / 200;
      ring.setScale(1 + gone * 0.3).setAlpha(1 - gone);
      core.setAlpha(1 - gone);
      if (gone < 1) continue;
      this.marks.splice(this.marks.indexOf(mark), 1);
      ring.destroy();
      core.destroy();
    }
  }
}
