import * as Phaser from 'phaser';
import { audio } from '../audio/engine';
import type { Controls } from '../input/Controls';
import { addLayer, addPanel, addText, COLORS, isInside } from './theme';

export interface Choice {
  label: string;
  value?: string;
  /** Texto de apoio, mostrado embaixo enquanto a linha está escolhida. */
  detail?: string;
  /** Apagada, mas ainda dá para ler o apoio. */
  disabled?: boolean;
  /** Devolve true para manter o menu aberto, já com os valores novos. */
  choose: () => boolean;
}

interface Content {
  title: string;
  subtitle?: string;
  choices: Choice[];
}

const PANEL = { x: 38, y: 10, width: 244, height: 160 };
const ROWS = 6;
const ROW = { x: 46, y: 47, width: 228, height: 17 };

/** Lista simples de opções: loja, forja e viagem. Aceita teclado, controle, mouse e toque. */
export class ChoiceMenu {
  isOpen = false;
  private selected = 0;
  /** Primeira linha à vista, quando a lista não cabe inteira. */
  private top = 0;
  /** Montado de novo a cada escolha, porque preços e quantidades mudam. */
  private build: () => Content = () => ({ title: '', choices: [] });
  private content: Content = this.build();
  private readonly layer: Phaser.GameObjects.Container;
  private readonly title: Phaser.GameObjects.Text;
  private readonly subtitle: Phaser.GameObjects.Text;
  private readonly detail: Phaser.GameObjects.Text;
  private readonly rows: { box: Phaser.GameObjects.Rectangle; label: Phaser.GameObjects.Text; value: Phaser.GameObjects.Text }[];

  constructor(scene: Phaser.Scene) {
    this.title = addText(scene, 48, 15, 13, COLORS.gold);
    this.subtitle = addText(scene, 48, 32, 10, COLORS.saudade);
    this.detail = addText(scene, 48, 167, 9, COLORS.light).setOrigin(0, 1).setWordWrapWidth(226);
    this.rows = Array.from({ length: ROWS }, (_, i) => {
      const y = ROW.y + i * ROW.height;
      return {
        box: scene.add.rectangle(ROW.x, y, ROW.width, ROW.height - 2, COLORS.row).setOrigin(0),
        label: addText(scene, ROW.x + 6, y + 1, 11, COLORS.plain),
        value: addText(scene, ROW.x + ROW.width - 6, y + 2, 10, COLORS.saudade).setOrigin(1, 0),
      };
    });
    this.layer = addLayer(scene, [...addPanel(scene, PANEL), this.title, this.subtitle, this.detail, ...this.rows.flatMap((r) => [r.box, r.label, r.value])]);
  }

  open(build: () => Content): void {
    this.build = build;
    this.selected = this.top = 0;
    this.isOpen = true;
    this.layer.setVisible(true);
    this.refresh();
  }

  update(controls: Controls): void {
    const { choices } = this.content;
    const line = this.rows.findIndex((_, i) => i + this.top < choices.length && isInside({ ...ROW, y: ROW.y + i * ROW.height }, controls.tap));
    const tapped = line < 0 ? -1 : line + this.top;
    if (controls.pressed.has('dodge') || controls.pressed.has('menu')) {
      this.close();
      return;
    }
    const step = Number(controls.pressed.has('down')) - Number(controls.pressed.has('up'));
    if (step !== 0) {
      this.selected = Phaser.Math.Wrap(this.selected + step, 0, choices.length);
      audio.play('menu');
    }
    if (tapped >= 0) this.selected = tapped;
    if (tapped >= 0 || controls.pressed.has('confirm')) {
      const choice = choices[this.selected];
      if (choice.disabled) audio.play('negado');
      else if (!choice.choose()) {
        this.close();
        return;
      }
      this.refresh();
      return;
    }
    if (step !== 0) this.draw();
  }

  private close(): void {
    this.isOpen = false;
    this.layer.setVisible(false);
  }

  private refresh(): void {
    this.content = this.build();
    this.selected = Math.min(this.selected, this.content.choices.length - 1);
    this.draw();
  }

  private draw(): void {
    const { title, subtitle = '', choices } = this.content;
    // A lista anda antes de a escolha chegar na ponta, para mostrar que há mais.
    this.top = Phaser.Math.Clamp(this.top, this.selected - ROWS + 2, this.selected - 1);
    this.top = Phaser.Math.Clamp(this.top, 0, Math.max(0, choices.length - ROWS));
    const more = choices.length > ROWS ? `  (${this.selected + 1} de ${choices.length})` : '';
    this.title.setText(title + more);
    this.subtitle.setText(subtitle);
    this.detail.setText(choices[this.selected]?.detail ?? '');
    this.rows.forEach(({ box, label, value }, i) => {
      const choice = choices[i + this.top];
      for (const part of [box, label, value]) part.setVisible(!!choice).setAlpha(choice?.disabled ? 0.5 : 1);
      if (!choice) return;
      box.setFillStyle(i + this.top === this.selected ? COLORS.selected : COLORS.row);
      label.setText(choice.label);
      value.setText(choice.value ?? '');
    });
  }
}
