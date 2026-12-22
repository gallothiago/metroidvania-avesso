import * as Phaser from 'phaser';
import { INTOCADO } from '../art/characterArt';
import { SCENERY } from '../art/scenery';
import { addImage, addStrip } from '../art/imagens';
import { MaceioProps } from '../art/maceioArt';
import { LANTERN, Props } from '../art/worldArt';
import { audio } from '../audio/engine';
import { Controls } from '../input/Controls';
import { clearProgress, hasSave, loadProgress } from '../systems/Save';
import { addControlsHelp } from '../ui/help';
import { addLayer, addPanel, addText, addTitle, COLORS, isInside } from '../ui/theme';
import { addLight, Ambience } from '../world/Ambience';
import { ROOMS } from '../world/rooms';
import { setUpCamera } from '../ui/view';

const ROW = { x: 18, y: 92, width: 150, height: 16.5 };

interface Option {
  label: () => string;
  choose: () => void;
}

/** Tela inicial: a orla de Maceió, com o jogador sentado na cadeira gigante. */
export class TitleScene extends Phaser.Scene {
  private controls!: Controls;
  private ambience!: Ambience;
  private options: Option[] = [];
  private labels: Phaser.GameObjects.Text[] = [];
  private help!: Phaser.GameObjects.Container;
  private selected = 0;
  /** Começar de novo apaga o jogo salvo, então pede uma segunda confirmação. */
  private confirmingNew = false;
  private leaving = false;

  constructor() {
    super('title');
  }

  create(): void {
    setUpCamera(this);
    this.selected = 0;
    this.confirmingNew = this.leaving = false;
    this.ambience = new Ambience(this);
    this.ambience.setRegion('maceio');
    this.ambience.setWide(true);
    this.drawShore();
    this.controls = new Controls(this, false);

    addTitle(this, 21, 21, 32, '#561a20', 'HÓSPEDES').setDepth(90);
    addTitle(this, 20, 19, 32, COLORS.light, 'HÓSPEDES').setDepth(91);
    addText(this, 23, 59, 11, COLORS.gold, 'Brasil no Avesso').setStroke('#0b0a12', 3).setDepth(91);

    const saved = hasSave();
    if (saved) {
      const { level, lampRoom } = loadProgress();
      addText(this, 23, 77, 9, COLORS.saudade, `Nível ${level} · ${ROOMS[lampRoom].name}`).setStroke('#0b0a12', 3).setDepth(91);
    }
    this.options = [
      ...(saved ? [{ label: () => 'Continuar', choose: () => this.leave('game') }] : []),
      { label: () => (this.confirmingNew ? 'Apagar tudo? Repita' : 'Novo jogo'), choose: () => this.startNew(saved) },
      ...(saved ? [{ label: () => 'Rever a abertura', choose: () => this.leave('intro', { replay: true }) }] : []),
      { label: () => 'Controles', choose: () => this.help.setVisible(true) },
      { label: () => `Som: ${audio.muted ? 'desligado' : 'ligado'}`, choose: () => audio.toggleMute() },
    ];
    this.labels = this.options.map((_, i) => addText(this, ROW.x + 5, ROW.y + i * ROW.height, 12, COLORS.plain).setStroke('#0b0a12', 3).setDepth(91));

    const touch = Controls.hasTouch(this);
    this.help = addLayer(this, [
      ...addPanel(this, { x: 60, y: 6, width: 200, height: 168 }, 0.8),
      addTitle(this, 160, 23, 12, COLORS.gold, 'Controles').setOrigin(0.5),
      ...addControlsHelp(this, 88, 32, touch),
      addText(this, 160, 159, 9, COLORS.muted, touch ? 'Toque para voltar' : 'Controle externo também funciona').setOrigin(0.5),
    ]);
    this.draw();
    audio.setMusic('orla');
    this.cameras.main.fadeIn(600, 4, 3, 8);
  }

  update(_time: number, delta: number): void {
    this.ambience.update(222, 108, Math.min(delta, 50));
    this.controls.update();
    if (this.leaving) return;
    const { pressed, tap } = this.controls;
    if (this.help.visible) {
      if (tap || pressed.has('confirm') || pressed.has('dodge') || pressed.has('menu')) this.help.setVisible(false);
      return;
    }
    if (pressed.has('mute')) audio.toggleMute();
    const step = Number(pressed.has('down')) - Number(pressed.has('up'));
    const tapped = this.options.findIndex((_, i) => isInside({ ...ROW, y: ROW.y + i * ROW.height }, tap));
    if (step !== 0) {
      this.selected = Phaser.Math.Wrap(this.selected + step, 0, this.options.length);
      this.confirmingNew = false;
      audio.play('menu');
    }
    if (tapped >= 0) {
      if (tapped !== this.selected) this.confirmingNew = false;
      this.selected = tapped;
    }
    // O espaço e o W também pulam; aqui, só o que não move a escolha confirma.
    if (tapped >= 0 || (step === 0 && pressed.has('confirm'))) {
      audio.play('menu');
      this.options[this.selected].choose();
    }
    this.draw();
  }

  private startNew(saved: boolean): void {
    if (saved && !this.confirmingNew) {
      this.confirmingNew = true;
      return;
    }
    clearProgress();
    this.leave('intro');
  }

  private leave(scene: 'game' | 'intro', data?: { replay: boolean }): void {
    this.leaving = true;
    audio.play('descanso');
    this.cameras.main.fadeOut(500, 4, 3, 8);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(scene, data));
  }

  private drawShore(): void {
    // O chão desce um pouco mais que no jogo, para a cadeira caber inteira.
    const floor = 160;
    addStrip(this, 0, floor - 30, 320, 32, 'maceio-balaustrada').setDepth(-2);
    addStrip(this, 0, floor, 320, 20, SCENERY.maceio.ground);
    const chair = { x: 238, y: floor + 3 };
    addImage(this, chair.x, chair.y, MaceioProps.chair).setOrigin(0.5, 1).setDepth(1);
    const seat = chair.y - 52;
    addImage(this, 222, seat + 3, INTOCADO, 0).setOrigin(0.5, 1).setDepth(3);
    const lamp = { x: 252, y: seat };
    addImage(this, lamp.x, lamp.y + 1, Props.lamp).setOrigin(0.5, 1).setDepth(2);
    addLight(this, lamp.x + LANTERN.x, lamp.y - LANTERN.y, 0xffa648, 1, 0.8);
    addImage(this, 300, floor + 6, MaceioProps.raft).setOrigin(0.5, 1).setDepth(4);
  }

  private draw(): void {
    this.labels.forEach((label, i) => {
      const chosen = i === this.selected;
      label.setText(`${chosen ? '›' : ' '} ${this.options[i].label()}`).setColor(chosen ? COLORS.gold : COLORS.muted);
    });
  }
}
