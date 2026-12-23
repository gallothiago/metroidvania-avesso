import type { Region } from '../world/rooms';

/** Imagens que montam o cenário de uma região. */
export interface Scenery {
  sky: string;
  far: string;
  near: string;
  /** Silhuetas que passam na frente de tudo. */
  front: string;
  ground: string;
  edge: string;
  mist: string;
  /** Mureta atrás do jogador, nas salas abertas. */
  railing?: string;
  /** Linhas do desenho do chão, que é corrido e tem 32 colunas. */
  rows: GroundRows;
}

interface GroundRows {
  /** Fundo do chão: uma ou mais linhas, que se repetem para baixo. */
  deep: number[];
  platform: number;
  /** O que pende dos tetos e o que brota do chão. */
  hanging?: number;
  sprouts?: number;
}

export const GROUND_COLUMNS = 32;
/** Superfície e dois andares de terra, antes do fundo. */
export const SHALLOW_ROWS = 3;

const WILD: GroundRows = { deep: [3, 4, 5, 6], platform: 7, hanging: 8, sprouts: 9 };

const scenery = (region: Region, rows: GroundRows): Scenery => ({
  sky: `${region}-ceu`,
  far: `${region}-longe`,
  near: `${region}-perto`,
  front: `${region}-frente`,
  ground: `${region}-chao`,
  edge: `${region}-borda`,
  mist: `${region}-bruma`,
  rows,
});

export const SCENERY: Record<Region, Scenery> = {
  maceio: { ...scenery('maceio', { deep: [3], platform: 4 }), railing: 'maceio-balaustrada' },
  sertao: scenery('sertao', WILD),
  chico: scenery('chico', WILD),
  amazonia: scenery('amazonia', WILD),
  pantanal: scenery('pantanal', WILD),
};
