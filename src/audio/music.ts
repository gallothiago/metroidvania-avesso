import { drive, envelope, filter, hiss, pluck, reverb, tone, type Ctx } from './synth';

export interface Track {
  /** Duração exata da volta, para repetir sem emenda. */
  seconds: number;
  tail: number;
  peak: number;
  draw: (ctx: Ctx, out: AudioNode) => void;
}

export type TrackName = 'ambiente' | 'candeeiro' | 'rio' | 'mata' | 'pantanal' | 'orla' | 'chefe' | 'carranca' | 'sentado' | 'coletor' | 'guia';

/** Frequência a partir do número da nota (69 = lá de 440 Hz). */
const note = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** Vento grave do Sertão, com um assobio que vai e vem e um sino muito longe. */
const ambiente: Track = {
  seconds: 24,
  tail: 6,
  peak: 0.5,
  draw: (ctx, out) => {
    const room = reverb(ctx, out, 3, 0.8);
    // Cada rajada começa enquanto a anterior ainda morre.
    for (let i = 0; i < 8; i++) {
      const at = i * 3;
      const high = 1 + ((i * 5) % 4) * 0.22;
      hiss(ctx, out, { at, duration: 5.6, volume: 0.5, type: 'lowpass', from: 620 * high, to: 380, q: 0.4, attack: 2.4 });
      hiss(ctx, out, { at: at + 0.7, duration: 4.4, volume: 0.28 * high, from: 620 * high, to: 480, q: 14, attack: 1.9 });
      // As oitavas de cima deixam o grave audível também em caixas pequenas.
      const drone = i % 4 === 3 ? 43.7 : 41.2;
      [0.03, 0.03, 0.018].forEach((volume, octave) => tone(ctx, out, { at, duration: 5.8, from: drone * 2 ** octave, volume, attack: 2.6 }));
    }
    for (const [at, f] of [[5, 311], [17.5, 277]]) {
      tone(ctx, room, { at, duration: 4.5, from: f, to: f * 0.99, volume: 0.05, attack: 0.02 });
      tone(ctx, room, { at, duration: 3, from: f * 2.41, volume: 0.02, attack: 0.02 });
    }
  },
};

/** Viola solitária do Candeeiro, no modo misturado da música nordestina. */
const candeeiro: Track = {
  seconds: 25.6,
  tail: 4,
  peak: 0.5,
  draw: (ctx, out) => {
    const beat = 0.8;
    const room = reverb(ctx, out, 2.4, 0.7);
    const play = (step: number, midi: number, volume: number, length = 2.6) => {
      pluck(ctx, out, step * beat, note(midi), length, volume, 0.9965);
      pluck(ctx, room, step * beat, note(midi), length, volume * 0.6, 0.9965);
      // Cordas em pares: a segunda, uma oitava acima, chega um pouco depois.
      pluck(ctx, out, step * beat + 0.012, note(midi + 12), length * 0.8, volume * 0.35, 0.995);
    };
    for (const [step, midi] of [[0, 40], [4, 40], [8, 45], [12, 40], [16, 38], [20, 45], [24, 47], [28, 40]]) play(step, midi, 0.42, 3.4);
    const melody = [
      [1, 64], [1.5, 66], [2, 67], [3.5, 66], [5, 64], [5.5, 62], [6, 59],
      [9, 64], [9.5, 66], [10, 70], [11, 71], [13, 67], [13.5, 66], [14, 64],
      [17, 66], [17.5, 67], [18, 69], [19.5, 66], [21, 64], [21.5, 61], [22, 62],
      [25, 59], [25.5, 62], [26, 66], [27, 64], [29, 59], [30, 64],
    ];
    for (const [step, midi] of melody) play(step, midi, 0.34);
  },
};

