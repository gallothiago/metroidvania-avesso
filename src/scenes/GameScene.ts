import * as Phaser from 'phaser';
import { createFlaskArt, createHostArt, createPlayerArt, createSlashArt } from '../art/characterArt';
import { createChicoArt } from '../art/chicoArt';
import { createSertaoEnemyArt } from '../art/sertaoEnemyArt';
import { audio } from '../audio/engine';
import type { TrackName } from '../audio/music';
import { createVaqueiroArt } from '../art/vaqueiroArt';
import { createWeaponArt } from '../art/weaponArt';
import { createWorldArt } from '../art/worldArt';
import { Player, PLAYER_FEET } from '../entities/Player';
import { BOSS } from '../entities/Vaqueiro';
import { Stain } from '../entities/Stain';
import { Controls } from '../input/Controls';
import { MEMORY_REWARD, VAQUEIRO_REWARD, type Progress } from '../systems/Progress';
import { clearProgress, loadProgress, saveProgress } from '../systems/Save';
import { WEAPONS } from '../systems/Weapons';
import { Hud } from '../ui/Hud';
import { LampMenu } from '../ui/LampMenu';
import { addLight, Ambience } from '../world/Ambience';
import { Room, type Point } from '../world/Room';
import { RIVER } from '../world/River';
import { lampTile, ROOMS, TILE, type Region, type RoomId, type TilePosition } from '../world/rooms';

const HURT_HIT_STOP = 60;
const PARRY_HIT_STOP = 130;
const CRITICAL_HIT_STOP = 130;
const DEATH_DELAY = 1800;
const PIT_DAMAGE = 25;
const REACH = 18;
const REGIONS: Record<Region, { name: string; music: TrackName }> = {
  sertao: { name: 'Sertão', music: 'ambiente' },
  chico: { name: 'Velho Chico', music: 'rio' },
};

/** O jogo em si: monta as salas, liga uma na outra e junta combate, Candeeiro e salvamento. */
export class GameScene extends Phaser.Scene {
  private progress!: Progress;
  private controls!: Controls;
  private player!: Player;
  private room!: Room;
  private roomName = '';
  private stain!: Stain;
  private ambience!: Ambience;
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
  private region: Region = 'sertao';
  private wasInWater = false;
  private deadTime = 0;

  constructor() {
    super('game');
  }

  create(): void {
    this.defeated.clear();
    this.roomName = '';
    this.region = 'sertao';
    this.wasInWater = false;
    this.hitStop = this.deadTime = 0;
    this.progress = loadProgress();

    for (const create of [createWorldArt, createPlayerArt, createHostArt, createSertaoEnemyArt, createChicoArt]) create(this);
    for (const create of [createSlashArt, createFlaskArt, createWeaponArt, createVaqueiroArt]) create(this);
    this.ambience = new Ambience(this);
    this.player = new Player(this, 0, 0, this.progress);
    this.stain = new Stain(this);
    this.cameras.main.startFollow(this.player.sprite, true);

    this.controls = new Controls(this);
    this.hud = new Hud(this, this.progress, Controls.hasTouch(this));
    this.menu = new LampMenu(this, this.progress);
    const text = (x: number, y: number, size: number, color: string, family = 'monospace') =>
      this.add.text(x, y, '', { fontFamily: family, fontSize: `${size}px`, color }).setOrigin(0.5).setDepth(95);
    this.hint = text(0, 0, 10, '#ffc65c').setDepth(84);
    this.banner = text(160, 80, 16, '#e3d3b4', 'serif').setAlign('center').setScrollFactor(0).setAlpha(0);
    this.deathText = text(160, 90, 20, '#d9534f', 'serif').setScrollFactor(0).setText('VOCÊ FOI APAGADO').setVisible(false);

    this.enterRoom(this.progress.lampRoom, lampTile(this.progress.lampRoom));
  }

