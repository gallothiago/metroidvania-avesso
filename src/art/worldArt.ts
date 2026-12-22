import * as Phaser from 'phaser';
import type { Region } from '../world/rooms';
import { createSheet, noise, type Pen } from './sheet';

export const TILESETS: Record<Region, string> = { sertao: 'sertao', chico: 'velho-chico', maceio: 'maceio', amazonia: 'amazonia' };
/** Blocos com variações, para o chão não parecer repetido. */
export const Tiles = { earth: [0, 1, 2], deep: [3], surface: [4, 5, 6], platform: [7, 8] } as const;
export const SOLID_TILES = [0, 1, 2, 3, 4, 5, 6];

export const Props = {
  lamp: 'candeeiro',
  cactus: 'mandacaru',
  tree: 'arvore',
  bones: 'ossada',
  shadow: 'sombra',
  lever: 'alavanca',
  gate: 'portao',
  door: 'porta',
} as const;

const OUTLINE = '#040308';
const E = {
  earth: '#2b1a19',
  earthDark: '#1c1012',
  earthLight: '#3d2623',
  deep: '#130b0e',
  ash: '#8f8371',
  ashDark: '#574b42',
  bone: '#c8bda2',
  boneShade: '#7d7362',
  wood: '#3a2822',
  woodLight: '#5c4235',
  woodDark: '#20141a',
  iron: '#34323e',
  ironLight: '#5e5b6b',
  void: '#050307',
  flame: '#ffc766',
  flameHot: '#fff0c0',
  green: '#2c3a30',
  greenLight: '#4a5c46',
  greenDark: '#1a2420',
  ember: '#ff4a2e',
};

/** Lama escura e úmida do Velho Chico, com limo na superfície. */
const MUD: typeof E = {
  ...E,
  earth: '#17252a',
  earthDark: '#0f191e',
  earthLight: '#25393c',
  deep: '#081014',
  ash: '#5f8a72',
  ashDark: '#2f4f46',
};

/** Areia fria da orla de Maceió, sobre pedra portuguesa quebrada. */
const SAND: typeof E = {
  ...E,
  earth: '#2e2a33',
  earthDark: '#201d26',
  earthLight: '#453e48',
  deep: '#131119',
  ash: '#b39d78',
  ashDark: '#75654f',
};

/** Chão da mata: terra preta, folhas podres e musgo aceso na superfície. */
const HUMUS: typeof E = {
  ...E,
  earth: '#1c2419',
  earthDark: '#121910',
  earthLight: '#313a24',
  deep: '#090e0a',
  ash: '#5c8f45',
  ashDark: '#2f5230',
  wood: '#33301f',
  woodLight: '#5a5a34',
  boneShade: '#4f7a48',
};

function drawTile({ px, line }: Pen, i: number, E: typeof MUD): void {
  const isIn = (list: readonly number[]) => list.includes(i);
  if (isIn(Tiles.platform)) {
    // Tábuas podres amarradas com osso.
    px(E.woodLight, 0, 0, 16, 1);
    px(E.wood, 0, 1, 16, 3);
    px(E.woodDark, 0, 4, 16, 1);
    px(E.ash, 0, 0, i === 7 ? 5 : 9, 1);
    px(E.woodDark, i === 7 ? 6 : 11, 0, 1, 4);
    px(E.boneShade, i === 7 ? 2 : 8, 1, 1, 5);
    for (let n = 0; n < 3; n++) px(E.woodDark, 3 + n * 5, 5, 1, 1 + ((n + i) % 3));
    return;
  }
  px(isIn(Tiles.deep) ? E.deep : E.earth, 0, 0, 16, 16);
  for (let n = 0; n < 10; n++) {
    const x = noise(i, n) * 14;
    const y = noise(i + 9, n) * 15;
    px(isIn(Tiles.deep) ? E.earthDark : n % 3 ? E.earthDark : E.earthLight, x, y, 1 + noise(n, i) * 3, 1);
  }
  if (isIn(Tiles.deep)) return;
  const cx = 3 + noise(i, 50) * 9;
  line(E.deep, cx, isIn(Tiles.surface) ? 0 : 5, cx + 3, 8);
  line(E.deep, cx + 3, 8, cx + 1, 15);
  if (i === 2) {
    // Osso preso na terra.
    px(E.boneShade, 4, 10, 7, 1);
    px(E.bone, 3, 9, 2, 1);
    px(E.boneShade, 11, 9, 1, 3);
  }
  if (!isIn(Tiles.surface)) return;
  px(E.ash, 0, 0, 16, 1);
  px(E.ashDark, 0, 1, 16, 1);
  for (let n = 0; n < 6; n++) px(E.ashDark, noise(i, n + 20) * 15, 2, 2, 1 + noise(i, n + 30) * 2);
  px(E.deep, cx, 0, 1, 3);
  for (let n = 0; n < 2; n++) px(E.earthLight, noise(i, n + 70) * 15, 4, 3, 1);
}

