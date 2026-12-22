import * as Phaser from 'phaser';
import { audio } from '../audio/engine';
import type { Controls } from '../input/Controls';
import type { Attribute, Progress } from '../systems/Progress';
import { addLayer, addPanel, addRow, addText, addTitle, COLORS, isInside, lightRow } from './theme';
import { DETAIL } from './view';

type Action = Attribute | 'levantar' | 'viajar' | 'chefe';

const ROWS: { action: Action; label: string }[] = [
  { action: 'vigor', label: 'Vigor' },
  { action: 'folego', label: 'Fôlego' },
  { action: 'forca', label: 'Força' },
  { action: 'destreza', label: 'Destreza' },
  { action: 'levantar', label: 'Levantar' },
  { action: 'viajar', label: 'Viajar' },
  { action: 'chefe', label: 'Enfrentar um chefe de novo' },
];
const ROW = { x: 46, y: 47, width: 228 };
const ROW_HEIGHT = 20;
/** Com a linha do chefe, as sete precisam caber no mesmo painel. */
const TIGHT_ROW_HEIGHT = 17;

/** Quanto a arma na mão ganha com cada ponto do atributo. */
function gain(p: Progress, attribute: 'forca' | 'destreza'): string {
  if (!p.armed) return '';
  const { name, scaling } = p.weapon;
  return scaling[attribute] > 0 ? `${name} +${scaling[attribute]}` : `${name} não usa`;
}

/** Menu do Candeeiro: gasta Saudade para subir atributos. Aceita teclado, controle, mouse e toque. */
export class LampMenu {
  isOpen = false;

  private selected = 0;
  private readonly container: Phaser.GameObjects.Container;
  private readonly title: Phaser.GameObjects.Text;
  private readonly cost: Phaser.GameObjects.Text;
  private readonly rows: { box: Phaser.GameObjects.NineSlice; label: Phaser.GameObjects.Text; value: Phaser.GameObjects.Text }[];

  constructor(
    scene: Phaser.Scene,
    private readonly progress: Progress,
  ) {
    this.title = addTitle(scene, 48, 12, 12, COLORS.gold);
    this.cost = addText(scene, 48, 28, 10, COLORS.saudade);
    this.rows = ROWS.map(() => ({
      box: addRow(scene, { ...ROW, height: ROW_HEIGHT - 1 }),
      label: addText(scene, ROW.x + 8, 0, 11, COLORS.plain).setOrigin(0, 0.5),
      value: addText(scene, ROW.x + 72, 0, 11, COLORS.saudade).setOrigin(0, 0.5),
    }));
    this.container = addLayer(scene, [
      ...addPanel(scene, { x: 32, y: 4, width: 256, height: 172 }),
      this.title,
      this.cost,
      ...this.rows.flatMap((r) => [r.box, r.label, r.value]),
    ]);
  }

  open(): void {
    this.isOpen = true;
    this.selected = 0;
    this.container.setVisible(true);
    this.layout();
    this.draw();
  }

  /** Diz o que aconteceu neste quadro, ou null. */
  update(controls: Controls): 'nivel' | 'viajar' | 'chefe' | null {
    let chosen: number | null = null;
    const tapped = this.rows.findIndex(({ box }, i) => this.isAvailable(i) && isInside({ ...ROW, y: box.y, height: this.rowHeight }, controls.tap));
    if (tapped >= 0) chosen = this.selected = tapped;
    else if (controls.pressed.has('dodge') || controls.pressed.has('interact') || controls.pressed.has('menu')) {
      this.close();
      return null;
    } else if (controls.pressed.has('confirm')) {
      chosen = this.selected;
    } else {
      const step = Number(controls.pressed.has('down')) - Number(controls.pressed.has('up'));
      do this.selected = Phaser.Math.Wrap(this.selected + step, 0, ROWS.length);
      while (!this.isAvailable(this.selected));
      if (step !== 0) audio.play('menu');
    }

    let leveled = false;
    const { action } = ROWS[this.selected];
    if (chosen !== null) {
      if (action === 'levantar' || action === 'viajar' || action === 'chefe') {
        this.close();
        return action === 'levantar' ? null : action;
      }
      leveled = this.progress.levelUp(action);
      audio.play(leveled ? 'nivel' : 'negado');
    }
    this.draw();
    return leveled ? 'nivel' : null;
  }

  /** Só dá para repetir um chefe já vencido. */
  private isAvailable(row: number): boolean {
    return ROWS[row].action !== 'chefe' || this.progress.defeatedBosses.length > 0;
  }

  private get rowHeight(): number {
    return this.progress.defeatedBosses.length > 0 ? TIGHT_ROW_HEIGHT : ROW_HEIGHT;
  }

  private layout(): void {
    let { y } = ROW;
    this.rows.forEach(({ box, label, value }, i) => {
      const visible = this.isAvailable(i);
      box.setY(y).setSize(ROW.width * DETAIL, (this.rowHeight - 1) * DETAIL);
      for (const part of [box, label, value]) part.setVisible(visible);
      for (const part of [label, value]) part.setY(y + this.rowHeight / 2 - 1);
      if (visible) y += this.rowHeight;
    });
  }

  private close(): void {
    this.isOpen = false;
    this.container.setVisible(false);
  }

  private draw(): void {
    const p = this.progress;
    const affordable = p.saudade >= p.nextLevelCost;
    this.title.setText(p.armed ? `Nível ${p.level} · ${p.weapon.name}: ${p.damage}` : `Nível ${p.level}`);
    this.cost.setText(`Saudade: ${p.saudade}   Próximo nível: ${p.nextLevelCost}`);
    const values: Record<Attribute, string> = {
      vigor: `${p.points.vigor}  vida ${p.maxHealth}`,
      folego: `${p.points.folego}  fôlego ${p.maxStamina}`,
      forca: `${p.points.forca}  ${gain(p, 'forca')}`,
      destreza: `${p.points.destreza}  ${gain(p, 'destreza')}`,
    };
    this.rows.forEach(({ box, label, value }, i) => {
      const { action, label: name } = ROWS[i];
      const isAttribute = action !== 'levantar' && action !== 'viajar' && action !== 'chefe';
      lightRow(box, i === this.selected);
      const alpha = !isAttribute || affordable ? 1 : 0.5;
      label.setText(name).setAlpha(alpha);
      value.setText(isAttribute ? values[action] : '').setAlpha(alpha);
    });
  }
}
