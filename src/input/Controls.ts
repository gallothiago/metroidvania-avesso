import * as Phaser from 'phaser';

export type CombatAction = 'jump' | 'attack' | 'dodge' | 'flask' | 'parry' | 'drop';
export type Action = CombatAction | 'swap' | 'weapon1' | 'weapon2' | 'weapon3' | 'mute' | 'menu' | 'map' | 'interact' | 'confirm' | 'up' | 'down' | 'left' | 'right';
type Button = CombatAction | 'swap' | 'interact' | 'left' | 'right';

const DEADZONE = 0.3;
/** Para descer, o analógico precisa ir bem para baixo, e não só um pouco torto. */
const STICK_DOWN = 0.6;
const BUTTON_RADIUS = 21;
const ACTIONS: Action[] = ['jump', 'attack', 'dodge', 'flask', 'parry', 'drop', 'swap', 'weapon1', 'weapon2', 'weapon3', 'mute', 'menu', 'map', 'interact', 'confirm', 'up', 'down', 'left', 'right'];

/** Canto do ícone de som, no alto à direita. */
export const SOUND_ICON = { x: 306, y: 32 };
/** Ícone que abre a ficha do personagem, ao lado do som. */
export const MENU_ICON = { x: 281, y: 32 };
/** Ícone do mapa, que aparece depois que a Cartógrafa o entrega. */
export const MAP_ICON = { x: 256, y: 32 };
const ICONS = [SOUND_ICON, MENU_ICON, MAP_ICON];
const ICON_REACH = 12;

interface Point {
  x: number;
  y: number;
}

function isOverIcon(icon: Point, { x, y }: Point): boolean {
  return Math.abs(x - icon.x) <= ICON_REACH && Math.abs(y - icon.y) <= ICON_REACH;
}

interface TouchButton {
  button: Button;
  x: number;
  y: number;
  parts: (Phaser.GameObjects.Arc | Phaser.GameObjects.Text)[];
}

/** Junta teclado, mouse, controle externo e toque numa única leitura por quadro. */
export class Controls {
  /** -1 (esquerda), 0 (parado) ou 1 (direita). */
  moveX = 0;
  /** -1 (para cima), 0 ou 1 (para baixo). Usado na água e no mapa. */
  moveY = 0;
  /** Ações apertadas exatamente neste quadro. */
  readonly pressed = new Set<Action>();
  /** Onde o dedo ou o mouse encostou exatamente neste quadro, ou null. Usado pelos menus. */
  tap: Point | null = null;

  /** Guardado por evento, porque uma batida rápida pode começar e acabar entre dois quadros. */
  private nextTap: Point | null = null;
  private readonly held = new Set<Action>();
  private readonly keys: Record<string, Phaser.Input.Keyboard.Key>;
  private readonly touchButtons: TouchButton[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    /** Fora do jogo em si, os botões de toque só atrapalham. */
    withTouchButtons = true,
  ) {
    this.keys = scene.input.keyboard!.addKeys('LEFT,RIGHT,UP,DOWN,A,D,W,S,SPACE,ENTER,J,K,L,E,Q,F,M,N,I,TAB,ESC,SHIFT,ONE,TWO,THREE') as Record<
      string,
      Phaser.Input.Keyboard.Key
    >;

    scene.input.on('pointerdown', ({ x, y }: Phaser.Input.Pointer) => (this.nextTap = { x, y }));

    if (withTouchButtons && Controls.hasTouch(scene)) {
      this.addTouchButton('left', 26, 156, '<');
      this.addTouchButton('right', 72, 156, '>');
      this.addTouchButton('interact', 294, 110, '☼');
      this.addTouchButton('flask', 116, 156, '+');
      this.addTouchButton('swap', 160, 156, '⇄');
      this.addTouchButton('dodge', 204, 156, '»');
      this.addTouchButton('drop', 204, 110, 'v');
      this.addTouchButton('parry', 249, 110, '◊');
      this.addTouchButton('jump', 249, 156, '^');
      this.addTouchButton('attack', 294, 156, '†');
    }
  }

  static hasTouch(scene: Phaser.Scene): boolean {
    return scene.sys.game.device.input.touch;
  }

  /** Mostra um botão de toque só quando ele serve para algo. */
  showTouchButton(button: 'interact' | 'swap' | 'drop', visible: boolean): void {
    const found = this.touchButtons.find((b) => b.button === button);
    found?.parts.forEach((p) => p.setVisible(visible));
  }

