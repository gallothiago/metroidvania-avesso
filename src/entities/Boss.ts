import type * as Phaser from 'phaser';
import type { TrackName } from '../audio/music';
import type { RoomId, TilePosition } from '../world/rooms';
import type { EnemyKind } from './Kinds';
import type { Player, Striker } from './Player';

export type BossId = 'vaqueiro' | 'carranca' | 'sentado' | 'coletor' | 'guia';

/** O que a cena precisa saber de qualquer chefe. */
export interface Boss {
  readonly id: BossId;
  readonly sprite: Phaser.GameObjects.Sprite;
  health: number;
  readonly state: string;
  readonly maxHealth: number;
  readonly phaseTwo: boolean;
  update(player: Player, delta: number): void;
  /** Devolve true se algum ataque tirou vida do jogador neste quadro. */
  tryHit(player: Player): boolean;
  /** Diz o que o golpe do jogador fez neste quadro, ou null se não acertou. */
  tryTakeHit(player: Striker, damage: number): 'hit' | 'critical' | null;
  /** Aparado e tonto: dá para entrar nele, por um instante só. */
  readonly canBeVisited: boolean;
  /** Ferido por um poder, e não pela arma. */
  suffer(damage: number): void;
  /** De quem é a voz que ele deixa gravar, se deixa. */
  readonly lends?: EnemyKind;
  /** Uma Voz Emprestada soou neste ponto. Devolve true se ela o confundiu. */
  hear?(x: number): boolean;
  destroy(): void;
}

export interface BossData {
  name: string;
  /** O que ele guarda, com a explicação mostrada ao vencer: um poder ou mais um Frasco de Luz. */
  power: { key: 'doubleJump' | 'dive' | 'climb' | 'step' | 'frasco'; name: string; text: string };
  reward: number;
  /** Onde a luta recomeça quando o jogador pede para repetir. */
  arena: RoomId;
  arrive: TilePosition;
  music: TrackName;
  /** Frase de quando ele cai outra vez. */
  again: string;
}

export const BOSSES: Record<BossId, BossData> = {
  vaqueiro: {
    name: 'Vaqueiro de Couro Vivo',
    power: { key: 'doubleJump', name: 'Salto Duplo', text: 'Pule de novo no ar' },
    reward: 400,
    arena: 'curral',
    arrive: { col: 4, row: 8 },
    music: 'chefe',
    again: 'O Vaqueiro caiu de novo',
  },
  carranca: {
    name: 'A Carranca',
    power: { key: 'dive', name: 'Mergulho', text: 'Nade e respire na água funda' },
    reward: 600,
    arena: 'proa',
    arrive: { col: 4, row: 8 },
    music: 'carranca',
    again: 'A Carranca afundou de novo',
  },
  sentado: {
    name: 'O Sentado',
    power: { key: 'frasco', name: 'Frasco de Luz', text: 'Agora você leva mais um' },
    reward: 300,
    arena: 'assento',
    arrive: { col: 4, row: 8 },
    music: 'sentado',
    again: 'O Sentado voltou a esperar',
  },
  coletor: {
    name: 'O Coletor de Vozes',
    power: { key: 'climb', name: 'Escalada', text: 'No ar, ande contra a parede\npara se agarrar e subir' },
    reward: 800,
    arena: 'gravacao',
    arrive: { col: 4, row: 8 },
    music: 'coletor',
    again: 'O Coletor calou de novo',
  },
  guia: {
    name: 'A Guia de Duas Sombras',
    power: { key: 'step', name: 'Passo Avesso', text: 'A esquiva ficou longa, vale no ar\ne atravessa golpes e grades' },
    reward: 1000,
    arena: 'clarao',
    arrive: { col: 4, row: 8 },
    music: 'guia',
    again: 'A Guia soltou a onça de novo',
  },
};
export const BOSS_ORDER: BossId[] = ['sentado', 'vaqueiro', 'carranca', 'coletor', 'guia'];
/** Letra de cada chefe no desenho da sala. */
export const BOSS_SYMBOLS: Record<BossId, string> = { vaqueiro: 'V', carranca: 'W', sentado: 'M', coletor: 'v', guia: 'U' };
