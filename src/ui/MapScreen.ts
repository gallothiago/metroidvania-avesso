import * as Phaser from 'phaser';
import { audio } from '../audio/engine';
import type { Controls } from '../input/Controls';
import { BOSS_ORDER, BOSS_SYMBOLS } from '../entities/Boss';
import type { Progress } from '../systems/Progress';
import { LINKS, PLACEMENTS } from '../world/atlas';
import { REGION_NAMES, ROOMS, TILE, type Region, type RoomId } from '../world/rooms';
import { addText, addTitle, COLORS, isInside, MENU_DEPTH } from './theme';
import { toView } from './view';

const VIEW = { x: 0, y: 24, width: 320, height: 132 };
const CENTER = { x: VIEW.width / 2, y: VIEW.y + VIEW.height / 2 };
const CLOSE = { x: 292, y: 2, width: 26, height: 22 };
const ZOOM = { x: 200, y: 157, width: 120, height: 22 };
const ZOOMS = [2, 1];
/** Blocos por segundo ao andar pelo mapa. */
const PAN_SPEED = 130;
const TONES: Record<Region, { air: string; rock: string; ledge: string }> = {
  maceio: { air: '#4a3f63', rock: '#241d38', ledge: '#b7a6c9' },
  sertao: { air: '#6b3a2a', rock: '#30191a', ledge: '#d39a6a' },
  chico: { air: '#24545a', rock: '#0f2a30', ledge: '#8fc9b4' },
  amazonia: { air: '#35592f', rock: '#16291a', ledge: '#a9d082' },
  pantanal: { air: '#3d5472', rock: '#161f30', ledge: '#d8cf9c' },
};

