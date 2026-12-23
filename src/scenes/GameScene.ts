import * as Phaser from 'phaser';
import { BODY, TITLE } from '../ui/fonts';
import type { NpcId } from '../art/maceioArt';
import { audio } from '../audio/engine';
import type { TrackName } from '../audio/music';
import { Player, PLAYER_FEET } from '../entities/Player';
import { BOSS_ORDER, BOSSES, type BossId } from '../entities/Boss';
import { PowerCaster } from '../entities/PowerCaster';
import { Stain } from '../entities/Stain';
import { Controls, POWER_KEYS } from '../input/Controls';
import { FLASK_KEY, FRAGMENTS_FOUND, MEMORY_REWARD, type Progress } from '../systems/Progress';
import { AMULET_ORDER, AMULETS, DAMAGE_PER_WEAPON_LEVEL, forgeCost, FRAGMENT, MAX_WEAPON_LEVEL, MEMORIES } from '../systems/Items';
import { ABSENCE, DELAY, POWERS } from '../systems/Powers';
import { loadProgress, saveProgress } from '../systems/Save';
import { STARTERS, WEAPONS, type StarterId } from '../systems/Weapons';
import { CharacterMenu } from '../ui/CharacterMenu';
import { ChoiceMenu, type Choice } from '../ui/ChoiceMenu';
import { Dialogue } from '../ui/Dialogue';
import { Hud } from '../ui/Hud';
import { LampMenu } from '../ui/LampMenu';
import { MapScreen } from '../ui/MapScreen';
import { addLight, Ambience } from '../world/Ambience';
import { ESTRANGED, estrangement, FERREIRA_OFFER, RESIDENTS } from '../world/hub';
import { Room, type Point } from '../world/Room';
import { RIVER } from '../world/River';
import { lampTile, REGION_NAMES, ROOMS, TILE, type Region, type RoomId, type TilePosition } from '../world/rooms';
import { DETAIL, setUpCamera, VIEW } from '../ui/view';

/** Onde a jangada deixa quem começa um jogo novo. */
const FIRST_ROOM: RoomId = 'praia';
const FIRST_TILE: TilePosition = { col: 6, row: 8 };
const HURT_HIT_STOP = 60;
const PARRY_HIT_STOP = 130;
const CRITICAL_HIT_STOP = 130;
const DEATH_DELAY = 1800;
const PIT_DAMAGE = 25;
const REACH = 18;
const REGION_MUSIC: Record<Region, TrackName> = { maceio: 'orla', sertao: 'ambiente', chico: 'rio', amazonia: 'mata', pantanal: 'pantanal' };
/** Preço do contorno de cada região na Cartógrafa. */
const MAP_PRICES: Partial<Record<Region, number>> = { sertao: 120, chico: 160, amazonia: 200, pantanal: 240 };

/** O jogo em si: monta as salas, liga uma na outra e junta combate, Candeeiro e salvamento. */
export class GameScene extends Phaser.Scene {
  private progress!: Progress;
  private controls!: Controls;
  private player!: Player;
  private caster!: PowerCaster;
  private room!: Room;
  private roomName = '';
  private stain!: Stain;
  private ambience!: Ambience;
  private hud!: Hud;
  private menu!: LampMenu;
  private character!: CharacterMenu;
  private choices!: ChoiceMenu;
  private dialogue!: Dialogue;
  private map!: MapScreen;
  /** Quantas vezes o jogador já conversou com cada morador nesta sessão. */
  private readonly talks = new Map<NpcId, number>();
  private hint!: Phaser.GameObjects.Text;
  private banner!: Phaser.GameObjects.Text;
  private deathText!: Phaser.GameObjects.Text;

