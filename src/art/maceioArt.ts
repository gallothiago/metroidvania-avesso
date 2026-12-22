export const MaceioProps = {
  chair: 'cadeira-gigante',
  lighthouse: 'farol',
  palm: 'coqueiro-torto',
  pool: 'piscina-natural',
  raft: 'jangada',
  forge: 'quiosque-forja',
  sign: 'recado',
  amulet: 'amuleto',
} as const;
export const NPC = 'moradores';
export type NpcId = 'ferreira' | 'mercador' | 'cartografa' | 'radio';
/** Dois quadros de respiração para cada morador. */
export const NpcFrames: Record<NpcId, [number, number]> = { ferreira: [0, 1], mercador: [2, 3], cartografa: [4, 5], radio: [6, 7] };
