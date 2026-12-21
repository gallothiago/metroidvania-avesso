import * as Phaser from 'phaser';
import { createSheet, noise, type Pen } from './sheet';

export const VAQUEIRO = 'vaqueiro';
/** Quadros da textura, na ordem em que são desenhados. */
export const Frames = {
  walk: [0, 1, 2, 3],
  gallop: [4, 5, 6, 7],
  scrape: [8, 9],
  rear: 10,
  whipUp: 11,
  whipOut: 12,
  stunned: 13,
};

/** Espaço acima do desenho, para o laço girar. */
const HEADROOM = 8;

interface Pose {
  /** Avanço de cada pata: trás longe, trás perto, frente longe, frente perto. */
  legs: [number, number, number, number];
  lift?: [number, number, number, number];
  bob?: number;
  head?: number;
  arm: 'rein' | 'up' | 'out' | 'limp';
}

const POSES: Pose[] = [
  { legs: [2, -2, -2, 2], arm: 'rein' },
  { legs: [0, 0, 0, 0], lift: [2, 0, 0, 2], bob: 1, arm: 'rein' },
  { legs: [-2, 2, 2, -2], arm: 'rein' },
  { legs: [0, 0, 0, 0], lift: [0, 2, 2, 0], bob: 1, arm: 'rein' },

  { legs: [-6, -4, 6, 8], lift: [2, 1, 3, 2], bob: 2, head: 3, arm: 'up' },
  { legs: [-2, 0, 3, 5], head: 4, arm: 'up' },
  { legs: [5, 7, -4, -2], lift: [1, 2, 2, 1], bob: 1, head: 5, arm: 'up' },
  { legs: [2, 4, 0, 2], lift: [3, 3, 0, 0], bob: 2, head: 4, arm: 'up' },

  { legs: [0, 0, 0, 4], lift: [0, 0, 0, 3], head: 7, arm: 'up' },
  { legs: [0, 0, 0, -4], head: 8, arm: 'up' },
  { legs: [0, 1, 5, 8], lift: [0, 0, 5, 7], head: -3, arm: 'up' },
  { legs: [0, 0, 0, 0], arm: 'up' },
  { legs: [1, 1, 1, 1], head: 1, arm: 'out' },
  { legs: [-1, 1, -2, 2], bob: -2, head: 10, arm: 'limp' },
];

const C = {
  void: '#07060c',
  hideDark: '#12141f',
  hide: '#1f2433',
  hideLight: '#39435a',
  drop: '#7f97ab',
  bone: '#c8bda2',
  boneShade: '#7d7362',
  boneDark: '#4a4238',
  ember: '#ff4a2e',
  emberDim: '#8e1f1a',
  leatherDark: '#1d0f10',
  leather: '#3b1c19',
  leatherLight: '#6b3428',
  flesh: '#7a2329',
  fleshLight: '#a8393a',
  hat: '#2c1816',
  hatLight: '#583228',
  rope: '#9a8358',
};

/** Desenha todos os quadros do chefe, ponto a ponto, olhando para a direita. */
export function createVaqueiroArt(scene: Phaser.Scene): void {
  createSheet(scene, {
    key: VAQUEIRO,
    width: 72,
    height: 68,
    count: POSES.length,
    outline: '#030206',
    draw: ({ px, line }, i) =>
      drawPose(
        {
          px: (color, x, y, w, h) => px(color, x, y + HEADROOM, w, h),
          line: (color, x0, y0, x1, y1, size) => line(color, x0, y0 + HEADROOM, x1, y1 + HEADROOM, size),
        },
        POSES[i],
        i,
      ),
  });
}

