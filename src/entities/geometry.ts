import * as Phaser from 'phaser';

export function bodyArea(body: Phaser.Physics.Arcade.Body): Phaser.Geom.Rectangle {
  return new Phaser.Geom.Rectangle(body.x, body.y, body.width, body.height);
}