  update(_time: number, frameDelta: number): void {
    // Se a aba ficar parada, o tempo não dá um salto quando ela volta.
    const delta = Math.min(frameDelta, 50);
    this.controls.update();
    audio.listenerX = this.player.sprite.x;
    if (this.controls.pressed.has('mute')) {
      audio.toggleMute();
      this.hud.drawSoundIcon();
    }

    if (this.menu.isOpen) {
      this.updateMenu();
      return;
    }
    if (this.hitStop > 0) {
      this.hitStop -= delta;
      if (this.hitStop > 0) return;
      this.physics.resume();
    }

    this.player.onThinPlatform = this.room.isOnThinPlatform(this.player.body);
    this.controls.showTouchButton('drop', this.player.onThinPlatform);
    this.player.update(this.controls, delta);
    if (this.player.healed > 0) this.showHeal(this.player.healed);
    this.updateRiver(delta);
    this.updateEnemies(delta);
    this.updateBoss(delta);
    if (this.player.parried) this.showParry();
    this.updateGround();
    this.updateStain();
    this.updatePickups();
    this.updateInteraction();
    this.updateDeath(delta);
    this.updateExit();
    this.ambience.update(this.player.sprite.x, this.player.sprite.y, delta);
    this.hud.update(this.player);
  }

  private enterRoom(id: RoomId, at: TilePosition): void {
    if (this.roomName) this.room.destroy();
    this.room = new Room(this, id, this.player, this.progress, this.defeated);
    const { width, height, name, region } = this.room;
    this.physics.world.setBounds(0, 0, width, height);

    const { body } = this.player;
    const { x: vx } = body.velocity;
    const x = at.col * TILE + TILE / 2;
    const y = (at.row + 1) * TILE - PLAYER_FEET;
    body.reset(x, y);
    body.setVelocityX(vx);
    this.safeSpot.set(x, y);
    this.showStain();

    this.cameras.main.setBounds(0, 0, width, height).centerOn(x, y);
    this.ambience.setRegion(region);
    this.ambience.setWide(this.room.boss !== null);
    // Na arena, só o silêncio até o chefe se mexer.
    if (this.room.boss) audio.setMusic();
    else audio.setMusic(REGIONS[region].music, ...(this.room.lamp ? (['candeeiro'] as const) : []));
    this.cameras.main.fadeIn(220, 11, 6, 8);
    this.hud.showBoss(null);
    if (name !== this.roomName) {
      this.roomName = name;
      // Ao mudar de região, o nome dela vem antes.
      if (region === this.region) this.showBanner(name, 1300);
      else this.showBanner(`${REGIONS[region].name}\n${name}`, 2600);
      this.region = region;
    }
  }

  private showBanner(content: string, hold: number): void {
    this.tweens.killTweensOf(this.banner);
    this.banner.setText(content).setAlpha(1);
    this.tweens.add({ targets: this.banner, alpha: 0, delay: hold, duration: 700 });
  }

  /** O frasco se quebra: clarão quente, cacos e a vida recuperada. */
  private showHeal(amount: number): void {
    const { x, y } = this.player.sprite;
    this.floatText(`+${amount} vida`, 1000, '#ffc766');
    const light = addLight(this, x, y - 4, 0xffa648, 0.4, 1);
    this.tweens.killTweensOf(light);
    this.tweens.add({ targets: light, scale: 1.5, alpha: 0, duration: 550, onComplete: () => light.destroy() });
    for (let i = 0; i < 8; i++) {
      const shard = this.add.rectangle(x, y - 8, 1, 1 + (i % 2), i % 2 ? 0xffc766 : 0x9a9ca6).setDepth(83);
      const angle = (i / 8) * Math.PI * 2;
      this.tweens.add({
        targets: shard,
        x: x + Math.cos(angle) * 18,
        y: y - 6 + Math.sin(angle) * 14 + 8,
        alpha: 0,
        duration: 450,
        onComplete: () => shard.destroy(),
      });
    }
  }

