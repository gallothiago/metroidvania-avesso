import type * as Phaser from 'phaser';
import { createSheet, noise, type Pen } from './sheet';

export const ARARA = 'arara-oca';
export const PIRANHA = 'piranha';
/** As duas criaturas que não pisam no chão usam os mesmos quadros. */
export const VoadorFrames = { move: [0, 1, 2, 3], windup: [4, 5], strike: 6, hurt: 7 };
export const AmazoniaProps = { root: 'raiz-de-sumauma', fern: 'samambaia', mushroom: 'cogumelo', recorder: 'gravador' } as const;

const OUTLINE = '#030605';
const C = {
  red: '#8c2a2c',
  redLight: '#c4483a',
  redDark: '#511a22',
  blue: '#2c5a86',
  blueLight: '#5fa3c4',
  yellow: '#c9a03c',
  bone: '#cfc4a4',
  boneShade: '#857c66',
  scale: '#5b6f72',
  scaleDark: '#33454c',
  scaleLight: '#93aaa4',
  belly: '#a8402f',
  bark: '#33291f',
  barkLight: '#57462f',
  barkDark: '#1b1612',
  moss: '#3d6a3c',
  leaf: '#2a5236',
  leafLight: '#4f8a4e',
  leafDark: '#17301f',
  cap: '#7a4f9a',
  capLight: '#c99aea',
  metal: '#4d4a52',
  metalLight: '#8b8792',
  void: '#040506',
  ember: '#ff6a3c',
};

export function createAmazoniaArt(scene: Phaser.Scene): void {
  createSheet(scene, { key: ARARA, width: 48, height: 40, count: 8, outline: OUTLINE, draw: drawArara });
  createSheet(scene, { key: PIRANHA, width: 36, height: 28, count: 8, outline: OUTLINE, draw: drawPiranha });

  const prop = (key: string, width: number, height: number, draw: (pen: Pen) => void) =>
    createSheet(scene, { key, width, height, outline: OUTLINE, draw });

  // Raiz de sumaúma: lâminas de madeira mais altas que uma pessoa, com rostos quase formados na casca.
  prop(AmazoniaProps.root, 110, 128, ({ px, line }) => {
    for (let y = 0; y < 127; y++) {
      const spread = 13 + (y / 126) ** 3 * 38;
      const sway = Math.sin(y / 30) * 2;
      px(C.barkDark, 55 - spread + sway, y, spread * 2, 1);
      px(C.bark, 55 - spread * 0.8 + sway, y, spread * 1.25, 1);
      for (const fold of [-0.62, -0.2, 0.34, 0.7]) px(fold === -0.2 ? C.barkLight : C.barkDark, 55 + spread * fold + sway, y, 2, 1);
    }
    for (let n = 0; n < 34; n++) px(C.moss, 38 + noise(n, 1) * 32, noise(n, 2) * 120, 2 + noise(n, 3) * 3, 1);
    for (const [x, y] of [[50, 44], [62, 78], [42, 88]]) {
      px(C.void, x, y, 2, 3);
      px(C.void, x + 6, y, 2, 3);
      px(C.void, x + 2, y + 8, 4, 5);
    }
    for (let n = 0; n < 5; n++) line(C.leaf, 34 + n * 10, 0, 32 + n * 11, 16 + ((n * 17) % 34));
  });
  prop(AmazoniaProps.fern, 34, 22, ({ px, line }) => {
    for (let n = 0; n < 7; n++) {
      const side = (n - 3) / 3;
      const tip = { x: 17 + side * 15, y: 4 + Math.abs(side) * 10 + (n % 2) * 3 };
      line(n % 2 ? C.leaf : C.leafDark, 17, 21, 17 + side * 8, tip.y - 1, 2);
      line(n % 2 ? C.leafLight : C.leaf, 17 + side * 8, tip.y - 1, tip.x, tip.y + 4, 2);
    }
    px(C.leafDark, 14, 19, 7, 2);
  });
  prop(AmazoniaProps.mushroom, 22, 18, ({ px }) => {
    for (const [x, y, size] of [[7, 5, 9], [15, 10, 5], [3, 12, 4]]) {
      px(C.bone, x - 1, y + 2, 2, 16 - y);
      px(C.cap, x - size / 2, y, size, 3);
      px(C.capLight, x - size / 2 + 1, y - 1, size - 2, 1);
      px(C.capLight, x - size / 2 + 1, y + 3, 1, 1);
    }
  });
  // Gravador de rolo em cima de um caixote, com a fita saindo e entrando na terra.
  prop(AmazoniaProps.recorder, 52, 46, ({ px, line }) => {
    px(C.bark, 8, 28, 36, 17);
    px(C.barkLight, 8, 28, 36, 1);
    px(C.barkDark, 8, 36, 36, 1);
    px(C.metal, 10, 11, 32, 17);
    px(C.metalLight, 10, 11, 32, 1);
    for (const x of [18, 34]) {
      for (let a = 0; a < 26; a++) px(C.bone, x + Math.cos(a / 4.1) * 5, 17 + Math.sin(a / 4.1) * 5);
      px(C.void, x - 3, 14, 6, 6);
      px(C.metalLight, x - 1, 16, 2, 2);
    }
    px(C.ember, 38, 25, 2, 1);
    line(C.metalLight, 12, 11, 4, 0);
    line(C.void, 23, 20, 47, 30);
    line(C.void, 47, 30, 49, 45);
    line(C.void, 13, 20, 4, 34);
    line(C.void, 4, 34, 2, 45);
  });
}

