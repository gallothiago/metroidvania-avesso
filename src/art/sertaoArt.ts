/** Quadros dos Hóspedes do Sertão, na ordem em que arte/criaturas.py pinta. */
export const ESPINHEIRO = 'espinheiro';
export const ESPINHO = 'espinho';
export const PORTEIRO = 'porteiro';
export const EspinheiroFrames = { idle: [0, 1], windup: [2, 3], shoot: 4, hurt: 5 };
export const PorteiroFrames = { walk: [0, 1, 2, 3], windup: [4, 5], slam: 6, broken: 7 };

export const VAQUEIRO = 'vaqueiro';
export const VaqueiroFrames = {
  walk: [0, 1, 2, 3],
  gallop: [4, 5, 6, 7],
  scrape: [8, 9],
  rear: 10,
  whipUp: 11,
  whipOut: 12,
  stunned: 13,
};
