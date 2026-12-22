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

/** Texturas do cenário novo da orla. */
export const MACEIO = {
  sky: 'maceio-ceu',
  far: 'maceio-longe',
  near: 'maceio-perto',
  front: 'maceio-frente',
  ground: 'maceio-chao',
  edge: 'maceio-borda',
  railing: 'maceio-balaustrada',
  mist: 'maceio-bruma',
  market: 'maceio-mercado',
} as const;
/** O chão novo é um desenho corrido de 32 colunas: calçadão, dois andares de muro, fundo e tábuas finas. */
export const GROUND = { columns: 32, deepest: 3, platform: 4 } as const;
