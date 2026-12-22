import * as Phaser from 'phaser';
import { createSheet, noise, type Pen } from './sheet';

export const CARRANCA = 'carranca-viva';
export const CARRANCA_SIZE = { width: 192, height: 124 };
export const CarrancaFrames = { idle: [0, 1], biteUp: 2, bite: 3, spit: 4, roar: 5, stunned: 6, burst: 7 } as const;

/** Centro da cabeça em cada quadro, a partir da base do pescoço. É também onde ela leva os golpes. */
export const CARRANCA_HEADS: { x: number; y: number }[] = [
  { x: 10, y: -66 },
  { x: 11, y: -63 },
  { x: -16, y: -72 },
  { x: 58, y: -27 },
  { x: 18, y: -62 },
  { x: 2, y: -84 },
  { x: 30, y: -27 },
  { x: 0, y: -84 },
];
const JAWS = [3, 4, 14, 5, 15, 13, 8, 15];

const C = {
  wood: '#6a4c34',
  woodLight: '#9a7349',
  woodDark: '#3a2820',
  hull: '#4b3a34',
  paint: '#8e3029',
  paintLight: '#c4503c',
  paintDark: '#521b1d',
  white: '#ded6bf',
  mane: '#17121b',
  maneLight: '#3b2b38',
  weed: '#2f5a44',
  weedLight: '#4f8560',
  glow: '#58e0c8',
  glowLight: '#d4fff4',
  void: '#040609',
};

/** A Carranca acordada: pescoço de proa que sai do rio, com a cabeça de madeira viva na ponta. */
export function createCarrancaArt(scene: Phaser.Scene): void {
  createSheet(scene, { key: CARRANCA, ...CARRANCA_SIZE, count: 8, outline: '#040308', draw });
}

function draw(pen: Pen, i: number): void {
  const { px, line } = pen;
  const baseX = CARRANCA_SIZE.width / 2;
  const baseY = CARRANCA_SIZE.height;
  const head = CARRANCA_HEADS[i];
  const hx = baseX + head.x;
  const hy = baseY + head.y;
  const rage = i === CarrancaFrames.biteUp || i === CarrancaFrames.roar || i === CarrancaFrames.burst || i === CarrancaFrames.bite;
  const stunned = i === CarrancaFrames.stunned;

  // Pescoço em arco: grosso na base, feito das tábuas do barco.
  const steps = 46;
  const bend = { x: baseX - 16 + head.x * 0.1, y: baseY - 48 };
  const at = (t: number) => ({
    x: (1 - t) ** 2 * baseX + 2 * (1 - t) * t * bend.x + t * t * (hx - 6),
    y: (1 - t) ** 2 * baseY + 2 * (1 - t) * t * bend.y + t * t * (hy + 6),
  });
  // Juba de cordas nas costas, por trás do pescoço.
  for (let n = 0; n < 12; n++) {
    const p = at(0.18 + (n / 12) * 0.82);
    const sway = noise(n, i) * 5;
    line(n % 3 === 1 ? C.maneLight : C.mane, p.x - 6, p.y - 4, p.x - 23 - sway, p.y + 7 + sway, 5);
    if (n % 3 === 0) line(C.paint, p.x - 8, p.y - 3, p.x - 21 - sway, p.y + 7 + sway);
  }
  for (let n = 0; n <= steps; n++) {
    const p = at(n / steps);
    const half = 15 - (n / steps) * 4;
    px(C.woodDark, p.x - half, p.y - 2, half * 2, 5);
    px(n % 8 < 2 ? C.hull : C.wood, p.x - half + 4, p.y - 2, half * 2 - 6, 4);
    px(C.woodLight, p.x + half - 4, p.y - 2, 2, 3);
    if (n % 8 === 0) px(C.void, p.x - half + 3, p.y + 1, half * 2 - 6, 1);
    // Faixa pintada na frente, como nos barcos do rio.
    if (n > 5 && n % 8 > 3) px(C.paint, p.x + half - 9, p.y - 2, 4, 3);
  }
  for (let n = 0; n < 7; n++) line(n % 2 ? C.weed : C.weedLight, baseX - 14 + n * 4, baseY - 16 - noise(n, 2) * 10, baseX - 15 + n * 4, baseY - 2);

  drawHead(pen, hx, hy, JAWS[i], rage, stunned);
}

