import * as Phaser from 'phaser';

export type Action = 'jump' | 'attack' | 'dodge';
type Button = Action | 'left' | 'right';

const DEADZONE = 0.3;
const BUTTON_RADIUS = 21;
const ACTIONS: Action[] = ['jump', 'attack', 'dodge'];

/** Junta teclado, mouse, controle externo e toque numa única leitura por quadro. */
export class Controls {
  /** -1 (esquerda), 0 (parado) ou 1 (direita). */
  moveX = 0;
  /** Ações apertadas exatamente neste quadro. */
  readonly pressed = new Set<Action>();

  private readonly held = new Set<Action>();
  private readonly keys: Record<string, Phaser.Input.Keyboard.Key>;
  private readonly touchButtons: { button: Button; x: number; y: number }[] = [];

  constructor(private readonly scene: Phaser.Scene) {
    this.keys = scene.input.keyboard!.addKeys('LEFT,RIGHT,UP,A,D,W,SPACE,J,K,SHIFT') as Record<
      string,
      Phaser.Input.Keyboard.Key
    >;

    if (Controls.hasTouch(scene)) {
      this.addTouchButton('left', 26, 156, '<');
      this.addTouchButton('right', 72, 156, '>');
      this.addTouchButton('dodge', 204, 156, '»');
      this.addTouchButton('jump', 249, 156, '^');
      this.addTouchButton('attack', 294, 156, '†');
    }
  }

  static hasTouch(scene: Phaser.Scene): boolean {
    return scene.sys.game.device.input.touch;
  }

  update(): void {
    const k = this.keys;
    const pad = this.scene.input.gamepad?.getAll().find((p) => p?.connected);
    const stickX = pad?.leftStick.x ?? 0;

    const left = k.LEFT.isDown || k.A.isDown || !!pad?.left || stickX < -DEADZONE || this.touching('left');
    const right = k.RIGHT.isDown || k.D.isDown || !!pad?.right || stickX > DEADZONE || this.touching('right');
    this.moveX = Number(right) - Number(left);

    const down: Record<Action, boolean> = {
      jump: k.SPACE.isDown || k.UP.isDown || k.W.isDown || !!pad?.A || this.touching('jump'),
      attack: k.J.isDown || !!pad?.X || this.touching('attack') || this.mouseAttack(),
      dodge: k.K.isDown || k.SHIFT.isDown || !!pad?.B || this.touching('dodge'),
    };

    this.pressed.clear();
    for (const action of ACTIONS) {
      if (down[action] && !this.held.has(action)) this.pressed.add(action);
      if (down[action]) this.held.add(action);
      else this.held.delete(action);
    }
  }

  private mouseAttack(): boolean {
    const mouse = this.scene.input.mousePointer;
    return mouse.leftButtonDown() && !mouse.wasTouch && !this.touchButtons.some((b) => this.isOver(mouse, b));
  }

  private addTouchButton(button: Button, x: number, y: number, label: string): void {
    this.scene.add.circle(x, y, BUTTON_RADIUS, 0xffffff, 0.15).setScrollFactor(0).setDepth(100);
    this.scene.add
      .text(x, y, label, { fontFamily: 'monospace', fontSize: '16px' })
      .setOrigin(0.5)
      .setAlpha(0.7)
      .setScrollFactor(0)
      .setDepth(101);
    this.touchButtons.push({ button, x, y });
  }

  /** Lê a posição de cada dedo, para dar para deslizar de um botão ao outro. */
  private touching(button: Button): boolean {
    return this.touchButtons.some(
      (b) => b.button === button && this.scene.input.manager.pointers.some((p) => p.isDown && this.isOver(p, b)),
    );
  }

  private isOver(pointer: Phaser.Input.Pointer, button: { x: number; y: number }): boolean {
    return Phaser.Math.Distance.Between(pointer.x, pointer.y, button.x, button.y) <= BUTTON_RADIUS;
  }
}