/** Maceió: violão lento e saudoso, com as ondas de um mar que ficou em pé. */
const orla: Track = {
  seconds: 32,
  tail: 5,
  peak: 0.5,
  draw: (ctx, out) => {
    const beat = 0.5;
    const room = reverb(ctx, out, 2.2, 0.6);
    // Ondas que chegam e recuam.
    for (let i = 0; i < 8; i++) {
      hiss(ctx, out, { at: i * 4, duration: 5.4, volume: 0.17, from: 380, to: 1500, q: 0.5, attack: 2.1 });
      hiss(ctx, out, { at: i * 4 + 2, duration: 3.4, volume: 0.05, type: 'highpass', from: 2600, attack: 0.9 });
    }
    // Ré com sétima, si menor, sol com sétima e lá: cada acorde dura dois compassos.
    const chords = [[38, 57, 61, 66], [35, 54, 57, 62], [43, 54, 59, 62], [45, 55, 61, 64], [38, 57, 61, 66], [42, 54, 57, 61], [43, 58, 62, 67], [45, 55, 57, 64]];
    chords.forEach((notes, chord) => {
      const start = chord * 8;
      [[0, 0, 0.34], [1, 1, 0.17], [1.5, 2, 0.15], [2.5, 3, 0.19], [3.5, 2, 0.14], [4, 0, 0.26], [5, 1, 0.16], [5.5, 3, 0.17], [6.5, 2, 0.14], [7.5, 1, 0.12]].forEach(([step, index, volume]) => {
        pluck(ctx, out, (start + step) * beat, note(notes[index]), 2.6, volume, 0.995);
        pluck(ctx, room, (start + step) * beat, note(notes[index]), 1.6, volume * 0.6, 0.995);
      });
    });
    const melody = [
      [2, 73, 2], [4, 74, 1], [5, 73, 1], [6, 69, 4], [11, 66, 1], [12, 69, 1], [13, 71, 3], [18, 71, 2], [20, 73, 1], [21, 74, 1], [22, 78, 4], [28, 76, 4],
      [34, 73, 2], [36, 69, 1], [37, 66, 1], [38, 69, 4], [44, 73, 2], [46, 71, 2], [50, 70, 3], [53, 74, 1], [54, 73, 3], [58, 69, 5],
    ];
    for (const [step, midi, length] of melody) {
      // Um assobio distante.
      tone(ctx, room, { at: step * beat, duration: length * beat * 1.3, from: note(midi), volume: 0.075, attack: 0.09, vibrato: { rate: 5, depth: note(midi) * 0.008 } });
    }
  },
};

/** Velho Chico: canto de remeiros sem voz, no compasso da remada, com a água correndo por baixo. */
const rio: Track = {
  seconds: 28.8,
  tail: 5,
  peak: 0.5,
  draw: (ctx, out) => {
    const beat = 0.6;
    const room = reverb(ctx, out, 2.8, 0.9);
    // Água: rajadas que se cobrem umas às outras.
    for (let i = 0; i < 12; i++) {
      hiss(ctx, out, { at: i * 2.4, duration: 4.6, volume: 0.2, from: i % 2 ? 420 : 760, to: i % 2 ? 760 : 420, q: 1.1, attack: 1.9 });
    }
    // Remada: a madeira range e o remo bate na água, de quatro em quatro tempos.
    for (let stroke = 0; stroke < 12; stroke++) {
      const at = stroke * 4 * beat;
      tone(ctx, out, { at, duration: 0.7, from: 82.4, to: 41.2, volume: 0.42, attack: 0.01 });
      tone(ctx, room, { at: at + beat * 2, duration: 0.3, from: 175, to: 230, volume: 0.05, type: 'sawtooth', lowpass: 800, attack: 0.08 });
      hiss(ctx, room, { at: at + beat * 3, duration: 0.6, volume: 0.16, from: 1100, to: 380, q: 0.8, attack: 0.05 });
    }
    // Coro grave que parece vir do fundo do rio.
    const choir = (at: number, midi: number, length: number, volume: number) => {
      for (const detune of [0.994, 1, 1.007]) {
        const voice = filter(ctx, room, 'peaking', 620, 2, 8);
        const vibrato = { rate: 4.6, depth: note(midi) * 0.007 };
        tone(ctx, voice, { at: at * beat, duration: length * beat, from: note(midi) * detune, volume, type: 'sawtooth', lowpass: 900, attack: 0.5, vibrato });
      }
    };
    const calls: [number, number, number][] = [
      [0, 52, 4], [4, 55, 3], [7, 57, 5], [16, 59, 4], [20, 57, 3], [23, 55, 5], [32, 50, 4], [36, 52, 3], [39, 55, 5], [44, 52, 4],
    ];
    for (const [at, midi, length] of calls) {
      choir(at, midi, length + 1.5, 0.05);
      choir(at, midi - 12, length + 1.5, 0.04);
    }
    for (const [at, midi] of [[12, 76], [13, 79], [14, 74], [28, 71], [29, 74], [30, 69], [46, 67], [47, 71]]) pluck(ctx, room, at * beat, note(midi), 2.4, 0.16);
  },
};