  /** Inimigos vencidos desde o último descanso. */
  private readonly defeated = new Set<string>();
  /** Último lugar com chão firme dos dois lados: volta de abismos e lugar da mancha. */
  private readonly safeSpot = new Phaser.Math.Vector2();
  private hitStop = 0;
  private region: Region | null = null;
  private wasInWater = false;
  /** Tempo até poder repetir o aviso de quem tenta sair sem arma. */
  private blockedTime = 0;
  private deadTime = 0;

  constructor() {
    super('game');
  }

  create({ isNew = false }: { isNew?: boolean }): void {
    this.defeated.clear();
    this.roomName = '';
    this.talks.clear();
    this.wasInWater = false;
    this.hitStop = this.deadTime = 0;
    this.progress = loadProgress();

    this.ambience = new Ambience(this);
    this.player = new Player(this, 0, 0, this.progress);
    this.caster = new PowerCaster(this, this.player, this.progress, {
      impact: (shake, hitStop) => this.impact(shake, hitStop),
      floatText: (content, duration, color) => this.floatText(content, duration, color),
      save: () => saveProgress(this.progress),
    });
    this.stain = new Stain(this);
    setUpCamera(this).startFollow(this.player.sprite, true, 1, 1, VIEW.width / 2, VIEW.height / 2);

    this.controls = new Controls(this);
    this.hud = new Hud(this, this.progress, Controls.hasTouch(this));
    this.menu = new LampMenu(this, this.progress);
    this.choices = new ChoiceMenu(this);
    this.dialogue = new Dialogue(this);
    this.map = new MapScreen(this, this.progress, Controls.hasTouch(this));
    this.character = new CharacterMenu(this, this.progress, Controls.hasTouch(this), {
      equipWeapon: (id) => {
        this.progress.equip(id);
        this.player.refreshWeapon();
        saveProgress(this.progress);
      },
      changed: () => {
        this.hud.drawSoundIcon();
        saveProgress(this.progress);
      },
      openMap: () => this.openMap(),
      quit: () => {
        this.physics.resume();
        this.scene.start('title');
      },
    });
    const text = (x: number, y: number, size: number, color: string, family = BODY) =>
      this.add.text(x, y, '', { resolution: DETAIL, fontFamily: family, fontSize: `${size}px`, color }).setOrigin(0.5).setDepth(95);
    this.hint = text(0, 0, 11.5, '#ffc65c').setDepth(84).setStroke('#0b0a12', 3);
    this.banner = text(160, 80, 16, '#e3d3b4', TITLE).setAlign('center').setScrollFactor(0).setAlpha(0);
    this.deathText = text(160, 90, 20, '#d9534f', TITLE).setScrollFactor(0).setText('VOCÊ FOI APAGADO').setVisible(false);

    this.region = null;
    if (isNew) {
      this.enterRoom(FIRST_ROOM, FIRST_TILE);
      saveProgress(this.progress);
    } else this.enterRoom(this.progress.lampRoom, lampTile(this.progress.lampRoom));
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

    if (this.updateMenus(delta)) return;
    if (this.hitStop > 0) {
      this.hitStop -= delta;
      if (this.hitStop > 0) return;
      this.physics.resume();
    }

    if (this.controls.pressed.has('menu') && this.player.state === 'free') {
      this.physics.pause();
      this.character.open();
      return;
    }
    if (this.controls.pressed.has('map') && this.player.state === 'free') {
      if (this.progress.hasMap) {
        this.physics.pause();
        this.openMap();
        return;
      }
      if (!Controls.hasTouch(this)) this.showBanner('Você ainda não tem mapa\nFale com a Cartógrafa, na orla', 1800);
    }
    this.player.onThinPlatform = this.room.isOnThinPlatform(this.player.body);
    this.controls.showTouchButton('drop', this.player.onThinPlatform || (this.player.waterSurface !== null && this.progress.dive));
    this.player.update(this.controls, delta);
    this.caster.update(this.controls, delta);
    this.updatePowerButtons();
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
    this.hud.update(this.player, this.caster);
  }

