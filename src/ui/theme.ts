import * as Phaser from 'phaser';
import { BODY, TITLE } from './fonts';
import { DETAIL } from './view';

export const COLORS = {
  gold: '#ffc65c',
  light: '#e3d3b4',
  plain: '#ffffff',
  muted: '#8d8276',
  saudade: '#d9c2ff',
  danger: '#ff8a7a',
  good: '#a5d68c',
  panel: 0x0e0a10,
  edge: 0x7d7362,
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

/** Moldura de ferro velho que estica até o tamanho pedido. */
export function addFrame(scene: Phaser.Scene, { x, y, width, height }: Area): Phaser.GameObjects.NineSlice {
  return scene.add.nineslice(x, y, 'menu-painel', undefined, width * DETAIL, height * DETAIL, 24, 24, 24, 24).setOrigin(0).setScale(1 / DETAIL);
}

/** Fundo escuro com moldura, que cobre o jogo enquanto um menu está aberto. */
export function addPanel(scene: Phaser.Scene, area: Area, dim = 0.75): Phaser.GameObjects.GameObject[] {
  return [scene.add.rectangle(160, 90, 320, 180, 0x0b0a12, dim), addFrame(scene, area)];
}

/** Fundo de uma linha de lista. Use `lightRow` para acender a escolhida. */
export function addRow(scene: Phaser.Scene, { x, y, width, height }: Area): Phaser.GameObjects.NineSlice {
  return scene.add.nineslice(x, y, 'menu-linha', 0, width * DETAIL, height * DETAIL, 10, 10, 6, 6).setOrigin(0).setScale(1 / DETAIL);
}

export function lightRow(row: Phaser.GameObjects.NineSlice, selected: boolean): void {
  row.setFrame(selected ? 1 : 0);
}

/** Texto corrido. */
export function addText(scene: Phaser.Scene, x: number, y: number, size: number, color: string, content = ''): Phaser.GameObjects.Text {
  // Esta letra é mais miúda do que o tamanho dela diz.
  return scene.add.text(x, y, content, { fontFamily: BODY, fontSize: `${size * 1.15}px`, color }).setResolution(DETAIL);
}

/** Nomes e títulos. */
export function addTitle(scene: Phaser.Scene, x: number, y: number, size: number, color: string, content = ''): Phaser.GameObjects.Text {
  return scene.add.text(x, y, content, { fontFamily: TITLE, fontStyle: 'bold', fontSize: `${size}px`, color }).setResolution(DETAIL);
}

/** Junta as peças de um menu numa camada fixa na tela, por cima de tudo. */
export function addLayer(scene: Phaser.Scene, parts: Phaser.GameObjects.GameObject[]): Phaser.GameObjects.Container {
  return scene.add.container(0, 0, parts).setDepth(MENU_DEPTH).setScrollFactor(0, 0, true).setVisible(false);
}
