import * as Phaser from 'phaser';
import { createSheet, type Pen } from './sheet';

export const ESPINHEIRO = 'espinheiro';
export const ESPINHO = 'espinho';
export const PORTEIRO = 'porteiro';

export const EspinheiroFrames = { idle: [0, 1], windup: [2, 3], shoot: 4, hurt: 5 };
export const PorteiroFrames = { walk: [0, 1, 2, 3], windup: [4, 5], slam: 6, broken: 7 };

const OUTLINE = '#040308';

const C = {
  cactus: '#3f4a35',
  cactusDark: '#252d24',
  cactusLight: '#6a7550',
  thorn: '#b8ae90',
  skin: '#8d8782',
  skinDark: '#575054',
  skinLight: '#b9b1a6',
  meat: '#8b2d3c',
  meatDark: '#501a28',
  glow: '#ff5a3c',
  glowLight: '#ffc09a',
  cloth: '#3b2f35',
  clothDark: '#241c23',
  hat: '#4e3626',
  hatLight: '#7a573a',
  wood: '#5a3f2c',
  woodDark: '#382618',
  woodLight: '#84613f',
  iron: '#6d6a72',
  paint: '#4d6a6e',
};

/** Espinheiro, o espinho que ele cospe e o Porteiro. */
export function createSertaoEnemyArt(scene: Phaser.Scene): void {
  createSheet(scene, { key: ESPINHEIRO, width: 44, height: 50, count: 6, outline: OUTLINE, draw: drawEspinheiro });
  createSheet(scene, { key: PORTEIRO, width: 100, height: 64, count: 8, outline: OUTLINE, draw: drawPorteiro });
  createSheet(scene, {
    key: ESPINHO,
    width: 13,
    height: 7,
    outline: '#7a1f1c',
    draw: ({ px }) => {
      px(C.glow, 1, 2, 5, 3);
      px(C.thorn, 4, 3, 7, 1);
      px(C.glowLight, 2, 3, 4, 1);
    },
  });
}

/** Um gomo de mandacaru: coluna com nervuras claras e espinhos nas bordas. */
function column({ px }: Pen, x: number, top: number, bottom: number, width: number): void {
  px(C.cactusDark, x, top, width, bottom - top);
  px(C.cactus, x + 1, top - 1, width - 1, bottom - top);
  for (let n = 2; n < width - 1; n += 3) px(C.cactusLight, x + n, top, 1, bottom - top);
  for (let y = top + 1; y < bottom - 1; y += 4) {
    px(C.thorn, x - 1, y);
    px(C.thorn, x + width, y + 2);
  }
}

function drawEspinheiro(pen: Pen, i: number): void {
  const { px, line } = pen;
  const F = EspinheiroFrames;
  const windup = i === 2 || i === 3;
  const lean = i === F.shoot ? 3 : i === F.hurt ? -3 : windup ? -2 : 0;
  const swell = windup ? 1 : 0;
  const breath = i === 1 ? 1 : 0;

  // Raízes agarradas ao chão.
  for (const [dx, length] of [[-9, 3], [-4, 4], [5, 4], [10, 3]]) line(C.cactusDark, 22, 43, 22 + dx, 44 + length, 2);

  // Braços do mandacaru, erguidos como quem pede ajuda.
  line(C.cactusDark, 17, 34, 9 + lean, 32, 4);
  column(pen, 7 + lean, 19 + breath, 34, 5);
  line(C.cactusDark, 26, 30, 33 + lean, 29, 4);
  column(pen, 32 + lean, 13 - breath, 31, 5);

  // Tronco: a planta por fora, a pessoa por dentro.
  column(pen, 16, 28, 48, 13);
  column(pen, 16 + Math.round(lean / 2), 16 - swell, 32, 12 + swell);

  const hx = 19 + lean;
  px(C.meatDark, hx, 24, 7, 13);
  // Costelas e um braço seco que ainda aperta o peito.
  for (let n = 0; n < 4; n++) px(C.skinDark, hx + 1, 26 + n * 3, 5, 1);
  line(C.skin, hx + 6, 26, hx + 2, 32, 2);
  px(C.skinLight, hx + 1, 32, 3, 2);

  // Rosto com a boca aberta demais, por onde saem os espinhos.
  px(C.skinDark, hx, 13 - swell, 9, 11 + swell);
  px(C.skin, hx + 2, 12 - swell, 7, 10);
  px(C.skinLight, hx + 6, 13 - swell, 2, 2);
  px(C.meatDark, hx + 3, 15 - swell, 2, 2);
  px(C.meatDark, hx + 7, 15 - swell, 2, 2);
  const mouth = windup || i === F.shoot ? 5 : 3;
  px(C.meatDark, hx + 4, 18 - swell, 5, mouth);
  px(windup || i === F.shoot ? C.glowLight : C.glow, hx + 5, 19 - swell, 3, mouth - 2);
  if (i === 3) px(C.glow, hx + 4, 18, 5, 4);

  // Coroa de espinhos e flores do Hóspede.
  for (let n = 0; n < 5; n++) line(C.thorn, hx + 1 + n * 2, 12 - swell, hx - 1 + n * 3, 8 - swell - (n % 2) * 2);
  px(C.meat, hx - 2, 12, 3, 3);
  px(C.glow, hx - 1, 13);
  px(C.meat, 34 + lean, 11 - breath, 3, 2);
  px(C.glow, 35 + lean, 11 - breath);
  if (i === F.hurt) px(C.glow, hx + 1, 28, 3, 4);
}