/** Amazônia: tambores fundos, flauta de taquara e vozes que repetem a melodia um pouco depois, e um pouco errado. */
const mata: Track = {
  seconds: 30.4,
  tail: 6,
  peak: 0.5,
  draw: (ctx, out) => {
    const beat = 0.475;
    const room = reverb(ctx, out, 3.2, 1);
    // Chiado de insetos, que cresce e some.
    for (let i = 0; i < 8; i++) {
      hiss(ctx, out, { at: i * 3.8, duration: 5.6, volume: 0.05, from: i % 2 ? 5200 : 4300, q: 9, attack: 2.4 });
      hiss(ctx, out, { at: i * 3.8 + 1, duration: 5, volume: 0.16, type: 'lowpass', from: 520, to: 340, q: 0.5, attack: 2.2 });
    }
    // Coração da mata: duas batidas e uma espera.
    for (let bar = 0; bar < 16; bar++) {
      for (const [step, volume] of [[0, 0.5], [0.75, 0.3], ...(bar % 4 === 3 ? [[2.5, 0.24], [3, 0.3], [3.5, 0.2]] : [])]) {
        tone(ctx, out, { at: (bar * 4 + step) * beat, duration: 0.55, from: 98, to: 55, volume, attack: 0.006 });
      }
      // Chocalho de sementes.
      hiss(ctx, room, { at: (bar * 4 + 2) * beat, duration: 0.3, volume: 0.06, type: 'highpass', from: 3800, attack: 0.08 });
    }
    const flute = (at: number, midi: number, length: number) => {
      const f = note(midi);
      tone(ctx, room, { at: at * beat, duration: length * beat * 1.2, from: f * 0.985, to: f, volume: 0.12, attack: 0.07, vibrato: { rate: 4.8, depth: f * 0.01 } });
      hiss(ctx, room, { at: at * beat, duration: length * beat, volume: 0.05, from: f * 2, q: 8, attack: 0.05 });
    };
    /** A mata devolve a frase com uma voz que não é de ninguém. */
    const echo = (at: number, midi: number, length: number) => {
      const voice = filter(ctx, room, 'peaking', 760, 3, 10);
      for (const detune of [0.985, 1.012]) {
        tone(ctx, voice, { at: at * beat, duration: length * beat * 1.4, from: note(midi) * detune, volume: 0.035, type: 'sawtooth', lowpass: 1100, attack: 0.16, vibrato: { rate: 5.4, depth: note(midi) * 0.012 } });
      }
    };
    const phrases: [number, number, number][] = [
      [0, 69, 2], [2, 72, 1], [3, 71, 3], [16, 69, 1], [17, 64, 2], [19, 67, 4], [32, 72, 2], [34, 76, 1], [35, 75, 3], [48, 71, 1], [49, 69, 1], [50, 64, 5],
    ];
    phrases.forEach(([at, midi, length], i) => {
      flute(at, midi, length);
      echo(at + 7.5, midi - 12 - (i % 3 === 2 ? 1 : 0), length);
    });
  },
};

/** Pantanal: viola de cocho sobre água parada. Tudo soa duas vezes, e a segunda vem um pouco mais grave. */
const pantanal: Track = {
  seconds: 30,
  tail: 6,
  peak: 0.5,
  draw: (ctx, out) => {
    const beat = 0.625;
    const room = reverb(ctx, out, 3.4, 1);
    // Ar parado em cima da cheia, e sapos que respondem uns aos outros.
    for (let i = 0; i < 6; i++) {
      hiss(ctx, out, { at: i * 5, duration: 8, volume: 0.16, type: 'lowpass', from: 420, to: 300, q: 0.5, attack: 3.2 });
      [0.03, 0.022].forEach((volume, octave) => tone(ctx, out, { at: i * 5, duration: 8, from: (i % 3 === 2 ? 43.65 : 49) * 2 ** octave, volume, attack: 3.4 }));
      for (let k = 0; k < 4; k++) tone(ctx, room, { at: i * 5 + 1.2 + k * 0.21, duration: 0.12, from: i % 2 ? 196 : 262, to: i % 2 ? 175 : 240, volume: 0.06, type: 'triangle', attack: 0.02 });
    }
    // Pingos.
    for (let i = 0; i < 15; i++) tone(ctx, room, { at: i * 2 + ((i * 7) % 5) * 0.19, duration: 0.16, from: 700 + ((i * 3) % 4) * 160, to: 1500 + ((i * 5) % 4) * 170, volume: 0.05, attack: 0.004 });
    const phrases: [number, number][] = [
      [0, 55], [1, 62], [1.5, 65], [2, 67], [4, 65], [4.5, 62], [5, 58], [12, 55], [13, 60], [13.5, 63], [14, 62], [16, 58], [17, 55],
      [24, 53], [25, 60], [25.5, 63], [26, 65], [28, 67], [28.5, 70], [29, 68], [31, 67], [36, 55], [37, 62], [37.5, 61], [38, 58], [40, 55], [41, 50],
    ];
    for (const [step, midi] of phrases) {
      pluck(ctx, out, step * beat, note(midi), 2.6, 0.3, 0.995);
      pluck(ctx, room, step * beat, note(midi), 2.2, 0.16, 0.995);
      // A segunda sombra da nota: atrasada, e quase no tom.
      pluck(ctx, room, (step + 3.25) * beat, note(midi - 12) * 0.985, 3, 0.3, 0.996);
    }
  },
};

