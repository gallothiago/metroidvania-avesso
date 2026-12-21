import * as Phaser from 'phaser';

type Action = 'left' | 'right' | 'jump';

const DEADZONE = 0.3;

/** Junta teclado, controle externo e toque numa única leitura por quadro. */
export class Controls {
  /** -1 (esquerda), 0 (parado) ou 1 (direita). */
  moveX = 0;
  /** Verdadeiro só no quadro em que o pulo foi apertado. */
  jumpPressed = false;

  private jumpHeld = false;
  private readonly keys: Record<string, Phaser.Input.Keyboard.Key>;
  private readonly touchButtons: { action: Action; zone: Phaser.GameObjects.Arc }[] = [];

  constructor(private readonly scene: Phaser.Scene) {
    this.keys = scene.input.keyboard!.addKeys('LEFT,RIGHT,UP,A,D,W,SPACE') as Record<
      string,
      Phaser.Input.Keyboard.Key
    >;

    if (scene.sys.game.device.input.touch) {
      this.addTouchButton('left', 28, 152, '<');
      this.addTouchButton('right', 76, 152, '>');
      this.addTouchButton('jump', 290, 150, '^');
    }
  }

  update(): void {
    const k = this.keys;
    const pad = this.scene.input.gamepad?.getAll().find((p) => p?.connected);
    const stickX = pad?.leftStick.x ?? 0;

    const left = k.LEFT.isDown || k.A.isDown || !!pad?.left || stickX < -DEADZONE || this.touching('left');
    const right = k.RIGHT.isDown || k.D.isDown || !!pad?.right || stickX > DEADZONE || this.touching('right');
    const jump = k.SPACE.isDown || k.UP.isDown || k.W.isDown || !!pad?.A || this.touching('jump');

    this.moveX = Number(right) - Number(left);
    this.jumpPressed = jump && !this.jumpHeld;
    this.jumpHeld = jump;
  }

  private addTouchButton(action: Action, x: number, y: number, label: string): void {
    const zone = this.scene.add.circle(x, y, 21, 0xffffff, 0.15).setScrollFactor(0).setDepth(100);
    this.scene.add
      .text(x, y, label, { fontFamily: 'monospace', fontSize: '16px' })
      .setOrigin(0.5)
      .setAlpha(0.6)
      .setScrollFactor(0)
      .setDepth(101);
    this.touchButtons.push({ action, zone });
  }

  /** Lê a posição de cada dedo, para dar para deslizar de um botão ao outro. */
  private touching(action: Action): boolean {
    return this.touchButtons.some(
      (b) =>
        b.action === action &&
        this.scene.input.manager.pointers.some(
          (p) => p.isDown && Phaser.Math.Distance.Between(p.x, p.y, b.zone.x, b.zone.y) <= b.zone.radius,
        ),
    );
  }
}
