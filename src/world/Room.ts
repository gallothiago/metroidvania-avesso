import * as Phaser from 'phaser';
import { audio } from '../audio/engine';
import type { Boss } from '../entities/Boss';
import { Carranca } from '../entities/Carranca';
import type { Enemy, EnemySpot } from '../entities/Enemy';
import { Coletor } from '../entities/Coletor';
import { Espinheiro } from '../entities/Espinheiro';
import { Capivara } from '../entities/Capivara';
import { Guia } from '../entities/Guia';
import { Jacare } from '../entities/Jacare';
import { Host } from '../entities/Host';
import { Remeiro } from '../entities/Remeiro';
import { Porteiro } from '../entities/Porteiro';
import type { Player } from '../entities/Player';
import { Sentado } from '../entities/Sentado';
import { Vaqueiro } from '../entities/Vaqueiro';
import { Voador } from '../entities/Voador';
import { WeaponPickup } from '../entities/WeaponPickup';
import { FLASK } from '../art/characterArt';
import type { AmuletId } from '../systems/Items';
import { FLASK_KEY, FRAGMENTS_KEY, type Progress } from '../systems/Progress';
import { River } from './River';
import { ROOMS, TILE, type Exit, type Region, type RoomId, type Seal, type TilePosition } from './rooms';
import { addImage, addStrip } from '../art/imagens';
import { LOANS, type EnemyKind } from '../entities/Kinds';
import type { PowerId } from '../systems/Powers';
import { addIcon } from '../ui/icons';
import { noise } from '../art/sheet';
import { MaceioProps, NPC, NpcFrames, type NpcId } from '../art/maceioArt';
import { GROUND_COLUMNS, SCENERY, SHALLOW_ROWS } from '../art/scenery';
import { AmazoniaProps } from '../art/amazoniaArt';
import { PantanalProps } from '../art/pantanalArt';
import { ChicoProps } from '../art/chicoArt';
import { BLOCKS, LANTERN, Props } from '../art/worldArt';
import { DETAIL } from '../ui/view';
import { addLight } from './Ambience';

export interface Point {
  x: number;
  y: number;
}

/** Algo que se recolhe uma vez só: lembrança ou Frasco de Luz extra. */
export interface Treasure extends Point {
  key: string;
  kind: 'lembranca' | 'frasco' | 'amuleto' | 'fragmentos';
  /** Qual amuleto, quando é um. */
  amulet?: AmuletId;
  parts: (Phaser.GameObjects.Shape | Phaser.GameObjects.Image)[];
}

/** Alavanca de uma passagem selada. */
interface SealLever extends Point {
  image: Phaser.GameObjects.Image;
  /** Quanto tempo ela ainda fica abaixada. */
  left: number;
}

/** Folha que boia: afunda devagar com quem pisa nela. */
interface Lily {
  image: Phaser.GameObjects.Image;
  body: Phaser.Physics.Arcade.Body;
  top: number;
}

/** Passagem que só um poder abre. */
interface ClosedSeal extends Point {
  data: Seal;
  image: Phaser.GameObjects.Image;
  /** Altura da imagem fechada. */
  shutY: number;
  /** Quanto falta para ela se fechar de novo, quando abre com a alavanca. */
  left: number;
}

/** Regiões em que os inimigos comuns emendam um segundo golpe. */
const FIERCE: Region[] = ['pantanal'];

const SEAL_ART: Record<Seal['kind'], string> = { visita: 'porta-dos-hospedeiros', sombra: Props.gate, voz: 'porta-que-escuta', dupla: PantanalProps.sluice };

const NPC_SYMBOLS: Record<string, NpcId> = { 1: 'ferreira', 2: 'mercador', 3: 'cartografa', 4: 'radio' };

/** Cor do fundo dos abismos. */
const PIT_SHADES: Record<Region, number> = { maceio: 0x0b0608, sertao: 0x0b0608, chico: 0x03181e, amazonia: 0x040a05, pantanal: 0x050a14 };

