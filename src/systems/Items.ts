export type AmuletId = 'figa' | 'santinho' | 'concha' | 'patua';

export interface Amulet {
  name: string;
  effect: string;
  story: string;
  /** Preço no Mercador, ou nada se só é achado pelo mapa. */
  price?: number;
}

export const AMULET_ORDER: AmuletId[] = ['figa', 'santinho', 'concha', 'patua'];
export const AMULET_SLOTS = 2;

export const AMULETS: Record<AmuletId, Amulet> = {
  figa: {
    name: 'Figa de madeira',
    effect: 'Inimigos deixam 20% mais Saudade.',
    story: 'Polida de tanto ser apertada por alguém com medo.',
    price: 220,
  },
  santinho: {
    name: 'Santinho de bolso',
    effect: 'Cada Frasco de Luz cura 15 a mais.',
    story: 'O rosto do santo apagou. Do outro lado, um telefone.',
    price: 260,
  },
  concha: {
    name: 'Concha da Pajuçara',
    effect: 'Esquivar gasta 30% menos fôlego.',
    story: 'Encoste no ouvido: o mar conta o seu nome.',
    price: 180,
  },
  patua: {
    name: 'Patuá de couro',
    effect: 'Você sofre 12% menos dano.',
    story: 'Costurado à mão. O que há dentro ainda se mexe.',
  },
};

/** Efeitos dos amuletos em números, usados pelo combate. */
export const AMULET_EFFECTS = { figa: 1.2, santinho: 15, concha: 0.7, patua: 0.88 };

export const FRAGMENT = {
  name: 'Fragmento do Avesso',
  text: 'Um pedaço do mundo virado. A Ferreira usa isto para melhorar armas. Inimigos às vezes deixam cair.',
  price: 90,
};

export const MAX_WEAPON_LEVEL = 5;
/** Quanto cada melhoria soma ao dano da arma. */
export const DAMAGE_PER_WEAPON_LEVEL = 0.12;

/** Custo para levar uma arma deste nível ao próximo. */
export function forgeCost(level: number): { saudade: number; fragments: number } {
  return { saudade: 60 * (level + 1), fragments: level + 1 };
}

/** O que cada lembrança guarda, pela chave dela no mapa. */
export const MEMORIES: Record<string, { title: string; text: string }> = {
  'pouso:23,0': {
    title: 'Bilhete na parede',
    text: '“Mãe, a luz caiu e a rua ficou vazia. Fui atrás do pai no mercado. A panela está no fogo, não esquece.”',
  },
  'vereda:33,0': {
    title: 'Fita de rádio',
    text: '“...repetindo: não respondam à segunda voz. Se ela souber o seu nome, saiam de perto da família.”',
  },
  'cacimba:19,3': {
    title: 'Foto molhada',
    text: 'Uma família na feira. Todos têm rosto, menos um. No verso: “esse aqui ninguém lembra quem é”.',
  },
  'mastros:23,10': {
    title: 'Caderno da barqueira',
    text: '“O rio subiu de costas. A carranca da proa piscou para mim hoje. Ela disse que nunca mais vou remar só.”',
  },
};
