import type { NpcId } from '../art/maceioArt';

/** Quem mora no refúgio, o que diz e que serviço oferece. */
export interface Resident {
  name: string;
  /** Conversas em ordem; a última se repete. */
  talks: string[][];
  service?: 'forja' | 'loja' | 'mapas';
}

/** O que a Ferreira diz a quem ainda não tem arma. */
export const FERREIRA_OFFER = [
  'Você passou pela areia sem escutar nada por dentro, né? Então é Intocado. Faz tempo que não chega um.',
  'De mãos vazias você não passa do farol. Tenho três ferros prontos, e só dou um. Os outros dois já têm dono certo.',
  'Escolha com calma. Arma aqui pega o jeito da pessoa, então não tem troca depois.',
];

export const RESIDENTS: Record<NpcId, Resident> = {
  ferreira: {
    name: 'A Ferreira',
    service: 'forja',
    talks: [
      [
        'Vim de Minas atrás de emprego e acabei com um forno num quiosque. O ferro daqui já não obedece, mas eu insisto.',
        'Me traga Fragmentos do Avesso e um pouco de Saudade. Eu deixo sua arma mais afiada do que ela tem direito de ser.',
      ],
      ['Bora ver essa arma.'],
    ],
  },
  mercador: {
    name: 'O Mercador',
    service: 'loja',
    talks: [
      [
        'Freguês! Chegue, chegue. Tudo aqui já foi de alguém, e ninguém voltou para reclamar.',
        'Aceito Saudade. É a única moeda que ainda pesa no bolso.',
      ],
      ['Olhar não custa nada. Lembrar, sim.'],
    ],
  },
  cartografa: {
    name: 'A Cartógrafa',
    service: 'mapas',
    talks: [
      [
        'O Avesso dobrou o país feito papel. Pela saída da direita, você pisa no Sertão em dois minutos. Antes eram horas de estrada.',
        'Depois do Chão Rachado, siga pela Garganta de Sal. No alto dela mora o Vaqueiro. No fundo, o caminho desce até o Velho Chico.',
        'Leve este mapa. Ele desenha sozinho por onde você passa. Do resto eu vendo o contorno, que papel não dá em árvore. Não mais.',
        'E acenda todo Candeeiro que achar. As jangadas só sabem voltar para onde há luz.',
      ],
      ['Risquei três mapas hoje. Os três já estão errados.'],
    ],
  },
  radio: {
    name: 'A Voz da Rádio',
    talks: [
      [
        '“...boa noite, Maceió, se ainda for noite. Aqui é a sua rádio, falando de lugar nenhum.”',
        '“No Alto do Sol Preto, um vaqueiro continua tocando um boi feito de chuva seca. Quem ouvir o aboio, não responda.”',
      ],
      [
        '“Trânsito: o Rio São Francisco segue correndo ao contrário. Motoristas, deem preferência aos barcos.”',
        '“A carranca de uma barqueira foi vista de olhos fechados. Os ouvintes pedem silêncio na região.”',
      ],
      ['“Previsão do tempo: não há previsão. Não há tempo. Fiquem perto da luz.”'],
    ],
  },
};

/** Depois de tantas visitas, os moradores demoram a reconhecer o jogador; depois de muitas, mais ainda. */
const ESTRANGED_AT = [6, 18];

export function estrangement(visits: number): number {
  return ESTRANGED_AT.filter((limit) => visits >= limit).length;
}

/** O que cada morador diz antes da conversa, um pouco estranho e muito estranho. */
export const ESTRANGED: Record<NpcId, [string, string]> = {
  ferreira: ['Opa. Por um segundo, achei que era outra pessoa parada aí.', 'Quem é? ... Fala alguma coisa. Ah. É você. O cachorro da orla latiu para você ontem, sabia?'],
  mercador: ['Freguês novo? Não, espere. Eu conheço esse cachecol.', 'Já lhe vendi alguma coisa? Eu guardo todos os rostos, e o seu está saindo da gaveta.'],
  cartografa: ['Você está... mais longe do que parece. Chegue para a luz.', 'Marquei você no mapa ontem. Hoje a marca estava dois dedos para o lado, e eu não mexi.'],
  radio: ['“...e um abraço para o ouvinte que está em dois lugares ao mesmo tempo.”', '“Recado para quem anda entrando sem bater: do lado de cá também tem gente contando.”'],
};
