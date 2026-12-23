export const CAPIVARA = 'capivara';
export const CapivaraFrames = { walk: [0, 1, 2, 3], scared: 4, hurt: 5 } as const;
/** A segunda sombra: estendida no chão, erguendo-se e de pé, com a boca aberta. */
export const SECOND_SHADOW = 'sombra-do-bicho';
export const ShadowFrames = { flat: [0, 1], rise: 2, bite: [3, 4] } as const;
export const JACARE = 'jacare';
export const JacareFrames = { lurk: [0, 1], windup: 2, leap: 3, snap: 4, rest: 5, hurt: 6 } as const;
export const GUIA = 'guia';
export const GuiaFrames = { walk: [0, 1, 2, 3], thrustUp: 4, thrust: 5, aim: 6, thrown: 7, whistle: 8, stunned: 9 } as const;
export const ONCA = 'onca';
export const OncaFrames = { walk: [0, 1, 2, 3], crouch: 4, leap: 5, land: 6, hurt: 7 } as const;
export const SPEAR = 'zagaia';
export const PantanalProps = { lily: 'vitoria-regia', grate: 'grade-do-avesso', sluice: 'comporta', stork: 'tuiuiu', ipe: 'ipe', sign: 'placa-da-onca' } as const;