/** Banda dos chefes: guitarras distorcidas, baixo, bateria, triângulo e rabeca. `beat` é a duração de um passo, em segundos. */
function createBand(ctx: Ctx, out: AudioNode, beat: number) {
  const mix = ctx.createDynamicsCompressor();
  mix.threshold.value = -16;
  mix.ratio.value = 4;
  mix.attack.value = 0.004;
  mix.release.value = 0.12;
  mix.connect(out);
  const room = reverb(ctx, mix, 1.5, 0.35);

  // Duas guitarras, uma de cada lado.
  const guitars = [-0.75, 0.75].map((pan) => {
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    panner.connect(mix);
    const level = ctx.createGain();
    level.gain.value = 0.3;
    level.connect(panner);
    const cabinet = filter(ctx, filter(ctx, filter(ctx, level, 'highpass', 95), 'lowpass', 5000, 0.9), 'peaking', 1700, 0.8, 7);
    return drive(ctx, cabinet, 9);
  });
  const bassBus = drive(ctx, filter(ctx, mix, 'lowpass', 900), 2.2);

  const guitar = (step: number, midi: number, steps: number, volume = 0.3) => {
    guitars.forEach((bus, side) => {
      for (const interval of [0, 7, 12]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = note(midi + interval);
        osc.detune.value = (side ? 7 : -7) + interval * 0.3;
        const at = step * beat + side * 0.006;
        const length = steps * beat;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(volume, at + 0.004);
        gain.gain.setValueAtTime(volume, at + length * 0.75);
        gain.gain.linearRampToValueAtTime(0, at + length);
        osc.connect(gain).connect(bus);
        osc.start(at);
        osc.stop(at + length + 0.01);
      }
    });
  };
  const bass = (step: number, midi: number, steps: number) =>
    tone(ctx, bassBus, { at: step * beat, duration: steps * beat * 1.1, from: note(midi), volume: 0.5, type: 'sawtooth', attack: 0.005 });
  const kick = (step: number, volume = 1) => {
    tone(ctx, mix, { at: step * beat, duration: 0.24, from: 165, to: 42, volume, attack: 0.002 });
    hiss(ctx, mix, { at: step * beat, duration: 0.02, volume: 0.35 * volume, from: 3200 });
  };
  const snare = (step: number, volume = 0.6) => {
    for (const bus of [mix, room]) hiss(ctx, bus, { at: step * beat, duration: 0.19, volume, type: 'highpass', from: 1300 });
    tone(ctx, mix, { at: step * beat, duration: 0.12, from: 230, to: 150, volume: volume * 0.8 });
  };
  const triangle = (step: number, open: boolean) => {
    for (const f of [4210, 6330]) tone(ctx, mix, { at: step * beat, duration: open ? 0.22 : 0.045, from: f, volume: open ? 0.05 : 0.028 });
  };
  const crash = (step: number) => {
    hiss(ctx, mix, { at: step * beat, duration: 1.7, volume: 0.28, type: 'highpass', from: 4200 });
  };
  const tom = (step: number, f: number) => tone(ctx, mix, { at: step * beat, duration: 0.26, from: f, to: f * 0.5, volume: 0.8 });
  const fiddle = (step: number, midi: number, steps: number) => {
    for (const bus of [mix, room]) {
      const voice = filter(ctx, bus, 'peaking', 1500, 1.5, 7);
      for (const detune of [1, 1.004]) {
        tone(ctx, voice, { at: step * beat, duration: steps * beat * 1.15, from: note(midi) * detune, volume: 0.11, type: 'sawtooth', attack: 0.03, lowpass: 4200, vibrato: { rate: 5.8, depth: note(midi) * 0.009 } });
      }
    }
  };
  return { mix, room, guitar, bass, kick, snare, triangle, crash, tom, fiddle };
}

