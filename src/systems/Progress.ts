import type { RoomId } from '../world/rooms';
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

/** Saudade do chefe e das lembranças. A dos inimigos comuns fica no arquivo de cada um. */
export const VAQUEIRO_REWARD = 400;
export const MEMORY_REWARD = 150;

const BASE = { health: 100, stamina: 100, flasks: 3 };
/** Começo da chave dos frascos extras em `memories`. */
export const FLASK_KEY = 'frasco:';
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
  vaqueiroDefeated = false;
  /** Dado pelo Vaqueiro de Couro Vivo. */
  doubleJump = false;
  /** Último Candeeiro em que o jogador descansou, onde ele renasce. */
  lampRoom: RoomId = 'pouso';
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
    const { damage, scaling } = this.weapon;
    return damage + this.points.forca * scaling.forca + this.points.destreza * scaling.destreza;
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
