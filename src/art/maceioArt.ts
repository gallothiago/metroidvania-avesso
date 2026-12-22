import * as Phaser from 'phaser';
import { createSheet, noise, type Pen } from './sheet';

export const MaceioProps = {
  chair: 'cadeira-gigante',
  lighthouse: 'farol',
  palm: 'coqueiro-torto',
  pool: 'piscina-natural',
  raft: 'jangada',
  forge: 'quiosque-forja',
  sign: 'recado',
  amulet: 'amuleto',
} as const;
export const NPC = 'moradores';
export type NpcId = 'ferreira' | 'mercador' | 'cartografa' | 'radio';
/** Dois quadros de respiração para cada morador. */
export const NpcFrames: Record<NpcId, [number, number]> = { ferreira: [0, 1], mercador: [2, 3], cartografa: [4, 5], radio: [6, 7] };

const OUTLINE = '#040308';
const C = {
  wood: '#5b4636',
  woodLight: '#8a6b4d',
  woodDark: '#33261f',
  white: '#c9c2ae',
  whiteShade: '#8d8573',
  red: '#8e2b2c',
  redDark: '#561a20',
  blue: '#355a6b',
  blueLight: '#5f8c9a',
  green: '#2f4a3a',
  greenLight: '#507256',
  skin: '#8a6248',
  skinDark: '#5c3f31',
  skinLight: '#b58a68',
  dark: '#1b1822',
  iron: '#4b4955',
  ironLight: '#8c8a98',
  flame: '#ffc766',
  ember: '#ff7a3c',
  void: '#050307',
  sail: '#17141f',
  sailLight: '#2c2836',
  water: '#1d4654',
  waterLight: '#74b8b8',
  paper: '#cdb98a',
};