/** Porta de tábuas vista de lado, do canto de cima à esquerda. */
function standingDoor({ px, line }: Pen, x: number, y: number, tilt = 0): void {
  for (let n = 0; n < 36; n++) {
    const shift = Math.round(tilt * (1 - n / 36));
    px(C.woodDark, x + shift, y + n, 3, 1);
    px(C.wood, x + 3 + shift, y + n, 5, 1);
    px(n % 9 === 8 ? C.woodDark : C.woodLight, x + 8 + shift, y + n, 2, 1);
    // Resto da tinta azul que a casa teve.
    if (n > 10 && n < 24 && n % 4) px(C.paint, x + 4 + shift, y + n, 3, 1);
  }
  for (const n of [5, 28]) px(C.iron, x + Math.round(tilt * (1 - n / 36)), y + n, 9, 2);
  line(C.woodLight, x + 5 + tilt / 2, y + 14, x + 5 + tilt / 2, y + 20);
}

/** Porta deitada: erguida acima da cabeça ou caída no chão. */
function flatDoor({ px }: Pen, x: number, y: number): void {
  px(C.woodLight, x, y, 36, 2);
  px(C.wood, x, y + 2, 36, 4);
  px(C.woodDark, x, y + 6, 36, 2);
  for (const n of [8, 17, 26]) px(C.woodDark, x + n, y, 1, 7);
  px(C.paint, x + 11, y + 3, 13, 2);
  for (const n of [4, 30]) px(C.iron, x + n, y, 2, 8);
}

function drawPorteiro(pen: Pen, i: number): void {
  const { px, line } = pen;
  const F = PorteiroFrames;
  const walking = i < 4;
  const windup = i === 4 || i === 5;
  const slam = i === F.slam;
  const legs = walking ? [[5, -4], [2, -1], [-3, 5], [1, 1]][i] : slam ? [8, -5] : windup ? [3, -5] : [5, -5];
  const lean = slam ? 7 : windup ? -2 : i === F.broken ? -5 : 2;
  const sink = slam ? 5 : walking && i % 2 ? 1 : 0;
  const shake = i === 5 ? 1 : 0;
  // Centrado no quadro, para virar de lado sem sair do lugar.
  const x = 43;
  const y = 25 + sink;

  if (windup) flatDoor(pen, x - 14 + shake, y - 21);
  // Pernas grossas, enroladas em pano.
  legs.forEach((dx, n) => {
    line(n ? C.clothDark : C.cloth, x + 4 + n * 3, y + 20, x + 3 + dx + n * 2, 57, 5);
    px(n ? C.skinDark : C.skin, x + 3 + dx + n * 2, 57, 7, 4);
  });

  // Tronco largo de quem carregou peso a vida toda.
  for (let n = 0; n < 22; n++) {
    const shift = lean * (1 - n / 22);
    const wide = n < 4 ? n : n > 15 ? 21 - n : 5;
    px(C.skinDark, x - wide * 0.6 + shift, y + n, 6, 1);
    px(n > 12 ? C.cloth : C.skin, x + 4 + shift, y + n, 7 + wide * 0.6, 1);
  }
  px(C.clothDark, x - 1, y + 17, 16, 5);
  line(C.hat, x + lean, y + 2, x + 12 + lean / 2, y + 15, 2);
  px(C.iron, x + 7, y + 17, 3, 3);
  // O Hóspede abriu caminho pelas costas.
  for (let n = 0; n < 4; n++) {
    const bx = x - 2 + lean * (1 - n / 6);
    line(n % 2 ? C.meat : C.meatDark, bx + 2, y + 3 + n * 3, bx - 5 - ((n * 3 + i) % 3), y - 1 + n * 4, 2);
    px(C.glow, bx - 5 - ((n * 3 + i) % 3), y - 2 + n * 4);
  }

  // Cabeça baixa sob o chapéu de couro.
  const hx = x + 4 + lean * 1.3;
  px(C.skinDark, hx, y - 7, 9, 9);
  px(C.skin, hx + 3, y - 6, 6, 7);
  px(C.meatDark, hx + 4, y - 5, 5, 3);
  px(C.glow, hx + 6, y - 4, 2, windup || i === F.broken ? 2 : 1);
  px(C.hat, hx - 4, y - 9, 17, 3);
  px(C.hatLight, hx - 4, y - 9, 17, 1);
  px(C.hat, hx, y - 13, 9, 4);
  px(C.hatLight, hx + 1, y - 13, 6, 1);

  const sx = x + 9 + lean;
  if (windup) {
    line(C.skin, sx - 7, y + 4, sx - 9 + shake, y - 13, 4);
    line(C.skinLight, sx + 1, y + 4, sx + 5 + shake, y - 13, 4);
  } else if (slam) {
    flatDoor(pen, x + 18, 53);
    line(C.skinLight, sx, y + 5, sx + 9, y + 21, 4);
  } else if (i === F.broken) {
    // Guarda aberta: a porta tomba para trás e o peito fica exposto.
    line(C.skin, sx, y + 4, sx + 9, y - 2, 4);
    standingDoor(pen, x + 25, 24, 9);
    px(C.glow, x + 5, y + 7, 4, 5);
    px(C.glowLight, x + 6, y + 8, 2, 3);
  } else {
    standingDoor(pen, x + 17 + (i === 0 ? 1 : 0), 23 + (i % 2));
    line(C.skinLight, sx, y + 6, x + 17, y + 13, 4);
    px(C.skinLight, x + 17, y + 11, 4, 4);
  }
}
