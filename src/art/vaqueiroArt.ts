import * as Phaser from 'phaser';

export const VAQUEIRO = 'vaqueiro';
export const FRAME = { width: 72, height: 68 };
/** Espaço acima do desenho, para o laço girar. */
const HEADROOM = 8;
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
  outline: '#120a10',
  rainDark: '#34445c',
  rain: '#5b7694',
  rainLight: '#93b3c9',
  drop: '#d5ecf2',
  horn: '#efe3c4',
  hornShade: '#b39d78',
  eye: '#ffcf5a',
  leatherDark: '#4e2417',
  leather: '#8c4526',
  leatherLight: '#c3713a',
  flesh: '#a5483f',
  hat: '#a65c2e',
  hatShade: '#6d3519',
  rope: '#e0bd85',
};

/** Desenha todos os quadros do chefe, ponto a ponto, olhando para a direita. */
export function createVaqueiroArt(scene: Phaser.Scene): void {
  if (scene.textures.exists(VAQUEIRO)) return;
  const { width, height } = FRAME;
  const texture = scene.textures.createCanvas(VAQUEIRO, width * POSES.length, height)!;
  POSES.forEach((pose, i) => {
    const frame = document.createElement('canvas');
    frame.width = width;
    frame.height = height;
    const g = frame.getContext('2d')!;
    g.translate(0, HEADROOM);
    drawPose(g, pose, i);
    g.resetTransform();
    outline(g);
    texture.context.drawImage(frame, i * width, 0);
    texture.add(i, 0, i * width, 0, width, height);
  });
  texture.refresh();
}

