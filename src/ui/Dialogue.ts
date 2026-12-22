import * as Phaser from 'phaser';
import { audio } from '../audio/engine';
import type { Controls } from '../input/Controls';
import { addFrame, addLayer, addText, addTitle, COLORS } from './theme';

const BOX = { x: 12, y: 104, width: 296, height: 70 };
const LETTERS_PER_SECOND = 60;

/** Caixa de fala: o texto aparece aos poucos, e um toque completa ou passa a página. */
export class Dialogue {
  isOpen = false;
  private pages: string[] = [];
  private page = 0;
  private shown = 0;
  private onDone: () => void = () => {};
  private readonly layer: Phaser.GameObjects.Container;
  private readonly name: Phaser.GameObjects.Text;
  private readonly text: Phaser.GameObjects.Text;
  private readonly next: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene) {
    this.name = addTitle(scene, BOX.x + 14, BOX.y + 7, 11, COLORS.gold);
    this.text = addText(scene, BOX.x + 14, BOX.y + 23, 11, COLORS.light).setWordWrapWidth(BOX.width - 28);
    this.next = addText(scene, BOX.x + BOX.width - 20, BOX.y + BOX.height - 18, 9, COLORS.gold, '▼');
    this.layer = addLayer(scene, [addFrame(scene, BOX), this.name, this.text, this.next]);
  }

  open(name: string, pages: string[], onDone: () => void = () => {}): void {
    this.pages = pages;
    this.onDone = onDone;
    this.page = this.shown = 0;
    this.isOpen = true;
    this.name.setText(name);
    this.layer.setVisible(true);
    this.draw();
  }

  update(controls: Controls, delta: number): void {
    const { pressed } = controls;
    const full = this.pages[this.page].length;
    if (pressed.has('dodge') || pressed.has('menu')) this.close();
    else if (controls.tap || pressed.has('confirm') || pressed.has('interact')) {
      if (this.shown < full) this.shown = full;
      else if (++this.page >= this.pages.length) this.close();
      else {
        this.shown = 0;
        audio.play('menu');
      }
    } else this.shown = Math.min(full, this.shown + (delta / 1000) * LETTERS_PER_SECOND);
    if (this.isOpen) this.draw();
  }

  private close(): void {
    this.isOpen = false;
    this.layer.setVisible(false);
    this.onDone();
  }

  private draw(): void {
    const content = this.pages[this.page];
    this.text.setText(content.slice(0, Math.floor(this.shown)));
    this.next.setVisible(this.shown >= content.length);
  }
}