  private updateBoss(delta: number): void {
    const { boss } = this.room;
    if (!boss) return;
    const wasAlive = boss.state !== 'dead';
    boss.update(this.player, delta);
    if (!wasAlive) return;
    const { breaksPoise, hitStop } = this.progress.weapon;
    if (boss.state !== 'intro' && this.player.state !== 'dead') audio.setMusic('chefe');
    const result = boss.tryTakeHit(this.player, this.progress.damage);
    if (result) {
      this.showHit(result === 'critical', breaksPoise, hitStop);
      if (boss.phaseTwo) audio.setIntensity(1.06);
    }
    if (boss.health === 0) {
      this.winBossFight();
      return;
    }
    if (boss.tryHit(this.player)) this.impact(0.012, HURT_HIT_STOP);
    this.hud.showBoss(boss.state === 'intro' ? null : boss.health / BOSS.maxHealth);
  }

  private winBossFight(): void {
    const firstWin = !this.progress.doubleJump;
    this.progress.vaqueiroDefeated = true;
    this.progress.doubleJump = true;
    // A recompensa vale uma vez só; repetir a luta é pelo desafio.
    if (firstWin) this.gainSaudade(VAQUEIRO_REWARD);
    else saveProgress(this.progress);
    this.hud.showBoss(null);
    audio.setMusic('ambiente');
    this.impact(0.015, 350);
    this.cameras.main.flash(500, 213, 236, 242);
    this.showBanner(firstWin ? 'Salto Duplo\nPule de novo no ar' : 'O Vaqueiro caiu de novo', 4000);
  }

  private updateRiver(delta: number): void {
    const { player, room } = this;
    room.river.update(delta);
    const water = player.state === 'dead' ? null : room.river.at(player.body);
    if (water === 'corre') player.drift((room.river.direction * RIVER.push * delta) / 1000);
    else if (water === 'sobe') player.lift(RIVER.lift, delta);
    if (water && !this.wasInWater) audio.play('mergulho');
    this.wasInWater = water !== null;
  }

  private updateEnemies(delta: number): void {
    const { breaksPoise, hitStop } = this.progress.weapon;
    for (const enemy of this.room.enemies) {
      enemy.update(this.player, delta);
      const result = enemy.tryTakeHit(this.player, this.progress.damage, breaksPoise);
      if (result === 'hit' || result === 'critical') this.showHit(result === 'critical', breaksPoise, hitStop);
      else if (result) {
        const broken = result === 'broken';
        this.impact(broken ? 0.01 : 0.002, hitStop);
        audio.play(broken ? 'guardaAberta' : 'bloqueio', { x: enemy.sprite.x });
        this.showSparks(enemy.sprite.x - this.player.facing * 14, enemy.sprite.y, broken ? 9 : 5);
      }
      if (enemy.tryHit(this.player)) this.impact(0.01, HURT_HIT_STOP);
      // Vale também para quem cai com o próprio espinho devolvido.
      if (enemy.state === 'dead' && !this.defeated.has(enemy.key)) {
        this.defeated.add(enemy.key);
        this.gainSaudade(enemy.reward);
      }
    }
  }

  private showHit(critical: boolean, heavy: boolean, hitStop: number): void {
    this.impact(critical ? 0.012 : heavy ? 0.007 : 0.003, critical ? CRITICAL_HIT_STOP : hitStop);
    audio.play(critical || heavy ? 'acertoPesado' : 'acerto');
  }

  /** Clarão curto e faíscas de um golpe aparado. */
  private showParry(): void {
    const { sprite, facing } = this.player;
    const x = sprite.x + facing * 12;
    const y = sprite.y - 4;
    this.showSparks(x, y, 12);
    const light = addLight(this, x, y, 0xffd98a, 0.3, 1);
    this.tweens.killTweensOf(light);
    this.tweens.add({ targets: light, scale: 1.1, alpha: 0, duration: 260, onComplete: () => light.destroy() });
    this.impact(0.006, PARRY_HIT_STOP);
    audio.play('aparo');
  }