function drawPose({ px, line }: Pen, pose: Pose, seed: number): void {
  const bob = pose.bob ?? 0;
  const head = pose.head ?? 0;
  const lift = pose.lift ?? [0, 0, 0, 0];
  const top = 29 - bob;

  // Patas finas demais para o corpo: osso à mostra do joelho para baixo.
  const leg = (x: number, i: number, near: boolean) => {
    const swing = pose.legs[i];
    const foot = 59 - lift[i];
    const start = top + 13;
    const knee = Math.round((start + foot) / 2);
    for (let y = start; y < foot; y++) {
      const t = (y - start) / (foot - start);
      const at = x + swing * t;
      if (y < knee) {
        px(near ? C.hide : C.hideDark, at, y, 6, 1);
        if (near) px(C.hideLight, at + 5, y);
      } else {
        px(near ? C.boneShade : C.boneDark, at + 1, y, 2, 1);
        if (near) px(C.bone, at + 2, y);
      }
    }
    px(near ? C.boneShade : C.boneDark, x + swing * 0.5, knee - 1, 5, 2);
    px(C.void, x + swing - 1, foot - 3, 6, 3);
  };

  leg(17, 0, false);
  leg(41, 2, false);

  // Cauda: chuva que escorre e não chega ao chão.
  for (let i = 0; i < 18; i++) px(i % 4 === 3 ? C.drop : C.hideLight, 10 - Math.sin(i / 4 + seed) * 2, top + 4 + i, i > 12 ? 1 : 2, 1);

  const rows = [
    [34, 9], [31, 15], [17, 31], [14, 35], [12, 38], [11, 40], [11, 41], [11, 41], [11, 41], [11, 40],
    [12, 39], [13, 36], [15, 32], [18, 27], [22, 20], [26, 12],
  ];
  rows.forEach(([x, w], i) => px(i < 2 ? C.hideLight : i < 9 ? C.hide : C.hideDark, x, top + i, w, 1));

  // Barriga aberta: vazio por dentro, costelas por fora e uma brasa no fundo.
  px(C.void, 17, top + 5, 13, 9);
  px(C.void, 19, top + 14, 9, 2);
  px(C.emberDim, 21, top + 8, 6, 3);
  px(seed % 2 ? C.ember : C.emberDim, 23, top + 9, 2, 1);
  for (let i = 0; i < 5; i++) {
    px(C.boneShade, 17 + i * 3, top + 4, 1, 9);
    px(C.bone, 17 + i * 3, top + 4, 1, 3);
    px(C.boneDark, 18 + i * 3, top + 12, 1, 2);
  }
  // Espinha saltada no lombo.
  for (let i = 0; i < 5; i++) px(C.boneShade, 14 + i * 3, top + 2 + (i < 2 ? 1 : 0), 2, 1);
  // Chuva seca que pinga do couro.
  for (let i = 0; i < 12; i++) {
    const x = 32 + noise(i, 1) * 17;
    px(i % 3 ? C.hideLight : C.drop, x, top + 4 + ((i * 5 + seed * 2) % 9), 1, 3);
  }
  for (let i = 0; i < 6; i++) px(C.hideLight, 15 + i * 6, top + 15 + ((i * 3 + seed * 2) % 7), 1, 2);

  leg(14, 1, true);
  leg(38, 3, true);

  // Pescoço em carne e a cabeça: só a caveira.
  const hx = 52;
  const hy = top + 3 + head;
  for (let i = 0; i < 9; i++) px(i < 3 ? C.hideLight : C.hide, 44 + i, top + 1 + (head * i) / 9, 3, 12 - i / 2);
  for (let i = 0; i < 3; i++) line(C.flesh, 45, top + 4 + i * 3, 52, hy + 3 + i * 2);
  px(C.bone, hx, hy, 9, 7);
  px(C.boneShade, hx, hy + 5, 9, 2);
  px(C.bone, hx + 8, hy + 2, 6, 5);
  px(C.boneShade, hx + 8, hy + 6, 7, 2);
  px(C.boneDark, hx + 2, hy + 9, 11, 2);
  px(C.void, hx + 3, hy + 8, 11, 1);
  for (let i = 0; i < 5; i++) px(C.bone, hx + 5 + i * 2, hy + 8, 1, 1);
  px(C.void, hx + 12, hy + 4, 2, 2);
  px(C.void, hx + 4, hy + 2, 4, 3);
  px(C.ember, hx + 5, hy + 3, 2, 1);
  line(C.boneDark, hx + 8, hy, hx + 10, hy + 3);
  // Chifres longos, um deles partido.
  [[0, 0], [1, -1], [2, -2], [4, -3], [6, -3], [8, -4], [9, -5], [10, -7], [10, -9], [9, -11]].forEach(([dx, dy], i) => {
    px(i < 5 ? C.boneDark : C.boneShade, hx + 2 + dx, hy - 1 + dy, 2, 2);
    if (i > 2) px(C.bone, hx + 2 + dx, hy - 1 + dy);
  });
  line(C.boneDark, hx - 1, hy, hx - 4, hy - 4, 2);

  // Vaqueiro: não monta o boi, cresce dele. As raízes de carne descem pelo lombo.
  const limp = pose.arm === 'limp' ? 3 : 0;
  const ry = top - 14 + limp;
  const roots = [[27, 9, -3], [30, 13, -1], [34, 14, 1], [37, 10, 4], [39, 6, 6]];
  roots.forEach(([x, length, drift], i) => {
    line(i % 2 ? C.flesh : C.leather, x, top - 3, x + drift, top - 3 + length, 2);
    px(C.fleshLight, x + drift, top - 4 + length);
  });
  px(C.leatherDark, 27, top - 4, 12, 6);
  px(C.leather, 31, top - 4, 7, 5);

  // Capa em farrapos, que escorre para trás.
  for (let i = 0; i < 9; i++) {
    const length = 15 + ((i * 7) % 6) + (seed % 2);
    line(i % 3 ? C.leatherDark : C.hideDark, 28 - i * 0.5, ry + 4 + i * 0.6, 24 - i * 1.4, ry + 4 + length, 2);
  }
  // Tronco curvado, costurado na própria pele.
  px(C.leatherDark, 27, ry + 3, 12, 5);
  px(C.leatherDark, 28, ry + 8, 10, 8);
  px(C.leather, 31, ry + 3, 8, 5);
  px(C.leather, 31, ry + 8, 7, 6);
  px(C.leatherLight, 37, ry + 4, 1, 7);
  line(C.fleshLight, 34, ry + 4, 33, ry + 13);
  for (let i = 0; i < 4; i++) px(C.boneShade, 32, ry + 5 + i * 2.5, 4, 1);

  // Sob o chapéu não há rosto, só o escuro e uma brasa.
  const fx = 32 + limp;
  px(C.leatherDark, fx, ry - 3, 7, 7);
  px(C.void, fx + 2, ry - 3, 5, 6);
  px(C.ember, fx + 4, ry - 1, 2, 1);
  px(C.emberDim, fx + 3, ry, 1, 1);
  for (let i = 0; i < 3; i++) px(C.flesh, fx + 2 + i * 2, ry + 3, 1, 1 + (i % 2) * 2);
  line(C.hat, fx - 6, ry - 3, fx + 11, ry - 5, 2);
  line(C.hatLight, fx - 5, ry - 4, fx + 11, ry - 6);
  px(C.hat, fx - 1, ry - 10, 8, 6);
  px(C.hatLight, fx, ry - 10, 6, 1);
  px(C.void, fx - 1, ry - 6, 8, 1);

  const sy = ry + 5;
  if (pose.arm === 'rein') {
    line(C.leatherDark, 34, sy, 41, sy + 6, 3);
    px(C.boneShade, 42, sy + 6, 3, 3);
    line(C.rope, 45, sy + 8, hx + 4, hy + 6);
  } else if (pose.arm === 'up') {
    line(C.leatherDark, 32, sy, 25, sy - 9, 3);
    px(C.leatherLight, 27, sy - 7, 1, 4);
    px(C.boneShade, 24, sy - 12, 3, 3);
    for (let a = 0; a < 44; a++) {
      const angle = (a / 44) * Math.PI * 2;
      px(a % 5 ? C.rope : C.boneDark, 20 + Math.cos(angle) * 12, sy - 14 + Math.sin(angle) * (3 + (seed % 2)));
    }
  } else if (pose.arm === 'out') {
    line(C.leatherDark, 35, sy, 46, sy + 5, 3);
    line(C.leatherLight, 38, sy, 46, sy + 5);
    px(C.boneShade, 47, sy + 5, 4, 3);
  } else {
    line(C.leatherDark, 35, sy, 39, sy + 11, 3);
    px(C.boneShade, 39, sy + 12, 3, 3);
  }
}
