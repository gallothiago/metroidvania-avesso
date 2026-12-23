import type { BossId } from '../entities/Boss';
import type { Region, RoomId } from '../world/rooms';
import { AMULET_EFFECTS, AMULET_SLOTS, DAMAGE_PER_WEAPON_LEVEL, forgeCost, MAX_WEAPON_LEVEL, type AmuletId } from './Items';
import { DEFAULT_DIFFICULTY, type DifficultyId } from './Difficulty';
import { POWER_SLOTS, type PowerId } from './Powers';
import { WEAPONS, WEAPON_ORDER, type StarterId, type Weapon, type WeaponId } from './Weapons';

export type Attribute = 'vigor' | 'folego' | 'forca' | 'destreza';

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
/** Começo da chave dos punhados de fragmentos em `memories`, e quantos vêm em cada um. */
export const FRAGMENTS_KEY = 'fragmentos:';
export const FRAGMENTS_FOUND = 3;
const FLASK_HEAL = 45;
const PER_POINT = { health: 15, stamina: 12 };

/** Saudade (moeda e experiência), atributos e armas do jogador. */
export class Progress {
  saudade = 0;
  readonly points: Record<Attribute, number> = { vigor: 0, folego: 0, forca: 0, destreza: 0 };
  /** Armas do jogador. Vazia até a escolha na Ferreira. */
  readonly weapons: WeaponId[] = [];
  /** A primeira arma, escolhida uma vez só. */
  starter: StarterId | null = null;
  equipped: WeaponId = 'espada';
  /** A outra arma à mão, para a troca rápida. */
  spare: WeaponId | null = null;
  /** O atalho do Sertão, que só abre pelo outro lado. */
  shortcutOpen = false;
  stain: StainData | null = null;
  /** Chefes vencidos. Repetir a luta tira o chefe daqui até ele cair de novo. */
  readonly defeatedBosses: BossId[] = [];
  /** Dado pelo Vaqueiro de Couro Vivo. */
  doubleJump = false;
  /** Dado pela Carranca. */
  dive = false;
  /** Dado pelo Coletor de Vozes. */
  climb = false;
  /** O Passo Avesso, dado pela Guia de Duas Sombras. */
  step = false;
  /** Poderes da Visita já despertos, e os que estão em uso, um em cada espaço. */
  readonly powers: PowerId[] = [];
  readonly heldPowers: (PowerId | null)[] = Array(POWER_SLOTS).fill(null);
  /** Quantas vezes já entrou em alguém. O mundo estranha quem faz muito isso. */
  visits = 0;
  /** Passagens abertas com um poder, pela sala em que ficam. */
  readonly opened: RoomId[] = [];
  difficulty: DifficultyId = DEFAULT_DIFFICULTY;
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
  readonly weaponLevels: Record<WeaponId, number> = Object.fromEntries(WEAPON_ORDER.map((id) => [id, 0])) as Record<WeaponId, number>;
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

  /** Põe o amuleto num espaço do corpo; o que já está nele sai. Vindo do outro espaço, os dois trocam. */
  placeAmulet(id: AmuletId, slot: number): void {
    const worn = this.wornAmulets;
    const from = worn.indexOf(id);
    if (from === slot) worn.splice(slot, 1);
    else if (from >= 0) {
      if (slot < worn.length) [worn[from], worn[slot]] = [worn[slot], worn[from]];
    } else worn[Math.min(slot, worn.length)] = id;
  }

  /** Guarda um amuleto novo e já o usa, se houver lugar. */
  addAmulet(id: AmuletId): void {
    if (this.amulets.includes(id)) return;
    this.amulets.push(id);
    this.toggleAmulet(id);
  }

  /** Põe o poder num espaço; o que já está nele sai. Vindo do outro espaço, os dois trocam. */
  placePower(id: PowerId, slot: number): void {
    const held = this.heldPowers;
    const from = held.indexOf(id);
    if (from === slot) held[slot] = null;
    else {
      if (from >= 0) held[from] = held[slot];
      held[slot] = id;
    }
  }

  /** Desperta um poder e já o põe no primeiro espaço livre. */
  addPower(id: PowerId): void {
    if (this.powers.includes(id)) return;
    this.powers.push(id);
    const free = this.heldPowers.indexOf(null);
    if (free >= 0) this.heldPowers[free] = id;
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
    if (!this.weapons.includes(id) || id === this.equipped) return;
    this.spare = this.equipped;
    this.equipped = id;
  }

  get armed(): boolean {
    return this.weapons.length > 0;
  }

  /** A escolha na Ferreira não volta atrás. */
  chooseStarter(id: StarterId): void {
    if (this.starter) return;
    this.starter = id;
    this.weapons.push(id);
    this.equipped = id;
  }

  /** Guarda a arma achada e a deixa à mão, para a troca rápida. */
  addWeapon(id: WeaponId): void {
    if (this.weapons.includes(id)) return;
    this.weapons.push(id);
    this.spare = id;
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
