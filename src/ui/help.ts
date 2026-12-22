import type * as Phaser from 'phaser';
import { addText, COLORS } from './theme';

const TOUCH = [['< >', 'andar'], ['^', 'pular'], ['†', 'atacar'], ['»', 'esquivar'], ['◊', 'aparar'], ['+', 'frasco'], ['⇄', 'trocar arma'], ['v', 'descer'], ['☼', 'interagir']];
const KEYS = [['A D', 'andar'], ['Espaço', 'pular'], ['J', 'atacar'], ['K', 'esquivar'], ['L', 'aparar'], ['F', 'frasco'], ['Q', 'trocar arma'], ['U, O', 'poderes'], ['S + Espaço', 'descer'], ['E', 'interagir'], ['Tab, N', 'menu e mapa']];

/** Resumo dos controles, em duas colunas. */
export function addControlsHelp(scene: Phaser.Scene, x: number, y: number, touch: boolean): Phaser.GameObjects.Text[] {
  const lines = touch ? TOUCH : KEYS;
  return [0, 1].map((side) =>
    addText(scene, x + side * 54, y, 9.5, side ? COLORS.light : COLORS.gold, lines.map((line) => line[side]).join('\n')).setLineSpacing(lines.length > 10 ? -2.5 : -1.4),
  );
}
