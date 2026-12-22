import * as Phaser from 'phaser';
import { createSheet, noise } from '../art/sheet';
import type { Region } from './rooms';

const WIDTH = 320;
const HEIGHT = 180;
export const backdrop = (region: Region) => ({ sky: `ceu-${region}`, far: `longe-${region}`, near: `perto-${region}` });
/** Do alto ao horizonte, e as duas cores em volta do sol preto. */
const SKIES: Record<Region, { bands: string[]; rim: string; halo: string }> = {
  sertao: { bands: ['#060409', '#0b070d', '#140a10', '#1f0e13', '#2c1316', '#3a1a18'], rim: '#c98a5a', halo: '#6b2f22' },
  maceio: { bands: ['#06050f', '#0b0a1b', '#141128', '#221a35', '#38253d', '#573543'], rim: '#e0a48a', halo: '#7a4256' },
  chico: { bands: ['#04060a', '#060c12', '#0a151b', '#0f2127', '#152f33', '#1e4141'], rim: '#8fc9b4', halo: '#2f6660' },
  amazonia: { bands: ['#030604', '#050b07', '#09130c', '#0f1f13', '#172c1a', '#243d22'], rim: '#b8c97a', halo: '#4f6b34' },
};
/** Cor do que flutua no ar: cinzas com brasas no Sertão, gotas que sobem no Velho Chico. */
const MOTES: Record<Region, [common: number, rare: number]> = { sertao: [0x8f8371, 0xff6a3c], chico: [0x5f9a98, 0x9ff0dc], maceio: [0x9a8fa8, 0xffc08a], amazonia: [0x5f7f4a, 0xd8ff8a] };
const DARKNESS = 'escuridao';
const GLOW = 'brilho';
const DARK_SIZE = { width: 1000, height: 640 };
const ASHES = 34;

/** Padrão de pontos que mistura duas cores sem criar tons novos. */
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dither = (x: number, y: number) => (DITHER[(y % 4) * 4 + (x % 4)] + 0.5) / 16;

