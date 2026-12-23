/** Poderes da Visita: o que só um Intocado consegue fazer. Gastam Ausência. */
export type PowerId = 'visita' | 'sombra' | 'voz' | 'atraso';

export interface Power {
  name: string;
  /** O que faz, em uma ou duas frases curtas. */
  effect: string;
  story: string;
  /** Ausência que é preciso ter para usar. */
  cost: number;
  /** O que se sente ao receber o poder. */
  awakening: string[];
}

/** Todos os números da Ausência e dos poderes. Tempos em milissegundos. */
export const ABSENCE = {
  max: 100,
  perHit: 7,
  perCritical: 15,
  perParry: 24,
  /** Descansar deixa pelo menos isto, para nenhum caminho ficar fechado. */
  afterRest: 60,
};

export const VISIT = {
  /** Distância máxima até o inimigo tonto. */
  reach: 70,
  /** Entrar só gasta uma parte do custo; o resto vai embora enquanto você fica lá. */
  entry: 10,
  /** Ausência gasta por segundo dentro dele. */
  drain: 9,
  /** O golpe emprestado dói mais do que doía em você. */
  damage: 2.6,
  /** O que quem foi visitado perde quando você sai. */
  leaving: 45,
  /** Um chefe expulsa você na hora, mas não sai inteiro. */
  boss: 70,
  invulnerable: 700,
};

export const SHADOW = {
  /** A sombra que você deixou queima quem estiver perto na volta. */
  damage: 45,
  radius: 38,
  invulnerable: 450,
};

export const VOICE = {
  /** Distância máxima para gravar a voz de alguém. */
  listen: 110,
  /** De quão longe os outros atendem, e por quanto tempo. */
  call: 190,
  duration: 5000,
  /** Distância em que uma porta escuta. */
  door: 60,
};

export const DELAY = {
  /** A sombra repete tudo com este atraso. */
  lag: 1000,
  duration: 8000,
  /** Parte do dano da arma que o golpe repetido tira. */
  damage: 0.6,
};

export const POWERS: Record<PowerId, Power> = {
  visita: {
    name: 'Visita',
    effect: 'Apare um golpe e entre em quem o deu. Lá dentro, o corpo e o ataque são seus enquanto houver Ausência.',
    story: 'Eles entram nas pessoas. Ninguém nunca perguntou se dava para entrar neles.',
    cost: 30,
    awakening: ['Alguém bateu à porta desta casa. Por dentro.', 'Você encosta a mão na farinha, e a mão que levanta não é a sua. Dura um instante. Dá para voltar.'],
  },
  sombra: {
    name: 'Sombra Queimada',
    effect: 'Deixe a sua sombra na parede. Use de novo para voltar até ela, de onde estiver na mesma sala.',
    story: 'Na parede, quem foi apagado deixou só o contorno. O seu ainda atende quando você chama.',
    cost: 25,
    awakening: ['A mancha na madeira tem a sua altura.', 'Quando você se mexe, ela fica. Quando você quer voltar, é ela quem se mexe.'],
  },
  voz: {
    name: 'Voz Emprestada',
    effect: 'Perto de um inimigo, guarde a voz dele. Use de novo para soltá-la: os outros vão atrás dela.',
    story: 'Aqui tudo repete o que ouve. Você aprendeu a repetir também.',
    cost: 25,
    awakening: ['O gravador está sem pilha, e mesmo assim responde.', 'Você abre a boca e sai outra voz. A mata inteira vira a cabeça.'],
  },
  atraso: {
    name: 'Sombra Atrasada',
    effect: 'Por oito segundos, a sua sombra faz tudo o que você fez, um segundo depois: golpeia e puxa alavancas no mesmo lugar.',
    story: 'Toda sombra obedece. A sua só passou a pensar antes.',
    cost: 35,
    awakening: ['Há duas sombras no chão, e você está sozinho.', 'Você ergue o braço. Uma delas ergue também. A outra espera um segundo, como quem decide.'],
  },
};
export const POWER_ORDER: PowerId[] = ['visita', 'sombra', 'voz', 'atraso'];
export const POWER_SLOTS = 2;
