import * as Phaser from 'phaser';
import { WATER_ACROSS, WATER_UP } from '../art/chicoArt';
import { TILE, type Current } from './rooms';

/** Todos os números das correntezas. Tempos em milissegundos, velocidades em pixels por segundo. */
export const RIVER = {
  push: 58,
  lift: 165,
  /** O rio corre para um lado, para por um instante e volta. */
  flow: 3000,
  pause: 700,
};

/** Correntezas de uma sala: as rasas empurram para os lados, e as que sobem carregam para o alto. */
export class River {
  private readonly parts: { area: Phaser.Geom.Rectangle; up: boolean; water: Phaser.GameObjects.TileSprite }[];
  private time = 0;

  constructor(scene: Phaser.Scene, currents: Current[]) {
    this.parts = currents.map(({ kind, col, row, width, height }) => {
      const up = kind === 'sobe';
      const area = new Phaser.Geom.Rectangle(col * TILE, row * TILE, width * TILE, height * TILE);
      // A água rasa fica um pouco abaixo da borda, para mostrar a superfície.
      const top = up ? 0 : 4;
      const water = scene.add
        .tileSprite(area.x, area.y + top, area.width, area.height - top, up ? WATER_UP : WATER_ACROSS)
        .setOrigin(0)
        .setAlpha(up ? 0.5 : 0.62)
        .setDepth(13);
      return { area, up, water };
    });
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
    const seconds = delta / 1000;
    for (const { up, water } of this.parts) {
      if (up) water.tilePositionY += RIVER.lift * 0.8 * seconds;
      else water.tilePositionX -= this.direction * RIVER.push * 1.3 * seconds;
    }
  }

  /** Correnteza que pega este corpo, ou null se ele está fora da água. */
  at(body: Phaser.Physics.Arcade.Body): 'corre' | 'sobe' | null {
    // Basta a água alcançar as pernas.
    const y = body.bottom - 4;
    const found = this.parts.filter(({ area }) => area.contains(body.center.x, y));
    if (found.length === 0) return null;
    return found.some((p) => p.up) ? 'sobe' : 'corre';
  }

  destroy(): void {
    this.parts.forEach((p) => p.water.destroy());
  }
}