/** Céu, silhuetas ao longe, cinzas no ar e a escuridão que só recua perto do jogador. */
export class Ambience {
  private readonly sky: Phaser.GameObjects.Image;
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
    const { sky, far, near } = backdrop('sertao');
    this.sky = fixed(scene.add.image(0, 0, sky).setOrigin(0), -20);
    this.far = fixed(scene.add.tileSprite(0, 0, WIDTH, HEIGHT, far).setOrigin(0), -12);
    this.near = fixed(scene.add.tileSprite(0, 0, WIDTH, HEIGHT, near).setOrigin(0), -11);
    this.glow = scene.add.image(0, 0, GLOW).setDepth(4).setTint(0xffb060).setAlpha(0.28).setBlendMode(Phaser.BlendModes.ADD);
    this.darkness = fixed(scene.add.image(0, 0, DARKNESS), 80);
    for (let i = 0; i < ASHES; i++) {
      const dot = scene.add
        .rectangle(noise(i, 1) * WIDTH, noise(i, 2) * HEIGHT, 1, 1, MOTES.sertao[i % 6 ? 0 : 1], 0.35 + noise(i, 3) * 0.4)
        .setScrollFactor(0)
        .setDepth(i % 3 ? 3 : 81);
      this.ashes.push({ dot, speed: 6 + noise(i, 4) * 12, phase: noise(i, 5) * 6 });
    }
  }

  /** A escuridão fica mais larga nas arenas, para os ataques do chefe serem vistos de longe. */
  setWide(wide: boolean): void {
    this.darkness.setScale(wide ? 1.7 : 1);
  }

  setRegion(region: Region): void {
    const { sky, far, near } = backdrop(region);
    this.sky.setTexture(sky);
    this.far.setTexture(far);
    this.near.setTexture(near);
    this.ashes.forEach(({ dot }, i) => dot.setFillStyle(MOTES[region][i % 6 ? 0 : 1]));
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
  for (const region of ['sertao', 'chico', 'maceio', 'amazonia'] as const) {
    const { bands, rim, halo } = SKIES[region];
    createSheet(scene, {
      key: backdrop(region).sky,
      width: WIDTH,
      height: HEIGHT,
      draw: ({ px }) => {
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
            px(distance < sun.radius + 1.6 ? rim : distance < sun.radius + 3 ? halo : bands[Math.min(band, bands.length - 1)], x, y);
          }
        }
      },
    });
  }

  // Serras partidas e postes tortos, com os fios caídos.
  createSheet(scene, {
    key: backdrop('sertao').far,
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
    key: backdrop('sertao').near,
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

  // O rio que sobe da margem até o céu, em colunas, com ilhas partidas no meio.
  createSheet(scene, {
    key: backdrop('chico').far,
    width: 512,
    height: 256,
    draw: ({ px, line }) => {
      const c = '#0a181d';
      for (let x = 0; x < 512; x++) {
        const t = (x / 512) * Math.PI * 2;
        const top = Math.round((112 + Math.sin(t * 3) * 7 + Math.sin(t * 8 + 1) * 4) / 3) * 3;
        px(c, x, top, 1, 256 - top);
      }
      [44, 158, 290, 402].forEach((x, i) => {
        for (let y = 0; y < 116; y++) {
          const sway = Math.sin(y / 17 + i * 2) * 5;
          const width = 7 + (y / 116) * 9 + noise(i, y) * 2;
          px('#11303a', x + sway - width / 2, y, width, 1);
          if (y % 3 !== i % 3) px('#1d4a52', x + sway + (noise(y, i) - 0.5) * width, y, 1, 1);
        }
        line(c, x - 16, 112, x + 18, 112, 4);
      });
    },
  });
  // Árvores altas de mangue, com barcos presos nos galhos.
  createSheet(scene, {
    key: backdrop('chico').near,
    width: 512,
    height: 256,
    draw: ({ px, line }) => {
      const c = '#050d11';
      for (let x = 0; x < 512; x++) {
        const top = Math.round(132 + Math.sin((x / 512) * Math.PI * 8) * 3);
        px(c, x, top, 1, 256 - top);
      }
      [36, 118, 214, 318, 428].forEach((x, i) => {
        const top = 34 + noise(i, 21) * 30;
        line(c, x, 136, x + 4, top, 5);
        for (let n = 0; n < 4; n++) line(c, x + 2, 118, x - 14 + n * 10, 138, 2);
        for (let n = 0; n < 5; n++) {
          const side = n % 2 ? 1 : -1;
          line(c, x + 3, top + 8 + n * 9, x + 3 + side * (16 + noise(n, i) * 14), top - 4 + n * 9, 2);
        }
        if (i % 2) return;
        for (let n = 0; n < 44; n++) {
          const depth = Math.sin((n / 43) * Math.PI) * 7 + 3;
          px(c, x - 18 + n, top + 10 - n * 0.3, 1, depth);
        }
        line(c, x + 2, top + 2, x - 4, top - 22);
        px('#2f7a70', x + 8, top + 4, 2, 2);
      });
    },
  });

  // O mar em pé no horizonte, mais alto que a cidade, com barcos parados na parede de água.
  createSheet(scene, {
    key: backdrop('maceio').far,
    width: 512,
    height: 256,
    draw: ({ px }) => {
      for (let y = 66; y < 256; y++) {
        const shade = y < 84 ? '#16213a' : y < 108 ? '#121a30' : '#0d1325';
        px(shade, 0, y, 512, 1);
      }
      for (let x = 0; x < 512; x++) {
        const crest = 65 + Math.round(Math.sin((x / 512) * Math.PI * 6) * 2 + Math.sin((x / 512) * Math.PI * 22));
        px('#16213a', x, crest, 1, 6);
        if (noise(x, 1) > 0.25) px('#5d7290', x, crest, 1, 1);
      }
      for (let n = 0; n < 150; n++) px(n % 5 ? '#22304c' : '#3f5673', noise(n, 31) * 500, 70 + noise(n, 32) * 60, 4 + noise(n, 33) * 12, 1);
      [60, 210, 360, 455].forEach((x, i) => {
        const y = 84 + (i % 3) * 10;
        px('#070812', x, y, 11, 2);
        for (let n = 0; n < 9; n++) px('#070812', x + 4, y - 10 + n, 1 + n * 0.7, 1);
      });
    },
  });
  // Prédios da orla que derreteram para cima, com poucas janelas acesas, e coqueiros.
  createSheet(scene, {
    key: backdrop('maceio').near,
    width: 512,
    height: 256,
    draw: ({ px, line }) => {
      const c = '#0a0814';
      px(c, 0, 134, 512, 122);
      [8, 58, 128, 176, 262, 316, 392, 448].forEach((x, i) => {
        const width = 26 + noise(i, 41) * 18;
        const top = 44 + noise(i, 42) * 46;
        for (let y = top; y < 140; y++) {
          const bend = Math.sin((y - top) / 26 + i) * 5 * (1 - (y - top) / (140 - top));
          px(c, x + bend, y, width, 1);
          const row = Math.floor(y - top);
          if (row % 7 < 3 && row > 5) {
            for (let n = 0; n < 4; n++) {
              const lit = noise(i * 7 + n, Math.floor(row / 7)) > 0.86;
              px(lit ? '#c98a4a' : '#141125', x + bend + 4 + (n * (width - 8)) / 4, y, 3, 1);
            }
          }
        }
        for (let n = 0; n < 4; n++) line(c, x + 4 + n * 7, top, x + 6 + n * 7, top - 5 - noise(i, n) * 14, 2);
      });
      [44, 112, 236, 300, 378, 500].forEach((x, i) => {
        const top = 84 + noise(i, 51) * 16;
        line('#050409', x, 140, x + 6, top, 3);
        for (const [dx, dy] of [[-15, 4], [-11, -7], [0, -11], [12, -7], [16, 4]]) {
          line('#050409', x + 7, top, x + 7 + dx * 0.6, top + dy * 0.6 - 4, 2);
          line('#050409', x + 7 + dx * 0.6, top + dy * 0.6 - 4, x + 7 + dx, top + dy + 3);
        }
      });
    },
  });

  // Troncos do tamanho de prédios, com igarapés atravessados no ar entre eles.
  createSheet(scene, {
    key: backdrop('amazonia').far,
    width: 512,
    height: 256,
    draw: ({ px }) => {
      const c = '#0b160e';
      [[20, 34], [118, 22], [196, 46], [322, 28], [420, 40]].forEach(([x, width], i) => {
        for (let y = 0; y < 256; y++) {
          const flare = Math.max(0, (y - 90) / 60) ** 2 * 14;
          px(c, x - flare + Math.sin(y / 40 + i) * 2, y, width + flare * 2, 1);
        }
        for (let n = 0; n < 5; n++) px(n % 2 ? '#1c3a24' : '#3b5a2a', x + 5 + noise(i, n) * (width - 12), 20 + noise(n, i + 60) * 90, 2, 3);
      });
      for (let x = 0; x < 512; x++) {
        const t = (x / 512) * Math.PI * 2;
        // Copas que fecham o alto.
        px('#070f09', x, 0, 1, 22 + Math.sin(t * 5) * 7 + Math.sin(t * 17 + 1) * 4);
        for (const [base, wave, depth] of [[62, 3, 8], [104, 4, 5]]) {
          const y = Math.round(base + Math.sin(t * wave + base) * 9);
          px('#16373a', x, y, 1, depth);
          px(noise(x, base) > 0.6 ? '#4f8a80' : '#26565a', x, y, 1, 1);
          if (noise(x, base + 1) > 0.95) px('#26565a', x, y + depth, 1, 4 + noise(base, x) * 12);
        }
        px('#0a130c', x, Math.round(126 + Math.sin(t * 6) * 4), 1, 130);
      }
    },
  });
  // Cipós, folhas largas e olhos que não piscam juntos.
  createSheet(scene, {
    key: backdrop('amazonia').near,
    width: 512,
    height: 256,
    draw: ({ px, line }) => {
      const c = '#050b06';
      for (let x = 0; x < 512; x++) {
        const t = (x / 512) * Math.PI * 2;
        const top = Math.round(130 + Math.sin(t * 4) * 5 + Math.sin(t * 23) * 3);
        px(c, x, top, 1, 256 - top);
      }
      for (let n = 0; n < 17; n++) {
        const x = 8 + n * 30;
        const length = 26 + noise(n, 71) * 64;
        for (let y = 0; y < length; y++) px(c, x + Math.sin(y / 13 + n) * 3, y, 2, 1);
        px(c, x - 3 + Math.sin(length / 13 + n) * 3, length, 7, 4);
      }
      for (let n = 0; n < 14; n++) {
        const x = 16 + n * 36;
        for (let leaf = 0; leaf < 5; leaf++) line(c, x, 134, x - 20 + leaf * 10, 104 + Math.abs(leaf - 2) * 7 + noise(n, leaf) * 8, 3);
      }
      for (const [x, y] of [[62, 121], [205, 126], [348, 119], [452, 124]]) {
        px('#8fae52', x, y);
        px('#8fae52', x + 4, y);
      }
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