const BPM = 138;
const STEP = 60 / BPM / 4;
const BARS = 16;

/**
 * Tema do Vaqueiro: guitarra distorcida e bateria pesada sobre a batida do baião,
 * com triângulo e uma rabeca. Escala de mi com quarta aumentada, tensa e nordestina.
 */
const chefe: Track = {
  seconds: BARS * 16 * STEP,
  tail: 2.5,
  peak: 0.8,
  draw: (ctx, out) => {
    const { room, guitar, bass, kick, snare, triangle, crash, tom, fiddle } = createBand(ctx, out, STEP);

    // Uma nota de base por compasso, em quatro partes de quatro compassos.
    const roots = [40, 40, 43, 46, 40, 40, 38, 37, 40, 40, 43, 46, 45, 43, 42, 47];
    const melody: [number, number, number][] = [
      [0, 71, 6], [6, 70, 2], [8, 71, 3], [11, 74, 5], [16, 76, 6], [22, 74, 2], [24, 73, 3], [27, 71, 5],
      [32, 70, 3], [35, 71, 3], [38, 73, 2], [40, 74, 6], [46, 73, 2], [48, 71, 3], [51, 70, 3], [54, 67, 2], [56, 64, 8],
    ];

    roots.forEach((root, bar) => {
      const start = bar * 16;
      const part = Math.floor(bar / 4);
      const bridge = part === 3;
      // O balanço do baião: 3 + 3 + 2.
      if (bridge) {
        guitar(start, root, 10);
        guitar(start + 11, root, 2);
        guitar(start + 14, root + 1, 2);
        bass(start, root - 12, 10);
        bass(start + 11, root - 12, 5);
      } else {
        for (const half of [0, 8]) {
          guitar(start + half, root, 2.6);
          guitar(start + half + 3, root, 1);
          guitar(start + half + 4, root, 1);
          guitar(start + half + 6, half ? root + 6 : root + 3, 1.7);
          bass(start + half, root - 12, 3);
          bass(start + half + 3, root - 12, 3);
          bass(start + half + 6, root - 12 + (half ? 6 : 3), 2);
        }
      }

      const kicks = bridge ? [0, 3, 6, 11, 14] : part === 2 ? [0, 2, 3, 6, 8, 10, 11, 14] : [0, 3, 6, 8, 11, 14];
      kicks.forEach((step) => kick(start + step));
      (bridge ? [8] : [4, 12]).forEach((step) => snare(start + step));
      for (let step = 0; step < 16; step++) triangle(start + step, step % 4 === 2);
      if (bar % 4 === 0) crash(start);
      if (bar === 15) [8, 9, 10, 11, 12, 13, 14, 15].forEach((step, i) => tom(start + step, 210 - i * 15));
      else if (bar % 4 === 3) [13, 14, 15].forEach((step) => snare(start + step, 0.4));

      if (bridge) {
        // Sino rachado marcando os compassos finais.
        const bell = envelope(ctx, room, start * STEP, 1.7, 0.5);
        for (const f of [note(root + 24), note(root + 24) * 1.19, note(root + 24) * 2.7]) tone(ctx, bell, { at: start * STEP, duration: 1.7, from: f, volume: 0.3 });
      }
    });
    for (const part of [1, 2]) {
      for (const [step, midi, steps] of melody) fiddle(part * 64 + step, part === 2 ? midi + (step >= 32 ? 0 : 5) : midi, steps);
    }
  },
};

const SLOW_STEP = 60 / 98 / 4;
const SLOW_BARS = 12;