/** Mapa em tela cheia: as salas por onde o jogador passou e os contornos comprados da Cartógrafa. */
export class MapScreen {
  isOpen = false;
  private zoom = 0;
  /** Bloco do mapa que está no centro da tela. */
  private readonly focus = new Phaser.Math.Vector2();
  private room: RoomId = 'orla';
  private time = 0;
  private dragging: { x: number; y: number } | null = null;
  private pieces: Phaser.GameObjects.GameObject[] = [];
  private readonly frame: Phaser.GameObjects.Container;
  private readonly sheet: Phaser.GameObjects.Container;
  private readonly title: Phaser.GameObjects.Text;
  private readonly zoomLabel: Phaser.GameObjects.Text;
  private readonly marker: Phaser.GameObjects.Rectangle;
  private readonly player = new Phaser.Math.Vector2();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly progress: Progress,
    private readonly touch: boolean,
  ) {
    this.sheet = scene.add.container(0, 0);
    this.marker = scene.add.rectangle(0, 0, 5, 5, 0xffffff).setStrokeStyle(1, 0x040308);
    this.title = addTitle(scene, 10, 6, 10, COLORS.gold);
    this.zoomLabel = addText(scene, 310, 163, 9, COLORS.muted).setOrigin(1, 0);
    const bars = [scene.add.rectangle(0, 0, 320, VIEW.y, COLORS.panel).setOrigin(0), scene.add.rectangle(0, 156, 320, 24, COLORS.panel).setOrigin(0)];
    this.frame = scene.add
      .container(0, 0, [
        scene.add.rectangle(0, 0, 320, 180, 0x070509).setOrigin(0),
        this.sheet,
        this.marker,
        ...bars,
        scene.add.rectangle(0, VIEW.y, 320, 1, COLORS.edge).setOrigin(0),
        scene.add.rectangle(0, 156, 320, 1, COLORS.edge).setOrigin(0),
        this.title,
        addText(scene, 300, 4, 14, COLORS.muted, '×'),
        scene.add.rectangle(13, 169, 5, 5, 0xffa648),
        addText(scene, 20, 163, 9, COLORS.muted, 'Candeeiro'),
        scene.add.rectangle(85, 169, 5, 5, 0x9a7aff),
        addText(scene, 92, 163, 9, COLORS.muted, 'Saudade'),
        scene.add.rectangle(143, 169, 5, 5, 0xd9443a),
        addText(scene, 150, 163, 9, COLORS.muted, 'Chefe'),
        this.zoomLabel,
      ])
      .setDepth(MENU_DEPTH)
      .setScrollFactor(0, 0, true)
      .setVisible(false);
  }

  open(room: RoomId, x: number, y: number): void {
    const place = PLACEMENTS.get(room)!;
    this.room = room;
    this.player.set(place.x + x / TILE, place.y + y / TILE);
    this.focus.copy(this.player);
    this.dragging = null;
    this.time = 0;
    this.isOpen = true;
    this.frame.setVisible(true);
    this.build();
    this.draw();
    audio.play('mapa');
  }

  update(controls: Controls, delta: number): void {
    const { pressed, tap, moveX, moveY } = controls;
    this.time += delta;
    if (pressed.has('map') || pressed.has('menu') || pressed.has('dodge') || isInside(CLOSE, tap)) {
      this.isOpen = false;
      this.frame.setVisible(false);
      audio.play('mapa');
      return;
    }
    if (pressed.has('confirm') || isInside(ZOOM, tap)) {
      this.zoom = (this.zoom + 1) % ZOOMS.length;
      audio.play('menu');
    }
    const scale = ZOOMS[this.zoom];
    const { isDown } = this.scene.input.activePointer;
    const pointer = toView(this.scene.input.activePointer);
    if (tap && isInside(VIEW, tap)) this.dragging = { x: tap.x, y: tap.y };
    if (!isDown) this.dragging = null;
    if (this.dragging) {
      this.focus.x -= (pointer.x - this.dragging.x) / scale;
      this.focus.y -= (pointer.y - this.dragging.y) / scale;
      this.dragging = { x: pointer.x, y: pointer.y };
    }
    const step = (PAN_SPEED * delta) / 1000;
    this.focus.x += moveX * step;
    this.focus.y += moveY * step;
    this.clamp();
    this.draw();
  }

  /** O que o jogador já sabe: salas visitadas inteiras, e contornos das regiões compradas. */
  private knows(id: RoomId): 'sala' | 'contorno' | null {
    if (this.progress.visited.includes(id)) return 'sala';
    return this.progress.maps.includes(ROOMS[id].region ?? 'sertao') ? 'contorno' : null;
  }

  private build(): void {
    this.pieces.forEach((p) => p.destroy());
    this.pieces = [];
    const { scene, progress } = this;
    const add = <T extends Phaser.GameObjects.GameObject>(piece: T): T => {
      this.pieces.push(piece);
      this.sheet.add(piece);
      return piece;
    };
    for (const { rooms, from, to } of LINKS) {
      if (rooms.some((id) => !this.knows(id))) continue;
      add(scene.add.rectangle(from.x, to.y, 1, Math.max(1, from.y - to.y), COLORS.edge).setOrigin(0));
    }
    for (const [id, { x, y }] of PLACEMENTS) {
      const known = this.knows(id);
      if (!known) continue;
      add(scene.add.image(x, y, this.texture(id, known)).setOrigin(0));
      if (known === 'contorno') continue;
      const mark = (symbol: string, color: number) =>
        ROOMS[id].map.forEach((line, row) => {
          const col = line.indexOf(symbol);
          if (col >= 0) add(scene.add.rectangle(x + col + 0.5, y + row - 0.5, 3, 3, color));
        });
      if (progress.lamps.includes(id)) mark('L', 0xffa648);
      for (const boss of BOSS_ORDER) if (!progress.defeatedBosses.includes(boss)) mark(BOSS_SYMBOLS[boss], 0xd9443a);
      const { stain } = progress;
      if (stain?.room === id) add(scene.add.rectangle(x + stain.x / TILE, y + stain.y / TILE, 3, 3, 0x9a7aff));
    }
  }

  /** Miniatura da sala, com um ponto por bloco. */
  private texture(id: RoomId, known: 'sala' | 'contorno'): string {
    const key = `mapa-${known}-${id}`;
    const { textures } = this.scene;
    if (textures.exists(key)) return key;
    const { map, region = 'sertao', currents = [] } = ROOMS[id];
    const { width, height } = PLACEMENTS.get(id)!;
    const canvas = textures.createCanvas(key, width, height)!;
    const g = canvas.context;
    const tones = TONES[region];
    if (known === 'contorno') {
      g.fillStyle = tones.air;
      g.fillRect(0, 0, width, height);
      g.clearRect(1, 1, width - 2, height - 2);
    } else {
      map.forEach((line, row) =>
        [...line].forEach((symbol, col) => {
          g.fillStyle = symbol === '#' ? tones.rock : symbol === '-' ? tones.ledge : tones.air;
          g.fillRect(col, row, 1, 1);
        }),
      );
      g.fillStyle = 'rgba(88, 190, 220, 0.4)';
      for (const c of currents) g.fillRect(c.col, c.row, c.width, c.height);
      // Uma linha separa a sala das vizinhas; as saídas ficam abertas.
      g.fillStyle = '#070509';
      g.fillRect(0, 0, width, 1);
      g.fillRect(0, height - 1, width, 1);
      for (const side of ['left', 'right'] as const) {
        const openings = ROOMS[id].exits.filter((e) => e.side === side);
        for (let row = 0; row < height; row++) {
          if (!openings.some(({ rows }) => row >= Math.max(rows[0], rows[1] - 3) && row <= rows[1])) g.fillRect(side === 'left' ? 0 : width - 1, row, 1, 1);
        }
      }
    }
    canvas.refresh();
    return key;
  }

  private clamp(): void {
    const known = [...PLACEMENTS].filter(([id]) => this.knows(id)).map(([, p]) => p);
    this.focus.x = Phaser.Math.Clamp(this.focus.x, Math.min(...known.map((p) => p.x)), Math.max(...known.map((p) => p.x + p.width)));
    this.focus.y = Phaser.Math.Clamp(this.focus.y, Math.min(...known.map((p) => p.y)), Math.max(...known.map((p) => p.y + p.height)));
  }

  private draw(): void {
    const { focus, player, marker } = this;
    const scale = ZOOMS[this.zoom];
    const at = (value: number, middle: number, center: number) => Math.round(center + (value - middle) * scale);
    this.sheet.setScale(scale).setPosition(at(0, focus.x, CENTER.x), at(0, focus.y, CENTER.y));
    marker.setPosition(at(player.x, focus.x, CENTER.x), at(player.y, focus.y, CENTER.y)).setVisible(this.time % 700 < 480);
    // O nome é o da sala no centro da tela, ou o da sala onde o jogador está.
    const [under] = [...PLACEMENTS].find(([id, p]) => this.knows(id) && isInside(p, focus)) ?? [this.room];
    const unseen = this.knows(under) === 'contorno';
    this.title.setText(`${REGION_NAMES[ROOMS[under].region ?? 'sertao']} · ${unseen ? '???' : ROOMS[under].name}`);
    this.zoomLabel.setText(this.touch ? 'arraste · toque: zoom' : `Espaço: ${scale === 2 ? 'afastar' : 'aproximar'}`);
  }
}
