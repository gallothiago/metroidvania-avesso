import * as Phaser from 'phaser';
import { INTOCADO, PlayerFrames } from '../art/characterArt';
import { WATER_ACROSS } from '../art/chicoArt';
import { addImage, addStrip } from '../art/imagens';
import { MaceioProps } from '../art/maceioArt';
import { SCENERY } from '../art/scenery';
import type { EffectName } from '../audio/effects';
import { audio } from '../audio/engine';
import { Controls } from '../input/Controls';
import { addText, addTitle, COLORS, isInside } from '../ui/theme';
import { setUpCamera } from '../ui/view';
import { addLight } from '../world/Ambience';

/** O quadro ocupa a largura toda, entre duas faixas pretas de cinema. */
const TOP = 20;
const HEIGHT = 140;
const SKIP = { x: 252, y: 158, width: 68, height: 22 };
const FADE = 500;
const RADIO_CALL = '“Tem alguém aí?”';
/** Centro da lua, que depois vira o sol preto, e do rádio na sala. */
const MOON = { x: 230, y: TOP + 52, radius: 26 };
const RADIO = { x: 280, y: TOP + 98 };

interface Shot {
  /** Duração em milissegundos. */
  duration: number;
  /** Monta o quadro e agenda o que acontece nele. */
  play: (scene: IntroScene) => void;
}

