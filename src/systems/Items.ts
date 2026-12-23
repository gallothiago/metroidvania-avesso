export type AmuletId = 'figa' | 'santinho' | 'concha' | 'patua' | 'medalha';

export interface Amulet {
  name: string;
  effect: string;
  story: string;
  /** Preço no Mercador, ou nada se só é achado pelo mapa. */
  price?: number;
}

export const AMULET_ORDER: AmuletId[] = ['figa', 'santinho', 'concha', 'patua', 'medalha'];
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
  medalha: {
    name: 'Medalha do altar',
    effect: 'Aparar na hora certa cura 8 de vida.',
    story: 'Ficou no fundo do rio com a igreja. Ainda está morna.',
  },
};

/** Efeitos dos amuletos em números, usados pelo combate. */
export const AMULET_EFFECTS = { figa: 1.2, santinho: 15, concha: 0.7, patua: 0.88, medalha: 8 };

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
  'torre:26,30': {
    title: 'Risco no batente',
    text: 'A altura de um menino, ano a ano, a lápis. O último risco fica acima do teto. Ao lado: “hoje ele voltou, mais alto”.',
  },
  'porao:40,3': {
    title: 'Diário de bordo',
    text: '“Medimos o fundo do rio. A corda desceu o dia inteiro. Quando puxamos, veio com um nó que nenhum de nós sabe dar.”',
  },
  'escuta:29,8': {
    title: 'Fita sem número',
    text: '“Toquei a fita ao contrário. Não é eco. É alguém respondendo do outro lado, com educação. Ele pergunta se aqui está vago.”',
  },
  'recife:11,8': {
    title: 'Bilhete numa garrafa',
    text: '“A voz perguntou se tinha alguém. Meu irmão é educado. Ele respondeu.”',
  },
  'acampamento:24,8': {
    title: 'Caderno do pesquisador',
    text: '“Toquei a voz ao contrário. Não é ameaça. É alguém descrevendo uma cozinha.”',
  },
  'paredao:13,4': {
    title: 'Fita número 1',
    text: 'A gravação é de antes da Virada. Alguém ri, tropeça e pede desculpas. A voz é a sua, e você nunca esteve aqui.',
  },
  'palafita:22,8': {
    title: 'Foto na palafita',
    text: 'Cinco cadeiras e quatro pessoas. A quinta sombra está na parede, com a mão no ombro de alguém.',
  },
  'tuiuiu:21,13': {
    title: 'Lista de observação',
    text: '“Tuiuiús no ninho: um. Sombras no chão: duas. Contei outra vez e a segunda sombra tinha virado a cabeça para mim.”',
  },
  'baia:44,20': {
    title: 'Caderneta de pesca',
    text: '“O pintado veio com duas sombras na linha. Devolvi o peixe. Uma delas ficou no barco.”',
  },
  'pousada:21,8': {
    title: 'Caderno da guia',
    text: '“A segunda sombra tem medo de água. Eu não tenho. De quem é esse medo?”',
  },
  'travessia:55,8': {
    title: 'Rol da comitiva',
    text: '“Bois: duzentos e doze. Peões: sete. Pratos na mesa: oito, e ninguém sabe dizer para quem é o outro.”',
  },
  'mercado:28,3': {
    title: 'Lista de compras',
    text: '“Coentro, farinha, dois quilos de charque. Comprar sapato para...” O nome foi riscado por uma letra diferente.',
  },
  'gruta:14,6': {
    title: 'Risco na pedra',
    text: 'Homens, bois e um sol, pintados há milhares de anos. O sol é preto. Já era preto naquele tempo.',
  },
  'estaleiro:2,2': {
    title: 'Encomenda do estaleiro',
    text: '“Um barco para vinte pessoas, com quilha dos dois lados. O cliente não disse em que água vai usar.”',
  },
  'maloca:18,5': {
    title: 'Desenho de criança',
    text: 'Uma casa grande e muita gente de mãos dadas. Em cima, no céu, as mesmas pessoas, de cabeça para baixo.',
  },
  'igarape:37,20': {
    title: 'Fita número 9',
    text: '“Dia quarenta. As araras repetem a minha voz com um segundo de atraso. Hoje uma delas falou antes de mim.”',
  },
  'copa:2,12': {
    title: 'Fita número 31',
    text: '“Já tenho todas as vozes da mata. Falta a minha, que não sai mais. Se alguém achar esta fita, fale alto.”',
  },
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
  'igreja:32,12': {
    title: 'Página do batistério',
    text: '“Batizados do mês: Rosa, filha da barqueira. A água da pia subiu sozinha até o teto. Ninguém quis enxugar.”',
  },
  'mastros:23,10': {
    title: 'Caderno da barqueira',
    text: '“O rio subiu de costas. A carranca da proa piscou para mim hoje. Ela disse que nunca mais vou remar só.”',
  },
};
