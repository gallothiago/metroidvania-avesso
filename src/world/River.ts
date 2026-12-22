import * as Phaser from 'phaser';
import { WATER_ACROSS, WATER_DEEP, WATER_UP } from '../art/chicoArt';
import { addStrip } from '../art/imagens';
import { DETAIL } from '../ui/view';
import { TILE, type Current } from './rooms';

/** Todos os números das correntezas. Tempos em milissegundos, velocidades em pixels por segundo. */
export const RIVER = {
  push: 58,
  lift: 165,
  /** O rio corre para um lado, para por um instante e volta. */
  flow: 3000,
  pause: 700,
};

const TEXTURES: Record<Current['kind'], string> = { corre: WATER_ACROSS, sobe: WATER_UP, funda: WATER_DEEP };
const ALPHAS: Record<Current['kind'], number> = { corre: 0.62, sobe: 0.5, funda: 0.42 };

/** Correntezas de uma sala: as rasas empurram para os lados, e as que sobem carregam para o alto. */
export class River {
  private readonly parts: { area: Phaser.Geom.Rectangle; kind: Current['kind']; water: Phaser.GameObjects.TileSprite }[];
  private readonly lines: Phaser.GameObjects.Rectangle[] = [];
  /** Altura da superfície da água funda. */
  readonly surface: number;
  private time = 0;

  constructor(scene: Phaser.Scene, currents: Current[]) {
    this.parts = currents.map(({ kind, col, row, width, height }) => {
      const area = new Phaser.Geom.Rectangle(col * TILE, row * TILE, width * TILE, height * TILE);
      // A água rasa fica um pouco abaixo da borda, para mostrar a superfície.
      const top = kind === 'corre' ? 4 : 0;
      const water = addStrip(scene, area.x, area.y + top, area.width, area.height - top, TEXTURES[kind]).setAlpha(ALPHAS[kind]).setDepth(13);
      return { area, kind, water };
    });
    const deep = currents.filter((c) => c.kind === 'funda');
    this.surface = Math.min(...deep.map((c) => c.row * TILE));
    for (const { col, width } of deep.filter((c) => c.row * TILE === this.surface)) {
      this.lines.push(scene.add.rectangle(col * TILE, this.surface, width * TILE, 1, 0xa9e6da).setOrigin(0).setDepth(13));
    }
  }

  /** Lado para onde a água rasa corre agora: -1, 0 ou 1. */
  get direction(): number {
    const half = RIVER.flow + RIVER.pause;
    const phase = this.time % (half * 2);
    if (phase % half >= RIVER.flow) return 0;
    return phase < half ? 1 : -1;
  }

  update(delta: number): void {
    this.time += delta;
    const step = (delta / 1000) * DETAIL;
    for (const { kind, water } of this.parts) {
      if (kind === 'funda') water.tilePositionX += 6 * step;
      else if (kind === 'sobe') water.tilePositionY += RIVER.lift * 0.8 * step;
      else water.tilePositionX -= this.direction * RIVER.push * 1.3 * step;
    }
  }

  /** Correnteza que pega este corpo, ou null se ele está fora da água. */
  at(body: Phaser.Physics.Arcade.Body): Current['kind'] | null {
    // Na água funda, o que conta é o meio do corpo.
    if (this.parts.some(({ area, kind }) => kind === 'funda' && area.contains(body.center.x, body.center.y))) return 'funda';
    // Basta a água alcançar as pernas.
    const y = body.bottom - 4;
    const found = this.parts.filter(({ area, kind }) => kind !== 'funda' && area.contains(body.center.x, y));
    if (found.length === 0) return null;
    return found.some((p) => p.kind === 'sobe') ? 'sobe' : 'corre';
  }

  destroy(): void {
    this.parts.forEach((p) => p.water.destroy());
    this.lines.forEach((line) => line.destroy());
  }
}
