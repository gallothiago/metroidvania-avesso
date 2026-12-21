import * as Phaser from 'phaser';
import { Host } from '../entities/Host';
import { Vaqueiro } from '../entities/Vaqueiro';
import { WeaponPickup } from '../entities/WeaponPickup';
import type { Progress } from '../systems/Progress';
import { ROOMS, TILE, WEAPON_SYMBOLS, type Exit, type RoomId, type TilePosition } from './rooms';
import { Tiles, TILESET } from './tiles';

export interface Point {
  x: number;
  y: number;
}

/** Uma sala montada a partir do desenho em rooms.ts. */
export class Room {
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly hosts: Host[] = [];
  readonly pickups: WeaponPickup[] = [];
  lamp: Point | null = null;
  lever: Point | null = null;
  gate: Phaser.GameObjects.Rectangle | null = null;
  door: Point | null = null;
  memory: (Point & { key: string }) | null = null;
  boss: Vaqueiro | null = null;

  private readonly map: string[];
  private readonly layer: Phaser.Tilemaps.TilemapLayer;
  private readonly tilemap: Phaser.Tilemaps.Tilemap;
  private readonly props: Phaser.GameObjects.GameObject[] = [];
  private memoryParts: Phaser.GameObjects.Shape[] = [];
  private readonly colliders: Phaser.Physics.Arcade.Collider[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    readonly id: RoomId,
    player: Phaser.GameObjects.Rectangle,
    progress: Progress,
    defeated: ReadonlySet<string>,
  ) {
    const { name, map } = ROOMS[id];
    this.name = name;
    this.map = map;
    this.width = map[0].length * TILE;
    this.height = map.length * TILE;

    this.tilemap = scene.make.tilemap({ data: this.tileData(), tileWidth: TILE, tileHeight: TILE });
    this.layer = this.tilemap.createLayer(0, this.tilemap.addTilesetImage(TILESET)!, 0, 0) as Phaser.Tilemaps.TilemapLayer;
    this.layer.setCollision([Tiles.earth, Tiles.surface, Tiles.platform]);
    this.layer.forEachTile((tile) => {
      // Plataformas finas só seguram quem cai nelas.
      if (tile.index === Tiles.platform) tile.setCollision(false, false, true, false);
    });

    map.forEach((line, row) => [...line].forEach((symbol, col) => this.addProp(symbol, { col, row }, progress, defeated)));

    this.darkenPits();

    const bodies: Phaser.GameObjects.GameObject[] = [player, ...this.hosts.map((h) => h.sprite)];
    if (this.boss) bodies.push(this.boss.sprite);
    this.colliders.push(scene.physics.add.collider(bodies, this.layer));
    if (this.gate) this.colliders.push(scene.physics.add.collider(bodies, this.gate));
  }

  /** Há chão (bloco ou plataforma) neste ponto? */
  readonly hasGround = (x: number, y: number): boolean => {
    const symbol = this.map[Math.floor(y / TILE)]?.[Math.floor(x / TILE)];
    return symbol === '#' || symbol === '-';
  };

  /** Saída por onde o jogador acabou de passar, ou null. */
  exitAt(x: number, y: number): Exit | null {
    const side = x < 0 ? 'left' : x > this.width ? 'right' : null;
    const row = Math.floor(y / TILE);
    return (
      ROOMS[this.id].exits.find(
        // Quem pula por cima da borda da tela também passa por uma saída aberta até o topo.
        (e) => e.side === side && row <= e.rows[1] && (row >= e.rows[0] || e.rows[0] === 0),
      ) ?? null
    );
  }

  /** Tira a lembrança da sala depois de recolhida. */
  takeMemory(): void {
    this.memory = null;
    this.memoryParts.forEach((p) => p.setVisible(false));
  }

  openGate(): void {
    const { gate } = this;
    if (!gate) return;
    this.gate = null;
    this.scene.physics.world.disable(gate);
    this.scene.tweens.add({ targets: gate, y: gate.y - gate.height, duration: 700, ease: 'Quad.easeIn' });
  }

  destroy(): void {
    this.colliders.forEach((c) => c.destroy());
    this.hosts.forEach((h) => h.destroy());
    this.pickups.forEach((p) => p.destroy());
    this.boss?.destroy();
    this.scene.tweens.killTweensOf(this.props);
    this.props.forEach((p) => p.destroy());
    this.tilemap.destroy();
  }