/** A Virada: a noite em que o Brasil virou do avesso, em oito quadros que passam sozinhos. */
const SHOTS: Shot[] = [
  // Uma noite comum.
  {
    duration: 8000,
    play: (s) => {
      s.hear('noite');
      s.hear('chiado', 0.25);
      const room = s.livingRoom();
      s.tweens.add({ targets: room, scale: 1.12, x: -19, y: TOP - 9, duration: 8000, ease: 'Sine.inOut' });
    },
  },
  // A pergunta.
  {
    duration: 7000,
    play: (s) => {
      s.hear('chiado');
      const room = s.livingRoom();
      room.setScale(1.8).setPosition(-226, TOP - 94);
      s.tweens.add({ targets: room, x: -256, duration: 7000 });
      s.at(2200, () => {
        s.hear('vozDaRadio');
        s.say(RADIO_CALL, 3200);
        // As luzes da cidade seguem as sílabas.
        for (const [at, on] of [[250, 0], [420, 1], [490, 0], [600, 1], [660, 0], [900, 1], [960, 0], [1080, 1], [1120, 0], [1500, 1], [1900, 0], [1980, 1], [2300, 0], [2360, 1]]) {
          s.at(at, () => s.cityLights.forEach((image) => image.setAlpha(on ? 1 : 0.08)));
        }
      });
    },
  },
  // As respostas.
  {
    duration: 9000,
    play: (s) => {
      s.hear('vozes');
      const wall = s.stage(s.picture('virada-fachada'));
      for (let i = 0; i < 20; i++) {
        const who = (i * 7) % 3;
        const face = addImage(s, 17 + (i % 5) * 61, 12 + Math.floor(i / 5) * 52, 'virada-rostos', who * 4).setOrigin(0);
        wall.add(face);
        s.at(900 + ((i * 11) % 20) * 270, () => {
          face.setFrame(who * 4 + 1);
          s.at(420 + (i % 4) * 90, () =>
            s.time.addEvent({ delay: 120 + (i % 3) * 25, loop: true, callback: () => face.setFrame(who * 4 + 1 + Math.floor(Math.random() * 3)) }),
          );
        });
      }
      s.tweens.add({ targets: wall, y: TOP - 80, duration: 9000, ease: 'Sine.inOut' });
    },
  },
  // O rasgo.
  {
    duration: 9500,
    play: (s) => {
      const map = s.stage(s.picture('virada-mundo'));
      const centered = (key: string) => {
        const image = addImage(s, 160, 70, key);
        map.add(image);
        return image;
      };
      const shadow = centered('virada-pais').setTint(0x000000).setAlpha(0);
      const back = centered('virada-avesso').setVisible(false);
      const country = centered('virada-pais');
      const border = centered('virada-fronteira').setAlpha(0);
      s.tweens.add({ targets: border, alpha: 1, duration: 2200, delay: 1000, ease: 'Sine.in' });
      s.tweens.add({ targets: border, alpha: 0.55, duration: 160, delay: 3300, yoyo: true, repeat: 5 });
      s.at(3900, () => s.hear('solta'));
      // Solta uma ponta, sobe e mostra o outro lado.
      const loose = [country, border, back];
      s.tweens.add({ targets: loose, angle: -7, scale: 0.56, y: 62, duration: 1500, delay: 4000, ease: 'Sine.inOut' });
      s.tweens.add({ targets: shadow, alpha: 0.55, x: 168, y: 78, angle: -7, duration: 1500, delay: 4000, ease: 'Sine.inOut' });
      s.tweens.add({ targets: [...loose, shadow], scaleX: 0, duration: 900, delay: 5600, ease: 'Sine.in' });
      s.at(6500, () => {
        country.setVisible(false);
        back.setVisible(true).setFlipX(true);
        border.setFlipX(true).setTint(0xd2503a);
        s.tweens.add({ targets: [back, border, shadow], scaleX: 0.56, duration: 900, ease: 'Sine.out' });
        s.tweens.add({ targets: [back, border, shadow], scale: 0.36, angle: 14, alpha: 0, duration: 1500, delay: 1200, ease: 'Sine.in' });
      });
      s.tweens.add({ targets: map, scale: 1.1, x: -16, y: TOP - 7, duration: 9500 });
    },
  },
  // A Virada.
  {
    duration: 11500,
    play: (s) => {
      s.hear('ronco');
      // Um pouco maiores que o quadro, para o tremor não mostrar a beirada.
      const wide = (key: string) => s.picture(key).setPosition(-5, TOP - 2).setScale(0.52);
      wide('virada-ceu');
      const newSky = wide(SCENERY.maceio.sky).setAlpha(0);
      const disc = s.add.circle(MOON.x + 70, MOON.y - 16, MOON.radius + 0.5, 0x020104).setAlpha(0);
      s.keep(disc);
      s.tweens.add({ targets: disc, alpha: 1, duration: 600, delay: 2200 });
      s.tweens.add({ targets: disc, x: MOON.x, y: MOON.y, duration: 4800, delay: 2200, ease: 'Sine.inOut' });
      s.tweens.add({ targets: newSky, alpha: 1, duration: 2600, delay: 6600, ease: 'Sine.in' });
      const sea = addStrip(s, -5, TOP + 108, 330, 130, 'virada-mar');
      s.keep(sea);
      s.tweens.add({ targets: sea, y: TOP + 72, duration: 7200, delay: 1000, ease: 'Sine.in' });
      s.tweens.add({ targets: sea, tilePositionX: 90, duration: 11500 });
      s.tweens.add({ targets: sea, alpha: 0, duration: 1600, delay: 8200 });
      for (const [i, [x, frame, lift, angle]] of ([[34, 0, 46, -13], [92, 1, 24, 8], [150, 2, 58, -6], [206, 1, 30, 14], [262, 3, 50, 9], [312, 0, 28, -10]] as const).entries()) {
        const building = addImage(s, x, TOP + 133, 'virada-predios', frame).setOrigin(0.5, 0.86);
        s.keep(building);
        s.tweens.add({ targets: building, y: TOP + 133 - lift, angle, duration: 6500 + i * 300, delay: 2600 + ((i * 5) % 6) * 260, ease: 'Cubic.in' });
      }
      s.keep(addStrip(s, -5, TOP + 114, 330, 32, 'maceio-balaustrada'));
      const { cameras, time } = s;
      cameras.main.shake(11500, 0.0012);
      time.delayedCall(5200, () => cameras.main.shake(6300, 0.004, true));
      s.at(10900, () => s.flash(0xffe2b0, 600));
    },
  },
  // O Grande Apagão.
  {
    duration: 12000,
    play: (s) => {
      s.city();
      for (const i of [3, 1, 0, 2]) {
        s.at(900 + [2, 1, 3, 0][i] * 750, () => {
          s.hear('apaga');
          s.cityLights[i].setVisible(false);
        });
      }
      s.at(4900, () => {
        const wall = s.stage(s.picture('virada-cozinha'));
        const fire = addLight(s, 250, 88, 0xff9a3c, 1.5, 0.6);
        wall.add(fire);
        s.tweens.add({ targets: fire, alpha: 0.35, duration: 170, yoyo: true, repeat: -1 });
        for (const [i, x] of [44, 112, 168].entries()) {
          const shadow = addImage(s, x, 124, 'virada-sombras', i).setOrigin(0.5, 0.98).setAlpha(0);
          wall.add(shadow);
          s.at(1300 + i * 1100, () => {
            s.hear('queimada');
            s.flash(0xffffff, 420);
            shadow.setAlpha(1);
          });
        }
        s.tweens.add({ targets: wall, scale: 1.15, x: -36, y: TOP - 12, duration: 7100, ease: 'Sine.inOut' });
      });
    },
  },
  // A cadeira vazia.
  {
    duration: 7500,
    play: (s) => {
      s.hear('chiado', 0.5);
      const room = s.livingRoom(true);
      room.add(addLight(s, 84, 104, 0xd9a0c0, 1.2, 0.35));
      s.tweens.add({ targets: room, scale: 1.12, x: -16, y: TOP - 15, duration: 7500, ease: 'Sine.inOut' });
      s.at(2600, () => {
        s.hear('vozDaRadio', 0.8);
        s.say(RADIO_CALL, 3400);
      });
    },
  },
  // A praia.
  {
    duration: 10500,
    play: (s) => {
      s.hear('ondas');
      s.picture(SCENERY.maceio.sky);
      s.keep(addStrip(s, 0, TOP + 82, 320, 22, WATER_ACROSS).setAlpha(0.8));
      const raft = s.add.container(330, TOP + 104, [addImage(s, 0, 0, MaceioProps.raft).setOrigin(0.5, 1), addImage(s, 1, -9, INTOCADO, PlayerFrames.dead).setOrigin(0.5, 1)]);
      s.keep(raft);
      s.tweens.add({ targets: raft, x: 236, duration: 5200, ease: 'Sine.out' });
      s.tweens.add({ targets: raft, angle: -2.5, duration: 1300, yoyo: true, repeat: 1, ease: 'Sine.inOut' });
      s.picture('virada-praia', 85);
      s.at(700, () => s.say('Semanas depois.', 3000));
      const title = addTitle(s, 92, TOP + 38, 30, COLORS.light, 'HÓSPEDES').setOrigin(0.5).setStroke('#0b0a12', 4).setAlpha(0);
      const line = addText(s, 92, TOP + 60, 10, COLORS.gold, 'Brasil no Avesso').setOrigin(0.5).setStroke('#0b0a12', 3).setAlpha(0);
      s.keep(title, line);
      s.tweens.add({ targets: [title, line], alpha: 1, duration: 1800, delay: 4600 });
    },
  },
];