  /** Faíscas de um golpe que parou no escudo. */
  private showSparks(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const spark = this.add.rectangle(x, y, 2, 1, i % 2 ? 0xffc766 : 0xd6d9e0).setDepth(83);
      const angle = Phaser.Math.FloatBetween(-2.6, -0.5);
      const reach = Phaser.Math.Between(8, 20);
      this.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * reach,
        y: y + Math.sin(angle) * reach,
        alpha: 0,
        duration: 260,
        onComplete: () => spark.destroy(),
      });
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
    // A porta da arena só abre depois que o chefe cai.
    const fighting = room.boss !== null && room.boss.state !== 'dead';
    const door = fighting ? null : near(room.door);
    const doorData = ROOMS[room.id].door;

    this.controls.showTouchButton('interact', !!(lamp || lever || door));
    const key = Controls.hasTouch(this) ? '☼' : 'E';
    if (lamp) this.showHint(lamp, `${key}: descansar`);
    else if (lever) this.showHint(lever, `${key}: abrir`);
    else if (door && doorData) this.showHint(door, `${key}: ${doorData.label}`, 60);
    else if (ready && room.gate && Math.abs(x - room.gate.x) < 24) {
      if (x > room.gate.x) this.showHint({ x: room.gate.x + 60, y: player.body.bottom }, 'Só abre do outro lado');
      else this.hint.setVisible(false);
    } else if (near(room.omen, 40)) this.showHint(room.omen!, 'A Carranca ainda dorme', 20);
    else this.hint.setVisible(false);

    if (!this.controls.pressed.has('interact')) return;
    if (lamp) this.restAtLamp();
    else if (lever) {
      this.progress.shortcutOpen = true;
      audio.play('portao');
      room.openGate();
      this.cameras.main.shake(400, 0.004);
      saveProgress(this.progress);
    } else if (door && doorData) {
      audio.play('porta');
      this.enterRoom(doorData.to, doorData.arrive);
    }
  }

  private showHint(at: Point, text: string, above = 46): void {
    this.hint.setText(text).setPosition(Math.max(at.x, this.hint.width / 2 + 4), at.y - above).setVisible(true);
    // O nome da sala aparece primeiro, no mesmo lugar.
    this.hint.setAlpha(1 - this.banner.alpha);
  }

  /** Descansar recupera tudo e abre o menu, mas os inimigos também voltam. */
  private restAtLamp(): void {
    this.progress.lampRoom = this.room.id;
    this.player.rest();
    this.defeated.clear();
    saveProgress(this.progress);
    this.physics.pause();
    audio.play('descanso');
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
    if (result === 'chefe') {
      this.progress.vaqueiroDefeated = false;
      saveProgress(this.progress);
      this.physics.resume();
      this.enterRoom('curral', { col: 4, row: 8 });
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
    audio.play('saudade');
    this.floatText(`+${amount}`, 900);
    saveProgress(this.progress);
  }

  /** Texto que sobe a partir do jogador e some. */
  private floatText(content: string, duration: number, color = '#d9c2ff'): void {
    const { x, y } = this.player.sprite;
    const label = this.add
      .text(x, y - 22, content, { fontFamily: 'monospace', fontSize: '11px', color })
      .setOrigin(0.5)
      .setDepth(84);
    this.tweens.add({ targets: label, y: y - 44, alpha: 0, duration, ease: 'Quad.easeIn', onComplete: () => label.destroy() });
  }

  private updatePickups(): void {
    const { state, sprite } = this.player;
    this.controls.showTouchButton('swap', this.progress.weapons.length > 1);
    const treasure = this.room.treasures.find((t) => Phaser.Math.Distance.Between(sprite.x, sprite.y, t.x, t.y) < 16);
    if (treasure && state !== 'dead') {
      this.progress.memories.push(treasure.key);
      this.room.take(treasure);
      if (treasure.kind === 'lembranca') this.gainSaudade(MEMORY_REWARD);
      else {
        this.player.flasks++;
        audio.play('nivel');
        this.showBanner('Frasco de Luz\nAgora você leva mais um', 3000);
        saveProgress(this.progress);
      }
    }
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
      audio.setMusic();
      audio.play('morte', { vary: 0 });
      saveProgress(this.progress);
    }
    this.deadTime += delta;
    if (this.deadTime < DEATH_DELAY) return;
    this.deadTime = 0;
    this.deathText.setVisible(false);
    this.defeated.clear();
    this.player.respawn(0, 0);
    this.enterRoom(this.progress.lampRoom, lampTile(this.progress.lampRoom));
  }
}
