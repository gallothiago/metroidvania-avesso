import * as Phaser from 'phaser';
import { Player } from '../entities/Player';
import { Stain } from '../entities/Stain';
import { Controls } from '../input/Controls';
import { HOST_REWARD, type Progress } from '../systems/Progress';
import { clearProgress, loadProgress, saveProgress } from '../systems/Save';
import { WEAPONS } from '../systems/Weapons';
import { Hud } from '../ui/Hud';
import { LampMenu } from '../ui/LampMenu';
import { Room, type Point } from '../world/Room';
import { TILE, type RoomId, type TilePosition } from '../world/rooms';
import { createSky, createTileset } from '../world/tiles';

const LAMP_ROOM: RoomId = 'pouso';
const LAMP_TILE: TilePosition = { col: 9, row: 8 };
const HURT_HIT_STOP = 60;
const DEATH_DELAY = 1800;
const PIT_DAMAGE = 25;
const REACH = 18;

/** O jogo em si: monta as salas, liga uma na outra e junta combate, Candeeiro e salvamento. */
export class GameScene extends Phaser.Scene {
  private progress!: Progress;
  private controls!: Controls;
  private player!: Player;
  private room!: Room;
  private roomName = '';
  private stain!: Stain;
  private hud!: Hud;
  private menu!: LampMenu;
  private hint!: Phaser.GameObjects.Text;
  private banner!: Phaser.GameObjects.Text;
  private deathText!: Phaser.GameObjects.Text;

  /** Inimigos vencidos desde o último descanso. */
  private readonly defeated = new Set<string>();
  /** Último lugar com chão firme dos dois lados: volta de abismos e lugar da mancha. */
  private readonly safeSpot = new Phaser.Math.Vector2();
  private hitStop = 0;
  private deadTime = 0;

  constructor() {
    super('game');
  }

  create(): void {
    this.defeated.clear();
    this.roomName = '';
    this.hitStop = this.deadTime = 0;
    this.progress = loadProgress();

    createTileset(this);
    createSky(this);
    this.player = new Player(this, 0, 0, this.progress);
    this.stain = new Stain(this);
    this.cameras.main.startFollow(this.player.sprite, true);

    this.controls = new Controls(this);
    this.hud = new Hud(this, this.progress, Controls.hasTouch(this));
    this.menu = new LampMenu(this, this.progress);
    const text = (x: number, y: number, size: number, color: string, family = 'monospace') =>
      this.add.text(x, y, '', { fontFamily: family, fontSize: `${size}px`, color }).setOrigin(0.5).setDepth(95);
    this.hint = text(0, 0, 10, '#ffc65c').setDepth(12);
    this.banner = text(160, 58, 16, '#e3d3b4', 'serif').setScrollFactor(0).setAlpha(0);
    this.deathText = text(160, 70, 20, '#d9534f', 'serif').setScrollFactor(0).setText('VOCÊ FOI APAGADO').setVisible(false);

    this.enterRoom(LAMP_ROOM, LAMP_TILE);
  }

  update(_time: number, frameDelta: number): void {
    // Se a aba ficar parada, o tempo não dá um salto quando ela volta.
    const delta = Math.min(frameDelta, 50);
    this.controls.update();

    if (this.menu.isOpen) {
      this.updateMenu();
      return;
    }
    if (this.hitStop > 0) {
      this.hitStop -= delta;
      if (this.hitStop > 0) return;
      this.physics.resume();
    }

    this.player.update(this.controls, delta);
    this.updateHosts(delta);
    this.updateGround();
    this.updateStain();
    this.updatePickups();
    this.updateInteraction();
    this.updateDeath(delta);
    this.updateExit();
    this.hud.update(this.player);
  }

  private enterRoom(id: RoomId, at: TilePosition): void {
    if (this.roomName) this.room.destroy();
    this.room = new Room(this, id, this.player.sprite, this.progress, this.defeated);
    const { width, height, name } = this.room;
    this.physics.world.setBounds(0, 0, width, height);

    const { body, sprite } = this.player;
    const { x: vx } = body.velocity;
    const x = at.col * TILE + TILE / 2;
    const y = (at.row + 1) * TILE - sprite.height / 2;
    body.reset(x, y);
    body.setVelocityX(vx);
    this.safeSpot.set(x, y);
    this.showStain();

    this.cameras.main.setBounds(0, 0, width, height).centerOn(x, y);
    this.cameras.main.fadeIn(220, 11, 6, 8);
    if (name !== this.roomName) {
      this.roomName = name;
      this.tweens.killTweensOf(this.banner);
      this.banner.setText(name).setAlpha(1);
      this.tweens.add({ targets: this.banner, alpha: 0, delay: 1300, duration: 700 });
    }
  }

  private updateHosts(delta: number): void {
    const { breaksPoise, hitStop } = this.progress.weapon;
    for (const host of this.room.hosts) {
      host.update(this.player, delta);
      if (host.tryTakeHit(this.player, this.progress.damage, breaksPoise)) {
        this.impact(breaksPoise ? 0.007 : 0.003, hitStop);
        if (host.state === 'dead') {
          this.defeated.add(host.key);
          this.gainSaudade(HOST_REWARD);
        }
      }
      if (host.tryHit(this.player)) this.impact(0.01, HURT_HIT_STOP);
    }
  }

  /** Congela a ação por um instante e treme a câmera, para o golpe ter peso. */
  private impact(shake: number, hitStop: number): void {
    this.hitStop = hitStop;
    this.physics.pause();
    this.cameras.main.shake(100, shake);
  }