  private enterRoom(id: RoomId, at: TilePosition): void {
    if (this.roomName) this.room.destroy();
    this.room = new Room(this, id, this.player, this.progress, this.defeated);
    if (!this.progress.visited.includes(id)) this.progress.visited.push(id);
    this.player.waterSurface = null;
    this.player.isWall = this.room.isWall;
    this.player.endShot();
    this.caster.enterRoom(this.room);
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

    // Os limites da câmera contam a partir do centro da tela, e a nossa começa no canto.
    this.cameras.main.setBounds(VIEW.width / 2, VIEW.height / 2, width, height).setScroll(x - VIEW.width / 2, y - VIEW.height / 2);
    this.ambience.setRegion(region);
    this.ambience.setWide(this.room.boss !== null || region === 'maceio' || Number.isFinite(this.room.river.surface));
    // Na arena, só o silêncio até o chefe se mexer.
    if (this.room.boss) audio.setMusic();
    else audio.setMusic(REGION_MUSIC[region], ...(this.room.lamp ? (['candeeiro'] as const) : []));
    this.cameras.main.fadeIn(220, 11, 6, 8);
    this.hud.showBoss(null);
    if (name !== this.roomName) {
      this.roomName = name;
      // Ao mudar de região, o nome dela vem antes.
      if (region === this.region) this.showBanner(name, 1300);
      else this.showBanner(`${REGION_NAMES[region]}\n${name}`, 2600);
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
    if (boss.state !== 'intro' && this.player.state !== 'dead') audio.setMusic(BOSSES[boss.id].music);
    const result = boss.tryTakeHit(this.player, this.progress.damage);
    if (result) {
      this.showHit(result === 'critical', breaksPoise, hitStop);
      this.player.gainAbsence(result === 'critical' ? ABSENCE.perCritical : ABSENCE.perHit);
      this.player.mend();
      this.player.landShot();
    }
    const { echo } = this.caster;
    const echoed = echo && boss.tryTakeHit(echo, Math.round(this.progress.damage * DELAY.damage));
    if (echoed) this.showHit(echoed === 'critical', false, 30);
    if (boss.phaseTwo) audio.setIntensity(1.06);
    if (boss.health === 0) {
      this.winBossFight(boss.id);
      return;
    }
    if (boss.tryHit(this.player)) this.impact(0.012, HURT_HIT_STOP);
    this.hud.showBoss(boss.state === 'intro' ? null : boss.health / boss.maxHealth, BOSSES[boss.id].name);
  }

  private winBossFight(id: BossId): void {
    const { power, reward, again } = BOSSES[id];
    const { progress } = this;
    progress.defeatedBosses.push(id);
    let firstWin: boolean;
    if (power.key === 'frasco') {
      const flask = `${FLASK_KEY}${this.room.id}`;
      firstWin = !progress.memories.includes(flask);
      if (firstWin) {
        progress.memories.push(flask);
        this.player.flasks++;
      }
    } else {
      firstWin = !progress[power.key];
      progress[power.key] = true;
    }
    // A recompensa vale uma vez só; repetir a luta é pelo desafio.
    if (firstWin) this.gainSaudade(reward);
    else saveProgress(this.progress);
    this.hud.showBoss(null);
    audio.setMusic(REGION_MUSIC[this.room.region]);
    this.impact(0.015, 350);
    this.cameras.main.flash(500, 213, 236, 242);
    this.showBanner(firstWin ? `${power.name}\n${power.text}` : again, 4000);
  }

  private updateRiver(delta: number): void {
    const { player, room } = this;
    room.update(delta, player.sprite.x);
    const water = room.river.at(player.body);
    player.waterSurface = water === 'funda' ? room.river.surface : null;
    if (!player.isThere) return;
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
      if (result) this.player.landShot();
      if (result === 'hit' || result === 'critical') {
        this.player.mend();
        this.player.gainAbsence(result === 'critical' ? ABSENCE.perCritical : ABSENCE.perHit);
        this.showHit(result === 'critical', breaksPoise, hitStop);
      } else if (result) {
        const broken = result === 'broken';
        this.impact(broken ? 0.01 : 0.002, hitStop);
        audio.play(broken ? 'guardaAberta' : 'bloqueio', { x: enemy.sprite.x });
        this.showSparks(enemy.sprite.x - this.player.facing * 14, enemy.sprite.y, broken ? 9 : 5);
      }
      const { echo } = this.caster;
      const echoed = echo && enemy.tryTakeHit(echo, Math.round(this.progress.damage * DELAY.damage), breaksPoise);
      if (echoed === 'hit' || echoed === 'critical') this.showHit(echoed === 'critical', false, 30);
      else if (echoed) audio.play('bloqueio', { x: enemy.sprite.x, volume: 0.6 });
      if (enemy.tryHit(this.player)) this.impact(0.01, HURT_HIT_STOP);
      // Vale também para quem cai com o próprio espinho devolvido.
      if (enemy.state === 'dead' && !this.defeated.has(enemy.key)) {
        this.defeated.add(enemy.key);
        this.gainSaudade(Math.round(enemy.reward * this.progress.enemyReward));
        // Quanto mais forte o inimigo, mais certo ele deixar um fragmento.
        if (Phaser.Math.Between(1, 100) <= enemy.reward) this.gainFragment();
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
    this.cameras.main.shake(100, shake / DETAIL);
  }

  private updateGround(): void {
    const { body, sprite } = this.player;
    if (!this.player.isThere) return;
    // As paredes continuam acima da tela: ninguém passa por cima delas.
    const side = Math.sign(body.velocity.x);
    if (sprite.y < PLAYER_FEET && side !== 0 && this.room.isWall(sprite.x + side * 7, 1)) {
      sprite.x = (Math.floor((sprite.x + side * 7) / TILE) + (side < 0 ? 1 : 0)) * TILE - side * 7;
      body.setVelocityX(0);
    }
    if (sprite.y > this.room.height + 20) {
      this.player.fallIntoPit(PIT_DAMAGE, this.safeSpot.x, this.safeSpot.y);
      this.cameras.main.shake(120, 0.004);
      return;
    }
    const below = body.bottom + 4;
    const firm = this.room.hasGround(sprite.x - 12, below) && this.room.hasGround(sprite.x + 12, below);
    if (body.blocked.down && firm) this.safeSpot.set(sprite.x, sprite.y);
  }

  private updateExit(): void {
    const { body, sprite, state } = this.player;
    if (state === 'visiting') return;
    const exit = state === 'dead' ? null : this.room.exitAt(sprite.x, sprite.y);
    if (exit && exit.side === 'right' && this.room.id === 'orla' && !this.progress.armed) {
      body.reset(this.room.width - 2, sprite.y);
      if (this.time.now < this.blockedTime) return;
      this.blockedTime = this.time.now + 3000;
      this.showBanner('Você está de mãos vazias\nFale com a Ferreira, perto do forno', 2200);
      return;
    }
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
    const raft = near(room.raft, 24);
    const resident = room.residents.find((r) => near(r));
    const note = room.notes.find((n) => near(n, 22));
    const sealLever = room.seal ? (room.sealLevers.find((l) => near(l)) ?? null) : null;
    const power = near(room.power);
    const invitation = this.caster.invitation;

    this.controls.showTouchButton('interact', !!(lamp || lever || sealLever || power || door || raft || resident));
    const key = Controls.hasTouch(this) ? '☼' : 'E';
    if (this.caster.host) this.showHint({ x, y: player.sprite.y }, Controls.hasTouch(this) ? '†: atacar   »: sair' : 'J: atacar   K: sair', 50);
    else if (invitation) this.showHint(invitation, Controls.hasTouch(this) ? 'Entrar' : `${POWER_KEYS[invitation.slot]}: entrar`, 40);
    else if (power) this.showHint(power, `${key}: tocar`);
    else if (sealLever) this.showHint(sealLever, `${key}: puxar`);
    else if (lamp) this.showHint(lamp, `${key}: descansar`);
    else if (lever) this.showHint(lever, `${key}: abrir`);
    else if (door && doorData) this.showHint(door, `${key}: ${room.id === 'leito' && this.progress.defeatedBosses.includes('carranca') ? 'descer ao casco' : doorData.label}`, room.id === 'leito' ? 30 : 60);
    else if (resident) this.showHint(resident, `${key}: ${resident.id === 'radio' ? 'escutar' : 'falar'}`);
    else if (note) this.showHint(note, Controls.hasTouch(this) ? note.touch : note.keys, 32);
    else if (raft) this.showHint(raft, `${key}: viajar`, 92);
    else if (ready && room.gate && Math.abs(x - room.gate.x) < 24) {
      if (x > room.gate.x) this.showHint({ x: room.gate.x + 60, y: player.body.bottom }, 'Só abre do outro lado');
      else this.hint.setVisible(false);
    } else if (ready && room.seal && Math.abs(x - room.seal.x) < 34 && Math.abs(player.body.bottom - room.seal.y) < TILE) {
      this.showHint({ x: room.seal.x - 20, y: room.seal.y }, room.sealHint, 58);
    } else if (player.waterSurface !== null && !this.progress.dive) this.showHint({ x, y: player.body.top }, 'Fundo demais para você', 12);
    else this.hint.setVisible(false);

    if (!this.controls.pressed.has('interact')) return;
    if (power) this.awaken();
    else if (sealLever) {
      room.pullSealLever(sealLever);
      this.caster.notePull();
    }
    else if (lamp) this.restAtLamp();
    else if (lever) {
      this.progress.shortcutOpen = true;
      audio.play('portao');
      room.openGate();
      this.cameras.main.shake(400, 0.002);
      saveProgress(this.progress);
    } else if (door && doorData) {
      if (doorData.to === 'assento' && !this.progress.armed) {
        this.showBanner('Tem alguém sentado lá em cima\nNão suba de mãos vazias', 2200);
        return;
      }
      audio.play('porta');
      this.enterRoom(doorData.to, doorData.arrive);
    } else if (resident) this.talkTo(resident.id);
    else if (raft) this.openTravel();
  }

  /** Um poder da Visita desperta: primeiro o que ele sente, depois o que faz. */
  private awaken(): void {
    const { id } = this.room.power!;
    const { name, awakening, effect } = POWERS[id];
    this.physics.pause();
    this.tweens.killTweensOf(this.banner);
    this.banner.setAlpha(0);
    this.dialogue.open('...', awakening, () => {
      const first = this.progress.powers.length === 0;
      this.room.takePower();
      this.progress.addPower(id);
      this.player.absence = ABSENCE.max;
      audio.play('nivel');
      this.cameras.main.flash(500, 169, 140, 255);
      saveProgress(this.progress);
      const slot = this.progress.heldPowers.indexOf(id);
      const how = slot < 0 ? 'Escolha dois poderes no menu, em Equipamento.' : Controls.hasTouch(this) ? 'O botão dele apareceu acima dos de andar.' : `Use com ${POWER_KEYS[slot]}, ou ${slot === 0 ? 'R2' : 'R3'} no controle.`;
      const bar = first ? ['Poderes gastam Ausência, a barra violeta. Ela enche quando você acerta ou apara um golpe, e um pouco quando descansa.'] : [];
      this.dialogue.open(name, [`${effect} ${how}`, ...bar]);
    });
  }

  private updatePowerButtons(): void {
    this.progress.heldPowers.forEach((id, slot) => this.controls.showPowerButton(slot, id, id !== null && this.caster.canUse(id)));
  }

  private showHint(at: Point, text: string, above = 46): void {
    this.hint.setText(text).setPosition(Math.max(at.x, this.hint.width / 2 + 4), Math.max(30, at.y - above)).setVisible(true);
    // O nome da sala aparece primeiro, no mesmo lugar.
    this.hint.setAlpha(1 - this.banner.alpha);
  }

  /** Descansar recupera tudo e abre o menu, mas os inimigos também voltam. */
  private restAtLamp(): void {
    this.progress.lightLamp(this.room.id);
    this.player.rest();
    this.defeated.clear();
    saveProgress(this.progress);
    this.physics.pause();
    audio.play('descanso');
    this.menu.open();
  }

  /** Atualiza o menu ou a conversa que estiver aberta. Devolve true enquanto o jogo deve ficar parado. */
  private updateMenus(delta: number): boolean {
    const { character, choices, dialogue, map, menu, controls } = this;
    if (menu.isOpen) this.updateMenu();
    else if (character.isOpen) character.update(controls);
    else if (dialogue.isOpen) dialogue.update(controls, delta);
    else if (map.isOpen) map.update(controls, delta);
    else if (choices.isOpen) choices.update(controls);
    else return false;
    if (!this.scene.isActive()) return true;
    if (![menu, character, choices, dialogue, map].some((m) => m.isOpen)) this.physics.resume();
    this.hud.update(this.player, this.caster);
    return true;
  }

  private talkTo(id: NpcId): void {
    const { name, talks, service } = RESIDENTS[id];
    const count = this.talks.get(id) ?? 0;
    this.physics.pause();
    this.tweens.killTweensOf(this.banner);
    this.banner.setAlpha(0);
    if (id === 'ferreira' && !this.progress.armed) {
      this.dialogue.open(name, FERREIRA_OFFER, () => this.openStarters());
      return;
    }
    this.talks.set(id, count + 1);
    // Quem visita demais vai ficando difícil de reconhecer.
    const strange = estrangement(this.progress.visits);
    const pages = talks[Math.min(count, talks.length - 1)];
    this.dialogue.open(name, count === 0 && strange > 0 ? [ESTRANGED[id][strange - 1], ...pages] : pages, () => {
      if (service === 'forja') this.openForge();
      else if (service === 'loja') this.openShop();
      else if (service === 'mapas') this.openMapShop();
    });
  }

  /** A primeira arma: uma escolha só, confirmada numa segunda pergunta. */
  private openStarters(): void {
    this.choices.open(() => ({
      title: 'Escolha a sua arma',
      subtitle: 'Só uma. As outras ficam com ela.',
      choices: [
        ...STARTERS.map((id): Choice => {
          const { name, trait, story, damage } = WEAPONS[id];
          const choose = () => {
            this.confirmStarter(id);
            return true;
          };
          return { icon: id, label: name, value: `${damage} dano`, detail: `${story}\n${trait}`, choose };
        }),
        { label: 'Ainda não', choose: () => false },
      ],
    }));
  }

  private confirmStarter(id: StarterId): void {
    const { progress } = this;
    const { name, trait } = WEAPONS[id];
    this.choices.open(() => ({
      title: `Ficar com: ${name}?`,
      subtitle: 'Esta escolha não volta atrás.',
      choices: [
        {
          icon: id,
          label: 'Deixa eu pensar',
          detail: trait,
          choose: () => {
            this.openStarters();
            return true;
          },
        },
        {
          icon: id,
          label: 'Sim, é esta',
          detail: trait,
          choose: () => {
            progress.chooseStarter(id);
            this.player.refreshWeapon();
            audio.play('nivel');
            this.showBanner(`${name}\nAgora ela é sua`, 2800);
            saveProgress(progress);
            return false;
          },
        },
      ],
    }));
  }

  private openForge(): void {
    const { progress } = this;
    this.choices.open(() => ({
      title: 'Forja da Ferreira',
      subtitle: `Saudade: ${progress.saudade}   Fragmentos: ${progress.fragments}`,
      choices: [
        ...progress.weapons.map((id): Choice => {
          const level = progress.weaponLevels[id];
          const { name } = WEAPONS[id];
          if (level >= MAX_WEAPON_LEVEL) {
            return { icon: id, label: `${name} +${level}`, value: 'no limite', disabled: true, detail: 'O ferro comum não aguenta mais do que isso.', choose: () => true };
          }
          const cost = forgeCost(level);
          const next = Math.round((progress.damageOf(id) / (1 + level * DAMAGE_PER_WEAPON_LEVEL)) * (1 + (level + 1) * DAMAGE_PER_WEAPON_LEVEL));
          return {
            icon: id,
            label: `${name}${level ? ` +${level}` : ''}`,
            value: `${progress.damageOf(id)} > ${next} dano`,
            detail: `Custa ${cost.saudade} de Saudade e ${cost.fragments} ${cost.fragments > 1 ? 'fragmentos' : 'fragmento'}.`,
            disabled: !progress.canForge(id),
            choose: () => {
              progress.forge(id);
              audio.play('guardaAberta');
              saveProgress(progress);
              return true;
            },
          };
        }),
        { label: 'Sair', choose: () => false },
      ],
    }));
  }

  private openShop(): void {
    const { progress } = this;
    const buy = (price: number, take: () => void) => () => {
      progress.saudade -= price;
      take();
      audio.play('saudade');
      saveProgress(progress);
      return true;
    };
    this.choices.open(() => ({
      title: 'Bugigangas do Mercador',
      subtitle: `Saudade: ${progress.saudade}   Fragmentos: ${progress.fragments}`,
      choices: [
        {
          icon: 'fragmento',
          label: FRAGMENT.name,
          value: `${FRAGMENT.price}`,
          detail: 'A Ferreira usa para melhorar armas.',
          disabled: progress.saudade < FRAGMENT.price,
          choose: buy(FRAGMENT.price, () => progress.fragments++),
        },
        ...AMULET_ORDER.flatMap((id): Choice[] => {
          const { name, effect, price } = AMULETS[id];
          if (price === undefined) return [];
          const owned = progress.amulets.includes(id);
          return [
            {
              icon: id,
              label: name,
              value: owned ? 'já é seu' : `${price}`,
              detail: effect,
              disabled: owned || progress.saudade < price,
              choose: buy(price, () => progress.addAmulet(id)),
            },
          ];
        }),
        { label: 'Sair', choose: () => false },
      ],
    }));
  }

  private openMap(): void {
    this.map.open(this.room.id, this.player.sprite.x, this.player.sprite.y);
  }

  /** O mapa em si é presente; os contornos das regiões custam Saudade. */
  private openMapShop(): void {
    const { progress } = this;
    if (!progress.hasMap) {
      progress.hasMap = true;
      audio.play('nivel');
      this.showBanner(`Mapa do Avesso\n${Controls.hasTouch(this) ? 'Toque no ícone do mapa, no alto' : 'Abra com N, ou Select no controle'}`, 3200);
      saveProgress(progress);
      return;
    }
    this.choices.open(() => ({
      title: 'Papéis da Cartógrafa',
      subtitle: `Saudade: ${progress.saudade}`,
      choices: [
        ...Object.entries(MAP_PRICES).map(([key, price]): Choice => {
          const region = key as Region;
          const owned = progress.maps.includes(region);
          return {
            label: `Contorno: ${REGION_NAMES[region]}`,
            value: owned ? 'já é seu' : `${price}`,
            detail: 'Mostra as salas que você ainda não achou.',
            disabled: owned || progress.saudade < price,
            choose: () => {
              progress.saudade -= price;
              progress.maps.push(region);
              audio.play('saudade');
              saveProgress(progress);
              return true;
            },
          };
        }),
        { label: 'Sair', choose: () => false },
      ],
    }));
  }

  /** Lutas já vencidas, para repetir pelo desafio. */
  private openBosses(): void {
    this.physics.pause();
    const { progress } = this;
    this.choices.open(() => ({
      title: 'Quem você quer enfrentar?',
      subtitle: 'O que você ganhou continua seu.',
      choices: [
        ...BOSS_ORDER.filter((id) => progress.defeatedBosses.includes(id)).map((id): Choice => ({
          label: BOSSES[id].name,
          choose: () => {
            progress.defeatedBosses.splice(progress.defeatedBosses.indexOf(id), 1);
            saveProgress(progress);
            this.enterRoom(BOSSES[id].arena, BOSSES[id].arrive);
            return false;
          },
        })),
        { label: 'Ficar aqui', choose: () => false },
      ],
    }));
  }

  /** As jangadas ligam os Candeeiros já acesos. */
  private openTravel(): void {
    this.physics.pause();
    this.choices.open(() => ({
      title: 'Para onde?',
      subtitle: 'As jangadas só vão aonde há luz.',
      choices: [
        ...this.progress.lamps
          .filter((room) => room !== this.room.id)
          .map((room): Choice => ({
            label: ROOMS[room].name,
            value: REGION_NAMES[ROOMS[room].region ?? 'sertao'],
            choose: () => {
              audio.play('mergulho');
              this.enterRoom(room, lampTile(room));
              return false;
            },
          })),
        { label: 'Ficar aqui', choose: () => false },
      ],
    }));
  }

  private gainFragment(): void {
    this.progress.fragments++;
    this.time.delayedCall(350, () => this.floatText('+1 fragmento', 1100, '#8fe0d0'));
    saveProgress(this.progress);
  }

  private updateMenu(): void {
    const result = this.menu.update(this.controls);
    if (result === 'viajar') {
      this.openTravel();
      return;
    }
    if (result === 'chefe') {
      this.openBosses();
      return;
    }
    if (result === 'nivel') {
      this.player.rest();
      this.cameras.main.flash(200, 181, 140, 255);
      saveProgress(this.progress);
    }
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
      .text(x, y - 22, content, { resolution: DETAIL, fontFamily: BODY, fontSize: '12px', color })
      .setOrigin(0.5)
      .setDepth(84);
    this.tweens.add({ targets: label, y: y - 44, alpha: 0, duration, ease: 'Quad.easeIn', onComplete: () => label.destroy() });
  }

  private updatePickups(): void {
    const { state, sprite } = this.player;
    this.controls.showTouchButton('swap', this.progress.spare !== null);
    const treasure = this.room.treasures.find((t) => Phaser.Math.Distance.Between(sprite.x, sprite.y, t.x, t.y) < 16);
    if (treasure && state !== 'dead') {
      if (treasure.kind !== 'amuleto') this.progress.memories.push(treasure.key);
      this.room.take(treasure);
      if (treasure.kind === 'lembranca') {
        this.gainSaudade(MEMORY_REWARD);
        const memory = MEMORIES[treasure.key];
        if (memory) this.showBanner(`${memory.title}\nLeia em Memórias, na sua ficha`, 2600);
      } else if (treasure.kind === 'amuleto') {
        const id = treasure.amulet!;
        this.progress.addAmulet(id);
        audio.play('nivel');
        this.showBanner(`${AMULETS[id].name}\n${AMULETS[id].effect}`, 3000);
        saveProgress(this.progress);
      } else if (treasure.kind === 'fragmentos') {
        this.progress.fragments += FRAGMENTS_FOUND;
        audio.play('nivel');
        this.showBanner(`${FRAGMENTS_FOUND} Fragmentos do Avesso\nA Ferreira melhora armas com eles`, 3000);
        saveProgress(this.progress);
      } else {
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
    audio.play('nivel');
    this.showBanner(`${WEAPONS[pickup.id].name}\n${Controls.hasTouch(this) ? 'Troque com ⇄' : 'Troque com Q'}, ou veja em Armas`, 3000);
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
