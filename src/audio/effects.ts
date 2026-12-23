import { drive, filter, hiss, pluck, reverb, tone, type Ctx } from './synth';

interface Effect {
  seconds: number;
  /** Volume máximo, de 0 a 1. */
  peak: number;
  draw: (ctx: Ctx, out: AudioNode) => void;
}

/** Voz de criatura: rosnado grave, distorcido, que desliza de um tom a outro. */
function growl(ctx: Ctx, out: AudioNode, at: number, duration: number, from: number, to: number, roughness: number): void {
  const throat = drive(ctx, filter(ctx, out, 'lowpass', 1500), 4);
  const mouth = filter(ctx, throat, 'peaking', 520, 2, 9);
  for (const detune of [1, 1.013, 0.502]) {
    tone(ctx, mouth, { at, duration, from: from * detune, to: to * detune, volume: 0.3, type: 'sawtooth', attack: duration * 0.25, vibrato: { rate: roughness, depth: from * 0.16 } });
  }
  hiss(ctx, mouth, { at, duration, volume: 0.25, from: 700, to: 350, q: 0.8, attack: duration * 0.3 });
}

const thud = (ctx: Ctx, out: AudioNode, at: number, from: number, volume: number, duration = 0.2) =>
  tone(ctx, out, { at, duration, from, to: from * 0.35, volume });

/** Fala de rádio: cada sílaba é um zumbido que passa por três ressonâncias, como uma boca. */
function speak(ctx: Ctx, out: AudioNode, at: number, pitch: number, volume: number, syllables: [seconds: number, f1: number, f2: number, bend: number][]): void {
  for (const [seconds, f1, f2, bend] of syllables) {
    for (const [frequency, q, gain] of [[f1, 7, 1], [f2, 11, 0.7], [2700, 9, 0.25]]) {
      const mouth = filter(ctx, out, 'bandpass', frequency, q);
      tone(ctx, mouth, { at, duration: seconds * 1.15, from: pitch * bend, to: pitch * bend * 0.94, volume: volume * gain, type: 'sawtooth', attack: seconds * 0.2, vibrato: { rate: 5, depth: pitch * 0.02 } });
    }
    at += seconds;
  }
}

/** “Tem alguém aí?” */
const ANYONE: [number, number, number, number][] = [[0.24, 480, 1850, 1], [0.17, 740, 1180, 1.04], [0.3, 450, 1950, 1.1], [0.16, 760, 1250, 1.02], [0.42, 300, 2250, 1.28]];

