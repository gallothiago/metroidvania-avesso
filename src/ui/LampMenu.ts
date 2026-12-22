import * as Phaser from 'phaser';
import { audio } from '../audio/engine';
import type { Controls } from '../input/Controls';
import type { Attribute, Progress } from '../systems/Progress';
import { WEAPONS } from '../systems/Weapons';

type Action = Attribute | 'levantar' | 'chefe' | 'recomecar';

const ROWS: { action: Action; label: string }[] = [
  { action: 'vigor', label: 'Vigor' },
  { action: 'folego', label: 'Fôlego' },
  { action: 'forca', label: 'Força' },
  { action: 'destreza', label: 'Destreza' },
  { action: 'levantar', label: 'Levantar' },
  { action: 'chefe', label: 'Enfrentar o Vaqueiro de novo' },
  { action: 'recomecar', label: 'Recomeçar o jogo' },
];
const ROW_TOP = 57;
const ROW_HEIGHT = 20;
/** Com a linha do chefe, as sete precisam caber no mesmo painel. */
const TIGHT_ROW_HEIGHT = 16;

/** Armas cujo dano cresce com o atributo. */
function weaponsFor(attribute: 'forca' | 'destreza'): string {
  return Object.values(WEAPONS)
    .filter((w) => w.scaling[attribute] > 0)
    .map((w) => w.name.toLowerCase())
    .join(', ');
}

/** Menu do Candeeiro: gasta Saudade para subir atributos. Aceita teclado, controle, mouse e toque. */
export class LampMenu {
  isOpen = false;

  /** Recomeçar apaga tudo, então pede um segundo toque. */
  private confirmingRestart = false;
  private selected = 0;
  /** Linha tocada, tratada só no update para o mesmo toque não virar também um golpe. */
  private tapped: number | null = null;
  private readonly container: Phaser.GameObjects.Container;
  private readonly title: Phaser.GameObjects.Text;
  private readonly cost: Phaser.GameObjects.Text;
  private readonly rows: { box: Phaser.GameObjects.Rectangle; label: Phaser.GameObjects.Text; value: Phaser.GameObjects.Text }[];

  constructor(
    scene: Phaser.Scene,
    private readonly progress: Progress,
  ) {
    const text = (x: number, y: number, size: number, color: string) =>
      scene.add.text(x, y, '', { fontFamily: 'monospace', fontSize: `${size}px`, color }).setOrigin(0, 0.5);

    this.title = text(50, 22, 13, '#ffc65c');
    this.cost = text(50, 41, 10, '#d9c2ff');
    this.rows = ROWS.map((_, i) => {
      const y = ROW_TOP + i * ROW_HEIGHT;
      const box = scene.add.rectangle(160, y, 228, ROW_HEIGHT - 3, 0x221a22).setInteractive();
      // Sem isto, a área de toque se desloca junto com a câmera.
      box.setScrollFactor(0);
      box.on('pointerdown', () => {
        if (this.isOpen) this.tapped = i;
      });
      return { box, label: text(56, y, 12, '#ffffff'), value: text(126, y, 11, '#ffffff') };
    });

    this.container = scene.add
      .container(0, 0, [
        scene.add.rectangle(160, 90, 320, 180, 0x0b0a12, 0.75),
        scene.add.rectangle(160, 88, 244, 160, 0x0e0a10).setStrokeStyle(1, 0x7d7362),
        this.title,
        this.cost,
        ...this.rows.flatMap((r) => [r.box, r.label, r.value]),
      ])
      .setDepth(200)
      .setScrollFactor(0, 0, true)
      .setVisible(false);
  }

  open(): void {
    this.isOpen = true;
    this.selected = 0;
    this.tapped = null;
    this.confirmingRestart = false;
    this.container.setVisible(true);
    this.layout();
    this.draw();
  }

  /** Diz o que aconteceu neste quadro, ou null. */
  update(controls: Controls): 'nivel' | 'chefe' | 'recomecar' | null {
    let chosen: number | null = null;
    if (this.tapped !== null) {
      chosen = this.selected = this.tapped;
      this.tapped = null;
    } else if (controls.pressed.has('dodge') || controls.pressed.has('interact')) {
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
    if (action !== 'recomecar') this.confirmingRestart = false;
    if (chosen !== null) {
      if (action === 'levantar' || action === 'chefe') {
        this.close();
        return action === 'chefe' ? 'chefe' : null;
      }
      if (action === 'recomecar') {
        if (this.confirmingRestart) return 'recomecar';
        this.confirmingRestart = true;
      } else {
        leveled = this.progress.levelUp(action);
        audio.play(leveled ? 'nivel' : 'negado');
      }
    }
    this.draw();
    return leveled ? 'nivel' : null;
  }

  /** Só dá para repetir um chefe já vencido. */
  private isAvailable(row: number): boolean {
    return ROWS[row].action !== 'chefe' || this.progress.vaqueiroDefeated;
  }

  private layout(): void {
    const height = this.progress.vaqueiroDefeated ? TIGHT_ROW_HEIGHT : ROW_HEIGHT;
    let y = ROW_TOP;
    this.rows.forEach((row, i) => {
      const visible = this.isAvailable(i);
      for (const part of [row.box, row.label, row.value]) part.setY(y).setVisible(visible);
      row.box.setSize(228, height - 3).setInteractive();
      if (visible) y += height;
    });
  }

  private close(): void {
    this.isOpen = false;
    this.container.setVisible(false);
  }

  private draw(): void {
    const p = this.progress;
    const affordable = p.saudade >= p.nextLevelCost;
    this.title.setText(`Nível ${p.level} · ${p.weapon.name}: ${p.damage} dano`);
    this.cost.setText(`Saudade: ${p.saudade}   Próximo nível: ${p.nextLevelCost}`);
    const values: Record<Attribute, string> = {
      vigor: `${p.points.vigor}  vida ${p.maxHealth}`,
      folego: `${p.points.folego}  fôlego ${p.maxStamina}`,
      forca: `${p.points.forca}  ${weaponsFor('forca')}`,
      destreza: `${p.points.destreza}  ${weaponsFor('destreza')}`,
    };
    this.rows.forEach(({ box, label, value }, i) => {
      const { action, label: name } = ROWS[i];
      const isAttribute = action !== 'levantar' && action !== 'chefe' && action !== 'recomecar';
      const confirming = action === 'recomecar' && this.confirmingRestart;
      box.setFillStyle(i === this.selected ? 0x5a1f22 : 0x221a22);
      const alpha = !isAttribute || affordable ? 1 : 0.5;
      label.setText(confirming ? 'Apagar tudo? Repita' : name).setAlpha(alpha);
      value.setText(isAttribute ? values[action] : '').setAlpha(alpha);
    });
  }
}
