import { WEAPONS, type Weapon, type WeaponId } from './Weapons';

export type Attribute = 'vigor' | 'folego' | 'forca' | 'destreza';

/** Saudade que cada Hospedeiro deixa. */
export const HOST_REWARD = 40;

const BASE = { health: 100, stamina: 100 };
const PER_POINT = { health: 15, stamina: 12 };

/** Saudade (moeda e experiência), atributos e armas do jogador. */
export class Progress {
  saudade = 0;
  readonly points: Record<Attribute, number> = { vigor: 0, folego: 0, forca: 0, destreza: 0 };
  readonly weapons: WeaponId[] = ['espada'];
  private equipped: WeaponId = 'espada';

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

  get weapon(): Weapon {
    return WEAPONS[this.equipped];
  }

  /** Dano da arma equipada, já com os atributos. */
  get damage(): number {
    const { damage, scaling } = this.weapon;
    return damage + this.points.forca * scaling.forca + this.points.destreza * scaling.destreza;
  }

  /** Guarda a arma nova e já a equipa. */
  addWeapon(id: WeaponId): void {
    if (!this.weapons.includes(id)) this.weapons.push(id);
    this.equipped = id;
  }

  /** Passa para a próxima arma já encontrada. */
  nextWeapon(): void {
    const next = (this.weapons.indexOf(this.equipped) + 1) % this.weapons.length;
    this.equipped = this.weapons[next];
  }

  /** Sobe um ponto no atributo. Devolve false se não houver Saudade suficiente. */
  levelUp(attribute: Attribute): boolean {
    const cost = this.nextLevelCost;
    if (this.saudade < cost) return false;
    this.saudade -= cost;
    this.points[attribute]++;
    return true;
  }

  /** Esvazia a Saudade e devolve quanto havia, para virar a mancha no chão. */
  dropSaudade(): number {
    const amount = this.saudade;
    this.saudade = 0;
    return amount;
  }
}
