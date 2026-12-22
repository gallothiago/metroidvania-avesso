import * as Phaser from 'phaser';
import { HOSPEDEIRO, INTOCADO, PlayerFrames } from '../art/characterArt';
import { WATER_ACROSS } from '../art/chicoArt';
import { createArt } from '../art/createArt';
import { addImage } from '../art/imagens';
import { MaceioProps } from '../art/maceioArt';
import { Props } from '../art/worldArt';
import { audio } from '../audio/engine';
import { Controls } from '../input/Controls';
import { addText, COLORS, isInside } from '../ui/theme';
import { addLight, backdrop } from '../world/Ambience';
import { setUpCamera } from '../ui/view';

/** Moldura do desenho; o texto fica embaixo. */
const VIEW = { x: 20, y: 10, width: 280, height: 104 };
const SKIP = { x: 252, y: 158, width: 68, height: 22 };
const LETTERS_PER_SECOND = 38;
const FADE = 350;

interface Page {
  text: string;
  /** Monta o desenho. As posições são da tela. */
  draw: (scene: Phaser.Scene) => Phaser.GameObjects.GameObject[];
}

const box = (scene: Phaser.Scene, x: number, y: number, width: number, height: number, color: number) =>
  scene.add.rectangle(x, y, width, height, color).setOrigin(0);

const PAGES: Page[] = [
  {
    text: 'Numa madrugada qualquer, o Brasil sumiu do mundo.\nNo lugar dele ficou só um mar liso, sem uma onda.',
    draw: (scene) => {
      const parts: Phaser.GameObjects.GameObject[] = [box(scene, 20, 10, 280, 60, 0x0a1022), box(scene, 20, 70, 280, 44, 0x142238)];
      parts.push(scene.add.circle(226, 34, 11, 0xd9d2c0), scene.add.circle(222, 32, 10, 0x0a1022));
      for (let i = 0; i < 26; i++) parts.push(box(scene, 24 + ((i * 97) % 270), 13 + ((i * 41) % 50), 1, 1, i % 4 ? 0x6f7a92 : 0xe3e6ee));
      // Reflexo da lua, parado demais.
      for (let i = 0; i < 9; i++) parts.push(box(scene, 219 - i, 74 + i * 4, 14 + i * 2, 1, 0x7f8ba4));
      parts.push(box(scene, 20, 70, 280, 1, 0x40506c));
      return parts;
    },
  },
  {
    text: 'O país inteiro acordou no Avesso.\nAqui o sol é um buraco, e o mar sobe pelo céu.',
    draw: (scene) => {
      const { sky, far, near } = backdrop('maceio');
      return [
        addImage(scene, 0, 0, sky).setOrigin(0),
        addImage(scene, 0, -14, far).setOrigin(0),
        addImage(scene, -40, -26, near).setOrigin(0),
      ];
    },
  },
  {
    text: 'Em poucas horas, oito em cada dez foram apagados.\nFicaram as sombras nas paredes e as panelas no fogo.',
    draw: (scene) => {
      const parts: Phaser.GameObjects.GameObject[] = [box(scene, 20, 10, 280, 84, 0x4a3a33), box(scene, 20, 94, 280, 20, 0x241a1a)];
      for (let i = 0; i < 40; i++) parts.push(box(scene, 22 + ((i * 83) % 270), 14 + ((i * 47) % 76), 5 + (i % 9), 1, i % 2 ? 0x3d2f2b : 0x5a4840));
      [58, 92, 128].forEach((x, i) => parts.push(scene.add.image(x, 97, Props.shadow).setOrigin(0.5, 1).setScale(i === 2 ? 0.7 : 1).setFlipX(i === 1)));
      // Fogão com a panela ainda no fogo.
      parts.push(box(scene, 214, 66, 52, 32, 0x8d8a92), box(scene, 214, 66, 52, 2, 0xb8b5bc), box(scene, 222, 76, 36, 16, 0x1b1822));
      parts.push(box(scene, 226, 52, 26, 12, 0x3a3842), box(scene, 224, 51, 30, 2, 0x6d6a76), box(scene, 231, 64, 16, 2, 0xff9a3c));
      for (let i = 0; i < 6; i++) parts.push(box(scene, 232 + (i % 3) * 5 + (i % 2), 46 - i * 5, 2, 4, 0x8a7a72));
      parts.push(addLight(scene, 239, 62, 0xffa648, 0.8, 0.7));
      return parts;
    },
  },
  {
    text: 'Quem sobrou passou a ouvir outra voz por dentro.\nEram os Hóspedes, e eles precisavam de corpos.',
    draw: (scene) => {
      const parts: Phaser.GameObjects.GameObject[] = [box(scene, 20, 10, 280, 104, 0x0b070d)];
      parts.push(addLight(scene, 160, 62, 0xff4a2e, 1.3, 0.35));
      for (const [x, frame, scale, alpha] of [[82, 0, 1, 0.45], [238, 2, 1, 0.45], [160, 4, 1.5, 1]] as const) {
        parts.push(scene.add.image(x, x === 160 ? 172 : 122, HOSPEDEIRO, frame).setOrigin(0.5, 1).setScale(scale).setAlpha(alpha).setFlipX(x > 160));
      }
      return parts;
    },
  },
  {
    text: 'Você acorda numa jangada, perto da orla de Maceió.\nNão lembra das últimas semanas. Por dentro, silêncio.',
    draw: (scene) => {
      const { sky, far } = backdrop('maceio');
      return [
        addImage(scene, -20, 0, sky).setOrigin(0),
        addImage(scene, -60, -10, far).setOrigin(0),
        scene.add.image(250, 92, MaceioProps.chair).setOrigin(0.5, 1).setScale(0.2).setAlpha(0.7),
        addImage(scene, 150, 104, MaceioProps.raft).setOrigin(0.5, 1),
        addImage(scene, 151, 97, INTOCADO, PlayerFrames.dead).setOrigin(0.5, 1),
        scene.add.tileSprite(20, 98, 280, 16, WATER_ACROSS).setOrigin(0).setAlpha(0.92),
      ];
    },
  },
];

