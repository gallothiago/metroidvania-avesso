import * as Phaser from 'phaser';
import { createSheet, type Pen } from './sheet';

export const INTOCADO = 'intocado';
export const HOSPEDEIRO = 'hospedeiro';
export const SLASH = 'corte';
export const FLASK = 'frasco';

export const PlayerFrames = {
  idle: [0, 1],
  run: [2, 3, 4, 5, 6, 7],
  rise: 8,
  fall: 9,
  windup: 10,
  strike: 11,
  roll: 12,
  hurt: 13,
  dead: 14,
  drink: 15,
};
export const HostFrames = { walk: [0, 1, 2, 3], windup: [4, 5], strike: 6, recovery: 7, hurt: 8 };

const OUTLINE = '#040308';

const P = {
  cloak: '#454154',
  cloakDark: '#292635',
  cloakLight: '#7a7489',
  trim: '#a59c94',
  void: '#0b0910',
  face: '#9a8a76',
  leg: '#1b1822',
  boot: '#4a3730',
  rag: '#8e2b2c',
  ragDark: '#561a20',
  flame: '#ffc766',
};

/** O Intocado: manto gasto, capuz fundo, um pano vermelho e uma chama pequena na cintura. */
export function createPlayerArt(scene: Phaser.Scene): void {
  createSheet(scene, { key: INTOCADO, width: 32, height: 30, count: 16, outline: OUTLINE, draw: drawPlayer });
}

function drawPlayer({ px, line }: Pen, i: number): void {
  if (i === PlayerFrames.roll) {
    const rows = [[13, 6], [11, 10], [10, 12], [9, 14], [9, 14], [9, 14], [9, 14], [9, 14], [10, 12], [10, 12], [11, 10], [13, 6]];
    rows.forEach(([x, w], y) => px(y < 3 ? P.cloakLight : y < 8 ? P.cloak : P.cloakDark, x, 13 + y, w, 1));
    px(P.void, 16, 17, 5, 3);
    line(P.rag, 9, 19, 14, 23, 2);
    px(P.boot, 13, 23, 5, 2);
    return;
  }
  if (i === PlayerFrames.dead) {
    px(P.cloakDark, 5, 25, 21, 4);
    px(P.cloak, 7, 24, 15, 3);
    px(P.cloakLight, 9, 24, 7, 1);
    px(P.void, 21, 24, 5, 4);
    px(P.face, 24, 26, 2, 1);
    px(P.ragDark, 13, 27, 8, 2);
    px(P.boot, 3, 26, 3, 3);
    return;
  }

  const running = i >= 2 && i <= 7;
  const step = running ? i - 2 : 0;
  const strides = [[5, -4], [3, -1], [-1, 2], [-4, 5], [-1, 3], [2, -1]];
  const lifts = [[0, 2], [0, 3], [0, 1], [2, 0], [3, 0], [1, 0]];
  const air = i === PlayerFrames.rise || i === PlayerFrames.fall;
  const legs = running ? strides[step] : i === PlayerFrames.strike ? [5, -3] : i === PlayerFrames.windup ? [2, -3] : air ? [2, -2] : [1, -2];
  const lift = running ? lifts[step] : i === PlayerFrames.rise ? [3, 0] : i === PlayerFrames.fall ? [1, 2] : [0, 0];
  const lean = running ? 2 : i === PlayerFrames.strike ? 2 : i === PlayerFrames.windup || i === PlayerFrames.hurt ? -2 : i === PlayerFrames.drink ? -1 : 0;
  const bob = running ? [0, 1, 0, 0, 1, 0][step] : i === 1 ? -1 : 0;
  const y = 7 - bob;

  // Pernas.
  legs.forEach((dx, n) => {
    const foot = 28 - lift[n];
    line(P.leg, 14 + n, 20 - bob, 14 + dx, foot - 2, 3);
    px(P.boot, 14 + dx, foot - 1, 4, 2);
  });

  // Barra do manto em farrapos, que atrasa em relação ao corpo.
  const drag = running ? 5 + (step % 3) : i === PlayerFrames.fall ? 1 : i === PlayerFrames.rise ? 3 : 2;
  const raise = i === PlayerFrames.fall ? 5 : running ? 2 : 0;
  for (let n = 0; n < 6; n++) {
    const length = 6 + ((n * 5 + i) % 4) - raise * (n / 6);
    line(n % 2 ? P.cloakDark : P.cloak, 11 + n * 1.6, y + 9, 11 + n * 1.6 - drag * (1 - n / 6), y + 9 + length, 2);
  }

  // Tronco.
  for (let n = 0; n < 9; n++) {
    const shift = lean * (1 - n / 9);
    px(P.cloakDark, 10 + shift, y + 5 + n, 4, 1);
    px(P.cloak, 13 + shift, y + 5 + n, 7, 1);
    px(P.cloakLight, 19 + shift, y + 5 + n);
  }
  px(P.ragDark, 11, y + 12, 9, 2);
  px(P.flame, 12, y + 14, 2, 2);

  // Capuz com o rosto quase todo na sombra.
  const hx = 11 + lean;
  px(P.cloakDark, hx, y, 5, 7);
  px(P.cloak, hx + 1, y - 1, 7, 7);
  // Ponta do capuz caída para trás e aba que esconde os olhos.
  px(P.cloakDark, hx - 2, y - 1, 3, 2);
  px(P.cloakDark, hx - 3, y + 1, 2, 2);
  px(P.cloakLight, hx + 1, y - 2, 5, 1);
  px(P.cloakLight, hx + 6, y - 1, 3, 1);
  px(P.cloak, hx + 7, y, 2, 1);
  px(P.void, hx + 5, y + 1, 4, 5);
  px(P.face, hx + 6, y + 4, 2, 1);
  px(P.trim, hx + 4, y + 1, 1, 4);

  // Pano vermelho no pescoço, a cor que identifica o jogador no escuro.
  const wind = running ? 7 : air ? 5 : 3;
  px(P.rag, hx + 1, y + 6, 8, 2);
  line(P.rag, hx + 1, y + 6, hx - wind, y + 8 + (i % 2) * 2, 2);
  px(P.ragDark, hx - wind, y + 9 + (i % 2) * 2, 2, 1);

  if (i === PlayerFrames.hurt) px(P.rag, 18, y + 9, 2, 2);
}

