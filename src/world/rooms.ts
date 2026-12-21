import type { WeaponId } from '../systems/Weapons';

export type RoomId = 'pouso' | 'chao' | 'garganta' | 'telhado' | 'curral';

export interface TilePosition {
  col: number;
  row: number;
}

export interface Exit {
  side: 'left' | 'right';
  /** Linhas do mapa por onde dá para passar. */
  rows: [from: number, to: number];
  to: RoomId;
  /** Onde o jogador aparece na sala seguinte. */
  arrive: TilePosition;
}

/** Porta no meio da sala, que se abre com o botão de interagir. */
export interface Door {
  label: string;
  to: RoomId;
  arrive: TilePosition;
}

export interface RoomData {
  name: string;
  map: string[];
  exits: Exit[];
  door?: Door;
}

export const TILE = 16;

export const WEAPON_SYMBOLS: Record<string, WeaponId> = { M: 'machado', S: 'lanca' };

/**
 * Salas do Sertão, desenhadas em texto. Cada letra é um bloco de 16x16:
 *
 *   #  chão ou parede        -  plataforma fina      .  vazio
 *   L  Candeeiro             H  Hospedeiro           c  cacto (enfeite)
 *   M  machado               S  lança                B  porta
 *   G  portão do atalho      A  alavanca do portão   V  o chefe Vaqueiro
 *   O  lembrança (Saudade extra, uma vez só)
 *   t  árvore seca   x  ossada   s  sombra de alguém apagado (enfeites)
 *
 * As três últimas linhas são chão, porque os botões de toque ficam sobre elas.
 * O pulo alcança 3 blocos de altura e cerca de 5 de distância. Com o Salto Duplo, 6 de altura.
 */
export const ROOMS: Record<RoomId, RoomData> = {
  pouso: {
    name: 'Pouso do Candeeiro',
    map: [
      '######.................O....',
      '######................---...',
      '######......................',
      '######......................',
      '######......................',
      '######......................',
      '.....G...........----.......',
      '.....G......................',
      '..A..G...L.x..s....t...c....',
      '############################',
      '############################',
      '############################',
    ],
    exits: [
      { side: 'left', rows: [6, 8], to: 'telhado', arrive: { col: 1, row: 10 } },
      { side: 'right', rows: [0, 8], to: 'chao', arrive: { col: 1, row: 8 } },
    ],
  },
  chao: {
    name: 'Chão Rachado',
    map: [
      '................................................',
      '................................................',
      '...............................M................',
      '.............................-----..............',
      '................................................',
      '................................................',
      '.......................----.....................',
      '................................................',
      '...t.c...x.......c..H...s.......x.c..H..t..H.s..',
      '############....###########....#################',
      '############....###########....#################',
      '############....###########....#################',
    ],
    exits: [
      { side: 'left', rows: [0, 8], to: 'pouso', arrive: { col: 26, row: 8 } },
      { side: 'right', rows: [0, 8], to: 'garganta', arrive: { col: 1, row: 26 } },
    ],
  },
  garganta: {
    name: 'Garganta de Sal',
    map: [
      '######################',
      '#....................#',
      '.....................#',
      '.....................#',
      '.....................#',
      '.....................#',
      '#----................#',
      '#....................#',
      '#....................#',
      '#.....-----..........#',
      '#....................#',
      '#.S.............H.s..#',
      '#----.......--------.#',
      '#....................#',
      '#....................#',
      '#.....-----..........#',
      '#....................#',
      '#................H.x.#',
      '#............--------#',
      '#....................#',
      '#....................#',
      '#......-----.........#',
      '#....................#',
      '.....................#',
      '..............------.#',
      '.....................#',
      '....c....x.......s...#',
      '######################',
      '######################',
      '######################',
    ],
    exits: [
      { side: 'left', rows: [23, 26], to: 'chao', arrive: { col: 46, row: 8 } },
      { side: 'left', rows: [2, 5], to: 'telhado', arrive: { col: 42, row: 10 } },
    ],
  },
  telhado: {
    name: 'Alto do Sol Preto',
    map: [
      '............................................',
      '............................................',
      '............................................',
      '............................................',
      '............................................',
      '............................................',
      '............................................',
      '............................................',
      '............................................',
      '............................................',
      '...c.tH..s..B.x.....c.H.x....---....t.H..c..',
      '###############....#######.........#########',
      '###############....#######.........#########',
      '###############....#######.........#########',
    ],
    exits: [
      { side: 'right', rows: [0, 10], to: 'garganta', arrive: { col: 1, row: 5 } },
      { side: 'left', rows: [0, 10], to: 'pouso', arrive: { col: 1, row: 8 } },
    ],
    door: { label: 'entrar', to: 'curral', arrive: { col: 4, row: 8 } },
  },
  curral: {
    name: 'Curral sem Chuva',
    map: [
      '#........................#',
      '#........................#',
      '#........................#',
      '#........................#',
      '#........................#',
      '#........................#',
      '#........................#',
      '#........................#',
      '#.B..s.x......x...V...t..#',
      '##########################',
      '##########################',
      '##########################',
    ],
    exits: [],
    door: { label: 'sair', to: 'telhado', arrive: { col: 12, row: 10 } },
  },
};
