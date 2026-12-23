import { EFFECTS, type EffectName } from './effects';
import { TRACKS, type TrackName } from './music';
import { render } from './synth';

const MUTE_KEY = 'metroidvania-avesso:mudo';
const VOLUME = { effects: 0.9, ambiente: 0.4, rio: 0.42, mata: 0.42, pantanal: 0.42, orla: 0.42, candeeiro: 0.42, chefe: 0.5, carranca: 0.5, sentado: 0.5, coletor: 0.5, guia: 0.5 };
const BOSS_TRACKS: TrackName[] = ['chefe', 'carranca', 'sentado', 'coletor', 'guia'];
/** Distância, em pixels, em que um som do cenário já quase não se ouve. */
const HEARING = 260;

interface Playing {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

/** Toca efeitos e músicas. Se o navegador não deixar criar som, o jogo segue mudo. */
class AudioEngine {
  /** Posição do jogador, para sons distantes ficarem mais baixos e virem do lado certo. */
  listenerX = 0;
  muted = readMuted();

  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private readonly effects = new Map<EffectName, AudioBuffer>();
  private readonly tracks = new Map<TrackName, AudioBuffer>();
  private readonly playing = new Map<TrackName, Playing>();
  private wanted = new Set<TrackName>();
  private readonly lastPlayed = new Map<EffectName, number>();

  /** Prepara todos os sons em segundo plano. Chamar uma vez, ao abrir o jogo. */
  async start(): Promise<void> {
    if (this.ctx) return;
    try {
      this.ctx = new AudioContext();
      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.value = -8;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.002;
      limiter.connect(this.ctx.destination);
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 1;
      this.master.connect(limiter);
      this.watchPage(this.ctx);

      for (const [name, { seconds, peak, draw }] of Object.entries(EFFECTS)) {
        this.effects.set(name as EffectName, await render(draw, { seconds, peak }));
      }
      for (const [name, { seconds, tail, peak, draw }] of Object.entries(TRACKS)) {
        this.tracks.set(name as TrackName, await render(draw, { seconds, peak, loopTail: tail, channels: 2 }));
        this.syncTracks();
      }
    } catch (error) {
      console.warn('Som indisponível:', error);
    }
  }

  /** `x` é a posição de onde vem o som; sem ela, ele toca no centro. Devolve como calar o som antes do fim. */
  play(name: EffectName, { x, volume = 1, vary = 0.06, rate = 1 }: { x?: number; volume?: number; vary?: number; rate?: number } = {}): () => void {
    const nothing = () => {};
    const { ctx, master } = this;
    const buffer = this.effects.get(name);
    if (!ctx || !master || !buffer || ctx.state !== 'running' || this.muted) return nothing;
    // O mesmo som duas vezes quase juntas só soma volume.
    if (ctx.currentTime - (this.lastPlayed.get(name) ?? -1) < 0.03) return nothing;
    const distance = x === undefined ? 0 : x - this.listenerX;
    const near = Math.max(0, 1 - Math.abs(distance) / HEARING);
    if (near === 0) return nothing;
    this.lastPlayed.set(name, ctx.currentTime);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate + (Math.random() * 2 - 1) * vary;
    const gain = ctx.createGain();
    gain.gain.value = VOLUME.effects * volume * near;
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.max(-0.7, Math.min(0.7, distance / 200));
    source.connect(gain).connect(pan).connect(master);
    source.start();
    return () => gain.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
  }

  /** Define quais músicas devem estar tocando; as outras somem aos poucos. */
  setMusic(...names: TrackName[]): void {
    this.wanted = new Set(names);
    this.syncTracks();
  }

  /** Acelera a música do chefe na segunda fase. */
  setIntensity(rate: number): void {
    for (const name of BOSS_TRACKS) {
      if (this.ctx) this.playing.get(name)?.source.playbackRate.setTargetAtTime(rate, this.ctx.currentTime, 0.4);
    }
  }

  toggleMute(): void {
    this.muted = !this.muted;
    if (this.ctx) this.master?.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, 0.03);
    try {
      localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    } catch {
      // Sem armazenamento disponível.
    }
  }

  private syncTracks(): void {
    const { ctx, master } = this;
    if (!ctx || !master) return;
    for (const [name, { source, gain }] of this.playing) {
      if (this.wanted.has(name)) continue;
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.5);
      source.stop(ctx.currentTime + 3);
      this.playing.delete(name);
    }
    for (const name of this.wanted) {
      const buffer = this.tracks.get(name);
      if (!buffer || this.playing.has(name)) continue;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(VOLUME[name], ctx.currentTime, BOSS_TRACKS.includes(name) ? 0.05 : 1.2);
      source.connect(gain).connect(master);
      source.start();
      this.playing.set(name, { source, gain });
    }
  }

  /** O navegador só libera o som depois de um toque ou tecla; e ele para se a página some. */
  private watchPage(ctx: AudioContext): void {
    const resume = () => {
      if (!document.hidden && ctx.state !== 'running') void ctx.resume();
    };
    for (const event of ['pointerdown', 'pointerup', 'touchend', 'keydown']) window.addEventListener(event, resume, true);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void ctx.suspend();
      else resume();
    });
  }
}

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export const audio = new AudioEngine();
