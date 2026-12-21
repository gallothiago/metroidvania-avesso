import * as Phaser from 'phaser';
import { createSheet, noise } from '../art/sheet';

const WIDTH = 320;
const HEIGHT = 180;
const SKY = 'ceu';
const FAR = 'horizonte-longe';
const NEAR = 'horizonte-perto';
const DARKNESS = 'escuridao';
const GLOW = 'brilho';
const DARK_SIZE = { width: 1000, height: 640 };
const ASHES = 34;

/** Padrão de pontos que mistura duas cores sem criar tons novos. */
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dither = (x: number, y: number) => (DITHER[(y % 4) * 4 + (x % 4)] + 0.5) / 16;

/** Céu, silhuetas ao longe, cinzas no ar e a escuridão que só recua perto do jogador. */
export class Ambience {
  private readonly far: Phaser.GameObjects.TileSprite;
  private readonly near: Phaser.GameObjects.TileSprite;
  private readonly darkness: Phaser.GameObjects.Image;
  private readonly glow: Phaser.GameObjects.Image;
  private readonly ashes: { dot: Phaser.GameObjects.Rectangle; speed: number; phase: number }[] = [];
  private time = 0;

  constructor(private readonly scene: Phaser.Scene) {
    createTextures(scene);
    const fixed = <T extends Phaser.GameObjects.Image | Phaser.GameObjects.TileSprite>(object: T, depth: number): T =>
      object.setScrollFactor(0).setDepth(depth) as T;
    fixed(scene.add.image(0, 0, SKY).setOrigin(0), -20);
    this.far = fixed(scene.add.tileSprite(0, 0, WIDTH, HEIGHT, FAR).setOrigin(0), -12);
    this.near = fixed(scene.add.tileSprite(0, 0, WIDTH, HEIGHT, NEAR).setOrigin(0), -11);
    this.glow = scene.add.image(0, 0, GLOW).setDepth(4).setTint(0xffb060).setAlpha(0.28).setBlendMode(Phaser.BlendModes.ADD);
    this.darkness = fixed(scene.add.image(0, 0, DARKNESS), 80);
    for (let i = 0; i < ASHES; i++) {
      const dot = scene.add
        .rectangle(noise(i, 1) * WIDTH, noise(i, 2) * HEIGHT, 1, 1, i % 6 ? 0x8f8371 : 0xff6a3c, 0.35 + noise(i, 3) * 0.4)
        .setScrollFactor(0)
        .setDepth(i % 3 ? 3 : 81);
      this.ashes.push({ dot, speed: 6 + noise(i, 4) * 12, phase: noise(i, 5) * 6 });
    }
  }

  /** A escuridão fica mais larga nas arenas, para os ataques do chefe serem vistos de longe. */
  setWide(wide: boolean): void {
    this.darkness.setScale(wide ? 1.7 : 1);
  }

  update(x: number, y: number, delta: number): void {
    this.time += delta / 1000;
    const { scrollX, scrollY } = this.scene.cameras.main;
    this.far.setTilePosition(Math.round(scrollX * 0.12), Math.round(scrollY * 0.04));
    this.near.setTilePosition(Math.round(scrollX * 0.3), Math.round(scrollY * 0.1));
    this.darkness.setPosition(Math.round(x - scrollX), Math.round(y - scrollY));
    const flicker = Math.sin(this.time * 9) * 0.02 + Math.sin(this.time * 23) * 0.015;
    this.glow.setPosition(x, y).setAlpha(0.24 + flicker);
    for (const { dot, speed, phase } of this.ashes) {
      // As cinzas sobem devagar, puxadas pelo sol preto.
      dot.x = Phaser.Math.Wrap(dot.x + (Math.sin(this.time + phase) * 5 + 4) * (delta / 1000), 0, WIDTH);
      dot.y = Phaser.Math.Wrap(dot.y - speed * (delta / 1000), 0, HEIGHT);
    }
  }
}