const H = {
  skin: '#8d8782',
  skinDark: '#575054',
  skinLight: '#b9b1a6',
  cloth: '#3b2f35',
  clothDark: '#241c23',
  meat: '#8b2d3c',
  meatDark: '#501a28',
  glow: '#ff5a3c',
  glowLight: '#ffc09a',
  bone: '#c8bda2',
};

/** Hospedeiro: corpo ressecado, cabeça aberta ao meio e o Hóspede saindo por ela. */
export function createHostArt(scene: Phaser.Scene): void {
  createSheet(scene, { key: HOSPEDEIRO, width: 44, height: 46, count: 9, outline: OUTLINE, draw: drawHost });
}

function drawHost({ px, line }: Pen, i: number): void {
  const walking = i < 4;
  const legs = walking ? [[4, -3], [1, 0], [-3, 4], [0, 1]][i] : i === HostFrames.strike ? [6, -4] : [2, -3];
  const alert = i === 4 || i === 5 || i === HostFrames.strike;
  const lean = i === HostFrames.strike ? 4 : i === HostFrames.hurt ? -4 : i === 4 || i === 5 ? -2 : i === HostFrames.recovery ? 5 : 1;
  const sink = i === HostFrames.recovery ? 4 : walking && i % 2 ? 1 : 0;
  const x = 18;
  const y = 20 + sink;

  legs.forEach((dx, n) => {
    line(n ? H.skinDark : H.skin, x + 1 + n * 2, y + 14, x + 1 + dx * 0.4 + n, y + 19, 3);
    line(n ? H.skinDark : H.skin, x + 1 + dx * 0.4 + n, y + 19, x + dx, 43, 2);
    px(n ? H.skinDark : H.skin, x + dx, 43, 4, 2);
  });

  // Braço de trás, comprido demais.
  line(H.skinDark, x + lean, y + 5, x - 4 + lean, y + 13, 2);
  line(H.skinDark, x - 4 + lean, y + 13, x - 2 + lean, y + 19, 2);

  // Tronco curvado: costelas, trapos e carne exposta.
  for (let n = 0; n < 13; n++) {
    const shift = lean * (1 - n / 13);
    px(H.skinDark, x - 1 + shift, y + 3 + n, 3, 1);
    px(H.skin, x + 2 + shift, y + 3 + n, 5, 1);
    if (n > 1 && n < 8 && n % 2 === 0) px(H.skinDark, x + 3 + shift, y + 3 + n, 4, 1);
  }
  px(H.meatDark, x + 2 + lean * 0.5, y + 7, 3, 4);
  px(alert ? H.glow : H.meat, x + 3 + lean * 0.5, y + 8, 1, 2);
  for (let n = 0; n < 5; n++) line(n % 2 ? H.cloth : H.clothDark, x - 1 + n * 2, y + 12, x - 2 + n * 2, y + 17 + ((n * 3 + i) % 4), 2);
  line(H.cloth, x - 1 + lean, y + 3, x + 6 + lean * 0.5, y + 9, 2);

  // Cabeça partida: as duas metades se afastam e o Hóspede aparece no meio.
  const hx = x + lean + 1;
  const open = alert ? 2 : 1;
  px(H.skinDark, hx - open, y - 4, 3, 7);
  px(H.skin, hx + 3 + open, y - 3, 3, 6);
  px(H.skinLight, hx + 5 + open, y - 2, 1, 3);
  px(H.meatDark, hx + 1, y - 3, 3 + open, 7);
  px(alert ? H.glowLight : H.glow, hx + 2, y - 2, 2, alert ? 4 : 2);
  // Filamentos do Hóspede.
  for (let n = 0; n < 4; n++) {
    const height = (alert ? 9 : 5) + ((n * 3 + i) % 3);
    const sway = Math.sin(n * 2 + i * 1.6) * 3 + (n - 1.5) * (alert ? 2.5 : 1.3);
    line(n % 2 ? H.meat : H.meatDark, hx + 2 + n * 0.6, y - 3, hx + 2 + sway, y - 3 - height);
    px(H.glow, hx + 2 + sway, y - 4 - height);
  }

  // Braço da garra: pendurado, erguido no aviso ou esticado no golpe.
  const sx = x + 5 + lean;
  const sy = y + 5;
  const [ex, ey, cx, cy] = i === 4 || i === 5 ? [-7, -8, -3, -15] : i === HostFrames.strike ? [6, 1, 13, 4] : i === HostFrames.recovery ? [4, 7, 8, 13] : [3, 6, 4, 13];
  line(H.skin, sx, sy, sx + ex, sy + ey, 3);
  line(H.skinLight, sx + ex, sy + ey, sx + cx, sy + cy, 2);
  const claw = i === HostFrames.strike ? [5, 1] : i === 4 || i === 5 ? [3, -4] : [1, 5];
  for (let n = 0; n < 3; n++) line(H.bone, sx + cx + n, sy + cy + (claw[0] > claw[1] ? n * 2 : 0), sx + cx + claw[0] + n, sy + cy + claw[1] + n);
}

