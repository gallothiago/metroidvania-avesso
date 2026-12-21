export type WeaponId = 'espada' | 'machado' | 'lanca';

export interface Weapon {
  name: string;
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
  /** 'corte' gira a arma de cima para a frente; 'estocada' a empurra em linha reta. */
  motion: 'corte' | 'estocada';
  /** Comprimento do desenho, da mão até a ponta. */
  length: number;
}

export const WEAPONS: Record<WeaponId, Weapon> = {
  // Rápida e equilibrada.
  espada: {
    name: 'Espada',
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
    motion: 'corte',
    length: 26,
  },
  // Lento e caro, mas forte. Alcança também quem está acima.
  machado: {
    name: 'Machado',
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
    motion: 'corte',
    length: 27,
  },
  // Longa e estreita: acerta de longe, mas exige estar na mesma altura.
  lanca: {
    name: 'Lança',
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
    motion: 'estocada',
    length: 42,
  },
};