  private tileData(): number[][] {
    return this.map.map((line, row) =>
      [...line].map((symbol, col) => {
        if (symbol === '-') return Tiles.platform;
        if (symbol !== '#') return -1;
        return row > 0 && this.map[row - 1][col] !== '#' ? Tiles.surface : Tiles.earth;
      }),
    );
  }

  /** Escurece os abismos, para não parecerem um chão mais fundo. */
  private darkenPits(): void {
    [...this.map[this.map.length - 1]].forEach((symbol, col) => {
      if (symbol === '#') return;
      for (let step = 0; step < 3; step++) {
        const height = (3 - step) * TILE;
        const shade = this.scene.add.rectangle(col * TILE, this.height, TILE, height, 0x0b0608, 0.55);
        this.props.push(shade.setOrigin(0, 1).setDepth(-5));
      }
    });
  }

  private addProp(symbol: string, at: TilePosition, progress: Progress, defeated: ReadonlySet<string>): void {
    const { scene } = this;
    const x = at.col * TILE + TILE / 2;
    const floor = (at.row + 1) * TILE;
    const rect = (dx: number, dy: number, w: number, h: number, color: number) => {
      const shape = scene.add.rectangle(x + dx, floor + dy, w, h, color).setDepth(1);
      this.props.push(shape);
      return shape;
    };

    const weapon = WEAPON_SYMBOLS[symbol];
    if (weapon && !progress.weapons.includes(weapon)) this.pickups.push(new WeaponPickup(scene, x, floor - 14, weapon));

    switch (symbol) {
      case 'L':
        this.lamp = { x, y: floor };
        rect(0, -9, 3, 18, 0x8a7a5c);
        this.props.push(
          scene.add.circle(x, floor - 22, 14, 0xffc65c, 0.18).setDepth(1),
          scene.add.circle(x, floor - 22, 4, 0xffc65c).setDepth(1),
        );
        break;
      case 'H': {
        const key = `${this.id}:${at.col},${at.row}`;
        if (!defeated.has(key)) this.hosts.push(new Host(scene, x, floor - 13, key, this.hasGround));
        break;
      }
      case 'V':
        if (!progress.vaqueiroDefeated) this.boss = new Vaqueiro(scene, x, floor);
        break;
      case 'O': {
        const key = `${this.id}:${at.col},${at.row}`;
        if (progress.memories.includes(key)) break;
        this.memory = { x, y: floor - 8, key };
        this.memoryParts = [
          scene.add.circle(x, floor - 8, 9, 0xb58cff, 0.25).setDepth(5),
          scene.add.star(x, floor - 8, 4, 2, 6, 0xffffff).setDepth(6),
        ];
        this.props.push(...this.memoryParts);
        break;
      }
      case 'c':
        rect(0, -10, 5, 20, 0x4d5a3c);
        rect(-5, -12, 4, 3, 0x4d5a3c);
        rect(-6, -15, 3, 7, 0x4d5a3c);
        rect(5, -8, 4, 3, 0x4d5a3c);
        rect(6, -11, 3, 7, 0x4d5a3c);
        rect(0, -21, 3, 2, 0xffe08a);
        break;
      case 'A':
        this.lever = { x, y: floor };
        rect(0, -2, 10, 4, 0x4a4450);
        rect(3, -9, 2, 12, 0xc9b48a).setRotation(0.4);
        break;
      case 'G':
        // O portão ocupa várias linhas, mas é uma peça só, criada na primeira.
        if (progress.shortcutOpen || this.map[at.row - 1]?.[at.col] === 'G') break;
        {
          let rows = 1;
          while (this.map[at.row + rows]?.[at.col] === 'G') rows++;
          const height = rows * TILE;
          this.gate = rect(0, height / 2 - TILE, 8, height, 0x2a2430).setStrokeStyle(1, 0x8a7a5c);
          this.gate.setDepth(-1);
          scene.physics.add.existing(this.gate, true);
        }
        break;
      case 'B':
        this.door = { x, y: floor };
        rect(0, -24, 38, 48, 0x4a2d26);
        rect(0, -22, 28, 44, 0x120a0c);
        rect(0, -48, 44, 5, 0xe3d3b4);
        break;
    }
  }
}