/** Folhas de vitória-régia. Tempos em milissegundos, velocidades em pixels por segundo. */
const LILY = { width: 48, height: 8, sink: 17, rise: 30, grace: 260, deepest: 26 };
/** Quanto cada alavanca da comporta fica abaixada antes de voltar sozinha. */
const HELD_LEVER = 450;

/** O chão tem espessura: quem pisa nele fica um pouco para dentro do desenho. */
const PAVEMENT = 2;
/** Blocos do mapa que segura os corpos. */
const SOLID = 0;
const PLATFORM = 1;
/** Pontos por segundo que a névoa rasteira anda. */
const MIST_SPEED = 9;

/** Uma sala montada a partir do desenho em rooms.ts. */
export class Room {
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly enemies: Enemy[] = [];
  readonly pickups: WeaponPickup[] = [];
  lamp: Point | null = null;
  lever: Point | null = null;
  gate: Phaser.GameObjects.Image | null = null;
  /** Passagem ainda fechada, e a alavanca que a abre por um instante. */
  seal: ClosedSeal | null = null;
  readonly sealLevers: SealLever[] = [];
  /** Poder que desperta nesta sala. */
  power: (Point & { id: PowerId; parts: Phaser.GameObjects.Image[] }) | null = null;
  door: Point | null = null;
  readonly treasures: Treasure[] = [];
  boss: Boss | null = null;
  readonly residents: (Point & { id: NpcId; image: Phaser.GameObjects.Image })[] = [];
  readonly notes: (Point & { keys: string; touch: string })[] = [];
  /** Jangada que leva a outros Candeeiros. */
  raft: Point | null = null;
  private mist: Phaser.GameObjects.TileSprite | null = null;
  private beam: Phaser.GameObjects.Triangle | null = null;
  private time = 0;
  readonly region: Region;
  readonly river: River;

  private readonly lilies: Lily[] = [];
  private readonly grates: Phaser.GameObjects.Image[] = [];
  /** Há quanto tempo o jogador está na folha em que pisa. */
  private standing = 0;
  private readonly map: string[];
  private readonly layer: Phaser.Tilemaps.TilemapLayer;
  private readonly tilemap: Phaser.Tilemaps.Tilemap;
  /** Desenho do chão e do que pende ou brota dele. O mapa de cima só segura os corpos. */
  private readonly drawnMaps: Phaser.Tilemaps.Tilemap[] = [];
  private readonly props: Phaser.GameObjects.GameObject[] = [];
  private readonly colliders: Phaser.Physics.Arcade.Collider[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    readonly id: RoomId,
    private readonly player: Player,
    private readonly progress: Progress,
    defeated: ReadonlySet<string>,
  ) {
    const { name, map, region = 'sertao', currents = [] } = ROOMS[id];
    this.name = name;
    this.region = region;
    this.map = map;
    this.width = map[0].length * TILE;
    this.height = map.length * TILE;

    this.tilemap = scene.make.tilemap({ data: this.tileData(), tileWidth: TILE, tileHeight: TILE });
    this.layer = this.tilemap.createLayer(0, this.tilemap.addTilesetImage(BLOCKS)!, 0, 0) as Phaser.Tilemaps.TilemapLayer;
    this.layer.setVisible(false).setCollision([SOLID, PLATFORM]);
    this.layer.forEachTile((tile) => {
      // Plataformas finas só seguram quem cai nelas.
      if (tile.index === PLATFORM) tile.setCollision(false, false, true, false);
    });

    this.dress();
    map.forEach((line, row) => [...line].forEach((symbol, col) => this.addProp(symbol, { col, row }, progress, defeated)));

    this.darkenPits();
    this.river = new River(scene, currents);

    const bodies: Phaser.GameObjects.GameObject[] = [player.sprite, ...this.enemies.map((e) => e.sprite)];
    if (this.boss instanceof Vaqueiro) bodies.push(this.boss.sprite);
    const holds: Phaser.Types.Physics.Arcade.ArcadePhysicsCallback = (body, tile) =>
      body !== player.sprite || !(tile instanceof Phaser.Tilemaps.Tile) || !player.isDroppingThrough(tile.pixelY);
    this.colliders.push(scene.physics.add.collider(bodies, this.layer, undefined, holds));
    for (const barrier of [this.gate, this.seal?.image]) if (barrier) this.colliders.push(scene.physics.add.collider(bodies, barrier));
    if (this.grates.length > 0) this.colliders.push(scene.physics.add.collider(bodies, this.grates, undefined, (body) => body !== player.sprite || !player.isSlipping));
    if (this.lilies.length > 0) this.colliders.push(scene.physics.add.collider(player.sprite, this.lilies.map((l) => l.image)));
  }

