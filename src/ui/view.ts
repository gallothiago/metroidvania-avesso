import type * as Phaser from 'phaser';

/** Tamanho da tela nas unidades do jogo: posições, física, menus e toques usam estes números. */
export const VIEW = { width: 320, height: 180 };
/** Pontos de tela por unidade. O desenho novo usa um ponto por ponto; o antigo aparece dobrado. */
export const DETAIL = 2;

/** Aproxima a câmera, para a cena continuar pensando em 320 por 180. */
export function setUpCamera(scene: Phaser.Scene): Phaser.Cameras.Scene2D.Camera {
  return scene.cameras.main.setOrigin(0).setZoom(DETAIL);
}

/** Converte um ponto da tela para as unidades do jogo. */
export function toView({ x, y }: { x: number; y: number }): { x: number; y: number } {
  return { x: x / DETAIL, y: y / DETAIL };
}
