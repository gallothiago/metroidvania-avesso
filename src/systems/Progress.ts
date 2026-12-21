export type Attribute = 'vigor' | 'folego' | 'forca';

/** Saudade que cada Hospedeiro deixa. */
export const HOST_REWARD = 40;

const BASE = { health: 100, stamina: 100, damage: 20 };
const PER_POINT = { health: 15, stamina: 12, damage: 7 };

/** Saudade (moeda e experiência) e atributos do jogador. */
export class Progress {
  saudade = 0;
  readonly points: Record<Attribute, number> = { vigor: 0, folego: 0, forca: 0 };

  get level(): number {
    return 1 + this.points.vigor + this.points.folego + this.points.forca;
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

  get damage(): number {
    return BASE.damage + this.points.forca * PER_POINT.damage;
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