function drawHead({ px, line }: Pen, x: number, y: number, jaw: number, rage: boolean, stunned: boolean): void {
  // Cabeleira em volta da cara.
  for (let n = 0; n < 9; n++) {
    const angle = Math.PI * (0.62 + n * 0.1);
    const reach = 27 + noise(n, 7) * 6;
    line(n % 2 ? C.mane : C.maneLight, x - 4 + Math.cos(angle) * 14, y - Math.sin(angle) * 12, x - 6 + Math.cos(angle) * reach, y - Math.sin(angle) * reach + 5, 5);
  }
  // Orelha e chifres curtos.
  line(C.woodDark, x - 9, y - 15, x - 19, y - 30, 5);
  line(C.woodLight, x - 9, y - 17, x - 18, y - 30, 2);
  line(C.woodDark, x + 7, y - 17, x + 9, y - 31, 4);
  line(C.woodLight, x + 8, y - 18, x + 10, y - 31, 2);
  px(C.paint, x - 24, y - 9, 8, 9);
  px(C.paintDark, x - 22, y - 7, 5, 6);

  // Queixo, que desce quando a boca abre.
  px(C.void, x - 6, y + 5, 31, jaw + 5);
  px(C.paintDark, x - 6, y + 5, 26, Math.max(2, jaw - 2));
  if (jaw > 8) {
    // A luz do Hóspede no fundo da garganta.
    px(C.glow, x - 3, y + 8, 10, jaw - 5);
    px(C.glowLight, x - 1, y + 10, 5, jaw - 9);
  }
  px(C.woodDark, x - 12, y + 6 + jaw, 37, 9);
  px(C.wood, x - 10, y + 6 + jaw, 33, 6);
  px(C.paint, x - 6, y + 6 + jaw, 30, 2);
  for (let n = 0; n < 6; n++) px(C.white, x - 3 + n * 5, y + 2 + jaw + (n % 5 === 0 ? -2 : 0), 3, n % 5 === 0 ? 6 : 4);
  for (let n = 0; n < 5; n++) line(C.mane, x - 6 + n * 5, y + 14 + jaw, x - 8 + n * 5, y + 19 + jaw + (n % 2) * 3, 2);

  // Crânio de madeira, com a testa franzida e o focinho largo.
  for (let row = 0; row < 25; row++) {
    const half = 15 + Math.sin((row / 25) * Math.PI) * 5;
    px(C.woodDark, x - half, y - 18 + row, half * 2, 1);
    px(C.wood, x - half + 5, y - 18 + row, half * 2 - 7, 1);
    if (row % 6 === 3) px(C.woodDark, x - half + 7, y - 18 + row, 10 + noise(row, 4) * 10, 1);
  }
  px(C.woodLight, x - 8, y - 18, 22, 2);
  px(C.woodDark, x + 9, y - 3, 17, 10);
  px(C.wood, x + 9, y - 3, 16, 7);
  px(C.woodLight, x + 11, y - 4, 12, 2);
  px(C.void, x + 20, y, 3, 3);
  px(C.void, x + 13, y, 3, 3);
  px(C.paint, x - 8, y + 5, 33, 3);
  px(C.paintLight, x - 6, y + 5, 30, 1);
  for (let n = 0; n < 6; n++) px(C.white, x - 4 + n * 5, y + 8, 3, n % 5 === 0 ? 6 : 3);

  // Olhos arregalados, pintados de branco, com o brilho por dentro.
  for (const [dx, w] of [[-7, 10], [7, 9]]) {
    px(C.void, x + dx - 1, y - 13, w + 2, 9);
    if (stunned) {
      px(C.woodDark, x + dx, y - 12, w, 7);
      line(C.white, x + dx, y - 8, x + dx + w - 1, y - 8);
      continue;
    }
    px(C.white, x + dx, y - 12, w, 7);
    px(rage ? C.glow : '#2b8f86', x + dx + 3, y - 12, 5, 7);
    px(rage ? C.glowLight : C.void, x + dx + 4, y - 10, 3, 3);
  }
  // Sobrancelhas de tinta.
  line(C.paintLight, x - 10, y - (stunned ? 14 : 18), x + 3, y - 14, 3);
  line(C.paintLight, x + 6, y - 14, x + 17, y - (stunned ? 14 : 18), 3);
}
