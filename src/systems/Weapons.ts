import type { EffectName } from '../audio/effects';

export type WeaponId = 'espada' | 'machado' | 'lanca';

export interface Weapon {
  name: string;
  /** De onde ela veio, para a ficha do personagem. */
  story: string;
  /** Tempos do golpe, em milissegundos: preparação, golpe ativo e recuperação. */
  windup: number;
  active: number;
  recovery: number;
  /** Área atingida, em pixels. */
  reach: number;
  height: number;
  stamina: number;
  damage: number;
  /** Dano extra por ponto de atributo. */
  scaling: { forca: number; destreza: number };
  /** Interrompe o inimigo mesmo quando ele já está atacando. */
  breaksPoise: boolean;
  /** Pausa no impacto, em milissegundos. */
  hitStop: number;
  swingSound: EffectName;
  /** 'corte' gira a arma de cima para a frente; 'estocada' a empurra em linha reta. */
  motion: 'corte' | 'estocada';
  /** Como a arma fica na mão fora do golpe: posição em relação ao corpo e ângulo em radianos. */
  rest: { x: number; y: number; angle: number };
  /** Em repouso, passa por trás do corpo. */
  restBehind: boolean;
}

export const WEAPON_ORDER: WeaponId[] = ['espada', 'machado', 'lanca'];

export const WEAPONS: Record<WeaponId, Weapon> = {
  // Rápida e equilibrada.
  espada: {
    name: 'Espada',
    story: 'Veio da parede de um museu. Rápida e equilibrada.',
    windup: 90,
    active: 100,
    recovery: 150,
    reach: 26,
    height: 18,
    stamina: 22,
    damage: 20,
    scaling: { forca: 4, destreza: 4 },
    breaksPoise: false,
    hitStop: 60,
    swingSound: 'golpeEspada',
    motion: 'corte',
    // Guarda baixa, com a ponta perto do chão.
    rest: { x: 5, y: 3, angle: 0.28 },
    restBehind: false,
  },
  // Lento e caro, mas forte. Alcança também quem está acima.
  machado: {
    name: 'Machado',
    story: 'De cortar lenha. Lento, mas abre qualquer guarda.',
    windup: 320,
    active: 120,
    recovery: 330,
    reach: 28,
    height: 38,
    stamina: 38,
    damage: 44,
    scaling: { forca: 12, destreza: 0 },
    breaksPoise: true,
    hitStop: 110,
    swingSound: 'golpeMachado',
    motion: 'corte',
    // Apoiado no ombro.
    rest: { x: 5, y: 1, angle: -2.8 },
    restBehind: true,
  },
  // Longa e estreita: acerta de longe, mas exige estar na mesma altura.
  lanca: {
    name: 'Lança',
    story: 'Um arpão de pesca. Fere de longe.',
    windup: 170,
    active: 110,
    recovery: 220,
    reach: 46,
    height: 8,
    stamina: 26,
    damage: 18,
    scaling: { forca: 0, destreza: 9 },
    breaksPoise: false,
    hitStop: 60,
    swingSound: 'golpeLanca',
    motion: 'estocada',
    // Em pé ao lado do corpo, como um cajado.
    rest: { x: 6, y: 0, angle: -1.44 },
    restBehind: true,
  },
};