/** Arara sem miolo: penas em volta de um buraco, que só repete o que ouviu. */
function drawArara({ px, line }: Pen, frame: number): void {
  const F = VoadorFrames;
  const strike = frame === F.strike;
  const windup = F.windup.includes(frame);
  const y = 20 + (frame === 1 || frame === 5 ? 1 : 0);
  // Cauda.
  line(C.redDark, 17, y + 2, strike ? 3 : 5, y + (strike ? 1 : 11), 3);
  line(C.blue, 16, y + 3, strike ? 6 : 8, y + (strike ? 3 : 13), 2);
  // Corpo, com o buraco no peito.
  px(C.red, 15, y - 4, 14, 9);
  px(C.redLight, 17, y - 4, 11, 2);
  px(C.redDark, 16, y + 4, 11, 2);
  px(C.void, 20, y - 1, 6, 5);
  px(C.boneShade, 21, y, 1, 4);
  px(C.boneShade, 24, y, 1, 4);
  // Cabeça e bico.
  px(C.red, 27, y - 9, 8, 8);
  px(C.bone, 30, y - 7, 5, 4);
  px(C.void, 31, y - 6, 2, 2);
  px(C.bone, 35, y - 7, 4, 3);
  px(C.boneShade, 37, y - 4, 2, windup || strike ? 1 : 3);
  if (windup || strike) px(C.boneShade, 34, y - 1, 4, 2);
  // Asas: em cima, no meio, embaixo, no meio.
  const lift = windup ? -17 : strike ? -7 : frame === F.hurt ? 9 : [-15, -5, 10, 0][frame];
  const back = strike ? -15 : -9;
  for (let n = 0; n < 6; n++) {
    const reach = n / 5;
    const color = n < 2 ? C.redLight : n < 4 ? C.yellow : C.blueLight;
    line(color, 24 - n * 1.6, y - 3, 24 + back * (0.4 + reach), y - 3 + lift * (1 - reach * 0.35), 2);
  }
  line(C.blue, 23, y - 3, 24 + back, y - 3 + lift * 0.62, 2);
}

/** Piranha comprida demais, com dentes que não cabem na boca. */
function drawPiranha({ px, line }: Pen, frame: number): void {
  const F = VoadorFrames;
  const open = frame === F.strike || F.windup.includes(frame);
  const sway = frame < 4 ? [0, 2, 0, -2][frame] : 0;
  for (let n = 0; n < 20; n++) {
    const half = 2 + Math.sin(((n + 2) / 22) * Math.PI) * 6;
    px(C.scaleDark, 8 + n, 14 - half, 1, half * 2);
    px(C.scale, 8 + n, 14 - half + 1, 1, half);
    px(C.belly, 8 + n, 14 + half - 3, 1, 2);
    if (n % 4 === 1) px(C.scaleLight, 8 + n, 12 - (n % 3), 1, 1);
  }
  line(C.scaleDark, 9, 14, 2, 8 + sway, 3);
  line(C.scaleDark, 9, 14, 2, 20 + sway, 3);
  line(C.scaleDark, 16, 8, 12, 3 + sway / 2, 2);
  px(C.ember, 24, 10, 2, 2);
  if (open) {
    px(C.void, 24, 14, 6, 6);
    for (let n = 0; n < 3; n++) {
      px(C.bone, 25 + n * 2, 13, 1, 3);
      px(C.bone, 24 + n * 2, 18, 1, 3);
    }
    line(C.scaleDark, 22, 20, 29, 22, 2);
  } else for (let n = 0; n < 4; n++) px(C.bone, 23 + n * 1.5, 15 + (n % 2), 1, 2);
}
