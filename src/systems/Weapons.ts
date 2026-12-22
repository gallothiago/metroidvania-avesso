import type { EffectName } from '../audio/effects';

/** As três primeiras são oferecidas pela Ferreira; as outras ficam pelo mapa. */
export const STARTERS = ['espada', 'machado', 'lanca'] as const;
export const WEAPON_ORDER = [
  ...STARTERS,
  'foice', 'faca', 'arpao', 'chicote', 'arco', 'forcado', 'espadao', 'borduna', 'peixeiras', 'marreta', 'baladeira', 'remo',
] as const;
export type StarterId = (typeof STARTERS)[number];
export type WeaponId = (typeof WEAPON_ORDER)[number];

/** O que sai voando das armas de longe. */
export interface Shot {
  texture: 'flecha' | 'dente';
  speed: number;
  gravity: number;
  /** Tempo de voo, em milissegundos. */
  life: number;
  /** Volta para a mão depois de acertar ou de chegar ao fim, e fere de novo no caminho. */
  returns?: boolean;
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
    name: 'Vigília',
    story: 'Passou tantas noites em velório que a cera tomou a lâmina. Não reflete rosto nenhum.',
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
    name: 'Carrasco',
    story: 'O cabo veio enrolado em pano de luto. Ninguém contou de quem.',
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
    name: 'Estaca',
    story: 'Ferro arrancado da grade de um cemitério. Estava virado para dentro.',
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
  peixeiras: {
    name: 'Gêmeas Caladas',
    story: 'As bocas foram costuradas no cabo. Só se ouvem quando acertam.',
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
    name: 'Cutelo de Osso',
    story: 'Serrado de uma costela grande demais para ser de boi.',
    windup: 70,
    active: 90,
    recovery: 110,
    reach: 22,
    height: 18,
    stamina: 16,
    damage: 15,
    scaling: { forca: 2, destreza: 5 },
    breaksPoise: false,
    hitStop: 40,
    swingSound: 'golpeEspada',
    motion: 'corte',
    rest: { x: 5, y: 3, angle: 0.28 },
    restBehind: false,
    trait: 'Leve, e cada acerto cura 3 de vida.',
    heal: 3,
  },
  foice: {
    name: 'Ceifa',
    story: 'Há olhos fechados na lâmina. Eles abrem no meio do golpe.',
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
  forcado: {
    name: 'Garfo de Três Almas',
    story: 'Um rosto em cada dente. O do meio está sempre acordado.',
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
    trait: 'Estocada mais alta que a da Estaca.',
  },
  chicote: {
    name: 'Espinha',
    story: 'Vértebras presas num fio vivo. Se mexe quando você não olha.',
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
    name: 'Sino Rachado',
    story: 'Rachou na noite em que dobrou sozinho pela cidade inteira.',
    windup: 430,
    active: 120,
    recovery: 420,
    reach: 32,
    height: 40,
    stamina: 46,
    damage: 60,
    scaling: { forca: 15, destreza: 0 },
    breaksPoise: true,
    hitStop: 140,
    swingSound: 'tambor',
    motion: 'corte',
    rest: { x: 5, y: 1, angle: -2.8 },
    restBehind: true,
    trait: 'O mais pesado: fere os dois lados e abre qualquer guarda.',
    around: true,
  },
  espadao: {
    name: 'Lápide',
    story: 'Uma laje afiada. O nome foi raspado por dentro da pedra.',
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
    trait: 'Longa e pesada, abre guardas.',
  },
  baladeira: {
    name: 'Estilingue de Dentes',
    story: 'A malha é de couro fino. Os dentes sempre sabem voltar.',
    windup: 190,
    active: 60,
    recovery: 260,
    reach: 0,
    height: 0,
    stamina: 14,
    damage: 9,
    scaling: { forca: 2, destreza: 4 },
    breaksPoise: false,
    hitStop: 30,
    swingSound: 'tiro',
    motion: 'tiro',
    rest: { x: 5, y: 3, angle: 0.28 },
    restBehind: false,
    trait: 'Atira um dente que volta e fere de novo.',
    shot: { texture: 'dente', speed: 230, gravity: 90, life: 620, returns: true },
  },
  remo: {
    name: 'Remo do Barqueiro',
    story: 'Duas moedas pregadas na pá. Pagaram a travessia de alguém que não foi.',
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
    name: 'Âncora Afogada',
    story: 'Segurava um barco que afundou de pé. Ainda pinga.',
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
  borduna: {
    name: 'Porrete de Pregos',
    story: 'Madeira queimada, um prego para cada dívida. Cabem mais.',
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
    trait: 'Pesado, mas rápido para o que faz.',
  },
  arco: {
    name: 'Arco de Tendão',
    story: 'A corda geme antes de soltar. Parece dizer um nome.',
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
