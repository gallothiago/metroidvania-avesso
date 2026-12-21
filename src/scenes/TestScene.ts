import * as Phaser from 'phaser';
import { Host } from '../entities/Host';
import { Player } from '../entities/Player';
import { Stain } from '../entities/Stain';
import { WeaponPickup } from '../entities/WeaponPickup';
import { Controls } from '../input/Controls';
import { HOST_REWARD, Progress } from '../systems/Progress';
import { WEAPONS } from '../systems/Weapons';
import { Hud } from '../ui/Hud';
import { LampMenu } from '../ui/LampMenu';

const WORLD_WIDTH = 640;
const GROUND_Y = 132;
const LAMP_X = 50;
const HURT_HIT_STOP = 60;
const DEATH_DELAY = 1800;

/** Sala de teste com formas simples, para validar o combate e os controles. */
export class TestScene extends Phaser.Scene {
  private controls!: Controls;
  private player!: Player;
  private hosts!: Host[];
  private hud!: Hud;
  private menu!: LampMenu;
  private stain!: Stain;
  private pickups!: WeaponPickup[];
  private readonly progress = new Progress();
  private lampHint!: Phaser.GameObjects.Text;
  /** Último lugar com chão firme, onde a mancha fica se o jogador morrer. */
  private readonly lastGround = new Phaser.Math.Vector2(LAMP_X, GROUND_Y - 10);
  private deathText!: Phaser.GameObjects.Text;
  private hitStop = 0;
  private deadTime = 0;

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
    platforms.forEach((p, i) => {
      this.physics.add.existing(p, true);
      if (i === 0) return;
      // Plataformas finas deixam passar por baixo e só seguram quem cai nelas.
      const { checkCollision } = p.body as Phaser.Physics.Arcade.StaticBody;
      checkCollision.down = checkCollision.left = checkCollision.right = false;
    });

    // Candeeiro: ponto de descanso e de renascimento.
    this.add.rectangle(LAMP_X, GROUND_Y - 9, 3, 18, 0x8a7a5c);
    this.add.circle(LAMP_X, GROUND_Y - 22, 14, 0xffc65c, 0.18);
    this.add.circle(LAMP_X, GROUND_Y - 22, 4, 0xffc65c);

    this.player = new Player(this, LAMP_X, GROUND_Y - 12, this.progress);
    this.stain = new Stain(this);
    this.pickups = [new WeaponPickup(this, 270, 44, 'machado'), new WeaponPickup(this, 400, 72, 'lanca')];
    this.hosts = [new Host(this, 290, GROUND_Y - 14), new Host(this, 500, GROUND_Y - 14)];
    this.physics.add.collider([this.player.sprite, ...this.hosts.map((h) => h.sprite)], platforms);

    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, 180).startFollow(this.player.sprite, true);

    this.controls = new Controls(this);
    this.hud = new Hud(this, this.progress, Controls.hasTouch(this));
    this.menu = new LampMenu(this, this.progress);
    this.lampHint = this.add
      .text(LAMP_X, GROUND_Y - 46, Controls.hasTouch(this) ? 'Descansar: ☼' : 'E: descansar', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#ffc65c',
      })
      .setOrigin(0.5)
      .setDepth(12);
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
    for (const host of this.hosts) {
      host.update(this.player, delta);
      const { breaksPoise, hitStop } = this.progress.weapon;
      if (host.tryTakeHit(this.player, this.progress.damage, breaksPoise)) {
        this.impact(breaksPoise ? 0.007 : 0.003, hitStop);
        if (host.state === 'dead') this.gainSaudade(HOST_REWARD);
      }
      if (host.tryHit(this.player)) this.impact(0.01, HURT_HIT_STOP);
    }
    this.updateStain();
    this.updatePickups();
    this.updateDeath(delta);
    this.updateLamp();
    this.hud.update(this.player);
  }

  /** Congela a ação por um instante e treme a câmera, para o golpe ter peso. */
  private impact(shake: number, hitStop: number): void {
    this.hitStop = hitStop;
    this.physics.pause();
    this.cameras.main.shake(100, shake);
  }

  /** Descansar recupera tudo e abre o menu, mas os inimigos também voltam. */
  private updateLamp(): void {
    const { player } = this;
    const near = player.state === 'free' && player.body.blocked.down && Math.abs(player.sprite.x - LAMP_X) < 16;
    this.lampHint.setVisible(near);
    this.controls.showTouchButton('interact', near);
    if (!near || !this.controls.pressed.has('interact')) return;
    player.rest();
    this.hosts.forEach((h) => h.reset());
    this.physics.pause();
    this.menu.open();
  }

  private updateMenu(): void {
    if (this.menu.update(this.controls)) {
      this.player.rest();
      this.cameras.main.flash(200, 181, 140, 255);
    }
    if (!this.menu.isOpen) this.physics.resume();
    this.hud.update(this.player);
  }

  private gainSaudade(amount: number): void {
    this.progress.saudade += amount;
    this.floatText(`+${amount}`, 900);
  }

  /** Texto que sobe a partir do jogador e some. */
  private floatText(text: string, duration: number): void {
    const { x, y } = this.player.sprite;
    const label = this.add
      .text(x, y - 22, text, { fontFamily: 'monospace', fontSize: '11px', color: '#d9c2ff' })
      .setOrigin(0.5)
      .setDepth(20);
    this.tweens.add({ targets: label, y: y - 44, alpha: 0, duration, ease: 'Quad.easeIn', onComplete: () => label.destroy() });
  }

  private updatePickups(): void {
    const { state, sprite } = this.player;
    this.controls.showTouchButton('swap', this.progress.weapons.length > 1);
    if (state !== 'free') return;
    for (const pickup of this.pickups) {
      if (!pickup.collect(sprite.x, sprite.y)) continue;
      this.progress.addWeapon(pickup.id);
      this.player.refreshWeapon();
      this.floatText(`${WEAPONS[pickup.id].name}!`, 1600);
    }
  }

  private updateStain(): void {
    const { state, body, sprite } = this.player;
    if (state === 'dead') return;
    if (body.blocked.down) this.lastGround.set(sprite.x, sprite.y);
    const recovered = this.stain.collect(sprite.x, sprite.y);
    if (recovered > 0) this.gainSaudade(recovered);
  }

  private updateDeath(delta: number): void {
    if (this.player.state !== 'dead') return;
    if (this.deadTime === 0) this.stain.place(this.lastGround.x, this.lastGround.y, this.progress.dropSaudade());
    this.deadTime += delta;
    this.deathText.setVisible(true);
    if (this.deadTime < DEATH_DELAY) return;
    this.deadTime = 0;
    this.deathText.setVisible(false);
    this.player.respawn(LAMP_X, GROUND_Y - 12);
    this.hosts.forEach((h) => h.reset());
  }
}