/** Cena de abertura. Passa sozinha; dá para adiantar um quadro ou pular tudo, e rever pela tela inicial. */
export class IntroScene extends Phaser.Scene {
  /** Janelas acesas da cidade, por bairro. */
  cityLights: Phaser.GameObjects.Image[] = [];
  private controls!: Controls;
  private subtitle!: Phaser.GameObjects.Text;
  private cover!: Phaser.GameObjects.Rectangle;
  private skipLabel!: Phaser.GameObjects.Text;
  private parts: Phaser.GameObjects.GameObject[] = [];
  private sounds: (() => void)[] = [];
  private shot = 0;
  private left = 0;
  private busy = false;
  /** Vista de novo pela tela inicial: volta para lá no fim. */
  private replay = false;

  constructor() {
    super('intro');
  }

  create(data: { replay?: boolean }): void {
    setUpCamera(this);
    this.shot = 0;
    this.parts = [];
    this.sounds = [];
    this.replay = data.replay ?? false;
    this.controls = new Controls(this, false);
    audio.setMusic();
    this.cover = this.add.rectangle(0, TOP, 320, HEIGHT, 0x040308).setOrigin(0).setDepth(80);
    // As faixas passam da tela, para o tremor não mostrar a beirada.
    for (const y of [-40, TOP + HEIGHT]) this.add.rectangle(-20, y, 360, 60, 0x040308).setOrigin(0).setDepth(90);
    this.subtitle = addTitle(this, 160, 169, 11, COLORS.light).setOrigin(0.5).setDepth(91);
    this.skipLabel = addText(this, 312, 163, 9, COLORS.muted, Controls.hasTouch(this) ? 'pular ››' : 'Esc: pular').setOrigin(1, 0).setDepth(91);
    this.show();
  }

  update(_time: number, delta: number): void {
    this.controls.update();
    if (this.busy) return;
    const { pressed, tap } = this.controls;
    if (pressed.has('mute')) audio.toggleMute();
    if (pressed.has('menu') || pressed.has('dodge') || isInside(SKIP, tap)) {
      this.finish();
      return;
    }
    this.left -= delta;
    if (this.left <= 0 || tap || pressed.has('confirm') || pressed.has('interact')) this.next();
  }

