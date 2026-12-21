import * as Phaser from 'phaser';

/** Pincel de pixel art: tudo em pontos inteiros, sem suavização. */
export interface Pen {
  px(color: string, x: number, y: number, w?: number, h?: number): void;
  line(color: string, x0: number, y0: number, x1: number, y1: number, size?: number): void;
}

interface SheetOptions {
  key: string;
  width: number;
  height: number;
  count?: number;
  /** Cor do contorno de um ponto, ou nada para não contornar. */
  outline?: string;
  draw(pen: Pen, index: number): void;
}

/** Desenha uma sequência de quadros lado a lado e registra a textura com quadros numerados. */
export function createSheet(scene: Phaser.Scene, { key, width, height, count = 1, outline, draw }: SheetOptions): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width * count, height)!;
  for (let i = 0; i < count; i++) {
    const frame = document.createElement('canvas');
    frame.width = width;
    frame.height = height;
    const g = frame.getContext('2d', { willReadFrequently: true })!;
    draw(createPen(g), i);
    if (outline) drawOutline(g, width, height, outline);
    texture.context.drawImage(frame, i * width, 0);
    texture.add(i, 0, i * width, 0, width, height);
  }
  texture.refresh();
}

function createPen(g: CanvasRenderingContext2D): Pen {
  const px: Pen['px'] = (color, x, y, w = 1, h = 1) => {
    g.fillStyle = color;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const line: Pen['line'] = (color, x0, y0, x1, y1, size = 1) => {
    const steps = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= steps; i++) px(color, x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, size, size);
  };
  return { px, line };
}

function drawOutline(g: CanvasRenderingContext2D, width: number, height: number, color: string): void {
  const { data } = g.getImageData(0, 0, width, height);
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height && data[(y * width + x) * 4 + 3] > 0;
  g.fillStyle = color;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) g.fillRect(x, y, 1, 1);
    }
  }
}

/** Número entre 0 e 1 que parece sorteado, mas é sempre igual para a mesma entrada. */
export function noise(a: number, b = 0): number {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
