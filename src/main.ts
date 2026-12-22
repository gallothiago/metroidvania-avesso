import * as Phaser from 'phaser';
import { audio } from './audio/engine';
import { GameScene } from './scenes/GameScene';
import { IntroScene } from './scenes/IntroScene';
import { TitleScene } from './scenes/TitleScene';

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
  width: 320,
  height: 180,
  pixelArt: true,
  backgroundColor: '#060409',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 700 } } },
  input: { gamepad: gamepadAllowed(), activePointers: 4 },
  // O som é próprio, em src/audio.
  audio: { noAudio: true },
  // O botão direito do mouse apara golpes.
  disableContextMenu: true,
  // Em desenvolvimento, #jogo no endereço pula a tela inicial.
  scene: import.meta.env.DEV && location.hash === '#jogo' ? [GameScene, TitleScene, IntroScene] : [TitleScene, IntroScene, GameScene],
});

void audio.start();

// Só no modo de desenvolvimento: permite inspecionar o jogo pelo console.
if (import.meta.env.DEV) Object.assign(window, { game, audio });