  /** Imagem que ocupa o quadro, a partir de `y`. */
  picture(key: string, y = 0): Phaser.GameObjects.Image {
    const image = addImage(this, 0, TOP + y, key).setOrigin(0);
    this.keep(image);
    return image;
  }

  /** Junta imagens num grupo que anda e cresce como uma câmera. */
  stage(...images: Phaser.GameObjects.Image[]): Phaser.GameObjects.Container {
    images.forEach((image) => image.setY(image.y - TOP));
    const group = this.add.container(0, TOP, images);
    this.keep(group);
    return group;
  }

  keep(...parts: Phaser.GameObjects.GameObject[]): void {
    this.parts.push(...parts);
  }

  at(delay: number, action: () => void): void {
    this.time.delayedCall(delay, action);
  }

  hear(name: EffectName, volume = 1): void {
    this.sounds.push(audio.play(name, { volume, vary: 0 }));
  }

  say(text: string, duration: number): void {
    this.subtitle.setText(text).setAlpha(0);
    this.tweens.add({ targets: this.subtitle, alpha: 1, duration: 300, hold: duration - 900, yoyo: true });
  }

  flash(color: number, duration: number): void {
    const light = this.add.rectangle(0, TOP, 320, HEIGHT, color).setOrigin(0).setDepth(70);
    this.keep(light);
    this.tweens.add({ targets: light, alpha: 0, duration });
  }

  /** A cidade de prédios baixos, com as luzes de cada bairro em separado. */
  city(): Phaser.GameObjects.Image[] {
    const base = this.picture('virada-cidade');
    this.cityLights = [0, 1, 2, 3].map((frame) => addImage(this, 0, TOP, 'virada-luzes', frame).setOrigin(0));
    this.keep(...this.cityLights);
    return [base, ...this.cityLights];
  }

  /** A sala do começo. Depois da Virada, sem ninguém e com o sol preto na janela. */
  livingRoom(empty = false): Phaser.GameObjects.Container {
    const view = empty ? [this.picture(SCENERY.maceio.sky, -10)] : this.city().map((image) => image.setY(image.y - 26));
    const room = this.stage(...view, this.picture('virada-sala'));
    if (empty) (room.last as Phaser.GameObjects.Image).setTint(0x8f7f9c);
    else {
      const person = addImage(this, 153, 125, 'virada-pessoa', 0).setOrigin(0.5, 1);
      room.add(person);
      this.time.addEvent({ delay: 260, loop: true, callback: () => person.setFrame([0, 1, 2, 1][Math.floor(this.time.now / 260) % 4]) });
      // A televisão muda de cena sozinha.
      const screen = this.add.rectangle(21, 62, 36, 29, 0x7f9cc0, 0.85).setOrigin(0);
      const glow = addLight(this, 39, 76, 0x6f9cff, 0.9, 0.35);
      room.add([screen, glow]);
      this.time.addEvent({ delay: 340, loop: true, callback: () => screen.setAlpha(0.45 + Math.random() * 0.45) });
    }
    const dial = addLight(this, RADIO.x + 5, RADIO.y - TOP - 2, 0xffa648, 0.4, empty ? 0.9 : 0.6);
    room.add(dial);
    this.tweens.add({ targets: dial, alpha: 0.25, duration: 420, yoyo: true, repeat: -1 });
    return room;
  }

  private next(): void {
    if (this.shot === SHOTS.length - 1) this.finish();
    else {
      this.shot++;
      this.close(FADE, () => this.show());
    }
  }

  /** Cobre o quadro de preto e cala os sons dele. */
  private close(duration: number, then: () => void): void {
    this.busy = true;
    this.sounds.forEach((stop) => stop());
    this.sounds = [];
    this.tweens.add({ targets: this.cover, alpha: 1, duration, onComplete: then });
  }

  private show(): void {
    this.time.removeAllEvents();
    this.tweens.killAll();
    this.cameras.main.resetFX();
    this.parts.forEach((part) => part.destroy());
    this.parts = [];
    this.subtitle.setAlpha(0);
    this.busy = false;
    const { duration, play } = SHOTS[this.shot];
    this.left = duration;
    play(this);
    this.tweens.add({ targets: this.cover.setAlpha(1), alpha: 0, duration: FADE });
  }

  private finish(): void {
    this.skipLabel.setVisible(false);
    this.subtitle.setVisible(false);
    this.close(700, () => (this.replay ? this.scene.start('title') : this.scene.start('game', { isNew: true })));
  }
}