  private updateGround(): void {
    const { state, body, sprite } = this.player;
    if (state === 'dead') return;
    if (sprite.y > this.room.height + 20) {
      this.player.fallIntoPit(PIT_DAMAGE, this.safeSpot.x, this.safeSpot.y);
      this.cameras.main.shake(120, 0.008);
      return;
    }
    const below = body.bottom + 4;
    const firm = this.room.hasGround(sprite.x - 12, below) && this.room.hasGround(sprite.x + 12, below);
    if (body.blocked.down && firm) this.safeSpot.set(sprite.x, sprite.y);
  }

  private updateExit(): void {
    const { body, sprite, state } = this.player;
    const exit = state === 'dead' ? null : this.room.exitAt(sprite.x, sprite.y);
    if (exit) {
      this.enterRoom(exit.to, exit.arrive);
      return;
    }
    // Sem saída nesta altura, a borda da sala segura o jogador.
    if (sprite.x < 0 || sprite.x > this.room.width) {
      body.reset(Phaser.Math.Clamp(sprite.x, 1, this.room.width - 1), sprite.y);
    }
  }

  /** Mostra a dica do que está ao alcance e faz a ação do botão de interagir. */
  private updateInteraction(): void {
    const { player, room } = this;
    const { x } = player.sprite;
    const ready = player.state === 'free' && player.body.blocked.down;
    const near = (point: Point | null, reach = REACH) => (ready && point && Math.abs(x - point.x) < reach ? point : null);
    const lever = this.progress.shortcutOpen ? null : near(room.lever);
    const lamp = near(room.lamp);

    this.controls.showTouchButton('interact', !!(lamp || lever));
    const key = Controls.hasTouch(this) ? '☼' : 'E';
    const door = near(room.bossDoor);
    if (lamp) this.showHint(lamp, `${key}: descansar`);
    else if (lever) this.showHint(lever, `${key}: abrir`);
    else if (door) this.showHint(door, 'Algo grande respira lá dentro', 60);
    else if (ready && room.gate && Math.abs(x - room.gate.x) < 24) {
      if (x > room.gate.x) this.showHint({ x: room.gate.x + 60, y: player.body.bottom }, 'Só abre do outro lado');
      else this.hint.setVisible(false);
    } else this.hint.setVisible(false);

    if (!this.controls.pressed.has('interact')) return;
    if (lamp) this.restAtLamp();
    else if (lever) {
      this.progress.shortcutOpen = true;
      room.openGate();
      this.cameras.main.shake(400, 0.004);
      saveProgress(this.progress);
    }
  }

  private showHint(at: Point, text: string, above = 46): void {
    this.hint.setText(text).setPosition(Math.max(at.x, this.hint.width / 2 + 4), at.y - above).setVisible(true);
  }

  /** Descansar recupera tudo e abre o menu, mas os inimigos também voltam. */
  private restAtLamp(): void {
    this.player.rest();
    this.defeated.clear();
    saveProgress(this.progress);
    this.physics.pause();
    this.menu.open();
  }

  private updateMenu(): void {
    const result = this.menu.update(this.controls);
    if (result === 'recomecar') {
      clearProgress();
      this.physics.resume();
      this.scene.restart();
      return;
    }
    if (result === 'nivel') {
      this.player.rest();
      this.cameras.main.flash(200, 181, 140, 255);
      saveProgress(this.progress);
    }
    if (!this.menu.isOpen) this.physics.resume();
    this.hud.update(this.player);
  }

  private gainSaudade(amount: number): void {
    this.progress.saudade += amount;
    this.floatText(`+${amount}`, 900);
    saveProgress(this.progress);
  }

  /** Texto que sobe a partir do jogador e some. */
  private floatText(content: string, duration: number): void {
    const { x, y } = this.player.sprite;
    const label = this.add
      .text(x, y - 22, content, { fontFamily: 'monospace', fontSize: '11px', color: '#d9c2ff' })
      .setOrigin(0.5)
      .setDepth(20);
    this.tweens.add({ targets: label, y: y - 44, alpha: 0, duration, ease: 'Quad.easeIn', onComplete: () => label.destroy() });
  }

  private updatePickups(): void {
    const { state, sprite } = this.player;
    this.controls.showTouchButton('swap', this.progress.weapons.length > 1);
    if (state !== 'free') return;
    const index = this.room.pickups.findIndex((p) => p.isTouching(sprite.x, sprite.y));
    if (index < 0) return;
    const [pickup] = this.room.pickups.splice(index, 1);
    pickup.destroy();
    this.progress.addWeapon(pickup.id);
    this.player.refreshWeapon();
    this.floatText(`${WEAPONS[pickup.id].name}!`, 1600);
    saveProgress(this.progress);
  }

  private showStain(): void {
    const { stain } = this.progress;
    this.stain.show(stain?.room === this.room.id ? stain : null);
  }

  private updateStain(): void {
    const { state, sprite } = this.player;
    const { stain } = this.progress;
    if (state === 'dead' || !stain || !this.stain.isTouching(sprite.x, sprite.y)) return;
    this.progress.stain = null;
    this.showStain();
    this.gainSaudade(stain.amount);
  }

  private updateDeath(delta: number): void {
    if (this.player.state !== 'dead') return;
    if (this.deadTime === 0) {
      this.progress.dropSaudade(this.room.id, this.safeSpot.x, this.safeSpot.y);
      this.showStain();
      this.deathText.setVisible(true);
      saveProgress(this.progress);
    }
    this.deadTime += delta;
    if (this.deadTime < DEATH_DELAY) return;
    this.deadTime = 0;
    this.deathText.setVisible(false);
    this.defeated.clear();
    this.player.respawn(0, 0);
    this.enterRoom(LAMP_ROOM, LAMP_TILE);
  }
}