function drawPose(g: CanvasRenderingContext2D, pose: Pose, seed: number): void {
  const bob = pose.bob ?? 0;
  const head = pose.head ?? 0;
  const lift = pose.lift ?? [0, 0, 0, 0];
  const px = (color: string, x: number, y: number, w = 1, h = 1) => {
    g.fillStyle = color;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  };

  const top = 29 - bob;
  const leg = (x: number, i: number, near: boolean) => {
    const dark = near ? C.rain : C.rainDark;
    const swing = pose.legs[i];
    const foot = 59 - lift[i];
    const knee = Math.round((top + 15 + foot) / 2);
    for (let y = top + 13; y < foot; y++) {
      const t = (y - top - 13) / (foot - top - 13);
      const bend = y < knee ? t : t * 0.9 + 0.1;
      const thick = y < knee ? 6 : 4;
      px(dark, x + swing * bend, y, thick, 1);
      if (near) px(C.rainLight, x + swing * bend + thick - 1, y);
    }
    px(C.outline, x + swing - 1, foot - 3, 6, 3);
    px(near ? C.hornShade : C.rainDark, x + swing, foot - 3, 5, 1);
  };

  leg(17, 0, false);
  leg(41, 2, false);

  // Cauda: um fio de chuva com a ponta esfiapada.
  for (let i = 0; i < 16; i++) px(i > 11 ? C.drop : C.rain, 10 - Math.sin(i / 4 + seed) * 2, top + 4 + i, i > 11 ? 3 : 2, 1);

  // Tronco, com o cupim alto do boi de sertão.
  const rows = [
    [34, 9], [31, 15], [17, 31], [14, 35], [12, 38], [11, 40], [11, 41], [11, 41], [11, 41], [11, 40],
    [12, 39], [12, 38], [13, 36], [14, 34], [16, 30], [19, 23],
  ];
  rows.forEach(([x, w], i) => {
    px(i < 5 ? C.rainLight : i < 11 ? C.rain : C.rainDark, x, top + i, w, 1);
  });
  // Chuva seca: riscos verticais que correm dentro do corpo.
  for (let i = 0; i < 26; i++) {
    const x = 13 + ((i * 11 + 3) % 37);
    const y = top + 3 + ((i * 7 + seed * 3) % 10);
    px(i % 3 === 0 ? C.drop : i % 3 === 1 ? C.rainDark : C.rainLight, x, y, 1, 3);
  }
  // Costelas aparentes.
  for (let i = 0; i < 4; i++) px(C.rainDark, 20 + i * 4, top + 6, 1, 7);

  leg(14, 1, true);
  leg(38, 3, true);

  // Pescoço e cabeça.
  const hx = 52;
  const hy = top + 3 + head;
  for (let i = 0; i < 9; i++) px(i < 3 ? C.rainLight : C.rain, 44 + i, top + 1 + (head * i) / 9, 3, 13 - i / 2);
  px(C.rain, hx, hy, 10, 9);
  px(C.rainLight, hx, hy, 9, 2);
  px(C.rain, hx + 8, hy + 3, 6, 8);
  px(C.rainDark, hx + 1, hy + 8, 11, 2);
  px(C.rainDark, hx + 9, hy + 9, 6, 3);
  px(C.outline, hx + 12, hy + 7, 1, 2);
  px(C.eye, hx + 6, hy + 3, 2, 2);
  px(C.drop, hx + 7, hy + 3);
  px(C.rainDark, hx - 3, hy + 1, 4, 3);
  // Chifres longos, curvos para a frente.
  [[0, 0], [1, -1], [2, -2], [4, -3], [6, -3], [8, -4], [9, -5], [10, -7], [10, -8]].forEach(([dx, dy], i) => {
    px(i < 6 ? C.hornShade : C.horn, hx + 3 + dx, hy - 1 + dy, 2, 2);
    if (i > 1) px(C.horn, hx + 3 + dx, hy - 1 + dy);
  });

  // Vaqueiro: a perna e o gibão entram no lombo, costurados como raízes.
  const limp = pose.arm === 'limp' ? 3 : 0;
  const ry = top - 14 + limp;
  px(C.leatherDark, 29, top - 2, 7, 13);
  px(C.leather, 31, top - 2, 5, 11);
  px(C.leatherLight, 34, top, 1, 8);
  px(C.leatherDark, 31, top + 10, 8, 3);
  [[26, 1], [27, 4], [38, 2], [37, 6], [28, 9]].forEach(([x, y]) => px(C.flesh, x, top + y, 3, 1));

  px(C.leatherDark, 26, ry + 3, 13, 5);
  px(C.leatherDark, 27, ry + 8, 11, 8);
  px(C.leather, 29, ry + 3, 10, 5);
  px(C.leather, 30, ry + 8, 8, 7);
  px(C.leatherLight, 36, ry + 4, 2, 9);
  px(C.flesh, 32, ry + 4, 1, 12);
  for (let i = 0; i < 4; i++) px(C.rope, 31, ry + 5 + i * 3, 3, 1);
  px(C.leatherDark, 28, ry + 12, 10, 1);
  // Franjas do gibão.
  for (let i = 0; i < 5; i++) px(C.leatherDark, 27 + i * 2, ry + 16, 1, 2 + (i % 2));

  // Rosto sem feições, só couro repuxado, e o chapéu.
  const fx = 30 + limp;
  px(C.leather, fx, ry - 5, 8, 8);
  px(C.leatherDark, fx, ry - 5, 3, 8);
  px(C.flesh, fx + 4, ry + 1, 4, 1);
  px(C.eye, fx + 5, ry - 2, 2, 1);
  px(C.hatShade, fx - 4, ry - 6, 16, 2);
  px(C.hat, fx - 3, ry - 7, 15, 1);
  px(C.hat, fx, ry - 11, 8, 4);
  px(C.leatherLight, fx + 1, ry - 11, 5, 1);
  px(C.hatShade, fx, ry - 8, 8, 1);

  // Braço e laço.
  const line = (x0: number, y0: number, x1: number, y1: number, color: string, size: number) => {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= steps; i++) px(color, x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, size, size);
  };
  const sy = ry + 5;
  if (pose.arm === 'rein') {
    line(33, sy, 41, sy + 6, C.leatherDark, 3);
    px(C.flesh, 42, sy + 6, 3, 3);
    line(45, sy + 8, hx + 4, hy + 6, C.rope, 1);
  } else if (pose.arm === 'up') {
    line(31, sy, 25, sy - 9, C.leatherDark, 3);
    px(C.flesh, 24, sy - 12, 3, 3);
    // Laço girando sobre a cabeça.
    const tilt = seed % 2;
    for (let a = 0; a < 40; a++) {
      const angle = (a / 40) * Math.PI * 2;
      px(C.rope, 20 + Math.cos(angle) * 11, sy - 15 + Math.sin(angle) * (3 + tilt));
    }
  } else if (pose.arm === 'out') {
    line(34, sy, 46, sy + 2, C.leatherDark, 3);
    line(37, sy, 46, sy + 2, C.leatherLight, 1);
    px(C.flesh, 47, sy + 1, 4, 3);
  } else {
    line(33, sy, 37, sy + 11, C.leatherDark, 3);
    px(C.flesh, 37, sy + 12, 3, 3);
  }
}

/** Contorno escuro de um ponto em volta de tudo o que foi desenhado. */
function outline(g: CanvasRenderingContext2D): void {
  const { width, height } = FRAME;
  const { data } = g.getImageData(0, 0, width, height);
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height && data[(y * width + x) * 4 + 3] > 0;
  g.fillStyle = C.outline;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) g.fillRect(x, y, 1, 1);
    }
  }
}
