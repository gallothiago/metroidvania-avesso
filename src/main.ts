import * as Phaser from 'phaser';
import { TestScene } from './scenes/TestScene';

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
  backgroundColor: '#16131f',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 700 } } },
  input: { gamepad: gamepadAllowed(), activePointers: 4 },
  scene: [TestScene],
});

// Só no modo de desenvolvimento: permite inspecionar o jogo pelo console.
if (import.meta.env.DEV) Object.assign(window, { game });
