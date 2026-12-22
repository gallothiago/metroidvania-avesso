import * as Phaser from 'phaser';
import { audio } from './audio/engine';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { IntroScene } from './scenes/IntroScene';
import { TitleScene } from './scenes/TitleScene';
import { DETAIL, VIEW } from './ui/view';

/** Dentro de um iframe sem permissão, ler os controles lança erro e travaria o jogo. */
function gamepadAllowed(): boolean {
  try {
    navigator.getGamepads();
    return true;
  } catch {
    return false;
  }
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: VIEW.width * DETAIL,
  height: VIEW.height * DETAIL,
  pixelArt: true,
  backgroundColor: '#060409',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 700 } } },
  input: { gamepad: gamepadAllowed(), activePointers: 4 },
  // O som é próprio, em src/audio.
  audio: { noAudio: true },
  // As imagens vêm embutidas, e só a etiqueta de imagem abre endereços assim em qualquer página.
  loader: { imageLoadType: 'HTMLImageElement' },
  // O botão direito do mouse apara golpes.
  disableContextMenu: true,
  // Em desenvolvimento, #jogo no endereço pula a tela inicial.
  scene: [new BootScene(import.meta.env.DEV && location.hash === '#jogo' ? 'game' : 'title'), TitleScene, IntroScene, GameScene],
});

void audio.start();

// Só no modo de desenvolvimento: permite inspecionar o jogo pelo console.
if (import.meta.env.DEV) Object.assign(window, { game, audio });