/** Frasco de Luz: uma lamparina pequena. Quadro 0 cheio, quadro 1 vazio. */
export function createFlaskArt(scene: Phaser.Scene): void {
  createSheet(scene, {
    key: FLASK,
    width: 9,
    height: 12,
    count: 2,
    outline: OUTLINE,
    draw: ({ px }, i) => {
      px('#5e5b6b', 3, 1, 3, 1);
      px('#34323e', 2, 2, 5, 1);
      px(i ? '#17141c' : '#e08a34', 2, 3, 5, 6);
      if (!i) px('#ffc766', 3, 4, 3, 4);
      if (!i) px('#fff0c0', 4, 5, 1, 2);
      px('#34323e', 2, 9, 5, 1);
    },
  });
}

/** Rastro em meia-lua do golpe, claro para ser tingido na cor de quem ataca. */
export function createSlashArt(scene: Phaser.Scene): void {
  createSheet(scene, {
    key: SLASH,
    width: 32,
    height: 32,
    draw: ({ px }) => {
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const outer = Math.hypot(x - 8, y - 16) <= 22;
          const inner = Math.hypot(x - 1, y - 16) <= 23;
          if (outer && !inner && Math.abs(y - 16) < 15) px(Math.hypot(x - 8, y - 16) > 20 ? '#ffffff' : '#b0b0b8', x, y);
        }
      }
    },
  });
}