/** Tema da Carranca: rock arrastado sobre a batida do maracatu, com agogô e o coro do rio. */
const carranca: Track = {
  seconds: SLOW_BARS * 16 * SLOW_STEP,
  tail: 3,
  peak: 0.8,
  draw: (ctx, out) => {
    const { mix, room, guitar, bass, kick, snare, crash, tom, fiddle } = createBand(ctx, out, SLOW_STEP);
    const bell = (step: number, high: boolean) => {
      const f = high ? 1318 : 988;
      for (const partial of [1, 2.76]) tone(ctx, mix, { at: step * SLOW_STEP, duration: 0.16, from: f * partial, volume: 0.07 / partial, attack: 0.002 });
    };
    const choir = (step: number, midi: number, steps: number) => {
      for (const detune of [0.994, 1, 1.007]) {
        const voice = filter(ctx, room, 'peaking', 640, 2, 9);
        tone(ctx, voice, { at: step * SLOW_STEP, duration: steps * SLOW_STEP, from: note(midi) * detune, volume: 0.12, type: 'sawtooth', lowpass: 1000, attack: 0.25, vibrato: { rate: 4.6, depth: note(midi) * 0.007 } });
      }
    };
    const roots = [38, 38, 39, 38, 38, 38, 41, 39, 34, 36, 38, 39];
    roots.forEach((root, bar) => {
      const start = bar * 16;
      const bridge = bar >= 8;
      if (bridge) {
        guitar(start, root, 7);
        guitar(start + 8, root + 7, 3.5);
        guitar(start + 12, root + 6, 3.5);
        bass(start, root - 12, 8);
        bass(start + 8, root - 12, 8);
      } else {
        // O peso cai adiantado, como a virada das alfaias.
        for (const [step, interval, steps] of [[0, 0, 2.6], [3, 0, 1], [4, 0, 1], [6, 1, 2.6], [10, 0, 1.6], [12, 5, 1.6], [14, bar % 2 ? 6 : 3, 1.6]]) {
          guitar(start + step, root + interval, steps);
          bass(start + step, root + interval - 12, steps);
        }
      }
      for (const step of [0, 3, 6, 10, 12]) {
        kick(start + step, step === 3 || step === 10 ? 0.6 : 1);
        tom(start + step, step === 0 || step === 6 ? 92 : 124);
      }
      for (const step of [2, 5, 7, 9, 11, 13, 15]) snare(start + step, 0.13);
      snare(start + 8, 0.6);
      [0, 2, 3, 6, 8, 10, 11, 14].forEach((step, i) => bell(start + step, i % 3 === 0));
      if (bar % 4 === 0) crash(start);
      if (bar % 4 === 3) [12, 13, 14, 15].forEach((step, i) => tom(start + step, 190 - i * 22));
    });
    for (const [step, midi, steps] of [[0, 50, 14], [16, 53, 10], [28, 51, 20], [128, 58, 14], [144, 60, 14], [160, 62, 14], [176, 63, 14]]) {
      choir(step, midi, steps);
      choir(step, midi - 12, steps);
    }
    for (const [step, midi, steps] of [[64, 74, 6], [70, 75, 2], [72, 74, 4], [76, 72, 4], [80, 69, 10], [92, 67, 4], [96, 65, 6], [102, 67, 2], [104, 69, 6], [112, 70, 6], [118, 69, 4], [122, 65, 6]]) fiddle(step, midi, steps);
  },
};

const CHAIR_STEP = 60 / 116 / 4;
const CHAIR_BARS = 12;

