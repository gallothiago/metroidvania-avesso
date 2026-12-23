import type * as Phaser from 'phaser';
import { DETAIL } from '../ui/view';

/** Desenhos novos, pintados pelos programas da pasta `arte` com dois pontos por unidade do jogo. */
const FILES = import.meta.glob<string>('./imagens/*.png', { eager: true, query: '?inline', import: 'default' });
const SOURCES = new Map(Object.entries(FILES).map(([path, data]) => [path.replace(/^.*\/|\.png$/g, ''), data]));

/** Tamanho de cada quadro, para as imagens que têm mais de um. */
const FRAMES: Record<string, { frameWidth: number; frameHeight: number }> = {
  intocado: { frameWidth: 104, frameHeight: 72 },
  hospedeiro: { frameWidth: 128, frameHeight: 108 },
  moradores: { frameWidth: 88, frameHeight: 88 },
  frasco: { frameWidth: 20, frameHeight: 26 },
  espinheiro: { frameWidth: 88, frameHeight: 100 },
  porteiro: { frameWidth: 200, frameHeight: 128 },
  vaqueiro: { frameWidth: 144, frameHeight: 136 },
  remeiro: { frameWidth: 224, frameHeight: 144 },
  'carranca-viva': { frameWidth: 384, frameHeight: 248 },
  'arara-oca': { frameWidth: 96, frameHeight: 80 },
  'virada-luzes': { frameWidth: 640, frameHeight: 280 },
  'virada-pessoa': { frameWidth: 96, frameHeight: 168 },
  'virada-rostos': { frameWidth: 84, frameHeight: 64 },
  'virada-predios': { frameWidth: 112, frameHeight: 176 },
  'virada-sombras': { frameWidth: 128, frameHeight: 190 },
  'menu-linha': { frameWidth: 64, frameHeight: 32 },
  'menu-espaco': { frameWidth: 60, frameHeight: 60 },
  'icones-armas': { frameWidth: 52, frameHeight: 52 },
  'icones-itens': { frameWidth: 52, frameHeight: 52 },
  'intocado-grande': { frameWidth: 312, frameHeight: 216 },
  sentado: { frameWidth: 320, frameHeight: 192 },
  onda: { frameWidth: 72, frameHeight: 60 },
  coletor: { frameWidth: 352, frameHeight: 240 },
  capivara: { frameWidth: 104, frameHeight: 72 },
  'sombra-do-bicho': { frameWidth: 112, frameHeight: 104 },
  jacare: { frameWidth: 168, frameHeight: 88 },
  guia: { frameWidth: 272, frameHeight: 176 },
  onca: { frameWidth: 224, frameHeight: 128 },
  piranha: { frameWidth: 72, frameHeight: 56 },
};

export function loadImages(scene: Phaser.Scene): void {
  for (const [key, data] of SOURCES) {
    if (FRAMES[key]) scene.load.spritesheet(key, data, FRAMES[key]);
    else scene.load.image(key, data);
  }
}

export function isDetailed(key: string): boolean {
  return SOURCES.has(key);
}

/** Escala que deixa o desenho do tamanho certo em unidades do jogo. */
export function artScale(key: string): number {
  return isDetailed(key) ? 1 / DETAIL : 1;
}

export function addImage(scene: Phaser.Scene, x: number, y: number, key: string, frame?: number): Phaser.GameObjects.Image {
  return scene.add.image(x, y, key, frame).setScale(artScale(key));
}

/** Faixa que se repete, no tamanho certo para a textura dela. */
export function addStrip(scene: Phaser.Scene, x: number, y: number, width: number, height: number, key: string): Phaser.GameObjects.TileSprite {
  return scene.add.tileSprite(x, y, width, height, key).setOrigin(0).setTileScale(artScale(key));
}