  /** Há chão (bloco ou plataforma) neste ponto? */
  readonly hasGround = (x: number, y: number): boolean => {
    const symbol = this.map[Math.floor(y / TILE)]?.[Math.floor(x / TILE)];
    return symbol === '#' || symbol === '-';
  };

  /** Este corpo está de pé só em plataforma fina, sem nenhum bloco inteiro embaixo? */
  isOnThinPlatform(body: Phaser.Physics.Arcade.Body): boolean {
    const row = Math.floor((body.bottom + 4) / TILE);
    const below = [body.left + 1, body.right - 1].map((x) => this.map[row]?.[Math.floor(x / TILE)]);
    return body.blocked.down && below.includes('-') && !below.includes('#');
  }

  readonly isWall = (x: number, y: number): boolean => this.map[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] === '#';

  /** Há água funda neste ponto? */
  private readonly isDeep = (x: number, y: number): boolean =>
    (ROOMS[this.id].currents ?? []).some(
      ({ kind, col, row, width, height }) =>
        kind === 'funda' && x >= col * TILE && x < (col + width) * TILE && y >= row * TILE && y < (row + height) * TILE,
    );

  /** Moradores respiram e a luz preta do farol gira. */
  update(delta: number, playerX: number): void {
    this.time += delta;
    this.river.update(delta);
    this.updateSeal(delta);
    this.updateLilies(delta);
    const { x, y } = this.player.sprite;
    this.player.inGrate = this.grates.some((g) => Math.abs(g.x - x) < 15 && Math.abs(g.y - y) < 36);
    this.mist?.setTilePosition(Math.round((this.time * MIST_SPEED) / 1000));
    for (const { id, image, x } of this.residents) {
      image.setFrame(NpcFrames[id][Math.floor(this.time / 700 + x) % 2]);
      if (id !== 'radio') image.setFlipX(playerX < x);
    }
    if (this.beam) this.beam.setScale(Math.cos(this.time / 2600), 1).setAlpha(0.35 + Math.abs(Math.sin(this.time / 2600)) * 0.2);
  }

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

  /** O poder passou para o jogador. */
  takePower(): void {
    if (!this.power) return;
    const { parts } = this.power;
    this.power = null;
    this.scene.tweens.killTweensOf(parts);
    parts.forEach((p) => p.setVisible(false));
  }

  /** Tira da sala o que foi recolhido. */
  take(treasure: Treasure): void {
    this.treasures.splice(this.treasures.indexOf(treasure), 1);
    treasure.parts.forEach((p) => p.setVisible(false));
  }

  openGate(): void {
    const { gate } = this;
    if (!gate) return;
    this.gate = null;
    this.scene.physics.world.disable(gate);
    this.scene.tweens.add({ targets: gate, y: gate.y - gate.displayHeight, duration: 700, ease: 'Quad.easeIn' });
  }

  /** Alguém que a passagem reconhece chegou perto dela. */
  greet(x: number): void {
    if (this.seal?.data.kind === 'visita' && Math.abs(x - this.seal.x) < 34) this.openSeal();
  }

  /** Uma voz soou neste ponto. Devolve true se a passagem obedeceu. */
  answer(kind: EnemyKind, x: number, reach: number): boolean {
    const { seal } = this;
    if (seal?.data.kind !== 'voz' || seal.data.voice !== kind || Math.abs(x - seal.x) > reach) return false;
    this.openSeal();
    return true;
  }

