import type { BossId } from '../entities/Boss';
import type { Region, RoomId } from '../world/rooms';
import { AMULET_EFFECTS, AMULET_SLOTS, DAMAGE_PER_WEAPON_LEVEL, forgeCost, MAX_WEAPON_LEVEL, type AmuletId } from './Items';
import { WEAPONS, WEAPON_ORDER, type Weapon, type WeaponId } from './Weapons';

export type Attribute = 'vigor' | 'folego' | 'forca' | 'destreza';

/**
 * Fase de testes: as três armas já vêm liberadas. Com `false`, o jogo volta a começar
 * só com a espada, e as outras aparecem no mapa.
 */
export const TEST_ALL_WEAPONS = true;

/** Mancha de Saudade deixada no lugar da morte. */
export interface StainData {
  room: RoomId;
  x: number;
  y: number;
  amount: number;
}

/** Saudade das lembranças. A dos inimigos fica no arquivo de cada um. */
export const MEMORY_REWARD = 150;

const BASE = { health: 100, stamina: 100, flasks: 3 };
/** Começo da chave dos frascos extras em `memories`. */
export const FLASK_KEY = 'frasco:';
const FLASK_HEAL = 45;
const PER_POINT = { health: 15, stamina: 12 };

/** Saudade (moeda e experiência), atributos e armas do jogador. */
export class Progress {
  saudade = 0;
  readonly points: Record<Attribute, number> = { vigor: 0, folego: 0, forca: 0, destreza: 0 };
  readonly weapons: WeaponId[] = TEST_ALL_WEAPONS ? [...WEAPON_ORDER] : ['espada'];
  equipped: WeaponId = 'espada';
  /** O atalho do Sertão, que só abre pelo outro lado. */
  shortcutOpen = false;
  stain: StainData | null = null;
  /** Chefes vencidos. Repetir a luta tira o chefe daqui até ele cair de novo. */
  readonly defeatedBosses: BossId[] = [];
  /** Dado pelo Vaqueiro de Couro Vivo. */
  doubleJump = false;
  /** Dado pela Carranca. */
  dive = false;
  /** Salas por onde o jogador passou. O mapa mostra só estas, e as regiões compradas. */
  readonly visited: RoomId[] = [];
  hasMap = false;
  readonly maps: Region[] = [];
  /** Último Candeeiro em que o jogador descansou, onde ele renasce. */
  lampRoom: RoomId = 'orla';
  /** Candeeiros já acesos, para onde as jangadas levam. */
  readonly lamps: RoomId[] = ['orla'];
  /** Fragmentos do Avesso, usados para melhorar armas. */
  fragments = 0;
  readonly weaponLevels: Record<WeaponId, number> = { espada: 0, machado: 0, lanca: 0 };
  readonly amulets: AmuletId[] = [];
  /** Amuletos em uso, no máximo `AMULET_SLOTS`. */
  readonly wornAmulets: AmuletId[] = [];
  /** Lembranças e frascos extras já recolhidos. */
  readonly memories: string[] = [];

  get level(): number {
    const { vigor, folego, forca, destreza } = this.points;
    return 1 + vigor + folego + forca + destreza;
  }

  get nextLevelCost(): number {
    return 60 + (this.level - 1) * 25;
  }

  get maxHealth(): number {
    return BASE.health + this.points.vigor * PER_POINT.health;
  }

  get maxStamina(): number {
    return BASE.stamina + this.points.folego * PER_POINT.stamina;
  }

  get maxFlasks(): number {
    return BASE.flasks + this.memories.filter((key) => key.startsWith(FLASK_KEY)).length;
  }

  get weapon(): Weapon {
    return WEAPONS[this.equipped];
  }

  /** Dano da arma equipada, já com os atributos. */
  get damage(): number {
    return this.damageOf(this.equipped);
  }

  damageOf(id: WeaponId): number {
    const { damage, scaling } = WEAPONS[id];
    const base = damage + this.points.forca * scaling.forca + this.points.destreza * scaling.destreza;
    return Math.round(base * (1 + this.weaponLevels[id] * DAMAGE_PER_WEAPON_LEVEL));
  }

  /** Parte do dano que passa pelos amuletos. */
  get damageTaken(): number {
    return this.wears('patua') ? AMULET_EFFECTS.patua : 1;
  }

  get dodgeCost(): number {
    return this.wears('concha') ? AMULET_EFFECTS.concha : 1;
  }

  get flaskHeal(): number {
    return FLASK_HEAL + (this.wears('santinho') ? AMULET_EFFECTS.santinho : 0);
  }

  /** Vida que volta a cada golpe aparado. */
  get parryHeal(): number {
    return this.wears('medalha') ? AMULET_EFFECTS.medalha : 0;
  }

  get enemyReward(): number {
    return this.wears('figa') ? AMULET_EFFECTS.figa : 1;
  }

  wears(id: AmuletId): boolean {
    return this.wornAmulets.includes(id);
  }

  /** Põe ou tira um amuleto. Devolve false se não há mais lugar. */
  toggleAmulet(id: AmuletId): boolean {
    if (this.wears(id)) this.wornAmulets.splice(this.wornAmulets.indexOf(id), 1);
    else if (this.wornAmulets.length >= AMULET_SLOTS) return false;
    else this.wornAmulets.push(id);
    return true;
  }

  /** Guarda um amuleto novo e já o usa, se houver lugar. */
  addAmulet(id: AmuletId): void {
    if (this.amulets.includes(id)) return;
    this.amulets.push(id);
    this.toggleAmulet(id);
  }

  canForge(id: WeaponId): boolean {
    const level = this.weaponLevels[id];
    const cost = forgeCost(level);
    return level < MAX_WEAPON_LEVEL && this.saudade >= cost.saudade && this.fragments >= cost.fragments;
  }

  forge(id: WeaponId): void {
    const cost = forgeCost(this.weaponLevels[id]);
    this.saudade -= cost.saudade;
    this.fragments -= cost.fragments;
    this.weaponLevels[id]++;
  }

  lightLamp(room: RoomId): void {
    this.lampRoom = room;
    if (!this.lamps.includes(room)) this.lamps.push(room);
  }

  equip(id: WeaponId): void {
    if (this.weapons.includes(id)) this.equipped = id;
  }

  /** Guarda a arma nova e já a equipa. */
  addWeapon(id: WeaponId): void {
    if (!this.weapons.includes(id)) this.weapons.push(id);
    this.equipped = id;
  }

  /** Sobe um ponto no atributo. Devolve false se não houver Saudade suficiente. */
  levelUp(attribute: Attribute): boolean {
    const cost = this.nextLevelCost;
    if (this.saudade < cost) return false;
    this.saudade -= cost;
    this.points[attribute]++;
    return true;
  }

  /** Deixa toda a Saudade no chão. A mancha anterior se perde para sempre. */
  dropSaudade(room: RoomId, x: number, y: number): void {
    this.stain = this.saudade > 0 ? { room, x, y, amount: this.saudade } : null;
    this.saudade = 0;
  }
}