export function createMaceioArt(scene: Phaser.Scene): void {
  const prop = (key: string, width: number, height: number, draw: (pen: Pen) => void) =>
    createSheet(scene, { key, width, height, outline: OUTLINE, draw });

  // A cadeira gigante da orla, que cresceu até virar torre. O assento fica a três blocos do chão.
  prop(MaceioProps.chair, 112, 150, ({ px, line }) => {
    const slat = (x: number, y: number, w: number, h: number) => {
      px(C.wood, x, y, w, h);
      px(C.woodLight, x, y, w, 1);
      px(C.woodDark, x, y + h - 1, w, 1);
    };
    // Encosto alto, que se curva para o céu.
    for (let n = 0; n < 7; n++) {
      const x = 20 + n * 11;
      const top = 8 + Math.abs(n - 3) * 5;
      for (let y = top; y < 100; y++) {
        const bend = Math.round(((100 - y) / 92) ** 2 * 7);
        px(n % 2 ? C.white : C.blueLight, x + bend, y, 8, 1);
        px(n % 2 ? C.whiteShade : C.blue, x + bend, y, 2, 1);
      }
    }
    slat(16, 44, 86, 5);
    slat(14, 74, 86, 5);
    // Assento, braços e pernas.
    slat(6, 100, 100, 7);
    for (const x of [6, 98]) {
      px(C.wood, x, 70, 7, 80);
      px(C.woodLight, x, 70, 2, 80);
    }
    slat(2, 68, 16, 5);
    slat(94, 68, 16, 5);
    line(C.woodDark, 14, 146, 96, 110, 3);
    line(C.woodDark, 14, 110, 96, 146, 3);
    // Raízes de craca subindo pelas pernas.
    for (let n = 0; n < 12; n++) px(C.whiteShade, (n % 2 ? 98 : 6) + noise(n, 1) * 5, 118 + noise(n, 2) * 28, 2, 2);
  });

  prop(MaceioProps.lighthouse, 44, 130, ({ px }) => {
    for (let y = 26; y < 130; y++) {
      const half = 8 + ((y - 26) / 104) * 9;
      const band = Math.floor((y - 26) / 18) % 2 === 0;
      px(band ? C.white : C.red, 22 - half, y, half * 2, 1);
      px(band ? C.whiteShade : C.redDark, 22 - half, y, half * 0.7, 1);
    }
    px(C.iron, 9, 23, 26, 3);
    px(C.ironLight, 9, 23, 26, 1);
    px(C.void, 14, 10, 16, 13);
    px('#241a3a', 18, 13, 8, 8);
    for (const x of [14, 21, 29]) px(C.iron, x, 10, 1, 13);
    px(C.redDark, 12, 7, 20, 3);
    px(C.red, 15, 4, 14, 3);
    px(C.iron, 21, 0, 2, 4);
    px(C.void, 18, 112, 8, 18);
    for (const y of [52, 84]) px(C.void, 20, y, 4, 7);
  });

  // Coqueiro curvado sobre o mar, com rostos na casca.
  prop(MaceioProps.palm, 120, 116, ({ px, line }) => {
    let last = [18, 114];
    for (let n = 0; n <= 40; n++) {
      const t = n / 40;
      const x = 16 + Math.sin(t * 2.1) * 58 + t * 12;
      const y = 114 - t * 84 + Math.sin(t * 3.1) * 12;
      const size = 9 - t * 4;
      line(n % 4 === 0 ? C.woodDark : C.wood, last[0], last[1], x, y, size);
      px(C.woodLight, x, y, 2, 2);
      last = [x, y];
    }
    for (const [x, y] of [[29, 96], [54, 72], [71, 54]]) {
      px(C.void, x, y, 1, 2);
      px(C.void, x + 4, y, 1, 2);
      px(C.void, x + 1, y + 4, 3, 2);
    }
    const [tx, ty] = last;
    [[-34, 8], [-28, -12], [-10, -24], [12, -22], [30, -8], [32, 10], [18, 22], [-16, 22]].forEach(([dx, dy], i) => {
      const mid = [tx + dx * 0.55, ty + dy * 0.55 - 7];
      const color = i % 2 ? C.green : C.greenLight;
      line(color, tx, ty, mid[0], mid[1], 2);
      line(color, mid[0], mid[1], tx + dx, ty + dy, 2);
      for (let n = 1; n < 6; n++) {
        const x = tx + (dx * n) / 6;
        const y = ty + (dy * n) / 6 - Math.sin((n / 6) * Math.PI) * 5;
        line(C.green, x, y, x - 1, y + 7);
      }
    });
    for (const [dx, dy] of [[-4, 4], [2, 6], [5, 1]]) px(C.skinDark, tx + dx, ty + dy, 5, 5);
  });

  // Poça da maré que baixou para sempre: o reflexo é de outra pessoa.
  prop(MaceioProps.pool, 64, 10, ({ px }) => {
    px(C.whiteShade, 2, 3, 60, 6);
    px(C.water, 5, 3, 54, 5);
    px(C.waterLight, 5, 3, 54, 1);
    px('#0d2530', 27, 4, 9, 4);
    px('#8d9c98', 30, 4, 3, 2);
    px(C.waterLight, 12, 5, 7, 1);
    px(C.waterLight, 44, 6, 9, 1);
  });

  prop(MaceioProps.raft, 76, 84, ({ px, line }) => {
    line(C.woodLight, 34, 74, 31, 2, 2);
    // Vela preta, cheia de um vento que não sopra.
    for (let y = 0; y < 60; y++) {
      const w = Math.sin((y / 60) * Math.PI * 0.62) * 36;
      px(C.sail, 34, 5 + y, w, 1);
      px(C.sailLight, 34 + w - 3, 5 + y, 3, 1);
      if (y % 13 === 0) px(C.sailLight, 35, 5 + y, w * 0.8, 1);
    }
    line(C.wood, 33, 66, 62, 63, 2);
    for (let n = 0; n < 4; n++) {
      px(n % 2 ? C.wood : C.woodLight, 4 + n * 2, 73 + n * 2, 68 - n * 4, 2);
      px(C.woodDark, 4 + n * 2, 74 + n * 2, 68 - n * 4, 1);
    }
    px(C.wood, 12, 66, 9, 7);
    px(C.woodLight, 12, 66, 9, 1);
  });

  // Quiosque da orla que a Ferreira transformou em forja.
  prop(MaceioProps.forge, 92, 78, ({ px, line }) => {
    for (const x of [12, 76]) px(C.wood, x, 26, 4, 52);
    for (let n = 0; n < 26; n++) {
      px(n % 5 === 4 ? C.woodDark : C.paper, 46 - 6 - n * 1.5, 2 + n, 12 + n * 3, 1);
      if (n % 2) px(C.woodLight, 42 - n * 1.5 + noise(n, 3) * n * 2.6, 2 + n, 3, 1);
    }
    for (let n = 0; n < 14; n++) line(C.whiteShade, 5 + n * 6, 27, 4 + n * 6, 31 + (n % 3));
    px(C.wood, 16, 56, 34, 22);
    px(C.woodLight, 14, 54, 38, 3);
    px(C.red, 18, 61, 30, 8);
    px(C.white, 21, 64, 24, 1);
    // Forno.
    px(C.iron, 54, 48, 20, 30);
    px(C.ironLight, 54, 48, 20, 1);
    px(C.void, 57, 60, 14, 13);
    px(C.ember, 58, 67, 12, 6);
    px(C.flame, 60, 65, 8, 6);
    px(C.iron, 61, 30, 5, 18);
    px(C.ironLight, 22, 48, 14, 3);
    px(C.iron, 25, 51, 8, 3);
    line(C.ironLight, 40, 53, 47, 44, 2);
  });
  prop(MaceioProps.sign, 18, 22, ({ px }) => {
    px(C.wood, 8, 10, 3, 12);
    px(C.paper, 2, 2, 14, 10);
    px(C.woodLight, 2, 2, 14, 1);
    for (const [y, w] of [[4, 10], [6, 8], [8, 9]]) px(C.redDark, 4, y, w, 1);
  });
  prop(MaceioProps.amulet, 11, 14, ({ px, line }) => {
    line(C.woodLight, 2, 1, 5, 5);
    line(C.woodLight, 8, 1, 5, 5);
    px(C.wood, 3, 5, 5, 7);
    px(C.woodLight, 3, 5, 5, 1);
    px(C.red, 5, 7, 1, 3);
  });

  createSheet(scene, { key: NPC, width: 34, height: 40, count: 8, outline: OUTLINE, draw: drawNpc });
}