  /** O que a passagem fechada deixa perceber a quem chega perto. */
  get sealHint(): string {
    const data = this.seal?.data;
    if (!data) return '';
    if (data.kind === 'dupla') return 'As duas alavancas têm que descer juntas';
    if (data.kind === 'voz') return `Ela só obedece à voz de ${LOANS[data.voice].name}`;
    return data.kind === 'visita' ? 'Ela só abre para Hospedeiros' : 'A alavanca fica longe daqui';
  }

  /** Folhas vazias boiam; com alguém em cima, vão para baixo. */
  private updateLilies(delta: number): void {
    const { body: walker } = this.player;
    const on = this.lilies.find(({ body }) => walker.velocity.y >= 0 && walker.right > body.left && walker.left < body.right && Math.abs(walker.bottom - body.top) < 3);
    this.standing = on ? this.standing + delta : 0;
    for (const lily of this.lilies) {
      const { body, top } = lily;
      const sunk = body.top - top;
      const sinking = lily === on && this.standing > LILY.grace;
      const bob = Math.sin(this.time / 620 + body.x) * 1.6;
      if (sinking) body.setVelocityY(sunk < LILY.deepest ? LILY.sink : 0);
      else body.setVelocityY(sunk > 2 ? -LILY.rise : bob - sunk * 2);
    }
  }

  /** Puxa a alavanca que está neste ponto. */
  pullSealLever(at: Point): void {
    const { seal } = this;
    const lever = this.sealLevers.find((l) => Math.abs(l.x - at.x) < 20 && Math.abs(l.y - at.y) < TILE * 2);
    if (!seal || !lever) return;
    if (seal.data.kind === 'dupla') {
      lever.left = HELD_LEVER;
      lever.image.setFlipX(true);
      audio.play('guardaAberta', { x: lever.x, volume: 0.6 });
      if (this.sealLevers.every((l) => l.left > 0)) this.openSeal();
    } else this.raiseSeal();
  }

  /** A alavanca ergue a passagem, que cai sozinha pouco depois. */
  private raiseSeal(): void {
    const { seal } = this;
    if (seal?.data.kind !== 'sombra' || seal.left > 0) return;
    seal.left = seal.data.time;
    (seal.image.body as Phaser.Physics.Arcade.StaticBody).enable = false;
    this.slideSeal(seal, -seal.image.displayHeight, 260);
  }

  private updateSeal(delta: number): void {
    const { seal, player } = this;
    if (!seal) return;
    for (const lever of this.sealLevers) {
      if (lever.left > 0 && (lever.left -= delta) <= 0) lever.image.setFlipX(false);
    }
    if (seal.left <= 0) return;
    const { x } = player.sprite;
    const across = (x - seal.x) * (this.sealLevers[0].x - seal.x) < 0;
    // Quem passou não fica preso: do outro lado, ela não desce mais.
    if (across && Math.abs(player.body.bottom - seal.y) < TILE * 3) {
      this.openSeal();
      return;
    }
    seal.left -= delta;
    if (seal.left > 0) return;
    if (Math.abs(x - seal.x) < 16 && Math.abs(player.body.bottom - seal.y) < TILE * 3) {
      // Espera quem está bem embaixo dela.
      seal.left = 60;
      return;
    }
    (seal.image.body as Phaser.Physics.Arcade.StaticBody).enable = true;
    this.slideSeal(seal, 0, 160);
  }

  private slideSeal({ image, shutY, x }: ClosedSeal, by: number, duration: number): void {
    this.scene.tweens.killTweensOf(image);
    this.scene.tweens.add({ targets: image, y: shutY + by, duration, ease: 'Quad.easeIn' });
    audio.play('portao', { x, volume: 0.8 });
  }

  /** Abre de vez, e fica salvo. */
  private openSeal(): void {
    const { seal, progress } = this;
    if (!seal) return;
    this.seal = null;
    progress.opened.push(this.id);
    this.scene.physics.world.disable(seal.image);
    this.slideSeal(seal, -seal.image.displayHeight, 700);
    this.scene.cameras.main.shake(300, 0.002);
  }

