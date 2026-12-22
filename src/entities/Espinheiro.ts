import * as Phaser from 'phaser';
import { ESPINHEIRO, EspinheiroFrames, ESPINHO } from '../art/sertaoArt';
import { addImage } from '../art/imagens';
import { audio } from '../audio/engine';
import { Enemy, type EnemySpot } from './Enemy';
import { bodyArea } from './geometry';
import type { Player } from './Player';
import { pauseOf } from '../systems/Difficulty';

/** Todos os números do Espinheiro. Tempos em milissegundos. */
export const ESPINHEIRO_STATS = {
  maxHealth: 46,
  reward: 50,
  sight: { x: 170, y: 90 },
  windup: 700,
  recovery: 1500,
  /** Recém-visto, ele ainda demora um pouco para reagir. */
  wake: 350,
  thorn: { damage: 18, speed: 155, life: 2200, size: 6, returned: { damage: 40, speed: 240 } },
  hurt: 350,
};

/** Altura de onde sai o espinho, acima do centro do corpo. */
const MOUTH = 11;

type State = 'idle' | 'wake' | 'windup' | 'recovery' | 'hurt';

interface Thorn {
  image: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  left: number;
  /** Aparado: agora voa contra quem o cuspiu. */
  returned: boolean;
}

/** Espinheiro: alguém que o mandacaru engoliu. Não sai do lugar, mas cospe espinhos de longe. */
export class Espinheiro extends Enemy<State> {
  private readonly thorns: Thorn[] = [];
  private lastUpdate = 0;

  constructor(scene: Phaser.Scene, spot: EnemySpot) {
    super(
      scene,
      spot,
      {
        kind: 'espinheiro',
        texture: ESPINHEIRO,
        maxHealth: ESPINHEIRO_STATS.maxHealth,
        reward: ESPINHEIRO_STATS.reward,
        body: { width: 16, height: 30 },
        origin: { x: 44, y: 66 },
        headroom: 28,
      },
      'idle',
    );
  }

  override update(player: Player, delta: number): void {
    this.lastUpdate = delta;
    super.update(player, delta);
    this.updateThorns(player);
  }

  tryHit(player: Player): boolean {
    const { size, damage } = ESPINHEIRO_STATS.thorn;
    const target = bodyArea(player.body);
    const index = this.thorns.findIndex(
      ({ returned, image: { x, y } }) =>
        !returned && Phaser.Geom.Intersects.RectangleToRectangle(new Phaser.Geom.Rectangle(x - size / 2, y - size / 2, size, size), target),
    );
    if (index < 0) return false;
    const thorn = this.thorns[index];
    // Quem está no meio da esquiva deixa o espinho passar.
    if (!player.takeHit(damage, thorn.image.x, () => this.sendBack(thorn))) return false;
    this.breakThorn(index);
    return true;
  }

  override destroy(): void {
    super.destroy();
    this.thorns.forEach((t) => t.image.destroy());
  }

  protected think(player: Player): void {
    const { windup, recovery, wake, hurt } = ESPINHEIRO_STATS;
    if (this.state !== 'hurt') this.body.setVelocityX(0);
    if (this.state !== 'windup') this.facing = Math.sign(player.sprite.x - this.sprite.x) || this.facing;
    switch (this.state) {
      case 'idle':
        if (this.canSee(player)) this.setState('wake');
        break;
      case 'wake':
        if (this.stateTime >= wake) this.prepare(player);
        break;
      case 'windup':
        if (this.stateTime >= windup) this.shoot(player);
        break;
      case 'recovery':
        if (this.stateTime >= pauseOf(recovery)) this.prepare(player);
        break;
      case 'hurt':
        if (this.stateTime >= hurt) this.setState('recovery');
        break;
    }
  }

  protected onHurt(): void {
    // Frágil: qualquer golpe interrompe o disparo.
    this.setState('hurt');
  }

  protected strikeIn(): number | null {
    // A hora de aparar é quando o espinho chega, não quando ele sai.
    return this.state === 'windup' ? Infinity : null;
  }