export function createWorldArt(scene: Phaser.Scene): void {
  for (const [region, palette] of [['sertao', E], ['chico', MUD], ['maceio', SAND], ['amazonia', HUMUS]] as const) {
    // Os blocos ficam numa única imagem, sem quadros, porque o mapa faz o próprio recorte.
    createSheet(scene, {
      key: TILESETS[region],
      width: 16 * 9,
      height: 16,
      draw: ({ px, line }) => {
        for (let i = 0; i < 9; i++) {
          // Cada bloco se limita ao seu quadrado.
          const clip = (x: number, w: number) => Math.max(0, Math.min(Math.round(w), 16 - Math.round(x)));
          drawTile(
            {
              px: (color, x, y, w = 1, h = 1) => px(color, i * 16 + Math.round(x), y, clip(x, w), Math.min(Math.round(h), 16 - Math.round(y))),
              line: (color, x0, y0, x1, y1) => line(color, i * 16 + x0, y0, i * 16 + x1, y1),
            },
            i,
            palette,
          );
        }
      },
    });
  }

  const prop = (key: string, width: number, height: number, draw: (pen: Pen) => void, outline: string | undefined = OUTLINE) =>
    createSheet(scene, { key, width, height, outline, draw });

  prop(Props.lamp, 20, 36, ({ px, line }) => {
    px(E.wood, 9, 8, 2, 27);
    px(E.woodLight, 9, 8, 1, 27);
    line(E.wood, 10, 8, 15, 6, 2);
    px(E.boneShade, 6, 32, 8, 3);
    px(E.bone, 7, 31, 3, 2);
    px(E.iron, 13, 7, 5, 2);
    px(E.iron, 13, 16, 5, 2);
    px(E.flame, 13, 9, 5, 7);
    px(E.flameHot, 15, 11, 2, 4);
    px(E.iron, 13, 9, 1, 7);
    px(E.iron, 17, 9, 1, 7);
  });
  prop(Props.cactus, 24, 34, ({ px }) => {
    px(E.green, 10, 5, 5, 28);
    px(E.greenLight, 14, 6, 1, 27);
    px(E.greenDark, 10, 6, 1, 27);
    px(E.green, 4, 18, 6, 3);
    px(E.green, 3, 10, 3, 10);
    px(E.greenDark, 3, 11, 1, 9);
    px(E.green, 15, 14, 5, 3);
    px(E.green, 18, 7, 3, 9);
    px(E.greenLight, 20, 8, 1, 7);
    for (let n = 0; n < 7; n++) px(E.boneShade, 9 + (n % 2) * 6, 8 + n * 3);
    // Corte por onde a luz escapa.
    px(E.flame, 11, 13, 2, 1);
    px(E.ember, 12, 14, 1, 4);
  });
  prop(Props.tree, 56, 62, ({ line, px }) => {
    line(E.wood, 26, 60, 24, 40, 5);
    line(E.woodDark, 27, 60, 28, 38, 3);
    line(E.wood, 24, 42, 30, 26, 4);
    line(E.wood, 30, 28, 24, 12, 2);
    line(E.wood, 30, 28, 42, 18, 2);
    line(E.wood, 42, 18, 46, 6);
    line(E.wood, 42, 18, 53, 16);
    line(E.wood, 24, 40, 10, 30, 2);
    line(E.wood, 10, 30, 4, 18);
    line(E.wood, 10, 30, 1, 32);
    line(E.wood, 24, 12, 17, 3);
    line(E.wood, 25, 14, 31, 4);
    line(E.woodLight, 25, 58, 24, 42);
    // Buraco no tronco com formato de boca, e uma corda pendurada.
    px(E.void, 26, 44, 3, 6);
    line(E.boneShade, 48, 17, 48, 30);
    px(E.boneShade, 46, 30, 1, 4);
    px(E.boneShade, 50, 30, 1, 4);
    px(E.boneShade, 47, 34, 3, 1);
  });
  prop(Props.bones, 26, 12, ({ px, line }) => {
    px(E.bone, 2, 4, 6, 4);
    px(E.boneShade, 7, 6, 4, 3);
    px(E.void, 5, 5, 2, 2);
    px(E.boneShade, 3, 8, 6, 1);
    line(E.boneShade, 3, 4, 0, 1);
    for (let n = 0; n < 4; n++) {
      line(E.bone, 13 + n * 3, 10, 14 + n * 3, 4 + n);
      px(E.boneShade, 15 + n * 3, 4 + n);
    }
    px(E.boneShade, 11, 10, 14, 1);
  });
  // Sombra queimada de alguém apagado no Grande Apagão, de braço erguido.
  prop(
    Props.shadow,
    22,
    32,
    ({ px, line }) => {
      const c = '#050307';
      px(c, 8, 3, 5, 6);
      px(c, 7, 9, 7, 11);
      line(c, 13, 10, 18, 2, 2);
      line(c, 7, 10, 4, 18, 2);
      line(c, 8, 20, 6, 31, 3);
      line(c, 11, 20, 13, 31, 3);
      for (let n = 0; n < 9; n++) px(c, 3 + noise(n, 3) * 15, 24 + noise(n, 4) * 7, 2, 1);
    },
    '',
  );
  prop(Props.lever, 18, 20, ({ px, line }) => {
    px(E.iron, 3, 15, 12, 4);
    px(E.ironLight, 3, 15, 12, 1);
    line(E.boneShade, 8, 15, 13, 4, 2);
    px(E.bone, 12, 2, 3, 3);
  });
  prop(Props.gate, 12, 48, ({ px }) => {
    for (const x of [2, 5, 8]) {
      px(E.iron, x, 0, 2, 45);
      px(E.ironLight, x, 0, 1, 45);
      px(E.ironLight, x, 45, 1, 3);
    }
    for (const y of [5, 22, 38]) px(E.iron, 1, y, 10, 3);
    px(E.boneShade, 4, 20, 4, 5);
    px(E.void, 5, 22, 1, 1);
    px(E.void, 7, 22, 1, 1);
  });
  prop(Props.door, 56, 66, ({ px, line }) => {
    px(E.earthDark, 6, 12, 44, 54);
    px(E.earth, 6, 12, 7, 54);
    px(E.earth, 43, 12, 7, 54);
    px(E.void, 14, 18, 28, 48);
    px(E.wood, 2, 11, 52, 6);
    px(E.woodLight, 2, 11, 52, 1);
    for (let n = 0; n < 9; n++) px(E.earthDark, noise(n, 1) * 6 + (n % 2 ? 6 : 43), 20 + n * 5, 3, 2);
    // Caveira de boi na verga.
    px(E.bone, 24, 7, 8, 7);
    px(E.bone, 25, 14, 6, 5);
    px(E.boneShade, 26, 19, 4, 2);
    px(E.void, 25, 9, 2, 3);
    px(E.void, 29, 9, 2, 3);
    line(E.boneShade, 23, 8, 13, 4, 2);
    line(E.boneShade, 13, 4, 11, 0, 2);
    line(E.boneShade, 32, 8, 42, 4, 2);
    line(E.boneShade, 42, 4, 44, 0, 2);
    // Dois olhos no fundo.
    px(E.ember, 24, 42, 2, 1);
    px(E.ember, 30, 42, 2, 1);
  });
}
