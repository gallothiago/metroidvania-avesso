import * as Phaser from 'phaser';
import { Host } from '../entities/Host';
import { Player, PLAYER } from '../entities/Player';
import { Controls } from '../input/Controls';
import { Hud } from '../ui/Hud';

const WORLD_WIDTH = 640;
const GROUND_Y = 132;
const LAMP_X = 50;
const HIT_STOP = 60;
const DEATH_DELAY = 1800;

/** Sala de teste com formas simples, para validar o combate e os controles. */
export class TestScene extends Phaser.Scene {
  private controls!: Controls;
  private player!: Player;
  private hosts!: Host[];
  private hud!: Hud;
  private deathText!: Phaser.GameObjects.Text;
  private hitStop = 0;
  private deadTime = 0;
  private atLamp = true;

  constructor() {
    super('test');
  }

  create(): void {
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, 180);

    const platforms = [
      this.add.rectangle(WORLD_WIDTH / 2, (GROUND_Y + 180) / 2, WORLD_WIDTH, 180 - GROUND_Y, 0x3b3350),
      this.add.rectangle(180, 90, 60, 6, 0x5a4d78),
      this.add.rectangle(270, 58, 60, 6, 0x5a4d78),
      this.add.rectangle(400, 86, 80, 6, 0x5a4d78),
    ];
    platforms.forEach((p) => this.physics.add.existing(p, true));

    // Candeeiro: ponto de descanso e de renascimento.
    this.add.rectangle(LAMP_X, GROUND_Y - 9, 3, 18, 0x8a7a5c);
    this.add.circle(LAMP_X, GROUND_Y - 22, 14, 0xffc65c, 0.18);
    this.add.circle(LAMP_X, GROUND_Y - 22, 4, 0xffc65c);

    this.player = new Player(this, LAMP_X, GROUND_Y - 12);
    this.hosts = [new Host(this, 290, GROUND_Y - 14), new Host(this, 500, GROUND_Y - 14)];
    this.physics.add.collider([this.player.sprite, ...this.hosts.map((h) => h.sprite)], platforms);

    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, 180).startFollow(this.player.sprite, true);

    this.controls = new Controls(this);
    this.hud = new Hud(this);
    this.deathText = this.add
      .text(160, 70, 'VOCÊ FOI APAGADO', { fontFamily: 'serif', fontSize: '20px', color: '#d9534f' })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(95)
      .setVisible(false);
  }

  update(_time: number, frameDelta: number): void {
    // Se a aba ficar parada, o tempo não dá um salto quando ela volta.
    const delta = Math.min(frameDelta, 50);
    this.controls.update();

    if (this.hitStop > 0) {
      this.hitStop -= delta;
      if (this.hitStop > 0) return;
      this.physics.resume();
    }

    this.player.update(this.controls, delta);
    for (const host of this.hosts) {
      host.update(this.player, delta);
      if (host.tryTakeHit(this.player, PLAYER.attack.damage)) this.impact(0.003);
      if (host.tryHit(this.player)) this.impact(0.01);
    }
    this.updateLamp();
    this.updateDeath(delta);
    this.hud.update(this.player);
  }

  /** Congela a ação por um instante e treme a câmera, para o golpe ter peso. */
  private impact(shake: number): void {
    this.hitStop = HIT_STOP;
    this.physics.pause();
    this.cameras.main.shake(100, shake);
  }

  /** Chegar ao Candeeiro recupera tudo, mas os inimigos também voltam. */
  private updateLamp(): void {
    const near = this.player.state !== 'dead' && Math.abs(this.player.sprite.x - LAMP_X) < 14;
    if (near && !this.atLamp) {
      this.player.rest();
      this.hosts.forEach((h) => h.reset());
      this.cameras.main.flash(250, 255, 198, 92);
    }
    this.atLamp = near;
  }

  private updateDeath(delta: number): void {
    if (this.player.state !== 'dead') return;
    this.deadTime += delta;
    this.deathText.setVisible(true);
    if (this.deadTime < DEATH_DELAY) return;
    this.deadTime = 0;
    this.deathText.setVisible(false);
    this.player.respawn(LAMP_X, GROUND_Y - 12);
    this.hosts.forEach((h) => h.reset());
    this.atLamp = true;
  }
}
