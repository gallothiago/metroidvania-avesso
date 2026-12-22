/**
 * A dificuldade inteira do jogo, num lugar só. Para mudar o peso das lutas, basta mexer nestes números.
 *
 *   enemyDamage  multiplica todo dano que inimigos e chefes causam (abismos não mudam)
 *   enemyPause   multiplica a pausa deles depois de atacar: menor é menos tempo para revidar
 */
export const DIFFICULTIES = {
  leve: { name: 'Leve', enemyDamage: 1, enemyPause: 1, text: 'Os golpes doem menos, e quem erra um golpe fica exposto por mais tempo.' },
  normal: { name: 'Normal', enemyDamage: 1.15, enemyPause: 0.85, text: 'A medida do jogo.' },
  dura: { name: 'Dura', enemyDamage: 1.35, enemyPause: 0.7, text: 'Os golpes doem mais, e quase não sobra tempo para revidar.' },
} satisfies Record<string, { name: string; enemyDamage: number; enemyPause: number; text: string }>;

export type DifficultyId = keyof typeof DIFFICULTIES;
export const DIFFICULTY_ORDER: DifficultyId[] = ['leve', 'normal', 'dura'];
export const DEFAULT_DIFFICULTY: DifficultyId = 'normal';

let current: DifficultyId = DEFAULT_DIFFICULTY;

/** Troca a dificuldade na hora, sem recomeçar nada. */
export function setDifficulty(id: DifficultyId): void {
  current = id;
}

export function difficulty(): (typeof DIFFICULTIES)[DifficultyId] {
  return DIFFICULTIES[current];
}

/** Quanto dura, nesta dificuldade, a pausa de um inimigo depois do golpe. */
export function pauseOf(time: number): number {
  return time * difficulty().enemyPause;
}
