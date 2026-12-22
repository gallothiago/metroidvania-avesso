import * as Phaser from 'phaser';
import { loadImages } from '../art/imagens';
import { createBlocks } from '../art/worldArt';
import { loadFonts } from '../ui/fonts';

/** Carrega as imagens, que já vêm dentro do próprio jogo, e passa para a primeira tela. */
export class BootScene extends Phaser.Scene {
  constructor(private readonly first: 'title' | 'game') {
    super('boot');
  }

  preload(): void {
    loadImages(this);
  }

  create(): void {
    createBlocks(this);
    void loadFonts().finally(() => this.scene.start(this.first));
  }
}