  destroy(): void {
    this.colliders.forEach((c) => c.destroy());
    this.enemies.forEach((e) => e.destroy());
    this.pickups.forEach((p) => p.destroy());
    this.boss?.destroy();
    this.river.destroy();
    this.scene.tweens.killTweensOf(this.props);
    this.props.forEach((p) => p.destroy());
    this.tilemap.destroy();
    this.drawnMaps.forEach((m) => m.destroy());
  }

  private tileData(): number[][] {
    return this.map.map((line) => [...line].map((symbol) => (symbol === '#' ? SOLID : symbol === '-' ? PLATFORM : -1)));
  }

  /** Desenha o chão, o que pende e brota dele, a parede das salas fechadas e a névoa. */
  private dress(): void {
    const { scene, map, width, height } = this;
    const { ground, edge, mist, railing, rows } = SCENERY[this.region];
    const { wall, floor: planks } = ROOMS[this.id];
    const solid = (row: number, col: number) => (map[row]?.[col] ?? '#') === '#';
    const empty = (row: number, col: number) => !solid(row, col) && map[row][col] !== '-';
    const size = TILE * DETAIL;
    /** Uma camada de desenho, com a linha da imagem que vai em cada bloco. */
    const draw = (pick: (row: number, col: number) => number | undefined, depth = 0) => {
      const data = map.map((line, row) =>
        [...line].map((_, col) => {
          const picked = pick(row, col);
          return picked === undefined ? -1 : picked * GROUND_COLUMNS + (col % GROUND_COLUMNS);
        }),
      );
      const drawn = scene.make.tilemap({ data, tileWidth: size, tileHeight: size });
      drawn.createLayer(0, drawn.addTilesetImage(ground)!, 0, -PAVEMENT)!.setScale(1 / DETAIL).setDepth(depth);
      this.drawnMaps.push(drawn);
    };
    draw((row, col) => {
      if (map[row][col] === '-') return rows.platform;
      if (!solid(row, col)) return undefined;
      let depth = 0;
      while (depth < SHALLOW_ROWS && solid(row - depth - 1, col)) depth++;
      return depth < SHALLOW_ROWS ? depth : rows.deep[row % rows.deep.length];
    });
    if (rows.hanging !== undefined) draw((row, col) => (row > 0 && solid(row - 1, col) && empty(row, col) ? rows.hanging : undefined));
    if (rows.sprouts !== undefined) draw((row, col) => (row < map.length - 1 && solid(row + 1, col) && empty(row, col) ? rows.sprouts : undefined), 2);
    // Fecha a fresta que sobra embaixo quando o desenho sobe.
    this.props.push(scene.add.rectangle(0, height - PAVEMENT, width, PAVEMENT, 0x07060d).setOrigin(0).setDepth(-1));

    map.forEach((line, row) =>
      [...line].forEach((symbol, col) => {
        if (symbol !== '#') return;
        for (const side of [-1, 1]) {
          if (solid(row, col + side)) continue;
          const image = addImage(scene, (col + (side > 0 ? 1 : 0)) * TILE, row * TILE - PAVEMENT, edge);
          this.props.push(image.setOrigin(side > 0 ? 1 : 0, 0).setFlipX(side > 0));
        }
      }),
    );

    const firm = map.map((line, row) => row > 0 && line.startsWith('##'));
    const floor = (firm.lastIndexOf(false) + 1) * TILE;
    if (wall) {
      const top = (wall.from ?? 0) * TILE;
      this.props.push(addStrip(scene, 0, top, width, floor - top, wall.art).setDepth(-7));
    } else if (planks) this.props.push(addStrip(scene, 0, floor - PAVEMENT, width, height - floor + PAVEMENT, planks));
    else if (railing) this.props.push(addStrip(scene, 0, floor - PAVEMENT - 30, width, 32, railing).setDepth(-7));
    this.mist = addStrip(scene, 0, floor - 25, width, 36, mist).setDepth(14);
    this.props.push(this.mist);
  }