  update(): void {
    this.tap = this.nextTap;
    this.nextTap = null;
    const k = this.keys;
    const pad = this.scene.input.gamepad?.getAll().find((p) => p?.connected);
    const stickX = pad?.leftStick.x ?? 0;
    const stickY = pad?.leftStick.y ?? 0;

    const left = k.LEFT.isDown || k.A.isDown || !!pad?.left || stickX < -DEADZONE || this.touching('left');
    const right = k.RIGHT.isDown || k.D.isDown || !!pad?.right || stickX > DEADZONE || this.touching('right');
    this.moveX = Number(right) - Number(left);

    const onIcon = (icon: Point) => this.tap !== null && isOverIcon(icon, this.tap);

    const jump = k.SPACE.isDown || k.UP.isDown || k.W.isDown || !!pad?.A || this.touching('jump');
    const aimingDown = k.DOWN.isDown || k.S.isDown || !!pad?.down || stickY > STICK_DOWN;
    const down: Record<Action, boolean> = {
      jump,
      // Baixo e pulo juntos, ou o botão próprio do toque.
      drop: (aimingDown && jump) || this.touching('drop'),
      parry: k.L.isDown || (pad?.L2 ?? 0) > 0.4 || (pad?.R2 ?? 0) > 0.4 || this.touching('parry') || this.mouseParry(),
      attack: k.J.isDown || !!pad?.X || this.touching('attack') || this.mouseAttack(),
      dodge: k.K.isDown || k.SHIFT.isDown || !!pad?.B || this.touching('dodge'),
      flask: k.F.isDown || !!pad?.L1 || this.touching('flask'),
      weapon1: k.ONE.isDown,
      weapon2: k.TWO.isDown,
      weapon3: k.THREE.isDown,
      mute: k.M.isDown || onIcon(SOUND_ICON),
      // O 9 é o botão Start ou Options.
      menu: k.TAB.isDown || k.I.isDown || k.ESC.isDown || !!pad?.buttons[9]?.pressed || onIcon(MENU_ICON),
      // O 8 é o botão Select ou Share.
      map: k.N.isDown || !!pad?.buttons[8]?.pressed || onIcon(MAP_ICON),
      swap: k.Q.isDown || !!pad?.R1 || this.touching('swap'),
      interact: k.E.isDown || !!pad?.Y || this.touching('interact'),
      confirm: k.SPACE.isDown || k.ENTER.isDown || k.J.isDown || !!pad?.A,
      up: k.UP.isDown || k.W.isDown || !!pad?.up || stickY < -DEADZONE,
      left,
      right,
      down: k.DOWN.isDown || k.S.isDown || !!pad?.down || stickY > DEADZONE,
    };

    this.moveY = Number(down.down || this.touching('drop')) - Number(down.up || down.jump);

    this.pressed.clear();
    for (const action of ACTIONS) {
      if (down[action] && !this.held.has(action)) this.pressed.add(action);
      if (down[action]) this.held.add(action);
      else this.held.delete(action);
    }
  }

  private mouseAttack(): boolean {
    const mouse = this.scene.input.mousePointer;
    return mouse.leftButtonDown() && !mouse.wasTouch && !ICONS.some((icon) => isOverIcon(icon, mouse)) && !this.touchButtons.some((b) => this.isOver(mouse, b));
  }

  private mouseParry(): boolean {
    const mouse = this.scene.input.mousePointer;
    return mouse.rightButtonDown() && !mouse.wasTouch;
  }

  private addTouchButton(button: Button, x: number, y: number, label: string): void {
    const circle = this.scene.add.circle(x, y, BUTTON_RADIUS, 0xffffff, 0.15).setScrollFactor(0).setDepth(100);
    const text = this.scene.add
      .text(x, y, label, { fontFamily: 'monospace', fontSize: '16px' })
      .setOrigin(0.5)
      .setAlpha(0.7)
      .setScrollFactor(0)
      .setDepth(101);
    this.touchButtons.push({ button, x, y, parts: [circle, text] });
  }

  /** Lê a posição de cada dedo, para dar para deslizar de um botão ao outro. */
  private touching(button: Button): boolean {
    return this.touchButtons.some(
      (b) =>
        b.button === button &&
        ((this.tap !== null && this.isOver(this.tap, b)) || this.scene.input.manager.pointers.some((p) => p.isDown && this.isOver(p, b))),
    );
  }

  private isOver(pointer: Point, button: TouchButton): boolean {
    if (!button.parts[0].visible) return false;
    return Phaser.Math.Distance.Between(pointer.x, pointer.y, button.x, button.y) <= BUTTON_RADIUS;
  }
}
