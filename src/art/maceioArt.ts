export const MaceioProps = {
  chair: 'cadeira-gigante',
  lighthouse: 'farol',
  palm: 'coqueiro-torto',
  pool: 'piscina-natural',
  raft: 'jangada',
  forge: 'quiosque-forja',
  sign: 'recado',
  amulet: 'amuleto',
  rope: 'escada-de-corda',
  beachChair: 'cadeira-de-praia',
} as const;
export const NPC = 'moradores';
export type NpcId = 'ferreira' | 'mercador' | 'cartografa' | 'radio';
/** Dois quadros de respiração para cada morador. */
export const NpcFrames: Record<NpcId, [number, number]> = { ferreira: [0, 1], mercador: [2, 3], cartografa: [4, 5], radio: [6, 7] };
/** Quadros na ordem em que arte/chefes.py pinta. */
/** Onda solta, três quadros, correndo para a direita. */
export const WAVE = 'onda';
export const SENTADO = 'sentado';
export const SentadoFrames = { sit: [0, 1], handBack: 2, hand: 3, raise: 4, stand: [5, 6, 7, 8], thrustUp: 9, thrust: 10, kneel: 11 } as const;
