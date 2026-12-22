import * as Phaser from 'phaser';
import { audio } from '../audio/engine';
import type { Controls } from '../input/Controls';
import { addSlot, SLOT, type IconId } from './icons';
import { addLayer, addPanel, addRow, addText, addTitle, COLORS, isInside, lightRow } from './theme';

export interface Choice {
  label: string;
  value?: string;
  /** Texto de apoio, mostrado embaixo enquanto a linha está escolhida. */
  detail?: string;
  /** Desenho mostrado no canto enquanto a linha está escolhida. */
  icon?: IconId;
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

const PANEL = { x: 32, y: 4, width: 256, height: 172 };
const ROWS = 6;
const ROW = { x: 46, y: 45, width: 228, height: 17 };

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
  /** O canto do desenho, refeito a cada escolha. */
  private readonly corner: Phaser.GameObjects.Container;
  private readonly title: Phaser.GameObjects.Text;
  private readonly subtitle: Phaser.GameObjects.Text;
  private readonly detail: Phaser.GameObjects.Text;
  private readonly rows: { box: Phaser.GameObjects.NineSlice; label: Phaser.GameObjects.Text; value: Phaser.GameObjects.Text }[];

  constructor(private readonly scene: Phaser.Scene) {
    this.corner = scene.add.container(0, 0);
    this.title = addTitle(scene, 48, 12, 12, COLORS.gold);
    this.subtitle = addText(scene, 48, 28, 10, COLORS.saudade);
    this.detail = addText(scene, 48, 166, 10, COLORS.light).setOrigin(0, 1).setWordWrapWidth(226);
    this.rows = Array.from({ length: ROWS }, (_, i) => {
      const y = ROW.y + i * ROW.height;
      return {
        box: addRow(scene, { ...ROW, y, height: ROW.height - 1 }),
        label: addText(scene, ROW.x + 8, y + 1, 11, COLORS.plain),
        value: addText(scene, ROW.x + ROW.width - 8, y + 2, 10, COLORS.saudade).setOrigin(1, 0),
      };
    });
    this.layer = addLayer(scene, [...addPanel(scene, PANEL), this.title, this.subtitle, this.detail, this.corner, ...this.rows.flatMap((r) => [r.box, r.label, r.value])]);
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
    this.corner.removeAll(true);
    const icon = choices[this.selected]?.icon;
    if (icon) this.corner.add(addSlot(this.scene, PANEL.x + PANEL.width - SLOT - 14, PANEL.y + 9, icon));
    this.detail.setText(choices[this.selected]?.detail ?? '');
    this.rows.forEach(({ box, label, value }, i) => {
      const choice = choices[i + this.top];
      for (const part of [box, label, value]) part.setVisible(!!choice).setAlpha(choice?.disabled ? 0.5 : 1);
      if (!choice) return;
      lightRow(box, i + this.top === this.selected);
      label.setText(choice.label);
      value.setText(choice.value ?? '');
    });
  }
}