/** História de abertura, em cinco quadros. Dá para avançar ou pular a qualquer momento. */
export class IntroScene extends Phaser.Scene {
  private controls!: Controls;
  private text!: Phaser.GameObjects.Text;
  private next!: Phaser.GameObjects.Text;
  private parts: Phaser.GameObjects.GameObject[] = [];
  private page = 0;
  private shown = 0;
  private busy = false;

  constructor() {
    super('intro');
  }

  create(): void {
    setUpCamera(this);
    this.page = this.shown = 0;
    this.busy = false;
    createArt(this);
    this.controls = new Controls(this, false);
    // Faixas em volta do quadro, por cima do que o desenho deixar passar.
    const { x, y, width, height } = VIEW;
    for (const [bx, by, bw, bh] of [[0, 0, 320, y], [0, y + height, 320, 180], [0, 0, x, 180], [x + width, 0, 320, 180]]) box(this, bx, by, bw, bh, 0x040308).setDepth(90);
    this.add.rectangle(x, y, width, height).setOrigin(0).setStrokeStyle(1, COLORS.edge).setDepth(91);
    this.text = addText(this, 160, 124, 9, COLORS.light).setOrigin(0.5, 0).setAlign('center').setLineSpacing(4).setDepth(91);
    this.next = addText(this, 160, 163, 9, COLORS.gold, '▼').setOrigin(0.5, 0).setDepth(91);
    addText(this, 306, 164, 9, COLORS.muted, Controls.hasTouch(this) ? 'pular ››' : 'Esc: pular').setOrigin(1, 0).setDepth(91);
    this.show();
  }

  update(_time: number, delta: number): void {
    this.controls.update();
    if (this.busy) return;
    const { pressed, tap } = this.controls;
    const { text } = PAGES[this.page];
    if (pressed.has('menu') || pressed.has('dodge') || isInside(SKIP, tap)) {
      this.finish();
      return;
    }
    if (tap || pressed.has('confirm') || pressed.has('interact')) {
      if (this.shown < text.length) this.shown = text.length;
      else if (this.page === PAGES.length - 1) {
        this.finish();
        return;
      } else {
        this.turnPage();
        return;
      }
    }
    this.shown = Math.min(text.length, this.shown + (Math.min(delta, 50) / 1000) * LETTERS_PER_SECOND);
    this.text.setText(text.slice(0, Math.floor(this.shown)));
    this.next.setVisible(this.shown >= text.length);
  }

  private turnPage(): void {
    this.busy = true;
    audio.play('menu');
    this.cameras.main.fadeOut(FADE, 4, 3, 8);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.page++;
      this.shown = 0;
      this.show();
    });
  }

  private show(): void {
    this.tweens.killTweensOf(this.parts);
    this.parts.forEach((p) => p.destroy());
    this.parts = PAGES[this.page].draw(this);
    this.text.setText('');
    this.next.setVisible(false);
    this.busy = false;
    this.cameras.main.fadeIn(FADE, 4, 3, 8);
  }

  private finish(): void {
    this.busy = true;
    audio.play('mergulho');
    this.cameras.main.fadeOut(600, 4, 3, 8);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start('game', { isNew: true }));
  }
}