/** Tema do Sentado: a bossa da orla que apodreceu e virou rock, com as ondas por baixo. */
const sentado: Track = {
  seconds: CHAIR_BARS * 16 * CHAIR_STEP,
  tail: 3,
  peak: 0.8,
  draw: (ctx, out) => {
    const { mix, room, guitar, bass, kick, snare, triangle, crash, tom, fiddle } = createBand(ctx, out, CHAIR_STEP);
    const roots = [38, 38, 35, 35, 43, 43, 45, 44, 38, 41, 43, 44];
    // Acordes com sétima no violão, meio tom fora do lugar de vez em quando.
    const colors = [[57, 61, 66], [57, 61, 65], [54, 57, 62], [54, 58, 62], [54, 59, 62], [55, 59, 62], [55, 61, 64], [54, 60, 63]];
    roots.forEach((root, bar) => {
      const start = bar * 16;
      const heavy = bar >= 8;
      for (const step of [0, 3, 6, 10, 12]) {
        for (const midi of colors[bar % 8]) {
          pluck(ctx, mix, (start + step) * CHAIR_STEP, note(midi), 0.7, heavy ? 0.1 : 0.17, 0.992);
          pluck(ctx, room, (start + step) * CHAIR_STEP, note(midi), 0.6, 0.08, 0.992);
        }
      }
      if (heavy) for (const step of [0, 3, 6, 8, 11, 14]) guitar(start + step, root + (step === 14 ? 1 : 0), 1.8);
      else {
        guitar(start, root, 5);
        guitar(start + 6, root + 7, 1.6);
        guitar(start + 10, root, 4);
      }
      for (const [step, interval] of [[0, 0], [6, 7], [8, 0], [14, 7]]) bass(start + step, root - 12 + interval, 2);
      for (const step of heavy ? [0, 3, 6, 8, 11, 14] : [0, 6, 8, 14]) kick(start + step, 0.9);
      // O aro da bossa, em dois compassos.
      for (const step of bar % 2 ? [4, 10] : [0, 6, 12]) snare(start + step, 0.22);
      if (heavy) for (const step of [4, 12]) snare(start + step);
      for (let step = 0; step < 16; step += 2) triangle(start + step, step % 8 === 6);
      if (bar % 4 === 0) crash(start);
      if (bar % 4 === 3) [12, 13, 14, 15].forEach((step, i) => tom(start + step, 200 - i * 24));
      if (bar % 2 === 0) hiss(ctx, mix, { at: start * CHAIR_STEP, duration: 3.6, volume: 0.1, from: 380, to: 1500, q: 0.5, attack: 1.6 });
    });
    const melody: [number, number, number][] = [
      [32, 73, 6], [38, 74, 2], [40, 73, 4], [44, 69, 10], [64, 71, 6], [70, 73, 2], [72, 74, 4], [76, 78, 10], [96, 76, 6], [102, 74, 2], [104, 73, 4], [112, 72, 12],
      [128, 74, 8], [136, 73, 4], [140, 69, 4], [144, 72, 12], [160, 74, 8], [168, 78, 8], [176, 80, 6], [182, 79, 10],
    ];
    for (const [step, midi, steps] of melody) fiddle(step, midi, steps);
  },
};

const TAPE_STEP = 60 / 124 / 4;
const TAPE_BARS = 16;

/** Tema do Coletor: rock torto em cima de sons da mata gravados, com coros que voltam atrasados do outro lado. */
const coletor: Track = {
  seconds: TAPE_BARS * 16 * TAPE_STEP,
  tail: 3,
  peak: 0.8,
  draw: (ctx, out) => {
    const { mix, room, guitar, bass, kick, snare, crash, tom } = createBand(ctx, out, TAPE_STEP);
    /** Uma voz que canta e, três semicolcheias depois, responde mais fraca na outra caixa. */
    const sides = [-0.8, 0.8].map((pan) => {
      const panner = ctx.createStereoPanner();
      panner.pan.value = pan;
      panner.connect(room);
      panner.connect(mix);
      return panner;
    });
    const call = (step: number, midi: number, steps: number, vowel: number) => {
      sides.forEach((side, echo) => {
        const mouth = filter(ctx, side, 'bandpass', vowel, 4);
        for (const detune of [0.99, 1.008]) {
          tone(ctx, mouth, { at: (step + echo * 3) * TAPE_STEP, duration: steps * TAPE_STEP, from: note(midi) * detune, to: note(midi) * detune * 0.97, volume: echo ? 0.16 : 0.3, type: 'sawtooth', attack: 0.05, vibrato: { rate: 6, depth: note(midi) * 0.012 } });
        }
      });
    };
    const roots = [40, 40, 41, 40, 40, 40, 46, 45, 40, 40, 41, 40, 36, 38, 41, 47];
    roots.forEach((root, bar) => {
      const start = bar * 16;
      const isBridge = bar >= 12;
      // Grupos de três que não fecham com o compasso.
      const hits = isBridge ? [0, 8] : [0, 3, 6, 9, 12, 14];
      hits.forEach((step, i) => {
        const pitch = root + (!isBridge && i === 4 ? 6 : !isBridge && i === 5 ? 5 : 0);
        guitar(start + step, pitch, isBridge ? 7 : 1.7);
        bass(start + step, pitch - 12, isBridge ? 7 : 2);
      });
      for (const step of isBridge ? [0, 6, 10] : [0, 3, 6, 9, 12]) kick(start + step);
      for (const step of [4, 12]) snare(start + step, 0.6);
      // Tambor grave da mata e chocalho de sementes.
      for (const step of [2, 7, 10, 15]) tom(start + step, step % 2 ? 88 : 112);
      for (let step = 0; step < 16; step++) hiss(ctx, mix, { at: (start + step) * TAPE_STEP, duration: 0.05, volume: step % 3 ? 0.05 : 0.11, type: 'highpass', from: 5200 });
      if (bar % 4 === 0) crash(start);
      // Um pássaro de fita, que passa rodando na velocidade errada.
      if (bar % 4 === 2) tone(ctx, sides[(bar >> 2) % 2], { at: (start + 10) * TAPE_STEP, duration: 0.35, from: 2400, to: 900, volume: 0.09, attack: 0.02, vibrato: { rate: 17, depth: 260 } });
    });
    const calls: [number, number, number, number][] = [
      [32, 64, 6, 700], [40, 65, 5, 480], [48, 64, 8, 700], [64, 67, 6, 700], [72, 65, 5, 480], [96, 70, 8, 760], [112, 69, 8, 520],
      [128, 64, 5, 700], [134, 67, 5, 480], [140, 65, 6, 700], [160, 71, 8, 760], [176, 70, 8, 520], [192, 60, 12, 700], [208, 62, 12, 480], [224, 65, 12, 700], [240, 71, 10, 760],
    ];
    for (const [step, midi, steps, vowel] of calls) call(step, midi, steps, vowel);
  },
};

