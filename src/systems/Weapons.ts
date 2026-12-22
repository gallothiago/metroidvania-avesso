import type { EffectName } from '../audio/effects';

/** As três primeiras são oferecidas pela Ferreira; as outras ficam pelo mapa. */
export const STARTERS = ['espada', 'machado', 'lanca'] as const;
export const WEAPON_ORDER = [
  ...STARTERS,
  'facao', 'peixeiras', 'faca', 'foice', 'enxada', 'forcado', 'chicote', 'marreta', 'espadao', 'baladeira', 'remo', 'arpao', 'alfaia', 'borduna', 'arco',
] as const;
export type StarterId = (typeof STARTERS)[number];
export type WeaponId = (typeof WEAPON_ORDER)[number];

/** O que sai voando das armas de longe. */
export interface Shot {
  texture: 'flecha' | 'pedra';
  speed: number;
  gravity: number;
  /** Tempo de voo, em milissegundos. */
  life: number;
}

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
  /** 'corte' gira a arma de cima para a frente; 'estocada' a empurra em linha reta; 'tiro' só aponta. */
  motion: 'corte' | 'estocada' | 'tiro';
  /** O que ela faz de diferente, para a ficha do personagem. */
  trait: string;
  /** Quantas vezes o mesmo golpe acerta. */
  hits?: number;
  /** Avanço durante o golpe, em pixels por segundo. */
  lunge?: number;
  /** Atinge também quem está atrás. */
  around?: boolean;
  /** Vida que volta a cada acerto. */
  heal?: number;
  shot?: Shot;
  /** Corda que se estica até o alcance do golpe. */
  lash?: boolean;
  /** Como a arma fica na mão fora do golpe: posição em relação ao corpo e ângulo em radianos. */
  rest: { x: number; y: number; angle: number };
  /** Em repouso, passa por trás do corpo. */
  restBehind: boolean;
}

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
    trait: 'Sem fraqueza: rápida e certeira.',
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
    trait: 'Interrompe ataques e abre guardas.',
    restBehind: true,
  },
  // Longa e estreita: acerta de longe, mas exige estar na mesma altura.
  lanca: {
    name: 'Lança',
    story: 'Um ferrão de tocar boi. Fere de longe.',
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
    trait: 'Alcance longo, golpe estreito.',
    restBehind: true,
  },
  facao: {
    name: 'Facão de Cana',
    story: 'Cortou muita cana antes de cortar Hospedeiro.',
    windup: 70,
    active: 90,
    recovery: 110,
    reach: 24,
    height: 20,
    stamina: 16,
    damage: 16,
    scaling: { forca: 3, destreza: 5 },
    breaksPoise: false,
    hitStop: 45,
    swingSound: 'golpeEspada',
    motion: 'corte',
    rest: { x: 5, y: 3, angle: 0.28 },
    restBehind: false,
    trait: 'Leve: ataca quase sem pausa.',
  },
  peixeiras: {
    name: 'Peixeiras Gêmeas',
    story: 'Duas irmãs. A segunda sempre sabe onde a primeira entrou.',
    windup: 80,
    active: 160,
    recovery: 130,
    reach: 21,
    height: 16,
    stamina: 20,
    damage: 12,
    scaling: { forca: 2, destreza: 5 },
    breaksPoise: false,
    hitStop: 35,
    swingSound: 'golpeEspada',
    motion: 'corte',
    rest: { x: 5, y: 3, angle: 0.28 },
    restBehind: false,
    trait: 'Acerta duas vezes por golpe.',
    hits: 2,
  },
  faca: {
    name: 'Faca de Osso',
    story: 'Feita da costela de um boi que não morreu.',
    windup: 60,
    active: 80,
    recovery: 110,
    reach: 18,
    height: 14,
    stamina: 14,
    damage: 12,
    scaling: { forca: 1, destreza: 5 },
    breaksPoise: false,
    hitStop: 40,
    swingSound: 'golpeLanca',
    motion: 'estocada',
    rest: { x: 5, y: 3, angle: 0.28 },
    restBehind: false,
    trait: 'Cada acerto cura 3 de vida.',
    heal: 3,
  },
  foice: {
    name: 'Foice de Roçado',
    story: 'O cabo tem marca de mão. São seis dedos.',
    windup: 210,
    active: 120,
    recovery: 240,
    reach: 36,
    height: 40,
    stamina: 28,
    damage: 29,
    scaling: { forca: 5, destreza: 6 },
    breaksPoise: false,
    hitStop: 70,
    swingSound: 'golpeMachado',
    motion: 'corte',
    rest: { x: 5, y: 1, angle: -2.8 },
    restBehind: true,
    trait: 'Arco largo, pega quem está no alto.',
  },
  enxada: {
    name: 'Enxada Velha',
    story: 'A terra daqui não dá mais nada, mas a enxada ainda bate.',
    windup: 240,
    active: 110,
    recovery: 260,
    reach: 31,
    height: 26,
    stamina: 30,
    damage: 32,
    scaling: { forca: 8, destreza: 2 },
    breaksPoise: true,
    hitStop: 90,
    swingSound: 'golpeMachado',
    motion: 'corte',
    rest: { x: 5, y: 1, angle: -2.8 },
    restBehind: true,
    trait: 'Abre guardas e é mais ágil que o machado.',
  },
  forcado: {
    name: 'Forcado',
    story: 'Três pontas, uma torta. É a torta que machuca.',
    windup: 160,
    active: 110,
    recovery: 230,
    reach: 42,
    height: 18,
    stamina: 25,
    damage: 22,
    scaling: { forca: 4, destreza: 6 },
    breaksPoise: false,
    hitStop: 60,
    swingSound: 'golpeLanca',
    motion: 'estocada',
    rest: { x: 6, y: 0, angle: -1.44 },
    restBehind: true,
    trait: 'Estocada mais alta que a da lança.',
  },
  chicote: {
    name: 'Chicote de Couro Vivo',
    story: 'Ainda se mexe quando você não olha.',
    windup: 190,
    active: 120,
    recovery: 230,
    reach: 64,
    height: 10,
    stamina: 24,
    damage: 17,
    scaling: { forca: 1, destreza: 8 },
    breaksPoise: false,
    hitStop: 45,
    swingSound: 'estalo',
    motion: 'estocada',
    rest: { x: 5, y: 3, angle: 0.28 },
    restBehind: false,
    trait: 'O maior alcance entre as armas de mão.',
    lash: true,
  },
  marreta: {
    name: 'Marreta de Obra',
    story: 'De um prédio que nunca parou de subir.',
    windup: 430,
    active: 120,
    recovery: 420,
    reach: 28,
    height: 40,
    stamina: 46,
    damage: 66,
    scaling: { forca: 15, destreza: 0 },
    breaksPoise: true,
    hitStop: 140,
    swingSound: 'golpeMachado',
    motion: 'corte',
    rest: { x: 5, y: 1, angle: -2.8 },
    restBehind: true,
    trait: 'A mais pesada: abre qualquer guarda.',
  },
  espadao: {
    name: 'Espadão de Engenho',
    story: 'Uma lâmina de moenda com cabo de carro de boi.',
    windup: 340,
    active: 140,
    recovery: 340,
    reach: 42,
    height: 42,
    stamina: 42,
    damage: 50,
    scaling: { forca: 9, destreza: 5 },
    breaksPoise: true,
    hitStop: 120,
    swingSound: 'golpeMachado',
    motion: 'corte',
    rest: { x: 5, y: 1, angle: -2.8 },
    restBehind: true,
    trait: 'Longo e pesado, abre guardas.',
  },
  baladeira: {
    name: 'Baladeira',
    story: 'Forquilha de goiabeira. O dono tinha nove anos.',
    windup: 190,
    active: 60,
    recovery: 260,
    reach: 0,
    height: 0,
    stamina: 14,
    damage: 11,
    scaling: { forca: 2, destreza: 4 },
    breaksPoise: false,
    hitStop: 30,
    swingSound: 'tiro',
    motion: 'tiro',
    rest: { x: 5, y: 3, angle: 0.28 },
    restBehind: false,
    trait: 'Atira pedras. Fraca, mas de longe.',
    shot: { texture: 'pedra', speed: 230, gravity: 170, life: 900 },
  },
  remo: {
    name: 'Remo de Canoeiro',
    story: 'Rema sozinho se deixar na água.',
    windup: 230,
    active: 130,
    recovery: 250,
    reach: 43,
    height: 24,
    stamina: 29,
    damage: 27,
    scaling: { forca: 6, destreza: 4 },
    breaksPoise: false,
    hitStop: 75,
    swingSound: 'remo',
    motion: 'corte',
    rest: { x: 5, y: 1, angle: -2.8 },
    restBehind: true,
    trait: 'Varre uma área larga à frente.',
  },
  arpao: {
    name: 'Arpão do Chico',
    story: 'Pescou alguma coisa grande demais para o rio.',
    windup: 180,
    active: 140,
    recovery: 260,
    reach: 48,
    height: 10,
    stamina: 28,
    damage: 25,
    scaling: { forca: 3, destreza: 8 },
    breaksPoise: false,
    hitStop: 65,
    swingSound: 'golpeLanca',
    motion: 'estocada',
    rest: { x: 6, y: 0, angle: -1.44 },
    restBehind: true,
    trait: 'Avança junto com a estocada.',
    lunge: 210,
  },
  alfaia: {
    name: 'Alfaia de Guerra',
    story: 'Um tambor de maracatu amarrado num cabo. Ele puxa o ritmo.',
    windup: 330,
    active: 130,
    recovery: 330,
    reach: 36,
    height: 30,
    stamina: 38,
    damage: 38,
    scaling: { forca: 10, destreza: 2 },
    breaksPoise: true,
    hitStop: 110,
    swingSound: 'tambor',
    motion: 'corte',
    rest: { x: 5, y: 1, angle: -2.8 },
    restBehind: true,
    trait: 'A batida atinge os dois lados.',
    around: true,
  },
  borduna: {
    name: 'Borduna',
    story: 'Madeira que nunca apodrece. Alguém a deixou fincada, à espera.',
    windup: 250,
    active: 110,
    recovery: 240,
    reach: 30,
    height: 30,
    stamina: 32,
    damage: 37,
    scaling: { forca: 10, destreza: 3 },
    breaksPoise: true,
    hitStop: 95,
    swingSound: 'golpeMachado',
    motion: 'corte',
    rest: { x: 5, y: 1, angle: -2.8 },
    restBehind: true,
    trait: 'Pesada, mas rápida para o que faz.',
  },
  arco: {
    name: 'Arco de Embaúba',
    story: 'A corda repete a última palavra de quem o usou.',
    windup: 340,
    active: 60,
    recovery: 330,
    reach: 0,
    height: 0,
    stamina: 28,
    damage: 28,
    scaling: { forca: 1, destreza: 10 },
    breaksPoise: false,
    hitStop: 60,
    swingSound: 'tiro',
    motion: 'tiro',
    rest: { x: 5, y: 3, angle: 0.28 },
    restBehind: false,
    trait: 'Flechas fortes, de longe.',
    shot: { texture: 'flecha', speed: 330, gravity: 60, life: 1100 },
  },
};
