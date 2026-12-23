import * as Phaser from 'phaser';
import { INTOCADO, SLASH } from '../art/characterArt';
import { artScale } from '../art/imagens';
import { audio } from '../audio/engine';
import type { Controls } from '../input/Controls';
import { DELAY, POWERS, SHADOW, VISIT, VOICE, type PowerId } from '../systems/Powers';
import type { Progress } from '../systems/Progress';
import { addLight } from '../world/Ambience';
import type { Room } from '../world/Room';
import type { Enemy } from './Enemy';
import { bodyArea } from './geometry';
import { LOANS, type EnemyKind } from './Kinds';
import type { Player, Striker } from './Player';

/** O que os poderes pedem à cena. */
interface Stage {
  impact(shake: number, hitStop: number): void;
  floatText(content: string, duration: number, color: string): void;
  /** Algo que fica salvo mudou. */
  save(): void;
}

/** O que o jogador fazia num instante, para a sombra repetir depois. */
interface Moment {
  time: number;
  x: number;
  y: number;
  facing: number;
  frame: string | number;
  visible: boolean;
  area: Phaser.Geom.Rectangle | null;
  swingId: number;
  /** Puxou uma alavanca aqui? */
  pulled: boolean;
}

/** A sombra que chega um segundo depois, e que bate por conta própria. */
class Echo implements Striker {
  attackArea: Phaser.Geom.Rectangle | null = null;
  swingId = 0;
  facing = 1;
  time = 0;
  readonly past: Moment[] = [];
  readonly slash: Phaser.GameObjects.Image;

  constructor(
    readonly sprite: Phaser.GameObjects.Sprite,
    scene: Phaser.Scene,
  ) {
    this.slash = scene.add.image(0, 0, SLASH).setDepth(12).setTint(0xa98cff).setVisible(false);
  }

  destroy(): void {
    this.sprite.destroy();
    this.slash.destroy();
  }
}

const VIOLET = 0xa98cff;
const VIOLET_TEXT = '#c3a8ff';
const PRESSES = ['power1', 'power2'] as const;