/** Luz parada no cenário, que aparece por cima da escuridão. */
export function addLight(scene: Phaser.Scene, x: number, y: number, color: number, scale: number, alpha: number): Phaser.GameObjects.Image {
  const light = scene.add.image(x, y, GLOW).setTint(color).setScale(scale).setAlpha(alpha);
  light.setBlendMode(Phaser.BlendModes.ADD).setDepth(82);
  scene.tweens.add({ targets: light, alpha: alpha * 0.75, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  return light;
}

function createTextures(scene: Phaser.Scene): void {
  createSheet(scene, {
    key: SKY,
    width: WIDTH,
    height: HEIGHT,
    draw: ({ px }) => {
      const bands = ['#060409', '#0b070d', '#140a10', '#1f0e13', '#2c1316', '#3a1a18'];
      const sun = { x: 226, y: 54, radius: 25 };
      for (let y = 0; y < HEIGHT; y++) {
        for (let x = 0; x < WIDTH; x++) {
          const distance = Math.hypot(x - sun.x, y - sun.y);
          if (distance < sun.radius) {
            px('#010002', x, y);
            continue;
          }
          const angle = Math.atan2(y - sun.y, x - sun.x);
          // Riscos de luz que o sol preto puxa para dentro.
          const ray = Math.max(0, Math.sin(angle * 17 + Math.sin(angle * 5) * 3)) * Math.max(0, 1 - distance / 120);
          const level = (y / HEIGHT) * 3.6 + Math.max(0, 1 - (distance - sun.radius) / 26) * 1.6 + ray * 1.4;
          const band = Math.floor(level) + (level % 1 > dither(x, y) ? 1 : 0);
          px(distance < sun.radius + 1.6 ? '#c98a5a' : distance < sun.radius + 3 ? '#6b2f22' : bands[Math.min(band, bands.length - 1)], x, y);
        }
      }
    },
  });

  // Serras partidas e postes tortos, com os fios caídos.
  createSheet(scene, {
    key: FAR,
    width: 512,
    height: 256,
    draw: ({ px, line }) => {
      const c = '#190c11';
      for (let x = 0; x < 512; x++) {
        const t = (x / 512) * Math.PI * 2;
        const ridge = Math.sin(t * 2) * 12 + Math.sin(t * 5 + 1) * 8 + Math.sin(t * 13) * 3;
        const step = Math.round((104 + ridge) / 5) * 5;
        px(c, x, step, 1, 256 - step);
      }
      [30, 120, 222, 330, 440].forEach((x, i) => {
        const tilt = (noise(i, 8) - 0.5) * 16;
        line(c, x, 120, x + tilt, 58, 2);
        line(c, x + tilt - 7, 63, x + tilt + 8, 61);
        line(c, x + tilt - 6, 63, x - 10, 100);
      });
    },
  });
  // Casas de taipa abandonadas e árvores secas.
  createSheet(scene, {
    key: NEAR,
    width: 512,
    height: 256,
    draw: ({ px, line }) => {
      const c = '#0e070b';
      for (let x = 0; x < 512; x++) {
        const t = (x / 512) * Math.PI * 2;
        const top = Math.round(128 + Math.sin(t * 3) * 5 + Math.sin(t * 7 + 2) * 3);
        px(c, x, top, 1, 256 - top);
      }
      [70, 300, 418].forEach((x, i) => {
        const width = 34 + i * 5;
        px(c, x, 104, width, 30);
        line(c, x - 4, 105, x + width / 2, 92 - i * 2, 3);
        line(c, x + width / 2, 92 - i * 2, x + width + 3, 105, 3);
        px(c, x, 98, width, 8);
        px('#3a1510', x + 8, 113, 4, 5);
      });
      [22, 170, 240, 376, 490].forEach((x, i) => {
        const height = 30 + noise(i, 4) * 22;
        const y = 130 - height;
        line(c, x, 134, x + 3, y, 3);
        for (let n = 0; n < 6; n++) {
          const side = n % 2 ? 1 : -1;
          const from = y + n * 5;
          line(c, x + 2, from + 6, x + 2 + side * (8 + noise(n, i) * 9), from - 6 - noise(i, n) * 6);
        }
      });
    },
  });

  createSheet(scene, {
    key: DARKNESS,
    ...DARK_SIZE,
    draw: ({ px }) => {
      // Só o miolo precisa de detalhe; o resto é escuridão lisa.
      const steps = 7;
      const [cx, cy] = [DARK_SIZE.width / 2, DARK_SIZE.height / 2];
      const colors = Array.from({ length: steps + 1 }, (_, i) => `rgba(3,2,6,${((i / steps) * 0.6).toFixed(3)})`);
      px(colors[steps], 0, 0, cx - 220, DARK_SIZE.height);
      px(colors[steps], cx + 220, 0, cx - 220, DARK_SIZE.height);
      px(colors[steps], cx - 220, 0, 440, cy - 220);
      px(colors[steps], cx - 220, cy + 220, 440, cy - 220);
      for (let y = -220; y < 220; y++) {
        for (let x = -220; x < 220; x++) {
          const level = Phaser.Math.Clamp((Math.hypot(x, y * 1.15) - 58) / 150, 0, 1) * steps;
          const band = Math.floor(level) + (level % 1 > dither(x + 220, y + 220) ? 1 : 0);
          if (band > 0) px(colors[Math.min(band, steps)], cx + x, cy + y);
        }
      }
    },
  });
  createSheet(scene, {
    key: GLOW,
    width: 128,
    height: 128,
    draw: ({ px }) => {
      for (let y = 0; y < 128; y++) {
        for (let x = 0; x < 128; x++) {
          const strength = Math.max(0, 1 - Math.hypot(x - 63.5, y - 63.5) / 63) ** 2;
          const level = Math.floor(strength * 10 + dither(x, y)) / 10;
          if (level > 0) px(`rgba(255,255,255,${level.toFixed(2)})`, x, y);
        }
      }
    },
  });
}
