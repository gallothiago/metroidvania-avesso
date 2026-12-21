import * as Phaser from 'phaser';
import { Controls } from '../input/Controls';

const WORLD_WIDTH = 640;
const SPEED = 110;
const JUMP_SPEED = 290;

/** Sala de teste com formas simples, só para validar tela, física e controles. */
export class TestScene extends Phaser.Scene {
  private controls!: Controls;
  private player!: Phaser.GameObjects.Rectangle;

  constructor() {
    super('test');
  }

  create(): void {
    const platforms = [
      this.add.rectangle(WORLD_WIDTH / 2, 170, WORLD_WIDTH, 20, 0x3b3350),
      this.add.rectangle(170, 125, 60, 8, 0x5a4d78),
      this.add.rectangle(270, 90, 60, 8, 0x5a4d78),
      this.add.rectangle(420, 120, 90, 8, 0x5a4d78),
    ];
    platforms.forEach((p) => this.physics.add.existing(p, true));

    this.player = this.add.rectangle(60, 140, 12, 20, 0xe0c38a);
    this.physics.add.existing(this.player);
    this.body.setCollideWorldBounds(true);
    this.physics.add.collider(this.player, platforms);

    this.physics.world.setBounds(0, 0, WORLD_WIDTH, 180);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, 180).startFollow(this.player, true);

    this.controls = new Controls(this);
  }

  update(): void {
    this.controls.update();
    this.body.setVelocityX(this.controls.moveX * SPEED);
    if (this.controls.jumpPressed && this.body.blocked.down) {
      this.body.setVelocityY(-JUMP_SPEED);
    }
  }

  private get body(): Phaser.Physics.Arcade.Body {
    return this.player.body as Phaser.Physics.Arcade.Body;
  }
}