const HUNT_STEP = 60 / 132 / 4;
const HUNT_BARS = 16;

/** Tema da Guia: rock em seis por oito, no galope do siriri. Cada frase da rabeca é seguida pela sombra dela, meio tom abaixo. */
const guia: Track = {
  seconds: HUNT_BARS * 12 * HUNT_STEP,
  tail: 3,
  peak: 0.8,
  draw: (ctx, out) => {
    const { mix, room, guitar, bass, kick, snare, crash, tom, fiddle } = createBand(ctx, out, HUNT_STEP);
    const roots = [43, 43, 46, 45, 43, 43, 48, 49, 43, 43, 46, 45, 39, 41, 42, 42];
    roots.forEach((root, bar) => {
      const start = bar * 12;
      const wide = bar >= 12;
      const hits = wide ? [0, 6] : bar % 2 ? [0, 3, 6, 8, 10] : [0, 2, 4, 6, 9];
      hits.forEach((step, i) => {
        const pitch = root + (!wide && i === 4 ? 1 : 0);
        guitar(start + step, pitch, wide ? 5.5 : 1.6);
        bass(start + step, pitch - 12, wide ? 5.5 : 1.8);
      });
      for (const step of wide ? [0, 5, 6] : [0, 4, 6, 10]) kick(start + step);
      for (const step of [3, 9]) snare(start + step, wide ? 0.4 : 0.6);
      // Mocho e ganzá do siriri.
      for (const step of [0, 2, 3, 5, 6, 8, 9, 11]) tom(start + step, step % 3 ? 176 : 118);
      for (let step = 0; step < 12; step++) hiss(ctx, mix, { at: (start + step) * HUNT_STEP, duration: 0.045, volume: step % 3 === 2 ? 0.12 : 0.05, type: 'highpass', from: 5600 });
      // Viola de cocho dedilhada por cima.
      for (const [step, interval] of [[0, 12], [2, 19], [4, 22], [6, 24], [8, 22], [10, 19]]) pluck(ctx, mix, (start + step) * HUNT_STEP, note(root + interval), 0.5, 0.13, 0.991);
      if (bar % 4 === 0) crash(start);
      if (bar % 4 === 3) [6, 7, 8, 9, 10, 11].forEach((step, i) => tom(start + step, 220 - i * 20));
    });
    const melody: [number, number, number][] = [
      [24, 74, 3], [27, 75, 3], [30, 77, 5], [48, 79, 3], [51, 77, 3], [54, 74, 5], [72, 80, 4], [76, 79, 2], [78, 75, 5],
      [96, 74, 3], [99, 77, 3], [102, 79, 5], [120, 82, 4], [124, 80, 2], [126, 79, 5], [144, 75, 10], [156, 77, 10], [168, 78, 10], [180, 73, 10],
    ];
    for (const [step, midi, steps] of melody) {
      fiddle(step, midi, steps);
      // O rosnado que repete a frase.
      const throat = filter(ctx, room, 'peaking', 520, 2, 9);
      const f = note(midi - 25);
      tone(ctx, throat, { at: (step + 6) * HUNT_STEP, duration: steps * HUNT_STEP * 1.2, from: f, to: f * 0.97, volume: 0.2, type: 'sawtooth', lowpass: 1400, attack: 0.06, vibrato: { rate: 24, depth: f * 0.05 } });
    }
  },
};

export const TRACKS: Record<TrackName, Track> = { orla, ambiente, candeeiro, rio, mata, pantanal, chefe, carranca, sentado, coletor, guia };
