import type * as Phaser from 'phaser';
import type { RoomId, TilePosition } from '../world/rooms';
import type { Player } from './Player';

export type BossId = 'vaqueiro' | 'carranca';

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
  tryTakeHit(player: Player, damage: number): 'hit' | 'critical' | null;
  /** Aparado e tonto: dá para entrar nele, por um instante só. */
  readonly canBeVisited: boolean;
  /** Ferido por um poder, e não pela arma. */
  suffer(damage: number): void;
  destroy(): void;
}

export interface BossData {
  name: string;
  /** Poder que ele guarda, com a explicação mostrada ao vencer. */
  power: { key: 'doubleJump' | 'dive'; name: string; text: string };
  reward: number;
  /** Onde a luta recomeça quando o jogador pede para repetir. */
  arena: RoomId;
  arrive: TilePosition;
  music: 'chefe' | 'carranca';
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
};
export const BOSS_ORDER: BossId[] = ['vaqueiro', 'carranca'];