function drawNpc({ px, line }: Pen, i: number): void {
  const breath = i % 2;
  const who = Math.floor(i / 2);
  const y = 11 + breath;
  const legs = (color: string) => {
    px(color, 13, 29, 4, 9);
    px(color, 18, 29, 4, 9);
    px(C.dark, 12, 37, 5, 2);
    px(C.dark, 18, 37, 5, 2);
  };
  const head = (skin: string, shade: string) => {
    px(shade, 13, y - 6, 3, 8);
    px(skin, 15, y - 6, 6, 8);
    px(C.void, 17, y - 3);
    px(C.void, 20, y - 3);
  };
  if (who === 0) {
    // Ferreira: avental de couro, braços fortes e martelo no ombro.
    legs('#3a3440');
    px(C.blue, 11, y + 3, 12, 16);
    px(C.woodDark, 12, y + 6, 11, 17);
    px(C.wood, 14, y + 6, 8, 16);
    line(C.skin, 11, y + 4, 8, y + 12, 3);
    line(C.skin, 22, y + 4, 25, y + 1, 3);
    line(C.woodLight, 26, y + 6, 26, y - 6, 2);
    px(C.iron, 22, y - 10, 10, 6);
    px(C.ironLight, 22, y - 10, 10, 1);
    head(C.skin, C.skinDark);
    px(C.red, 12, y - 9, 10, 4);
    px(C.red, 10, y - 7, 3, 3);
    return;
  }
  if (who === 1) {
    // Mercador: ninguém vê o rosto, só o chapéu, o casacão e as bugigangas.
    px('#2b2433', 9, y + 2, 16, 26 - breath);
    px('#403650', 14, y + 2, 9, 25 - breath);
    px('#1c1722', 9, 36, 17, 2);
    for (const [x, dy, color] of [[12, 9, C.flame], [20, 12, C.ironLight], [15, 16, C.red], [21, 19, C.waterLight]] as const) px(color, x, y + dy, 2, 3);
    px(C.void, 13, y - 5, 9, 7);
    px(C.flame, 16, y - 2);
    px(C.flame, 19, y - 2);
    px(C.woodDark, 7, y - 7, 20, 2);
    px(C.wood, 12, y - 12, 10, 5);
    px(C.red, 12, y - 8, 10, 1);
    line('#2b2433', 24, y + 5, 28, y + 13, 3);
    px(C.woodLight, 26, y + 14, 6, 8);
    return;
  }
  if (who === 2) {
    // Cartógrafa: óculos, lenço e um mapa que não termina.
    legs('#4a3a2c');
    px('#5a4a5e', 11, y + 3, 12, 17);
    px('#7a6680', 15, y + 3, 7, 16);
    head(C.skinLight, C.skin);
    px(C.dark, 11, y - 9, 11, 4);
    px(C.dark, 10, y - 7, 4, 11);
    px(C.waterLight, 16, y - 4, 2, 2);
    px(C.waterLight, 19, y - 4, 2, 2);
    px(C.flame, 13, y + 2, 9, 2);
    px(C.paper, 17, y + 8, 14, 9);
    px(C.redDark, 19, y + 10, 5, 1);
    px(C.redDark, 23, y + 12, 6, 1);
    px(C.blue, 20, y + 14, 4, 1);
    px(C.paper, 27, y + 17, 5, 12);
    line(C.skinLight, 13, y + 5, 18, y + 11, 2);
    return;
  }
  // Rádio velho em cima de um caixote, com a luz do mostrador respirando.
  px(C.wood, 5, 26, 24, 13);
  px(C.woodLight, 5, 26, 24, 1);
  px(C.woodDark, 5, 32, 24, 1);
  px('#6b3b2a', 7, 13, 20, 13);
  px('#8f5538', 7, 13, 20, 1);
  px(breath ? C.flame : '#b8863f', 17, 16, 8, 4);
  for (let n = 0; n < 4; n++) px(C.woodDark, 9, 16 + n * 2, 6, 1);
  px(C.white, 18, 22, 2, 2);
  px(C.white, 22, 22, 2, 2);
  line(C.ironLight, 23, 13, 29, 1);
}
