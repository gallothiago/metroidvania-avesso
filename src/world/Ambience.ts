import * as Phaser from 'phaser';
import { addImage, addStrip } from '../art/imagens';
import { SCENERY } from '../art/scenery';
import { createSheet, noise } from '../art/sheet';
import { DETAIL } from '../ui/view';
import type { Region } from './rooms';

const WIDTH = 320;
const HEIGHT = 180;
/** Cor do que flutua no ar: cinzas com brasas no Sertão, gotas que sobem no Velho Chico. */
const MOTES: Record<Region, [common: number, rare: number]> = { sertao: [0x8f8371, 0xff6a3c], chico: [0x5f9a98, 0x9ff0dc], maceio: [0x9a8fa8, 0xffc08a], amazonia: [0x5f7f4a, 0xd8ff8a], pantanal: [0x7690a0, 0xfff4d0] };
const DARKNESS = 'escuridao';
const GLOW = 'brilho';
/** O fundo já é escuro onde precisa ser. */
const DARKNESS_ALPHA = 0.45;
const DARK_SIZE = { width: 1000, height: 640 };
const ASHES = 34;
/** As silhuetas da frente correm mais que o chão, por estarem mais perto da câmera. */
const FRONT = { speed: 1.4, height: 60 };

/** Padrão de pontos que mistura duas cores sem criar tons novos. */
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dither = (x: number, y: number) => (DITHER[(y % 4) * 4 + (x % 4)] + 0.5) / 16;

/** Céu, silhuetas ao longe, cinzas no ar e a escuridão que só recua perto do jogador. */
export class Ambience {
  private readonly sky: Phaser.GameObjects.Image;
  private readonly far: Phaser.GameObjects.TileSprite;
  private readonly near: Phaser.GameObjects.TileSprite;
  private readonly front: Phaser.GameObjects.TileSprite;
  private readonly darkness: Phaser.GameObjects.Image;
  private readonly glow: Phaser.GameObjects.Image;
  private readonly ashes: { dot: Phaser.GameObjects.Rectangle; speed: number; phase: number }[] = [];
  private time = 0;

  constructor(private readonly scene: Phaser.Scene) {
    createTextures(scene);
    const fixed = <T extends Phaser.GameObjects.Image | Phaser.GameObjects.TileSprite>(object: T, depth: number): T =>
      object.setScrollFactor(0).setDepth(depth) as T;
    const { sky, far, near, front } = SCENERY.maceio;
    this.sky = fixed(addImage(scene, 0, 0, sky).setOrigin(0), -20);
    this.far = fixed(addStrip(scene, 0, 0, WIDTH, HEIGHT, far), -12);
    this.near = fixed(addStrip(scene, 0, 0, WIDTH, HEIGHT, near), -11);
    this.front = fixed(addStrip(scene, 0, 0, WIDTH, FRONT.height, front), 79);
    this.glow = scene.add.image(0, 0, GLOW).setScale(1 / DETAIL).setDepth(4).setTint(0xffb060).setAlpha(0.28).setBlendMode(Phaser.BlendModes.ADD);
    this.darkness = fixed(scene.add.image(0, 0, DARKNESS), 80).setAlpha(DARKNESS_ALPHA);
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
    const { sky, far, near, front } = SCENERY[region];
    this.sky.setTexture(sky);
    this.far.setTexture(far);
    this.near.setTexture(near);
    this.front.setTexture(front);
    this.ashes.forEach(({ dot }, i) => dot.setFillStyle(MOTES[region][i % 6 ? 0 : 1]));
  }

  update(x: number, y: number, delta: number): void {
    this.time += delta / 1000;
    const { scrollX, scrollY } = this.scene.cameras.main;
    const { height } = this.scene.physics.world.bounds;
    const above = height - HEIGHT - scrollY;
    for (const [layer, x, y] of [[this.far, 0.12, 0.05], [this.near, 0.3, 0.12]] as const) {
      // O pé do desenho acompanha o pé da sala, e o alto dele nunca acaba nas salas altas.
      const spare = layer.frame.height - HEIGHT * DETAIL;
      layer.setTilePosition(Math.round(scrollX * x * DETAIL), Math.max(0, Math.round(spare - above * y * DETAIL)));
    }
    // Encosta no pé da sala: some para baixo quando a câmera sobe.
    this.front.setTilePosition(Math.round(scrollX * FRONT.speed * DETAIL), 0).setY(Math.round((height - FRONT.height - scrollY) * DETAIL) / DETAIL);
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
  const light = scene.add.image(x, y, GLOW).setTint(color).setScale(scale / DETAIL).setAlpha(alpha);
  light.setBlendMode(Phaser.BlendModes.ADD).setDepth(82);
  scene.tweens.add({ targets: light, alpha: alpha * 0.75, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  return light;
}

function createTextures(scene: Phaser.Scene): void {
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
    width: 256,
    height: 256,
    draw: ({ px }) => {
      for (let y = 0; y < 256; y++) {
        for (let x = 0; x < 256; x++) {
          const strength = Math.max(0, 1 - Math.hypot(x - 127.5, y - 127.5) / 127) ** 2;
          const level = Math.floor(strength * 24 + dither(x, y)) / 24;
          if (level > 0) px(`rgba(255,255,255,${level.toFixed(3)})`, x, y);
        }
      }
    },
  });
}