  /** Escurece os abismos, para não parecerem um chão mais fundo. */
  private darkenPits(): void {
    [...this.map[this.map.length - 1]].forEach((symbol, col) => {
      if (symbol === '#') return;
      for (let step = 0; step < 3; step++) {
        const height = (3 - step) * TILE;
        const shade = this.scene.add.rectangle(col * TILE, this.height, TILE, height, PIT_SHADES[this.region], 0.55);
        this.props.push(shade.setOrigin(0, 1).setDepth(-5));
      }
    });
  }

  private addProp(symbol: string, at: TilePosition, progress: Progress, defeated: ReadonlySet<string>): void {
    const { scene } = this;
    const x = at.col * TILE + TILE / 2;
    const floor = (at.row + 1) * TILE;
    /** Enfeite apoiado no chão, espelhado em alguns lugares para variar. */
    const prop = (key: string, flip = false) => {
      const image = addImage(scene, x, floor + 1, key).setOrigin(0.5, 1).setDepth(1).setFlipX(flip);
      this.props.push(image);
      return image;
    };
    const mirrored = noise(at.col, at.row) > 0.5;

    const resident = NPC_SYMBOLS[symbol];
    if (resident) {
      const image = prop(NPC).setFrame(NpcFrames[resident][0]).setDepth(5);
      this.residents.push({ x, y: floor, id: resident, image });
      if (resident === 'radio') this.props.push(addLight(scene, x + 4, floor - 22, 0xffc066, 0.35, 0.5));
    }

    switch (symbol) {
      case 'L':
        this.lamp = { x, y: floor };
        prop(Props.lamp);
        this.props.push(addLight(scene, x + LANTERN.x, floor - LANTERN.y, 0xffa648, 1.3, 0.75));
        break;
      case 'H':
      case 'E':
      case 'P':
      case 'R':
      case 'y':
      case 'z': {
        const key = `${this.id}:${at.col},${at.row}`;
        if (defeated.has(key)) break;
        const spot = this.spotAt(x, floor, key);
        const Kind = { H: Host, E: Espinheiro, P: Porteiro, R: Remeiro, y: Capivara, z: Jacare }[symbol];
        this.enemies.push(new Kind(scene, spot));
        break;
      }
      case 'Z':
      case 'X': {
        const key = `${this.id}:${at.col},${at.row}`;
        if (defeated.has(key)) break;
        this.enemies.push(new Voador(scene, this.spotAt(x, floor, key), symbol === 'Z' ? 'arara' : 'piranha'));
        break;
      }
      case 'T': {
        const { weapon } = ROOMS[this.id];
        if (weapon && !progress.weapons.includes(weapon)) this.pickups.push(new WeaponPickup(scene, x, floor - 14, weapon));
        break;
      }
      case 'r':
        prop(AmazoniaProps.root, mirrored).setDepth(-3);
        break;
      case 'h':
        prop(AmazoniaProps.fern, mirrored);
        break;
      case 'm':
        prop(AmazoniaProps.mushroom, mirrored);
        this.props.push(addLight(scene, x, floor - 10, 0xb07aff, 0.45, 0.5));
        break;
      case 'g':
        prop(AmazoniaProps.recorder).setDepth(-1);
        this.props.push(addLight(scene, x + 13, floor - 20, 0xff6a3c, 0.4, 0.6));
        break;
      case 'N':
        prop(AmazoniaProps.tent, mirrored).setDepth(-2);
        this.props.push(addLight(scene, x, floor - 14, 0xff8a3c, 0.5, 0.5));
        break;
      case 'd':
        prop(AmazoniaProps.horn, mirrored).setDepth(-2);
        this.props.push(addLight(scene, x, floor - 66, 0x58e0c8, 0.5, 0.5));
        break;
      case 'V':
        if (!progress.defeatedBosses.includes('vaqueiro')) this.boss = new Vaqueiro(scene, x, floor);
        break;
      case 'W':
        if (!progress.defeatedBosses.includes('carranca')) this.boss = new Carranca(scene, x, floor, this.width);
        break;
      case 'M':
        if (!progress.defeatedBosses.includes('sentado')) this.boss = new Sentado(scene, x, floor, this.width);
        break;
      case 'v':
        if (!progress.defeatedBosses.includes('coletor')) this.boss = new Coletor(scene, x, floor, this.width);
        break;
      case 'U':
        if (!progress.defeatedBosses.includes('guia')) this.boss = new Guia(scene, x, floor, this.width);
        break;
      case 'Q': {
        const { power } = ROOMS[this.id];
        if (!power || progress.powers.includes(power)) break;
        const parts = [addLight(scene, x, floor - 18, 0xa98cff, 0.9, 0.8), addIcon(scene, x, floor - 18, power).setDepth(6)];
        scene.tweens.add({ targets: parts, y: floor - 22, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.power = { x, y: floor, id: power, parts };
        this.props.push(...parts);
        break;
      }
      case 'a':
        this.sealLevers.push({ x, y: floor, image: prop(Props.lever), left: 0 });
        break;
      case 'S': {
        // Três linhas no desenho da sala, mas uma peça só.
        const { seal } = ROOMS[this.id];
        if (!seal || progress.opened.includes(this.id) || this.map[at.row - 1]?.[at.col] === 'S') break;
        const image = addImage(scene, x, at.row * TILE + 24, SEAL_ART[seal.kind]).setDepth(-1);
        scene.physics.add.existing(image, true);
        this.props.push(image);
        this.seal = { x, y: (at.row + 3) * TILE, data: seal, image, shutY: image.y, left: 0 };
        break;
      }
      case 'i': {
        const image = addImage(scene, x, floor - TILE, PantanalProps.lily).setOrigin(0.5, 0).setDepth(14);
        scene.physics.add.existing(image);
        const body = image.body as Phaser.Physics.Arcade.Body;
        // Só segura quem vem de cima.
        body.setSize(LILY.width * DETAIL, LILY.height * DETAIL, false).setOffset(4, 6).setAllowGravity(false).setImmovable(true);
        body.checkCollision.down = body.checkCollision.left = body.checkCollision.right = false;
        this.props.push(image);
        this.lilies.push({ image, body, top: floor - TILE + 3 });
        break;
      }
      case 'e': {
        // Três linhas no desenho da sala, mas uma peça só.
        if (this.map[at.row - 1]?.[at.col] === 'e') break;
        const image = addImage(scene, x, at.row * TILE + 24, PantanalProps.grate).setDepth(6);
        scene.physics.add.existing(image, true);
        this.props.push(image, addLight(scene, x, at.row * TILE + 24, 0xa98cff, 0.6, 0.5));
        this.grates.push(image);
        break;
      }
      case 'w':
        prop(PantanalProps.stork, mirrored).setDepth(-2);
        break;
      case 'l':
        prop(PantanalProps.ipe, mirrored).setDepth(-3);
        break;
      case 'o':
        prop(PantanalProps.sign).setDepth(-2);
        break;
      case 'O': {
        const key = `${this.id}:${at.col},${at.row}`;
        if (progress.memories.includes(key)) break;
        this.addTreasure({ x, y: floor - 8, key, kind: 'lembranca' }, 0x9a7aff, scene.add.star(x, floor - 8, 4, 2, 6, 0xffffff));
        break;
      }
      case 'F': {
        const key = `${FLASK_KEY}${this.id}`;
        if (progress.memories.includes(key)) break;
        this.addTreasure({ x, y: floor - 10, key, kind: 'frasco' }, 0xffa648, addImage(scene, x, floor - 10, FLASK));
        break;
      }
      case 'D': {
        const key = `${FRAGMENTS_KEY}${this.id}`;
        if (progress.memories.includes(key)) break;
        const shard = scene.add.star(x, floor - 10, 5, 2, 7, 0xb8c4e0).setAngle(20);
        this.addTreasure({ x, y: floor - 10, key, kind: 'fragmentos' }, 0xb8c4e0, shard);
        break;
      }
      case 'c':
        prop(Props.cactus, mirrored);
        this.props.push(addLight(scene, x, floor - 18, 0xff7a3c, 0.3, 0.55));
        break;
      case 't':
        prop(Props.tree, mirrored).setDepth(-2);
        break;
      case 'x':
        prop(Props.bones, mirrored);
        break;
      case 's':
        prop(Props.shadow, mirrored).setDepth(-1).setAlpha(0.75);
        break;
      case 'b':
        prop(ChicoProps.boat, mirrored).setDepth(-2);
        break;
      case 'j':
        prop(ChicoProps.reeds, mirrored);
        break;
      case 'K':
        this.door = { x: x - 20, y: floor };
        if (progress.defeatedBosses.includes('carranca')) {
          // Vazia, a proa é só madeira.
          prop(ChicoProps.carranca).setDepth(-1).setTint(0x6d6a76);
          break;
        }
        prop(ChicoProps.carranca).setDepth(-1);
        this.props.push(addLight(scene, x - 20, floor - 82, 0x58e0c8, 0.5, 0.45));
        break;
      case 'I':
      case 'Y': {
        const amulet = symbol === 'I' ? 'patua' : 'medalha';
        if (progress.amulets.includes(amulet)) break;
        const shape = addImage(scene, x, floor - 10, MaceioProps.amulet);
        this.addTreasure({ x, y: floor - 10, key: amulet, kind: 'amuleto', amulet }, 0xffa648, shape);
        break;
      }
      case 'C':
        // O assento desenhado encosta na plataforma, três blocos acima do chão.
        prop(MaceioProps.chair).setDepth(-3);
        break;
      case 'f':
        prop(MaceioProps.lighthouse).setDepth(-3);
        this.beam = scene.add.triangle(x, floor - 117, 0, 0, 190, -34, 190, 34, 0x000000, 0.45).setOrigin(0).setDepth(-4);
        this.props.push(this.beam);
        break;
      case 'q':
        prop(MaceioProps.palm).setDepth(-2);
        break;
      case 'p':
        prop(MaceioProps.pool).setY(floor + 7).setDepth(1);
        break;
      case 'J':
        this.raft = { x, y: floor };
        prop(MaceioProps.raft).setY(floor + 3).setDepth(-2);
        break;
      case 'k':
        prop(MaceioProps.forge).setDepth(-2);
        this.props.push(addLight(scene, x + 18, floor - 12, 0xff7a3c, 0.6, 0.7));
        break;
      case 'n': {
        const note = ROOMS[this.id].notes?.[at.col];
        if (note) this.notes.push({ x, y: floor, ...note });
        prop(MaceioProps.sign);
        break;
      }
      case 'A':
        this.lever = { x, y: floor };
        prop(Props.lever);
        break;
      case 'G':
        // O portão ocupa três linhas, mas é uma peça só, criada na primeira.
        if (progress.shortcutOpen || this.map[at.row - 1]?.[at.col] === 'G') break;
        this.gate = addImage(scene, x, at.row * TILE + 24, Props.gate).setDepth(-1);
        this.props.push(this.gate);
        scene.physics.add.existing(this.gate, true);
        break;
      case 'u':
        this.door = { x, y: floor };
        prop(MaceioProps.rope).setDepth(-1);
        break;
      case 'B':
        this.door = { x, y: floor };
        prop(Props.door);
        break;
    }
  }

  private spotAt(x: number, floor: number, key: string): EnemySpot {
    return { x, floor, key, hasGround: this.hasGround, isWall: this.isWall, isDeep: this.isDeep, fierce: FIERCE.includes(this.region) };
  }

  private addTreasure(treasure: Omit<Treasure, 'parts'>, color: number, shape: Treasure['parts'][number]): void {
    const parts = [addLight(this.scene, treasure.x, treasure.y, color, 0.45, 0.8), shape.setDepth(6)];
    this.treasures.push({ ...treasure, parts });
    this.props.push(...parts);
  }
}
