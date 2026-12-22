export const INTOCADO = 'intocado';
export const HOSPEDEIRO = 'hospedeiro';
export const SLASH = 'corte';
export const FLASK = 'frasco';

/** Quadros do Intocado, na ordem em que arte/gente.py pinta. */
export const PlayerFrames = {
  idle: [0, 1],
  run: [2, 3, 4, 5, 6, 7],
  rise: 8,
  fall: 9,
  windup: 10,
  strike: 11,
  roll: 12,
  hurt: 13,
  dead: 14,
  drink: 15,
};
export const HostFrames = { walk: [0, 1, 2, 3], windup: [4, 5], strike: 6, recovery: 7, hurt: 8 };
