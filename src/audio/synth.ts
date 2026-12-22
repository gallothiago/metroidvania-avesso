/** Peças básicas para criar som por código. Tudo é gravado antes num OfflineAudioContext. */

export type Ctx = BaseAudioContext;

let noiseCache: { rate: number; data: Float32Array<ArrayBuffer> } | null = null;

function noiseBuffer(ctx: Ctx): AudioBuffer {
  if (noiseCache?.rate !== ctx.sampleRate) {
    const data = new Float32Array(ctx.sampleRate * 2);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noiseCache = { rate: ctx.sampleRate, data };
  }
  const buffer = ctx.createBuffer(1, noiseCache.data.length, ctx.sampleRate);
  buffer.copyToChannel(noiseCache.data, 0);
  return buffer;
}

/** Volume que sobe em `attack` e cai de forma natural até `duration`. */
export function envelope(ctx: Ctx, out: AudioNode, at: number, duration: number, volume: number, attack = 0.003): GainNode {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  gain.connect(out);
  return gain;
}

interface ToneOptions {
  at?: number;
  duration: number;
  from: number;
  to?: number;
  volume: number;
  type?: OscillatorType;
  attack?: number;
  /** Corta os agudos acima desta frequência. */
  lowpass?: number;
  vibrato?: { rate: number; depth: number };
}

export function tone(ctx: Ctx, out: AudioNode, o: ToneOptions): void {
  const at = o.at ?? 0;
  const osc = ctx.createOscillator();
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(o.from, at);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, at + o.duration);
  if (o.vibrato) {
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = o.vibrato.rate;
    depth.gain.value = o.vibrato.depth;
    lfo.connect(depth).connect(osc.frequency);
    lfo.start(at);
    lfo.stop(at + o.duration);
  }
  let target: AudioNode = envelope(ctx, out, at, o.duration, o.volume, o.attack);
  if (o.lowpass) target = filter(ctx, target, 'lowpass', o.lowpass);
  osc.connect(target);
  osc.start(at);
  osc.stop(at + o.duration + 0.02);
}

interface HissOptions {
  at?: number;
  duration: number;
  volume: number;
  type?: BiquadFilterType;
  from: number;
  to?: number;
  q?: number;
  attack?: number;
}

/** Ruído filtrado: vento, pano, impacto, areia. */
export function hiss(ctx: Ctx, out: AudioNode, o: HissOptions): void {
  const at = o.at ?? 0;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx);
  source.loop = true;
  const band = filter(ctx, envelope(ctx, out, at, o.duration, o.volume, o.attack), o.type ?? 'bandpass', o.from, o.q ?? 1);
  band.frequency.setValueAtTime(o.from, at);
  if (o.to) band.frequency.exponentialRampToValueAtTime(o.to, at + o.duration);
  source.connect(band);
  source.start(at, Math.random());
  source.stop(at + o.duration + 0.02);
}

export function filter(ctx: Ctx, out: AudioNode, type: BiquadFilterType, frequency: number, q = 0.7, gain = 0): BiquadFilterNode {
  const node = ctx.createBiquadFilter();
  node.type = type;
  node.frequency.value = frequency;
  node.Q.value = q;
  node.gain.value = gain;
  node.connect(out);
  return node;
}

/** Distorção de amplificador. */
export function drive(ctx: Ctx, out: AudioNode, amount: number): WaveShaperNode {
  const shaper = ctx.createWaveShaper();
  const curve = new Float32Array(1025);
  for (let i = 0; i < curve.length; i++) {
    const x = (i / 512 - 1) * amount;
    // Levemente torta, para soar como válvula.
    curve[i] = Math.tanh(x + 0.15 * x * x * Math.exp(-Math.abs(x)));
  }
  shaper.curve = curve;
  shaper.oversample = '2x';
  shaper.connect(out);
  return shaper;
}

/** Eco de lugar grande e vazio. */
export function reverb(ctx: Ctx, out: AudioNode, seconds: number, volume: number): ConvolverNode {
  const length = Math.floor(ctx.sampleRate * seconds);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    let smooth = 0;
    for (let i = 0; i < length; i++) {
      smooth += (Math.random() * 2 - 1 - smooth) * 0.35;
      data[i] = smooth * (1 - i / length) ** 3;
    }
  }
  const convolver = ctx.createConvolver();
  convolver.buffer = impulse;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  convolver.connect(gain).connect(out);
  return convolver;
}

/** Corda dedilhada, no espírito de uma viola: o som nasce de um estalo que ecoa na própria corda. */
export function pluck(ctx: Ctx, out: AudioNode, at: number, frequency: number, duration: number, volume: number, damping = 0.996): void {
  const { sampleRate } = ctx;
  const period = Math.max(2, Math.round(sampleRate / frequency));
  const buffer = ctx.createBuffer(1, Math.floor(sampleRate * duration), sampleRate);
  const data = buffer.getChannelData(0);
  const ring = Float32Array.from({ length: period }, () => Math.random() * 2 - 1);
  for (let i = 1; i < period; i++) ring[i] = ring[i] * 0.5 + ring[i - 1] * 0.5;
  // Sem a média zerada, a corda deixaria um deslocamento que estala no fim.
  const mean = ring.reduce((sum, value) => sum + value, 0) / period;
  for (let i = 0; i < period; i++) ring[i] -= mean;
  for (let i = 0; i < data.length; i++) {
    const index = i % period;
    data[i] = ring[index] * Math.min(1, (data.length - i) / (sampleRate * 0.05));
    ring[index] = (ring[index] + ring[(index + 1) % period]) * 0.5 * damping;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  // A média entre vizinhos encurta a volta em meia amostra; a velocidade corrige a afinação.
  source.playbackRate.value = (frequency * (period - 0.5)) / sampleRate;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(gain).connect(out);
  source.start(at);
}

interface RenderOptions {
  seconds: number;
  sampleRate?: number;
  channels?: number;
  /** Volume máximo do resultado. */
  peak: number;
  /** Sobra que passa do fim e volta somada ao começo, para repetir sem emenda. */
  loopTail?: number;
}

/** Grava um som numa memória pronta para tocar, com o volume ajustado. */
export async function render(draw: (ctx: Ctx, out: AudioNode) => void, o: RenderOptions): Promise<AudioBuffer> {
  const rate = o.sampleRate ?? 32000;
  const tail = o.loopTail ?? 0;
  const ctx = new OfflineAudioContext(o.channels ?? 1, Math.ceil((o.seconds + tail) * rate), rate);
  draw(ctx, ctx.destination);
  const recorded = await ctx.startRendering();

  const length = Math.round(o.seconds * rate);
  const result = new AudioBuffer({ length, numberOfChannels: recorded.numberOfChannels, sampleRate: rate });
  let max = 0;
  for (let channel = 0; channel < recorded.numberOfChannels; channel++) {
    const from = recorded.getChannelData(channel);
    const to = result.getChannelData(channel);
    to.set(from.subarray(0, length));
    for (let i = length; i < from.length; i++) to[i - length] += from[i];
    for (const value of to) max = Math.max(max, Math.abs(value));
  }
  const scale = max > 0 ? o.peak / max : 0;
  for (let channel = 0; channel < result.numberOfChannels; channel++) {
    const data = result.getChannelData(channel);
    for (let i = 0; i < length; i++) data[i] *= scale;
  }
  return result;
}
