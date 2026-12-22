/** Quadros dos Hóspedes do Velho Chico, na ordem em que arte/criaturas.py pinta. */
export const REMEIRO = 'remeiro';
export const RemeiroFrames = { walk: [0, 1, 2, 3], raise: [4, 5], chop: 6, sweepBack: [7, 8], sweep: 9, recovery: 10, hurt: 11 };

export const CARRANCA = 'carranca-viva';
export const CarrancaFrames = { idle: [0, 1], biteUp: 2, bite: 3, spit: 4, roar: 5, stunned: 6, burst: 7 } as const;
/** Altura da Carranca, em unidades do jogo. */
export const CARRANCA_HEIGHT = 124;
/**
 * Centro da cabeça em cada quadro, a partir da base do pescoço. É também onde ela leva os golpes.
 * Precisa ser igual a CABECAS, em arte/criaturas.py.
 */
export const CARRANCA_HEADS: { x: number; y: number }[] = [
  { x: 10, y: -66 },
  { x: 11, y: -63 },
  { x: -16, y: -72 },
  { x: 58, y: -27 },
  { x: 18, y: -62 },
  { x: 2, y: -84 },
  { x: 30, y: -27 },
  { x: 0, y: -84 },
];

export const WATER_ACROSS = 'agua-corre';
export const WATER_UP = 'agua-sobe';
export const WATER_DEEP = 'agua-funda';
export const ChicoProps = { boat: 'barco-na-arvore', reeds: 'junco', carranca: 'carranca' } as const;
