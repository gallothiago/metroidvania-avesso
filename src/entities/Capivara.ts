import * as Phaser from 'phaser';
import { artScale } from '../art/imagens';
import { CAPIVARA, CapivaraFrames, SECOND_SHADOW, ShadowFrames } from '../art/pantanalArt';
import { audio } from '../audio/engine';
import { pauseOf } from '../systems/Difficulty';
import { Enemy, type EnemySpot } from './Enemy';
import { bodyArea } from './geometry';
import type { Player, Striker } from './Player';

/** Todos os números da Capivara de Duas Sombras. Tempos em milissegundos. */
export const CAPIVARA_STATS = {
  maxHealth: 95,
  reward: 60,
  walkSpeed: 14,
  sight: 150,
  /** A sombra corre pelo chão até perto do jogador, mas não vai além da corda que a prende ao bicho. */
  shadow: { speed: 125, leash: 170, patience: 1700, close: 12 },
  /** O aviso varia entre estes dois tempos. O segundo bote vem mais depressa. */
  windups: [560, 800],
  again: 460,
  bite: { damage: 27, active: 170, reach: 21, height: 44, recovery: 1250 },
  hurt: 240,
};
const S = CAPIVARA_STATS;

type State = 'graze' | 'cast' | 'windup' | 'attack' | 'recovery' | 'hurt';

/** O bicho é manso. Quem ataca é a segunda sombra dele, que se solta e morde de baixo para cima. */
export class Capivara extends Enemy<State> {
  private readonly shadow: Phaser.GameObjects.Sprite;
  private windup = 0;
  private landedHit = false;
  private struckTwice = false;
  private shadowFacing = 1;

  constructor(scene: Phaser.Scene, spot: EnemySpot) {
    super(
      scene,
      spot,
      { kind: 'capivara', texture: CAPIVARA, maxHealth: S.maxHealth, reward: S.reward, body: { width: 30, height: 22 }, origin: { x: 50, y: 48 }, headroom: 24 },
      'graze',
    );
    this.shadow = scene.add.sprite(spot.x, spot.floor + 1, SECOND_SHADOW, 0).setOrigin(0.5, 1).setScale(artScale(SECOND_SHADOW)).setDepth(9);
  }

  tryHit(player: Player): boolean {
    if (this.state !== 'attack' || this.landedHit) return false;
    const { reach, height, damage } = S.bite;
    const area = new Phaser.Geom.Rectangle(this.shadow.x - reach, this.spot.floor - height, reach * 2, height);
    if (!Phaser.Geom.Intersects.RectangleToRectangle(area, bodyArea(player.body))) return false;
    this.landedHit = player.takeHit(damage, this.shadow.x, () => this.stun());
    return this.landedHit;
  }

  override update(player: Player, delta: number): void {
    super.update(player, delta);
    const { shadow } = this;
    if (this.state === 'cast') this.chase(player, delta);
    else if (!['windup', 'attack'].includes(this.state)) {
      // Volta para debaixo do bicho.
      const back = this.sprite.x - shadow.x;
      const step = (S.shadow.speed * 1.4 * delta) / 1000;
      shadow.x += Math.abs(back) < step ? back : Math.sign(back) * step;
    }
    this.drawShadow();
  }

  override destroy(): void {
    super.destroy();
    this.shadow.destroy();
  }

  protected think(player: Player): void {
    const dx = player.sprite.x - this.sprite.x;
    const sees = player.isThere && Math.abs(dx) < S.sight && Math.abs(player.body.bottom - this.spot.floor) < 60;
    if (this.state !== 'graze' && this.state !== 'hurt') this.body.setVelocityX(0);

    switch (this.state) {
      case 'graze':
        this.patrol(S.walkSpeed);
        if (sees && this.stateTime > 500) {
          this.struckTwice = !this.spot.fierce;
          this.setState('cast');
          audio.play('sombraSolta', { x: this.sprite.x, vary: 0.1 });
        }
        break;
      case 'windup':
        if (this.stateTime >= this.windup) {
          this.landedHit = false;
          this.setState('attack');
          audio.play('mordida', { x: this.shadow.x, rate: 0.85 });
        }
        break;
      case 'attack':
        if (this.stateTime < S.bite.active) break;
        if (this.struckTwice || !sees) this.setState('recovery');
        else {
          this.struckTwice = true;
          this.setState('cast');
        }
        break;
      case 'recovery':
        if (this.stateTime >= pauseOf(S.bite.recovery)) this.setState('graze');
        break;
      case 'hurt':
        if (this.stateTime >= S.hurt) this.setState('graze');
        break;
    }
    this.stopAtEdge();
  }

  /** Corre pelo chão, para nas beiradas e sobe onde alcançar o jogador. */
  private chase(player: Player, delta: number): void {
    const { shadow } = this;
    const { speed, leash, patience, close } = S.shadow;
    const dx = player.sprite.x - shadow.x;
    if (Math.abs(dx) > close) {
      this.shadowFacing = Math.sign(dx);
      const x = shadow.x + (this.shadowFacing * speed * delta) / 1000;
      const held = Math.abs(x - this.sprite.x) > leash || !this.spot.hasGround(x + this.shadowFacing * 8, this.spot.floor + 4) || this.spot.isWall(x + this.shadowFacing * 8, this.spot.floor - 8);
      if (!held) shadow.x = x;
      if (this.stateTime < patience) return;
    }
    const second = this.stateTime < patience && this.struckTwice && this.spot.fierce;
    this.windup = second ? S.again : Phaser.Utils.Array.GetRandom(S.windups);
    this.setState('windup');
    audio.play('avisoSombra', { x: shadow.x, vary: 0.1 });
  }

  private drawShadow(): void {
    const { shadow, state, stateTime } = this;
    const F = ShadowFrames;
    const flat = F.flat[Math.floor(this.scene.time.now / 160) % 2];
    let frame: number = flat;
    if (state === 'attack') frame = F.bite[Math.floor(stateTime / 90) % 2];
    else if (state === 'windup' && stateTime > this.windup - 230) frame = F.rise;
    else if (state === 'visited') frame = F.rise;
    // Antes de subir, ela se encolhe e treme no lugar.
    const shake = state === 'windup' ? Math.sin(stateTime / 18) * 0.8 : 0;
    shadow.setFrame(frame).setFlipX(this.shadowFacing < 0).setDisplayOrigin(56 + shake * 2, 104).setAlpha(this.sprite.alpha);
    // Estendida, engrossa um pouco para não sumir no capim.
    shadow.setScale(artScale(SECOND_SHADOW), artScale(SECOND_SHADOW) * (frame === flat ? 1.9 : 1));
  }

  protected override get striker(): { x: number; y: number } {
    return { x: this.shadow.x, y: this.sprite.y - 14 };
  }

  protected onHurt(_player: Striker, breaksPoise: boolean): void {
    // Ferir o bicho não segura a sombra que já está subindo.
    if (!breaksPoise && ['cast', 'windup', 'attack'].includes(this.state)) return;
    this.setState('hurt');
  }

  protected strikeIn(): number | null {
    return this.state === 'windup' ? this.windup - this.stateTime : null;
  }

  protected frame(): number {
    const F = CapivaraFrames;
    if (['cast', 'windup', 'attack'].includes(this.state)) return F.scared;
    if (['hurt', 'stunned', 'dead'].includes(this.state)) return F.hurt;
    return F.walk[Math.floor(this.stateTime / 260) % F.walk.length];
  }
}
