import * as Phaser from 'phaser';
import { TestScene } from './scenes/TestScene';

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 320,
  height: 180,
  pixelArt: true,
  backgroundColor: '#16131f',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 700 } } },
  input: { gamepad: true, activePointers: 3 },
  scene: [TestScene],
});