/** Usa os poderes da Visita: entra em inimigos, deixa e chama a sombra, guarda e solta vozes. */
export class PowerCaster {
  /** Em quem o jogador está agora. */
  host: Enemy | null = null;
  /** A voz guardada, que vai com ele de sala em sala. */
  voice: EnemyKind | null = null;
  private room!: Room;
  /** A Sombra Atrasada, enquanto dura. */
  echo: Echo | null = null;
  private pulled = false;
  private readonly struck = new Set<Enemy>();
  private hostLight: Phaser.GameObjects.Image | null = null;
  private shadow: { x: number; y: number; facing: number; parts: (Phaser.GameObjects.Image | Phaser.GameObjects.Sprite)[] } | null = null;
  private bait: { x: number; y: number; left: number; next: number; kind: EnemyKind; light: Phaser.GameObjects.Image } | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Player,
    private readonly progress: Progress,
    private readonly stage: Stage,
  ) {}

  /** A sombra e a isca ficam na sala em que foram deixadas; só a voz guardada passa adiante. */
  enterRoom(room: Room): void {
    this.room = room;
    this.host = null;
    this.hostLight?.destroy();
    this.hostLight = null;
    this.dropShadow();
    this.endBait();
    this.endEcho();
  }

  get hasShadow(): boolean {
    return this.shadow !== null;
  }

  canUse(id: PowerId): boolean {
    if (id === 'visita' && this.host) return true;
    if (id === 'sombra' && this.shadow) return true;
    if (id === 'voz' && !this.voice) return true;
    return this.player.absence >= POWERS[id].cost;
  }

  /** O espaço em que está a Visita e quem dá para visitar agora, para a cena mostrar a dica. */
  get invitation(): { slot: number; x: number; y: number } | null {
    const slot = this.progress.heldPowers.indexOf('visita');
    if (slot < 0 || this.host || !this.canUse('visita')) return null;
    const target = this.findOpenEnemy()?.sprite ?? (this.isBossOpen ? this.room.boss!.sprite : null);
    return target && { slot, x: target.x, y: target.y };
  }

  update(controls: Controls, delta: number): void {
    PRESSES.forEach((press, slot) => {
      const id = this.progress.heldPowers[slot];
      if (id && controls.pressed.has(press)) this.use(id);
    });
    if (this.host) this.updateVisit(this.host, controls, delta);
    this.updateBait(delta);
    this.updateEcho(delta);
  }

  private use(id: PowerId): void {
    const { player } = this;
    if (player.state === 'dead') return;
    if (this.host) {
      // Lá dentro, só dá para sair.
      if (id === 'visita') this.leave();
      return;
    }
    if (id === 'sombra' && this.shadow) {
      this.returnToShadow();
      return;
    }
    if (player.state !== 'free' && player.state !== 'attack') return;
    if (id === 'voz' && !this.voice) this.listen();
    else if (player.absence < POWERS[id].cost) this.refuse('Falta Ausência');
    else if (id === 'visita') this.visit();
    else if (id === 'sombra') this.leaveShadow();
    else if (id === 'atraso') this.startEcho();
    else this.speak();
  }

  private refuse(reason: string): void {
    audio.play('negado');
    this.stage.floatText(reason, 900, '#a59c94');
  }

  // ---------------------------------------------------------------- Visita

  private findOpenEnemy(): Enemy | null {
    const { x, y } = this.player.sprite;
    const near = (e: Enemy) => Phaser.Math.Distance.Between(x, y, e.sprite.x, e.sprite.y);
    const open = this.room.enemies.filter((e) => e.canBeVisited && near(e) <= VISIT.reach);
    return open.sort((a, b) => near(a) - near(b))[0] ?? null;
  }

  private get isBossOpen(): boolean {
    const { boss } = this.room;
    return !!boss?.canBeVisited && Math.abs(boss.sprite.x - this.player.sprite.x) <= VISIT.reach + 20;
  }

  private visit(): void {
    const { player } = this;
    if (this.isBossOpen) {
      const { boss } = this.room;
      player.absence -= POWERS.visita.cost;
      this.countVisit();
      this.burst(boss!.sprite.x, player.sprite.y - 6);
      boss!.suffer(VISIT.boss);
      player.appear(player.sprite.x, player.sprite.y, VISIT.invulnerable);
      this.stage.impact(0.014, 160);
      return;
    }
    const target = this.findOpenEnemy();
    if (!target) {
      this.refuse('Ninguém com a guarda aberta');
      return;
    }
    player.absence -= VISIT.entry;
    this.countVisit();
    this.burst(player.sprite.x, player.sprite.y);
    player.enterBody();
    target.enter();
    this.host = target;
    this.struck.clear();
    this.hostLight = addLight(this.scene, target.sprite.x, target.sprite.y, VIOLET, 0.8, 0.8);
    this.stage.impact(0.008, 120);
  }

  private countVisit(): void {
    this.progress.visits++;
    audio.play('visita');
    this.stage.save();
  }

  private updateVisit(host: Enemy, controls: Controls, delta: number): void {
    const { player, room } = this;
    const { pressed } = controls;
    player.absence = Math.max(0, player.absence - (VISIT.drain * delta) / 1000);
    host.drive(controls.moveX, controls.moveY, pressed.has('attack'), delta);
    player.ride(host.sprite.x, host.body.bottom, host.direction);
    this.hostLight?.setPosition(host.sprite.x, host.sprite.y);

    const area = host.borrowedArea;
    if (!area) this.struck.clear();
    else {
      for (const other of room.enemies) {
        if (other === host || other.state === 'dead' || this.struck.has(other)) continue;
        if (!Phaser.Geom.Intersects.RectangleToRectangle(area, bodyArea(other.body))) continue;
        this.struck.add(other);
        other.suffer(player, Math.round(host.loan.damage * VISIT.damage));
        audio.play('acertoPesado', { x: other.sprite.x });
        this.stage.impact(0.008, 90);
      }
    }
    room.greet(host.sprite.x);
    if (pressed.has('dodge') || player.absence === 0) this.leave();
  }

  private leave(): void {
    const { host, player } = this;
    if (!host) return;
    this.host = null;
    this.hostLight?.destroy();
    this.hostLight = null;
    host.leave(VISIT.leaving);
    player.leaveBody(VISIT.invulnerable);
    this.burst(player.sprite.x, player.sprite.y);
    audio.play('visita', { rate: 1.35, volume: 0.8 });
    this.stage.impact(0.008, 90);
  }

  // ---------------------------------------------------------------- Sombra Queimada

  private leaveShadow(): void {
    const { player, scene } = this;
    const { x, y, frame } = player.sprite;
    player.absence -= POWERS.sombra.cost;
    const scale = artScale(INTOCADO);
    const shape = (grow: number) =>
      scene.add
        .sprite(x, y, INTOCADO, frame.name)
        .setDisplayOrigin(player.sprite.displayOriginX, player.sprite.displayOriginY)
        .setScale(scale * grow)
        .setFlipX(player.facing < 0)
        .setTintMode(Phaser.TintModes.FILL);
    // Contorno em brasa e o corpo preto por cima, colados na parede do fundo.
    const ember = shape(1.1).setTint(0xff7a3c).setAlpha(0.55).setDepth(3);
    const body = shape(1).setTint(0x050308).setAlpha(0.95).setDepth(4);
    scene.tweens.add({ targets: ember, alpha: 0.25, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.shadow = { x, y, facing: player.facing, parts: [ember, body, addLight(scene, x, y, 0xff6a2c, 0.5, 0.6)] };
    audio.play('queimada', { volume: 0.7, rate: 1.3 });
  }

  private returnToShadow(): void {
    const { player, room } = this;
    const { x, y, facing } = this.shadow!;
    this.scorch(player.sprite.x, player.sprite.y);
    player.facing = facing;
    player.appear(x, y, SHADOW.invulnerable);
    this.dropShadow();
    this.scorch(x, y);
    for (const enemy of room.enemies) {
      if (enemy.state !== 'dead' && Phaser.Math.Distance.Between(x, y, enemy.sprite.x, enemy.sprite.y) <= SHADOW.radius) enemy.suffer(player, SHADOW.damage);
    }
    audio.play('sombra');
    this.stage.impact(0.006, 70);
  }

  private dropShadow(): void {
    if (!this.shadow) return;
    this.scene.tweens.killTweensOf(this.shadow.parts);
    this.shadow.parts.forEach((p) => p.destroy());
    this.shadow = null;
  }

  /** Brasas que sobem de onde a sombra pegou fogo. */
  private scorch(x: number, y: number): void {
    const { scene } = this;
    for (let i = 0; i < 12; i++) {
      const ember = scene.add.rectangle(x + Phaser.Math.Between(-7, 7), y + Phaser.Math.Between(-10, 10), 1, 1 + (i % 2), i % 3 ? 0xff7a3c : 0x050308).setDepth(83);
      scene.tweens.add({ targets: ember, y: ember.y - Phaser.Math.Between(12, 30), alpha: 0, duration: Phaser.Math.Between(300, 620), onComplete: () => ember.destroy() });
    }
  }

  // ---------------------------------------------------------------- Sombra Atrasada

  private startEcho(): void {
    const { player, scene } = this;
    player.absence -= POWERS.atraso.cost;
    this.endEcho();
    const { x, y } = player.sprite;
    const sprite = scene.add.sprite(x, y, INTOCADO, 0).setScale(artScale(INTOCADO)).setDepth(9).setTint(0x3a2470).setTintMode(Phaser.TintModes.FILL).setAlpha(0);
    this.echo = new Echo(sprite, scene);
    this.burst(x, y);
    audio.play('sombraSolta', { rate: 1.3 });
  }

  /** A cena avisa que o jogador puxou uma alavanca. */
  notePull(): void {
    this.pulled = true;
  }

  private updateEcho(delta: number): void {
    const { echo, player, room } = this;
    const pulled = this.pulled;
    this.pulled = false;
    if (!echo) return;
    echo.time += delta;
    if (echo.time < DELAY.duration) {
      const { x, y, frame, visible } = player.sprite;
      echo.past.push({ time: echo.time, x, y, facing: player.facing, frame: frame.name, visible, area: player.attackArea, swingId: player.swingId, pulled });
    }
    let now: Moment | undefined;
    while (echo.past[0] && echo.past[0].time <= echo.time - DELAY.lag) {
      now = echo.past.shift()!;
      if (now.pulled) room.pullSealLever(now);
    }
    if (!now) {
      echo.attackArea = null;
      if (echo.time >= DELAY.duration && echo.past.length === 0) this.endEcho();
      return;
    }
    const { sprite, slash } = echo;
    echo.attackArea = now.visible ? now.area : null;
    echo.swingId = now.swingId;
    echo.facing = now.facing;
    // O fim dela treme, para avisar.
    const fading = echo.time > DELAY.duration - 700 ? 0.35 : 0.8;
    sprite
      .setPosition(now.x, now.y)
      .setFrame(now.frame)
      .setFlipX(now.facing < 0)
      .setDisplayOrigin(player.sprite.displayOriginX, player.sprite.displayOriginY)
      .setAlpha(now.visible ? fading : 0);
    const { area } = now;
    slash.setVisible(echo.attackArea !== null);
    if (area) slash.setPosition(area.centerX, area.centerY).setScale((now.facing * area.width) / 60, area.height / 60).setAlpha(0.8);
  }

  private endEcho(): void {
    this.echo?.destroy();
    this.echo = null;
  }

  // ---------------------------------------------------------------- Voz Emprestada

  private listen(): void {
    const { x, y } = this.player.sprite;
    const near = (e: Enemy) => Phaser.Math.Distance.Between(x, y, e.sprite.x, e.sprite.y);
    const heard = this.room.enemies.filter((e) => e.state !== 'dead' && near(e) <= VOICE.listen).sort((a, b) => near(a) - near(b))[0];
    const boss = this.room.boss;
    if (!heard && boss?.lends && boss.state !== 'dead' && Math.abs(boss.sprite.x - x) <= VOICE.listen) {
      this.voice = boss.lends;
      this.playVoice(boss.lends, boss.sprite.x, 0.7);
      this.rings(boss.sprite.x, y, { x, y });
      this.stage.floatText('Você guardou uma das vozes dele', 1800, VIOLET_TEXT);
      return;
    }
    if (!heard) {
      this.refuse('Ninguém por perto para ouvir');
      return;
    }
    this.voice = heard.kind;
    this.playVoice(heard.kind, heard.sprite.x, 0.7);
    this.rings(heard.sprite.x, heard.sprite.y, { x, y });
    this.stage.floatText(`Você guardou a voz de ${LOANS[heard.kind].name}`, 1800, VIOLET_TEXT);
  }

  private speak(): void {
    const { player, room } = this;
    const { x, y } = player.sprite;
    const kind = this.voice!;
    player.absence -= POWERS.voz.cost;
    this.voice = null;
    this.endBait();
    this.bait = { x, y, left: VOICE.duration, next: 0, kind, light: addLight(this.scene, x, y, VIOLET, 0.7, 0.7) };
    if (room.answer(kind, x, VOICE.door) || room.boss?.hear?.(x)) this.stage.impact(0.006, 80);
  }

  private updateBait(delta: number): void {
    const { bait, room } = this;
    if (!bait) return;
    bait.left -= delta;
    bait.next -= delta;
    if (bait.left <= 0) {
      this.endBait();
      return;
    }
    if (bait.next <= 0) {
      bait.next = 1100;
      this.playVoice(bait.kind, bait.x);
      this.rings(bait.x, bait.y);
    }
    for (const enemy of room.enemies) {
      if (Phaser.Math.Distance.Between(bait.x, bait.y, enemy.sprite.x, enemy.sprite.y) <= VOICE.call) enemy.hear(bait.x, bait.y, 400);
    }
  }

  private endBait(): void {
    this.bait?.light.destroy();
    this.bait = null;
  }

  private playVoice(kind: EnemyKind, x: number, volume = 1): void {
    const { effect, rate } = LOANS[kind].voice;
    audio.play(effect, { x, rate: rate * 0.92, volume });
  }

  // ---------------------------------------------------------------- Efeitos

  /** Ondas de som. Com destino, elas viajam até ele. */
  private rings(x: number, y: number, to?: { x: number; y: number }): void {
    const { scene } = this;
    for (let i = 0; i < 3; i++) {
      const ring = scene.add.circle(x, y, 9).setStrokeStyle(1, VIOLET, 0.9).setDepth(83).setScale(to ? 1.6 : 0.4).setAlpha(0);
      scene.tweens.add({
        targets: ring,
        ...(to ?? {}),
        scale: to ? 0.3 : 3.4,
        alpha: { from: 0.9, to: 0 },
        delay: i * 130,
        duration: to ? 420 : 700,
        onComplete: () => ring.destroy(),
      });
    }
  }

  /** Clarão violeta de quem entra ou sai de um corpo. */
  private burst(x: number, y: number): void {
    const { scene } = this;
    const light = addLight(scene, x, y, VIOLET, 0.4, 1);
    scene.tweens.killTweensOf(light);
    scene.tweens.add({ targets: light, scale: 1.3, alpha: 0, duration: 420, onComplete: () => light.destroy() });
    this.rings(x, y);
  }
}