  protected frame(): number {
    const F = EspinheiroFrames;
    switch (this.state) {
      case 'windup':
        return F.windup[Math.floor(this.stateTime / 90) % 2];
      case 'recovery':
        return this.stateTime < 260 ? F.shoot : F.idle[Math.floor(this.stateTime / 400) % 2];
      case 'hurt':
      case 'stunned':
      case 'dead':
        return F.hurt;
      default:
        return F.idle[Math.floor(this.stateTime / 400) % 2];
    }
  }

  private prepare(player: Player): void {
    if (!this.canSee(player)) {
      this.setState('idle');
      return;
    }
    this.setState('windup');
    audio.play('avisoEspinheiro', { x: this.sprite.x });
  }

  /** Só atira se o caminho até o jogador não passa por uma parede. */
  private canSee(player: Player): boolean {
    if (!player.isThere) return false;
    const { x, y } = this.sprite;
    const dx = player.sprite.x - x;
    const dy = player.sprite.y - (y - MOUTH);
    if (Math.abs(dx) > ESPINHEIRO_STATS.sight.x || Math.abs(dy) > ESPINHEIRO_STATS.sight.y) return false;
    const steps = Math.ceil(Math.hypot(dx, dy) / 8);
    for (let i = 1; i < steps; i++) {
      if (this.spot.isWall(x + (dx * i) / steps, y - MOUTH + (dy * i) / steps)) return false;
    }
    return true;
  }

  private shoot(player: Player): void {
    const { speed, life } = ESPINHEIRO_STATS.thorn;
    const x = this.sprite.x + this.facing * 8;
    const y = this.sprite.y - MOUTH;
    // Mira onde o jogador está, mas nunca para trás: quem passou por ele escapa.
    const dx = Math.max(12, (player.sprite.x - x) * this.facing) * this.facing;
    const angle = Math.atan2(player.sprite.y - y, dx);
    const image = addImage(this.scene, x, y, ESPINHO).setRotation(angle).setDepth(83);
    this.thorns.push({ image, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, left: life, returned: false });
    this.setState('recovery');
    audio.play('espinho', { x });
  }

  private sendBack(thorn: Thorn): void {
    const { image } = thorn;
    const angle = Math.atan2(this.sprite.y - image.y, this.sprite.x - image.x);
    const { speed } = ESPINHEIRO_STATS.thorn.returned;
    Object.assign(thorn, { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, left: ESPINHEIRO_STATS.thorn.life, returned: true });
    image.setRotation(angle);
  }

  private updateThorns(player: Player): void {
    const seconds = this.lastUpdate / 1000;
    const blade = player.attackArea;
    for (let i = this.thorns.length - 1; i >= 0; i--) {
      const thorn = this.thorns[i];
      const { image } = thorn;
      image.x += thorn.vx * seconds;
      image.y += thorn.vy * seconds;
      thorn.left -= this.lastUpdate;
      if (thorn.returned && this.state !== 'dead' && Phaser.Geom.Rectangle.Contains(bodyArea(this.body), image.x, image.y)) {
        if (this.loseHealth(ESPINHEIRO_STATS.thorn.returned.damage)) this.onHurt();
        audio.play('acerto', { x: image.x });
        this.breakThorn(i);
        continue;
      }
      // Um golpe na hora certa derruba o espinho no ar.
      const cut = !thorn.returned && blade !== null && Phaser.Geom.Rectangle.Contains(blade, image.x, image.y);
      if (cut) audio.play('bloqueio', { x: image.x, volume: 0.6 });
      if (cut || thorn.left <= 0 || this.spot.isWall(image.x, image.y)) this.breakThorn(i);
    }
  }

  private breakThorn(index: number): void {
    const [{ image }] = this.thorns.splice(index, 1);
    this.scene.tweens.add({ targets: image, alpha: 0, scale: 0.2, duration: 120, onComplete: () => image.destroy() });
  }
}