// Os sons são gravados nesta ordem; os primeiros a tocar vêm antes.
const EFFECTS_DATA = {
  menu: { seconds: 0.08, peak: 0.14, draw: (c, o) => pluck(c, o, 0, 520, 0.07, 0.6) },
  // Cena de abertura, que pode começar segundos depois de abrir o jogo
  noite: { seconds: 9, peak: 0.16, draw: (c, o) => {
    hiss(c, o, { duration: 9, volume: 0.3, type: 'lowpass', from: 260, attack: 1 });
    for (let at = 0.2; at < 8.4; at += 0.42 + Math.random() * 0.3) {
      for (let i = 0; i < 3; i++) tone(c, o, { at: at + i * 0.05, duration: 0.045, from: 4300, volume: 0.13, attack: 0.012 });
    }
    // Um carro que passa longe.
    hiss(c, o, { at: 2.5, duration: 4.5, volume: 0.5, from: 300, to: 180, attack: 2 });
  } },
  chiado: { seconds: 5, peak: 0.24, draw: (c, o) => {
    const radio = filter(c, o, 'highpass', 500);
    for (let at = 0; at < 4.6; at += 0.25) hiss(c, radio, { at, duration: 0.4, volume: 0.1 + Math.random() * 0.3, from: 1500 + Math.random() * 2500, q: 0.8, attack: 0.08 });
    tone(c, radio, { at: 0.4, duration: 3.6, from: 900, to: 2300, volume: 0.07, attack: 1.2, vibrato: { rate: 7, depth: 60 } });
  } },
  vozDaRadio: { seconds: 2.4, peak: 0.5, draw: (c, o) => {
    const radio = filter(c, filter(c, drive(c, o, 1.6), 'highpass', 380), 'lowpass', 2900);
    speak(c, radio, 0.25, 104, 0.8, ANYONE);
    speak(c, radio, 0.27, 52, 0.4, ANYONE);
    hiss(c, radio, { duration: 2.3, volume: 0.06, from: 2000, q: 0.5, attack: 0.1 });
  } },
  vozes: { seconds: 8, peak: 0.6, draw: (c, o) => {
    const room = reverb(c, o, 1.8, 0.6);
    // Cada vez mais gente respondendo por cima dos outros.
    for (let i = 0; i < 26; i++) {
      const at = 6.4 * (i / 26) ** 0.6 + Math.random() * 0.3;
      const syllables = Array.from({ length: 4 }, () => [0.14 + Math.random() * 0.18, 300 + Math.random() * 500, 1000 + Math.random() * 1300, 0.9 + Math.random() * 0.35] as [number, number, number, number]);
      speak(c, i % 3 ? room : o, at, 85 + Math.random() * 170, 0.1 + i * 0.016, syllables);
    }
  } },
  solta: { seconds: 2.6, peak: 0.6, draw: (c, o) => {
    hiss(c, o, { duration: 1.3, volume: 0.5, from: 700, to: 3400, q: 0.7, attack: 0.9 });
    thud(c, o, 1.2, 70, 1.2, 1.2);
  } },
  ronco: { seconds: 11, peak: 0.85, draw: (c, o) => {
    const deep = drive(c, filter(c, o, 'lowpass', 420), 2.4);
    for (const [from, to, volume] of [[27, 58, 0.5], [40.5, 88, 0.35], [55, 121, 0.2]]) {
      tone(c, deep, { duration: 10.6, from, to, volume, type: 'sawtooth', attack: 9.4, vibrato: { rate: 9, depth: from * 0.05 } });
    }
    hiss(c, o, { duration: 10.6, volume: 0.7, type: 'lowpass', from: 90, to: 1500, attack: 9.8 });
  } },
  apaga: { seconds: 0.9, peak: 0.6, draw: (c, o) => {
    hiss(c, o, { duration: 0.05, volume: 0.9, from: 2600, q: 0.8 });
    tone(c, o, { duration: 0.8, from: 120, to: 32, volume: 0.6, type: 'sawtooth', lowpass: 500 });
  } },
  queimada: { seconds: 1.2, peak: 0.5, draw: (c, o) => {
    hiss(c, o, { duration: 1.1, volume: 0.8, from: 5200, to: 500, q: 0.6, attack: 0.01 });
    thud(c, o, 0, 95, 0.9, 0.5);
  } },
  ondas: { seconds: 9, peak: 0.34, draw: (c, o) => {
    for (const at of [0, 2.9, 5.6]) {
      hiss(c, o, { at, duration: 3.3, volume: 0.6, type: 'lowpass', from: 380, to: 1500, attack: 1.5 });
      hiss(c, o, { at: at + 1.2, duration: 2, volume: 0.13, from: 4200, to: 2200, q: 0.5, attack: 0.5 });
    }
  } },

  // Jogador
  passo: { seconds: 0.12, peak: 0.16, draw: (c, o) => {
    hiss(c, o, { duration: 0.07, volume: 0.5, from: 1400, to: 500, q: 0.6 });
    thud(c, o, 0, 110, 0.5, 0.07);
  } },
  pulo: { seconds: 0.22, peak: 0.2, draw: (c, o) => hiss(c, o, { duration: 0.2, volume: 0.5, from: 500, to: 1500, attack: 0.03 }) },
  puloDuplo: { seconds: 0.5, peak: 0.3, draw: (c, o) => {
    hiss(c, o, { duration: 0.32, volume: 0.4, from: 700, to: 3200, attack: 0.03 });
    tone(c, o, { duration: 0.45, from: 330, to: 660, volume: 0.25, type: 'triangle', attack: 0.02 });
  } },
  queda: { seconds: 0.2, peak: 0.28, draw: (c, o) => {
    thud(c, o, 0, 130, 0.8, 0.14);
    hiss(c, o, { duration: 0.16, volume: 0.35, from: 900, to: 300 });
  } },
  esquiva: { seconds: 0.4, peak: 0.3, draw: (c, o) => {
    hiss(c, o, { duration: 0.34, volume: 0.6, from: 380, to: 1300, q: 0.8, attack: 0.08 });
    thud(c, o, 0.2, 100, 0.35, 0.12);
  } },
  golpeEspada: { seconds: 0.24, peak: 0.34, draw: (c, o) => {
    hiss(c, o, { duration: 0.17, volume: 0.6, from: 1300, to: 4200, q: 1.8, attack: 0.05 });
    tone(c, o, { at: 0.03, duration: 0.18, from: 2900, to: 2500, volume: 0.035 });
  } },
  golpeMachado: { seconds: 0.42, peak: 0.46, draw: (c, o) => {
    hiss(c, o, { duration: 0.32, volume: 0.8, from: 260, to: 1100, q: 1.4, attack: 0.1 });
    tone(c, o, { duration: 0.3, from: 75, to: 140, volume: 0.4, attack: 0.12 });
  } },
  golpeLanca: { seconds: 0.22, peak: 0.32, draw: (c, o) => hiss(c, o, { duration: 0.17, volume: 0.6, from: 2400, to: 5200, q: 2.6, attack: 0.03 }) },
  tiro: { seconds: 0.35, peak: 0.36, draw: (c, o) => {
    pluck(c, o, 0, 196, 0.3, 0.8);
    hiss(c, o, { at: 0.01, duration: 0.16, volume: 0.5, from: 2600, to: 5400, q: 2, attack: 0.01 });
  } },
  tambor: { seconds: 0.7, peak: 0.7, draw: (c, o) => {
    thud(c, o, 0.05, 125, 1.2, 0.5);
    tone(c, o, { at: 0.05, duration: 0.3, from: 210, to: 150, volume: 0.4 });
    hiss(c, o, { duration: 0.09, volume: 0.4, from: 900, q: 1 });
  } },
  arara: { seconds: 0.6, peak: 0.42, draw: (c, o) => {
    for (const at of [0, 0.22]) tone(c, o, { at, duration: 0.2, from: 920, to: 610, volume: 0.35, type: 'sawtooth', lowpass: 2600, attack: 0.02, vibrato: { rate: 47, depth: 190 } });
    growl(c, o, 0.05, 0.45, 210, 160, 33);
  } },
  acerto: { seconds: 0.3, peak: 0.55, draw: (c, o) => {
    hiss(c, o, { duration: 0.06, volume: 0.9, from: 2600, to: 900, q: 0.7 });
    hiss(c, o, { at: 0.02, duration: 0.18, volume: 0.45, from: 700, to: 220, q: 1.2 });
    thud(c, o, 0, 190, 0.9, 0.16);
  } },
  acertoPesado: { seconds: 0.5, peak: 0.75, draw: (c, o) => {
    hiss(c, o, { duration: 0.08, volume: 1, from: 1900, to: 500, q: 0.6 });
    for (let i = 0; i < 4; i++) hiss(c, o, { at: 0.02 + i * 0.022, duration: 0.035, volume: 0.6, from: 1600 - i * 250, q: 3 });
    thud(c, o, 0, 130, 1, 0.38);
  } },
  ferido: { seconds: 0.45, peak: 0.6, draw: (c, o) => {
    thud(c, o, 0, 220, 0.9, 0.2);
    hiss(c, o, { duration: 0.12, volume: 0.6, from: 1500, to: 400 });
    growl(c, o, 0.03, 0.32, 210, 120, 26);
  } },
  morte: { seconds: 3.4, peak: 0.7, draw: (c, o) => {
    const room = reverb(c, o, 2.4, 0.9);
    // Sino rachado.
    [55, 110, 131, 164, 233, 311].forEach((f, i) => {
      for (const out of [o, room]) tone(c, out, { duration: 3 - i * 0.3, from: f, to: f * 0.985, volume: 0.32 / (i + 1), attack: 0.006 });
    });
    hiss(c, room, { duration: 1.6, volume: 0.25, from: 900, to: 120, attack: 0.3 });
  } },
  guarda: { seconds: 0.2, peak: 0.22, draw: (c, o) => {
    hiss(c, o, { duration: 0.12, volume: 0.5, from: 900, to: 2600, q: 1.6, attack: 0.03 });
    tone(c, o, { at: 0.04, duration: 0.12, from: 1480, volume: 0.08 });
  } },
  aparo: { seconds: 1.2, peak: 0.75, draw: (c, o) => {
    const room = reverb(c, o, 0.9, 0.5);
    hiss(c, o, { duration: 0.04, volume: 0.9, type: 'highpass', from: 2600, attack: 0.001 });
    for (const [f, volume] of [[1175, 0.4], [1760, 0.3], [2637, 0.22], [3951, 0.12]]) {
      tone(c, o, { duration: 0.7, from: f, volume, attack: 0.002 });
      tone(c, room, { duration: 0.5, from: f * 1.003, volume: volume * 0.6, attack: 0.002 });
    }
    thud(c, o, 0, 210, 0.7, 0.16);
  } },
  gole: { seconds: 0.62, peak: 0.28, draw: (c, o) => {
    for (let i = 0; i < 3; i++) tone(c, o, { at: 0.12 + i * 0.16, duration: 0.09, from: 240 + i * 30, to: 480 + i * 40, volume: 0.5, attack: 0.02 });
    hiss(c, o, { duration: 0.08, volume: 0.2, from: 3200, q: 4 });
  } },
  cura: { seconds: 1.4, peak: 0.42, draw: (c, o) => {
    const room = reverb(c, o, 1.2, 0.6);
    for (let i = 0; i < 9; i++) tone(c, o, { at: i * 0.014, duration: 0.08 + i * 0.01, from: 3000 + ((i * 7919) % 3600), volume: 0.12 });
    hiss(c, o, { duration: 0.09, volume: 0.4, type: 'highpass', from: 3800 });
    [330, 415, 494, 659].forEach((f, i) => tone(c, room, { at: 0.05 + i * 0.06, duration: 1, from: f, volume: 0.28, type: 'triangle', attack: 0.04 }));
  } },
  saudade: { seconds: 1.3, peak: 0.3, draw: (c, o) => {
    const room = reverb(c, o, 1.1, 0.8);
    [494, 587, 740].forEach((f, i) => {
      tone(c, o, { at: i * 0.08, duration: 0.6, from: f, to: f * 0.99, volume: 0.25, attack: 0.03 });
      tone(c, room, { at: i * 0.08, duration: 0.8, from: f * 2, volume: 0.1, attack: 0.05 });
    });
  } },
  // Candeeiro e menus
  descanso: { seconds: 2.6, peak: 0.4, draw: (c, o) => {
    const room = reverb(c, o, 1.8, 0.7);
    hiss(c, o, { duration: 0.5, volume: 0.35, from: 300, to: 1100, attack: 0.15 });
    [165, 247, 330, 415].forEach((f, i) => {
      pluck(c, o, 0.1 + i * 0.13, f, 2, 0.4);
      pluck(c, room, 0.1 + i * 0.13, f, 2, 0.3);
    });
  } },
  visita: { seconds: 1.1, peak: 0.5, draw: (c, o) => {
    const room = reverb(c, o, 1.1, 0.8);
    // Um fôlego puxado para dentro, e uma segunda voz logo embaixo da primeira.
    hiss(c, o, { duration: 0.32, volume: 0.6, from: 300, to: 2600, q: 1.4, attack: 0.28 });
    tone(c, room, { at: 0.24, duration: 0.7, from: 196, to: 98, volume: 0.4, type: 'sawtooth', lowpass: 900, attack: 0.02, vibrato: { rate: 6, depth: 9 } });
    tone(c, room, { at: 0.3, duration: 0.7, from: 207, to: 92, volume: 0.35, type: 'triangle', attack: 0.03 });
    thud(c, o, 0.28, 80, 0.9, 0.4);
  } },
  sombra: { seconds: 0.7, peak: 0.5, draw: (c, o) => {
    hiss(c, o, { duration: 0.22, volume: 0.8, from: 3200, to: 400, q: 0.9 });
    hiss(c, o, { at: 0.16, duration: 0.45, volume: 0.4, from: 1200, to: 2800, q: 2, attack: 0.05 });
    thud(c, o, 0.15, 120, 1, 0.3);
  } },
  nivel: { seconds: 2, peak: 0.45, draw: (c, o) => {
    const room = reverb(c, o, 1.6, 0.7);
    [165, 208, 247, 330, 494].forEach((f, i) => {
      tone(c, room, { at: i * 0.07, duration: 1.4, from: f, volume: 0.25, type: 'triangle', attack: 0.05 });
      pluck(c, o, i * 0.07, f * 2, 1.2, 0.3);
    });
  } },
  negado: { seconds: 0.2, peak: 0.24, draw: (c, o) => tone(c, o, { duration: 0.17, from: 120, to: 90, volume: 0.6, type: 'square', lowpass: 600 }) },
  portao: { seconds: 1.3, peak: 0.55, draw: (c, o) => {
    for (let i = 0; i < 9; i++) {
      tone(c, o, { at: i * 0.075, duration: 0.09, from: 310 + (i % 3) * 47, volume: 0.22, type: 'square', lowpass: 1700 });
      hiss(c, o, { at: i * 0.075, duration: 0.06, volume: 0.3, from: 2100, q: 3 });
    }
    thud(c, o, 0.74, 95, 1, 0.45);
    hiss(c, o, { at: 0.74, duration: 0.3, volume: 0.5, from: 900, to: 200 });
  } },
  porta: { seconds: 1.4, peak: 0.5, draw: (c, o) => {
    const room = reverb(c, o, 1.2, 0.8);
    tone(c, o, { duration: 0.6, from: 95, to: 150, volume: 0.3, type: 'sawtooth', lowpass: 700, attack: 0.15, vibrato: { rate: 13, depth: 12 } });
    thud(c, room, 0.55, 85, 1, 0.5);
  } },
  arma: { seconds: 0.25, peak: 0.24, draw: (c, o) => {
    hiss(c, o, { duration: 0.12, volume: 0.4, from: 1200, to: 3400, q: 1.5, attack: 0.04 });
    tone(c, o, { at: 0.08, duration: 0.14, from: 1870, volume: 0.1 });
    tone(c, o, { at: 0.08, duration: 0.1, from: 2790, volume: 0.06 });
  } },
  // Hospedeiro
  avisoHospedeiro: { seconds: 0.62, peak: 0.42, draw: (c, o) => growl(c, o, 0, 0.58, 90, 240, 31) },
  garra: { seconds: 0.26, peak: 0.42, draw: (c, o) => {
    for (let i = 0; i < 3; i++) hiss(c, o, { at: i * 0.022, duration: 0.15, volume: 0.5, from: 900 + i * 300, to: 3000, q: 2, attack: 0.03 });
  } },
  morteHospedeiro: { seconds: 1.3, peak: 0.5, draw: (c, o) => {
    const room = reverb(c, o, 1, 0.6);
    growl(c, o, 0, 0.9, 260, 62, 22);
    hiss(c, room, { at: 0.3, duration: 0.8, volume: 0.35, from: 2600, to: 500, attack: 0.2 });
  } },
  // Espinheiro
  avisoEspinheiro: { seconds: 0.6, peak: 0.36, draw: (c, o) => {
    // Chocalho de sementes secas que acelera.
    for (let i = 0; i < 11; i++) hiss(c, o, { at: 0.5 * Math.sqrt(i / 11), duration: 0.045, volume: 0.3 + i * 0.03, from: 3400 + (i % 3) * 500, q: 3 });
    growl(c, o, 0.05, 0.5, 170, 260, 38);
  } },
  espinho: { seconds: 0.3, peak: 0.4, draw: (c, o) => {
    hiss(c, o, { duration: 0.22, volume: 0.6, from: 4200, to: 1500, q: 2.4, attack: 0.004 });
    tone(c, o, { duration: 0.08, from: 520, to: 180, volume: 0.5 });
  } },
  // Porteiro
  avisoPorteiro: { seconds: 0.85, peak: 0.5, draw: (c, o) => {
    growl(c, o, 0, 0.8, 58, 112, 15);
    tone(c, o, { duration: 0.55, from: 130, to: 230, volume: 0.25, type: 'sawtooth', lowpass: 1100, attack: 0.1, vibrato: { rate: 21, depth: 25 } });
  } },
  bloqueio: { seconds: 0.3, peak: 0.5, draw: (c, o) => {
    thud(c, o, 0, 310, 0.8, 0.12);
    hiss(c, o, { duration: 0.05, volume: 0.6, from: 1700, q: 1.5 });
    for (const f of [1240, 2310]) tone(c, o, { duration: 0.24, from: f, volume: 0.12 });
  } },
  guardaAberta: { seconds: 0.8, peak: 0.75, draw: (c, o) => {
    thud(c, o, 0, 170, 1, 0.35);
    for (let i = 0; i < 6; i++) hiss(c, o, { at: i * 0.035, duration: 0.09, volume: 0.6 / (1 + i * 0.3), from: 1900 - i * 210, q: 2 });
    tone(c, o, { duration: 0.6, from: 820, to: 790, volume: 0.2 });
  } },
  // Velho Chico
  mergulho: { seconds: 0.5, peak: 0.34, draw: (c, o) => {
    hiss(c, o, { duration: 0.4, volume: 0.6, from: 1500, to: 420, q: 0.7, attack: 0.015 });
    for (let i = 0; i < 4; i++) tone(c, o, { at: 0.06 + i * 0.07, duration: 0.07, from: 300 + i * 90, to: 620 + i * 120, volume: 0.2 });
  } },
  avisoRemeiro: { seconds: 0.75, peak: 0.44, draw: (c, o) => {
    growl(c, o, 0, 0.65, 120, 78, 9);
    for (let i = 0; i < 6; i++) tone(c, o, { at: i * 0.09, duration: 0.07, from: 190 + (i % 3) * 70, to: 420 + (i % 2) * 90, volume: 0.22 });
  } },
  remo: { seconds: 0.4, peak: 0.48, draw: (c, o) => {
    hiss(c, o, { duration: 0.28, volume: 0.8, from: 340, to: 1500, q: 1.5, attack: 0.05 });
    hiss(c, o, { at: 0.1, duration: 0.26, volume: 0.35, from: 2600, to: 900, q: 0.8 });
  } },
  // A Carranca
  avisoCarranca: { seconds: 0.9, peak: 0.6, draw: (c, o) => {
    growl(c, o, 0, 0.75, 74, 128, 11);
    for (let i = 0; i < 5; i++) thud(c, o, i * 0.1, 260 - i * 20, 0.35, 0.07);
  } },
  rugidoCarranca: { seconds: 1.7, peak: 0.8, draw: (c, o) => {
    const room = reverb(c, o, 1.3, 0.6);
    growl(c, o, 0, 1.3, 96, 52, 19);
    growl(c, room, 0.05, 1.2, 148, 80, 27);
    hiss(c, o, { duration: 1.1, volume: 0.4, from: 420, to: 1500, q: 0.6, attack: 0.3 });
  } },
  mordida: { seconds: 0.5, peak: 0.8, draw: (c, o) => {
    for (const at of [0, 0.05]) hiss(c, o, { at, duration: 0.05, volume: 0.9, from: 1500, q: 1.6 });
    thud(c, o, 0, 210, 1.1, 0.25);
    thud(c, o, 0.05, 330, 0.6, 0.12);
  } },
  cuspe: { seconds: 0.6, peak: 0.5, draw: (c, o) => {
    hiss(c, o, { duration: 0.3, volume: 0.7, from: 600, to: 2400, q: 1, attack: 0.03 });
    for (let i = 0; i < 5; i++) tone(c, o, { at: i * 0.06, duration: 0.1, from: 230 + i * 50, to: 520 + i * 80, volume: 0.3 });
  } },
  cheia: { seconds: 2, peak: 0.8, draw: (c, o) => {
    hiss(c, o, { duration: 1.9, volume: 1, from: 240, to: 1100, q: 0.4, attack: 0.25 });
    hiss(c, o, { at: 0.15, duration: 1.4, volume: 0.4, type: 'highpass', from: 2400, attack: 0.2 });
    thud(c, o, 0.05, 80, 1, 0.8);
  } },
  morteCarranca: { seconds: 4.4, peak: 0.85, draw: (c, o) => {
    const room = reverb(c, o, 2.8, 0.9);
    growl(c, o, 0, 2.4, 170, 40, 12);
    growl(c, room, 0.2, 2.6, 255, 46, 16);
    // A madeira do casco estala e o rio fecha por cima.
    for (let i = 0; i < 9; i++) hiss(c, o, { at: 0.5 + i * 0.21 + (i % 2) * 0.05, duration: 0.07, volume: 0.7, from: 1300 - i * 90, q: 3 });
    hiss(c, room, { at: 2, duration: 2.2, volume: 0.7, from: 900, to: 200, attack: 0.5 });
  } },
  mapa: { seconds: 0.4, peak: 0.24, draw: (c, o) => {
    for (const at of [0, 0.09, 0.2]) hiss(c, o, { at, duration: 0.1, volume: 0.5, from: 2200, to: 3600, q: 0.8, attack: 0.03 });
  } },
  // Vaqueiro
  casco: { seconds: 0.22, peak: 0.42, draw: (c, o) => {
    thud(c, o, 0, 120, 1, 0.16);
    hiss(c, o, { duration: 0.05, volume: 0.5, from: 1100, q: 1.4 });
  } },
  bufada: { seconds: 1, peak: 0.62, draw: (c, o) => {
    hiss(c, o, { duration: 0.35, volume: 0.7, from: 1300, to: 500, q: 0.9, attack: 0.05 });
    growl(c, o, 0.1, 0.8, 62, 98, 17);
  } },
  laco: { seconds: 0.62, peak: 0.36, draw: (c, o) => {
    for (let i = 0; i < 3; i++) hiss(c, o, { at: i * 0.19, duration: 0.2, volume: 0.5, from: 500, to: 1600, q: 2.5, attack: 0.09 });
  } },
  estalo: { seconds: 0.5, peak: 0.75, draw: (c, o) => {
    const room = reverb(c, o, 0.5, 0.5);
    hiss(c, o, { duration: 0.05, volume: 1, type: 'highpass', from: 2200, attack: 0.001 });
    hiss(c, room, { duration: 0.07, volume: 0.8, from: 3000, attack: 0.001 });
  } },
  pisada: { seconds: 0.9, peak: 0.85, draw: (c, o) => {
    thud(c, o, 0, 105, 1.2, 0.6);
    hiss(c, o, { duration: 0.5, volume: 0.6, from: 700, to: 130, q: 0.5 });
  } },
  parede: { seconds: 1.1, peak: 0.85, draw: (c, o) => {
    thud(c, o, 0, 90, 1.2, 0.7);
    for (let i = 0; i < 7; i++) hiss(c, o, { at: i * 0.045 + (i % 2) * 0.02, duration: 0.12, volume: 0.6 / (1 + i * 0.4), from: 1100 - i * 110, q: 1.2 });
  } },
  morteVaqueiro: { seconds: 4, peak: 0.85, draw: (c, o) => {
    const room = reverb(c, o, 2.6, 0.9);
    growl(c, o, 0, 2.2, 150, 34, 14);
    growl(c, room, 0.2, 2.4, 225, 40, 19);
    thud(c, o, 1.7, 80, 1.1, 0.9);
    hiss(c, room, { at: 1.2, duration: 2.4, volume: 0.4, from: 5000, to: 400, attack: 0.6 });
  } },
  // O Sentado e o Coletor de Vozes
  risoSentado: { seconds: 0.9, peak: 0.5, draw: (c, o) => {
    speak(c, o, 0, 92, 0.5, [[0.13, 620, 1150, 1], [0.13, 600, 1100, 0.92], [0.3, 560, 1000, 0.8]]);
    growl(c, o, 0.05, 0.7, 60, 52, 9);
  } },
  morteSentado: { seconds: 4, peak: 0.8, draw: (c, o) => {
    const room = reverb(c, o, 2.6, 0.9);
    growl(c, o, 0, 1.8, 120, 38, 8);
    // O mar em pé enfim desaba, longe.
    hiss(c, room, { at: 0.9, duration: 3, volume: 0.9, type: 'lowpass', from: 1600, to: 240, attack: 0.7 });
    thud(c, o, 1.1, 70, 1, 1);
  } },
  avisoColetor: { seconds: 0.7, peak: 0.45, draw: (c, o) => {
    // Fita puxada de volta, e uma sílaba presa nela.
    tone(c, o, { duration: 0.35, from: 300, to: 1900, volume: 0.2, type: 'sawtooth', lowpass: 2600, attack: 0.1, vibrato: { rate: 31, depth: 90 } });
    speak(c, filter(c, o, 'highpass', 420), 0.3, 170, 0.5, [[0.12, 740, 1180, 1.1], [0.16, 480, 1900, 1.3]]);
  } },
  gritoColetor: { seconds: 1.2, peak: 0.7, draw: (c, o) => {
    const horn = filter(c, drive(c, o, 3), 'highpass', 300);
    // Várias pessoas gritando pela mesma corneta.
    for (const [pitch, at] of [[196, 0], [247, 0.03], [311, 0.05]]) speak(c, horn, at, pitch, 0.45, [[0.3, 760, 1250, 1.1], [0.5, 620, 1100, 0.8]]);
    hiss(c, horn, { duration: 0.8, volume: 0.3, from: 1500, to: 600, attack: 0.05 });
  } },
  morteColetor: { seconds: 4.6, peak: 0.8, draw: (c, o) => {
    const room = reverb(c, o, 2.8, 0.9);
    // As vozes saem uma por uma, e a fita acaba.
    [220, 294, 165, 262, 196, 330].forEach((pitch, i) => speak(c, room, i * 0.42, pitch, 0.4 - i * 0.04, [[0.2, 700, 1200, 1], [0.35, 420, 900, 0.8]]));
    tone(c, o, { at: 0.2, duration: 3, from: 900, to: 60, volume: 0.2, type: 'sawtooth', lowpass: 1500, attack: 0.1, vibrato: { rate: 9, depth: 50 } });
    for (let i = 0; i < 8; i++) hiss(c, o, { at: 3 + i * 0.14, duration: 0.05, volume: 0.35, from: 2600, q: 3 });
  } },
  passoAvesso: { seconds: 0.45, peak: 0.4, draw: (c, o) => {
    hiss(c, o, { duration: 0.3, volume: 0.5, from: 2600, to: 500, q: 1.2, attack: 0.02 });
    tone(c, o, { duration: 0.38, from: 520, to: 130, volume: 0.35, type: 'triangle', attack: 0.02 });
    tone(c, o, { at: 0.05, duration: 0.35, from: 260, to: 780, volume: 0.12, attack: 0.1 });
  } },
  sombraSolta: { seconds: 0.8, peak: 0.45, draw: (c, o) => {
    // Pano molhado que se descola do chão.
    hiss(c, o, { duration: 0.6, volume: 0.6, from: 300, to: 1300, q: 2, attack: 0.25 });
    growl(c, o, 0.1, 0.55, 58, 92, 17);
  } },
  avisoSombra: { seconds: 0.6, peak: 0.45, draw: (c, o) => {
    growl(c, o, 0, 0.5, 110, 190, 23);
    for (let i = 0; i < 4; i++) thud(c, o, i * 0.09, 120 + i * 16, 0.4, 0.07);
  } },
  avisoJacare: { seconds: 1, peak: 0.55, draw: (c, o) => {
    // O ronco que faz a água tremer.
    growl(c, o, 0, 0.9, 44, 38, 13);
    for (let i = 0; i < 9; i++) tone(c, o, { at: 0.1 + i * 0.08, duration: 0.09, from: 300 + (i % 3) * 130, to: 620 + (i % 3) * 150, volume: 0.14 });
  } },
  avisoGuia: { seconds: 0.5, peak: 0.4, draw: (c, o) => {
    speak(c, o, 0, 196, 0.5, [[0.1, 700, 1250, 1], [0.22, 520, 1050, 1.18]]);
    hiss(c, o, { at: 0.06, duration: 0.3, volume: 0.25, from: 900, to: 2400, attack: 0.1 });
  } },
  apito: { seconds: 0.9, peak: 0.4, draw: (c, o) => {
    const room = reverb(c, o, 0.8, 0.5);
    for (const bus of [o, room]) {
      tone(c, bus, { duration: 0.28, from: 1450, to: 1900, volume: 0.3, attack: 0.03, vibrato: { rate: 34, depth: 70 } });
      tone(c, bus, { at: 0.32, duration: 0.42, from: 1980, to: 1180, volume: 0.32, attack: 0.03, vibrato: { rate: 34, depth: 70 } });
    }
  } },
  rosnado: { seconds: 1.1, peak: 0.65, draw: (c, o) => {
    // Esturro de onça: rosnados curtos, como serra em madeira.
    [0, 0.26, 0.5].forEach((at, i) => growl(c, o, at, 0.3 + i * 0.08, 88 - i * 8, 62 - i * 6, 29));
  } },
  morteGuia: { seconds: 4.4, peak: 0.8, draw: (c, o) => {
    const room = reverb(c, o, 2.8, 0.9);
    growl(c, room, 0, 1.6, 100, 40, 21);
    // A onça se cala primeiro. Depois, só alguém respirando.
    speak(c, room, 1.5, 208, 0.4, [[0.4, 640, 1150, 1], [0.8, 480, 980, 0.8]]);
    hiss(c, room, { at: 1.9, duration: 2.2, volume: 0.5, type: 'lowpass', from: 1100, to: 260, attack: 0.8 });
    thud(c, o, 0.9, 74, 1, 0.8);
  } },
} satisfies Record<string, Effect>;

export type EffectName = keyof typeof EFFECTS_DATA;
export const EFFECTS: Record<EffectName, Effect> = EFFECTS_DATA;
