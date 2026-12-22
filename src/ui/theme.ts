import * as Phaser from 'phaser';
import { DETAIL } from './view';

export const COLORS = {
  gold: '#ffc65c',
  light: '#e3d3b4',
  plain: '#ffffff',
  muted: '#8d8276',
  saudade: '#d9c2ff',
  danger: '#ff8a7a',
  panel: 0x0e0a10,
  edge: 0x7d7362,
  row: 0x221a22,
  selected: 0x5a1f22,
};
export const MENU_DEPTH = 200;

export interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function isInside({ x, y, width, height }: Area, point: { x: number; y: number } | null): boolean {
  return point !== null && point.x >= x && point.x < x + width && point.y >= y && point.y < y + height;
}

/** Fundo escuro com moldura, que cobre o jogo enquanto um menu está aberto. */
export function addPanel(scene: Phaser.Scene, { x, y, width, height }: Area, dim = 0.75): Phaser.GameObjects.GameObject[] {
  return [
    scene.add.rectangle(160, 90, 320, 180, 0x0b0a12, dim),
    scene.add.rectangle(x + width / 2, y + height / 2, width, height, COLORS.panel).setStrokeStyle(1, COLORS.edge),
  ];
}

export function addText(scene: Phaser.Scene, x: number, y: number, size: number, color: string, content = ''): Phaser.GameObjects.Text {
  return scene.add.text(x, y, content, { fontFamily: 'monospace', fontSize: `${size}px`, color }).setResolution(DETAIL);
}

/** Junta as peças de um menu numa camada fixa na tela, por cima de tudo. */
export function addLayer(scene: Phaser.Scene, parts: Phaser.GameObjects.GameObject[]): Phaser.GameObjects.Container {
  return scene.add.container(0, 0, parts).setDepth(MENU_DEPTH).setScrollFactor(0, 0, true).setVisible(false);
}
