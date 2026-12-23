import { VoadorFrames } from '../art/amazoniaArt';
import { HostFrames } from '../art/characterArt';
import { RemeiroFrames } from '../art/chicoArt';
import { CapivaraFrames, JacareFrames } from '../art/pantanalArt';
import { EspinheiroFrames, PorteiroFrames } from '../art/sertaoArt';
import type { EffectName } from '../audio/effects';

export type EnemyKind = 'hospedeiro' | 'espinheiro' | 'porteiro' | 'remeiro' | 'arara' | 'piranha' | 'capivara' | 'jacare';

/** O que um inimigo empresta a quem o visita ou grava a voz dele. */
export interface Loan {
  /** Como aparece nos avisos, já com o artigo: "Voz de um Porteiro". */
  name: string;
  voice: { effect: EffectName; rate: number };
  /** Como o corpo dele anda e bate com você dentro. */
  speed: number;
  damage: number;
  reach: number;
  height: number;
  /** Impulso durante o golpe. */
  lunge: number;
  sound: EffectName;
  /** Voa ou nada: anda para qualquer lado. */
  free?: boolean;
  frames: { windup: readonly number[]; strike: number };
}

export const LOANS: Record<EnemyKind, Loan> = {
  hospedeiro: {
    name: 'um Hospedeiro', voice: { effect: 'avisoHospedeiro', rate: 1 }, speed: 75, damage: 28, reach: 38, height: 26, lunge: 90, sound: 'garra',
    frames: { windup: HostFrames.windup, strike: HostFrames.strike },
  },
  espinheiro: {
    name: 'um Espinheiro', voice: { effect: 'avisoEspinheiro', rate: 1 }, speed: 0, damage: 18, reach: 60, height: 20, lunge: 0, sound: 'espinho',
    frames: { windup: EspinheiroFrames.windup, strike: EspinheiroFrames.shoot },
  },
  porteiro: {
    name: 'um Porteiro', voice: { effect: 'avisoPorteiro', rate: 1 }, speed: 52, damage: 40, reach: 48, height: 36, lunge: 0, sound: 'pisada',
    frames: { windup: PorteiroFrames.windup, strike: PorteiroFrames.slam },
  },
  remeiro: {
    name: 'um Remeiro', voice: { effect: 'avisoRemeiro', rate: 1 }, speed: 66, damage: 28, reach: 54, height: 28, lunge: 60, sound: 'remo',
    frames: { windup: RemeiroFrames.raise, strike: RemeiroFrames.chop },
  },
  arara: {
    name: 'uma Arara Oca', voice: { effect: 'arara', rate: 1 }, speed: 95, damage: 24, reach: 18, height: 22, lunge: 230, sound: 'garra', free: true,
    frames: { windup: VoadorFrames.windup, strike: VoadorFrames.strike },
  },
  piranha: {
    name: 'uma Piranha', voice: { effect: 'mordida', rate: 1.5 }, speed: 85, damage: 22, reach: 18, height: 18, lunge: 200, sound: 'mordida', free: true,
    frames: { windup: VoadorFrames.windup, strike: VoadorFrames.strike },
  },
  capivara: {
    name: 'uma Capivara', voice: { effect: 'sombraSolta', rate: 1.2 }, speed: 58, damage: 24, reach: 34, height: 26, lunge: 150, sound: 'pisada',
    frames: { windup: [CapivaraFrames.scared], strike: CapivaraFrames.walk[1] },
  },
  jacare: {
    name: 'um Jacaré', voice: { effect: 'avisoJacare', rate: 1 }, speed: 62, damage: 36, reach: 46, height: 22, lunge: 130, sound: 'mordida',
    frames: { windup: [JacareFrames.snap], strike: JacareFrames.leap },
  },
};
