# Metroidvania Avesso

Metroidvania 2D em pixel art para navegador, no celular e no PC, com suporte a controle externo.
Feito com [Phaser](https://phaser.io), TypeScript e Vite.

O jogo abre numa tela inicial e mostra a cena de abertura, “A Virada”, com pouco mais de um minuto. Ela passa sozinha, dá para adiantar (Enter ou toque), pular (Esc) e rever pela tela inicial. O refúgio é a orla de Maceió, com forja, loja e viagem de jangada. São 53 salas em cinco regiões, cada uma com um chefe: Maceió, o Sertão, o Velho Chico, a Amazônia e o Pantanal. São oito tipos de inimigo e 15 armas. A arte é pixel art sombria, pintada pelos programas da pasta `arte`.

## Rodar

```sh
npm install
npm run dev
```

O terminal mostra um endereço "Network": abra-o no celular, na mesma rede Wi-Fi, para testar o toque.
`npm run build` gera a versão final em `dist/`.

## Controles

| Ação    | Teclado e mouse       | Controle (Xbox / PlayStation) | Celular        |
| ------- | --------------------- | ----------------------------- | -------------- |
| Andar   | Setas ou A/D          | Direcional ou analógico       | Botões `<` `>` |
| Pular   | Espaço, W ou cima     | A / X                         | Botão `^`      |
| Atacar  | J ou clique esquerdo  | X / Quadrado                  | Botão `†`      |
| Esquivar | K ou Shift           | B / Círculo                   | Botão `»`      |
| Aparar  | L ou clique direito   | LT / L2                       | Botão `◊`      |
| Poderes | U e O                 | RT e apertar um analógico / R2 e R3 | Botões acima dos de andar |
| Descer da plataforma fina | Baixo + pular | Baixo + pular           | Botão `v`      |
| Trocar de arma | Q               | RB / R1                       | Botão `⇄`      |
| Frasco de Luz | F                | LB / L1                       | Botão `+`      |
| Som ligado ou mudo | M ou clique no ícone  | Não tem                       | Ícone no alto  |
| Menu do personagem | Tab, I, Esc ou clique no ícone `≡` | Start | Ícone `≡` no alto |
| Mapa    | N ou clique no ícone  | Select / Share                | Ícone no alto  |
| Nadar (com o Mergulho) | Cima e baixo, ou espaço para subir | Direcional ou analógico | Botões `^` e `v` |
| Escalar (com a Escalada) | No ar, andar contra a parede; pular sobe, baixo desce, pular para o lado oposto salta | Igual | Igual |
| Passo Avesso (depois da Guia) | Esquivar, também no ar | Igual | Igual |
| Interagir (descansar, falar, abrir, viajar) | E | Y / Triângulo               | Botão `☼`      |

## Combate

- Atacar e esquivar gastam fôlego (barra verde), que volta depois de um instante sem agir.
- A esquiva ignora dano durante boa parte do rolamento.
- Aparar funciona só nos primeiros 200 ms do gesto, e segurar o botão não ajuda. Errar a hora deixa você exposto.
- O `!` fica dourado e maior pouco antes do golpe: é a hora de aparar. Quem é aparado fica tonto, e o golpe seguinte dá o dobro de dano.
- Dá para aparar o golpe do Hospedeiro e do Porteiro, o laço e a investida do Vaqueiro e os espinhos, que voltam contra o Espinheiro.
- O Hospedeiro mostra `!` antes de atacar. O tempo do aviso varia, e só armas pesadas o interrompem nessa hora.
- O Espinheiro não sai do lugar, mas cospe espinhos de longe. Dá para desviar, esquivar ou cortar o espinho no ar, e qualquer golpe interrompe o disparo.
- O Porteiro bloqueia pela frente com uma porta. Ataque pelas costas, espere ele errar o golpe ou abra a guarda com uma arma pesada.
- A Carranca morde (apare ou role), cospe gotas (aparadas, voltam contra ela), enche a arena (suba numa plataforma) e mergulha para sair embaixo de você (saia de cima das bolhas).
- O Sentado luta da cadeira: estica o braço (apare), solta ondas (pule) e derruba cadeiras nas marcas (saia de baixo). Com meia vida, levanta-se, anda e estoca com o guarda-sol.
- O Coletor de Vozes bate com a vara do microfone (apare), grita (pule, role ou apare para devolver), grava por onde você passou (não pare de andar) e cai do alto. Na segunda fase, cada grito volta sozinho pelo outro lado. Com a Voz Emprestada, dá para gravar uma voz dele e soltá-la por perto: ele se confunde e fica exposto.
- O Remeiro dá dois golpes seguidos com o remo. Aparar qualquer um deles interrompe a sequência.
- A Arara Oca ronda pelo alto e mergulha em linha reta. A Piranha faz o mesmo dentro da água funda, e só ataca quem está nela. As duas podem ser aparadas e ficam paradas depois de errar.
- A Capivara de Duas Sombras é mansa. Quem morde é a segunda sombra dela, que corre pelo chão e sobe embaixo de você: saia de cima ou apare. Bater no bicho fere as duas.
- O Jacaré fica na superfície só com os olhos de fora. A água treme antes de ele saltar, e em terra ele ainda morde uma vez antes de cansar.
- Do Pantanal em diante, os inimigos comuns emendam um segundo golpe.
- A Guia de Duas Sombras estoca (apare), atira a zagaia (pule ou apare para devolver) e apita para soltar a onça, que dá o bote ou corre estendida no chão e sobe embaixo de você. Aparar a onça tonteia a Guia. A sombra não entra em água limpa, mas a poça escurece se você ficar nela. Com meia vida, a onça vem logo depois de cada golpe.
- São três Frascos de Luz (há outros quatro escondidos, e mais um com O Sentado), que curam 45 cada. Ser atingido antes do fim do gole interrompe a cura.
- Descansar no Candeeiro recupera tudo, inclusive os frascos, mas traz os inimigos de volta. Ao morrer, você renasce no último em que descansou.

## Poderes da Visita

Só um Intocado consegue usar. Gastam Ausência, a barra violeta, que enche ao acertar e ao aparar golpes. Descansar deixa pelo menos 60 de 100. Dá para levar dois poderes de cada vez.

| Poder | O que faz | Onde desperta | O que abre |
| ----- | --------- | ------------- | ---------- |
| Visita | Entra em quem teve o golpe aparado e usa o corpo e o ataque dele. Num chefe, dura um instante e tira 70 de vida. | Casa de Farinha | Porta na Caixa-d'Água Seca |
| Sombra Queimada | Deixa a sombra na parede e volta até ela, de qualquer ponto da sala. | Barcos nas Árvores | Grade no Casco do Vapor |
| Voz Emprestada | Guarda a voz de um inimigo e a solta em outro lugar, como isca. | Mata das Vozes | Porta na Clareira do Gravador |
| Sombra Atrasada | Por oito segundos, a sombra repete tudo um segundo depois: golpes, com 60% do dano, e alavancas. | Capão das Sombras | Comporta Velha |

Os números ficam em `src/systems/Powers.ts`.

## Dificuldade

O menu do personagem, em Sistema, alterna entre Leve, Normal e Dura, e vale na hora. Os números ficam todos em `src/systems/Difficulty.ts`: quanto doem os golpes dos inimigos e quanto dura a pausa deles depois de atacar. Na Normal, o dano é 15% maior e a pausa, 15% menor do que nas primeiras versões, que correspondem à Leve.

## Armas

A Ferreira, em Maceió, entrega a primeira arma: Vigília, Carrasco ou Estaca. A escolha é definitiva, e as outras duas ficam com ela. Sem arma, não dá para sair da orla.
As outras doze estão espalhadas pelo mapa. A troca rápida alterna entre as duas últimas usadas, e a aba Equipamento do menu troca qualquer uma das duas.

| Arma | Estilo | Onde está |
| ---- | ------ | --------- |
| Vigília | Sem fraqueza: rápida e certeira. | Escolha na Ferreira |
| Carrasco | Interrompe ataques e abre guardas. | Escolha na Ferreira |
| Estaca | Alcance longo, golpe estreito. | Escolha na Ferreira |
| Ceifa | Arco largo, pega quem está no alto. | Chão Rachado |
| Cutelo de Osso | Leve, e cada acerto cura 3 de vida. | Cachoeira ao Contrário |
| Âncora Afogada | Avança junto com a estocada. | Galeria Inundada |
| Espinha | O maior alcance entre as armas de mão. | Cemitério de Bois |
| Arco de Tendão | Flechas fortes, de longe. | Copa das Vozes |
| Garfo de Três Almas | Estocada mais alta que a da Estaca. | Ninho do Tuiuiú |
| Lápide | Longa e pesada, abre guardas. | Mina de Gesso |
| Porrete de Pregos | Pesado, mas rápido para o que faz. | Clareira do Gravador |
| Gêmeas Caladas | Acerta duas vezes por golpe. | Maloca Vazia |
| Sino Rachado | O mais pesado: fere os dois lados e abre qualquer guarda. | Caixa-d'Água Seca |
| Estilingue de Dentes | Atira um dente que volta e fere de novo. | Ninhal das Garças |
| Remo do Barqueiro | Varre uma área larga à frente. | Estaleiro dos Afogados |

## Personagem e itens

- O menu do personagem abre no equipamento: o Intocado com a arma da mão, em volta dele duas armas, dois amuletos, os Frascos de Luz e dois poderes. Escolher um espaço abre a grade para trocar, com a comparação. As outras abas são atributos, itens, memórias e sistema. Q e F, ou os botões de ombro do controle, passam de aba. O jogo fica parado enquanto ele está aberto.
- Amuletos mudam o personagem. Dá para usar dois ao mesmo tempo: três são vendidos em Maceió e dois estão escondidos no Velho Chico.
- Inimigos às vezes deixam Fragmentos do Avesso. Com eles e Saudade, a Ferreira melhora cada arma até o nível 5, com 12% de dano a mais por nível.
- Onze salas guardam um punhado de Fragmentos: Recife Emerso, Mercado do Jaraguá, Salina Branca, Caixa-d'Água Seca, Gruta dos Ossos, Casco do Vapor, Oco da Sumaúma, Paredão de Raízes, Corixo das Duas Sombras, Baía Funda e Travessia da Boiada.
- Memórias encontradas pelo caminho ficam guardadas para reler.
- Os números ficam em `src/systems/Items.ts`, e as falas dos moradores em `src/world/hub.ts`.

## Saudade e níveis

- Cada inimigo vencido deixa Saudade. No Candeeiro, ela sobe Vigor (vida), Fôlego, Força ou Destreza (dano).
- Ao morrer, toda a Saudade fica numa mancha no chão. Encoste nela para recuperar.
- Morrer de novo antes disso apaga a mancha anterior.
- O progresso fica salvo no navegador. "Continuar", na tela inicial, volta ao último Candeeiro.
- O menu do Candeeiro deixa enfrentar de novo os chefes já vencidos, sem perder o progresso e sem repetir a recompensa.
- Para apagar tudo, escolha "Novo jogo" na tela inicial e confirme.
- As jangadas da orla, e a opção "Viajar" de qualquer Candeeiro, levam aos Candeeiros já acesos.

## Mapa

```
Maceió
  Recife Emerso -- Praia da Pajuçara (começo) -- Orla de Maceió (Candeeiro) -- Quebra-Mar -- Pouso do Candeeiro
                                                                                   |
                                                                          Mercado do Jaraguá
     encosto da cadeira gigante, na Orla:  Alto da Cadeira (O Sentado)
Sertão
  Pouso do Candeeiro -- Chão Rachado -- Garganta de Sal -- Vereda dos Espinhos -- Casa de Farinha -- Cacimba Funda
     topo da Garganta:  Alto do Sol Preto (porta do Vaqueiro e atalho para o Pouso)
     meio da Garganta:  Salina Branca -- Cemitério de Bois (Candeeiro) -- Caixa-d'Água Seca
     fundo da Cacimba:  Gruta dos Ossos -- Mina de Gesso     e, para o outro lado, o Velho Chico

Velho Chico
  Margem que Sobe (Candeeiro) -- Barcos nas Árvores -- Leito Contrário (Candeeiro, porta da Carranca) -- Igreja Afundada
     alto dos Barcos:   Ninhal das Garças
     fundo da Igreja, com o Mergulho:  Galeria Inundada -- Cachoeira ao Contrário -- Estaleiro dos Afogados
                                                                  |
Amazônia                                                          |
  Raiz da Sumaúma (Candeeiro) -- Mata das Vozes -- Igarapé Suspenso -- Copa das Vozes -- Clareira do Gravador (Candeeiro)
                                        |
                                  Maloca Vazia
  porta da Clareira, com a Voz Emprestada:  Sala da Escuta -- Trilha que Repete -- Oco da Sumaúma -- Pontes de Cipó
     -- Acampamento do Pesquisador (Candeeiro, porta do Coletor) -- Paredão de Raízes (pede a Escalada)
                                                                                  |
Pantanal                                                                          |
  Cheia que Não Baixa (Candeeiro) -- Corixo das Duas Sombras -- Ninho do Tuiuiú -- Baía Funda -- Capão das Sombras (Candeeiro)
                                         porta: Casa sobre a Água
     -- Comporta Velha (pede a Sombra Atrasada) -- Fazenda Alagada -- Pousada da Onça (Candeeiro, porta da Guia)
     -- Travessia da Boiada (pede o Passo Avesso)
```

No Velho Chico, a água rasa empurra para um lado, para e inverte. As colunas de água que sobem carregam o jogador para o alto.

O chefe, o Vaqueiro de Couro Vivo, fica atrás da porta no Alto do Sol Preto e dá o Salto Duplo.

A Carranca espera na proa do Leito Contrário e dá o Mergulho, que deixa nadar na água funda. Sem ele, o corpo só boia.

O Sentado, no alto da cadeira gigante da orla, é opcional e dá um Frasco de Luz a mais.

O Coletor de Vozes fica atrás da porta no Acampamento do Pesquisador e dá a Escalada. Agarrar-se gasta fôlego, e subir gasta mais.

A Guia de Duas Sombras fica atrás da porta na Pousada da Onça e dá o Passo Avesso: a esquiva vai mais longe, vale uma vez no ar e atravessa golpes e grades de sombra.

No Pantanal, as folhas de vitória-régia afundam com quem fica parado em cima delas.

A Cartógrafa entrega o mapa do jogo, que mostra as salas visitadas, e vende o contorno das regiões. Ele é montado sozinho a partir das saídas das salas, em `src/world/atlas.ts`.

As salas são desenhadas em texto em `src/world/rooms.ts`, com a legenda dos símbolos no próprio arquivo.
Cair num abismo tira 25 de vida e devolve o jogador ao último chão firme.

Os números ficam em `PLAYER` (`src/entities/Player.ts`), `HOST` (`src/entities/Host.ts`), `ESPINHEIRO_STATS` (`src/entities/Espinheiro.ts`), `PORTEIRO_STATS` (`src/entities/Porteiro.ts`), `REMEIRO_STATS` (`src/entities/Remeiro.ts`), `VOADORES` (`src/entities/Voador.ts`), `RIVER` (`src/world/River.ts`), `PARRY` (`src/entities/Enemy.ts`), `BOSS` (`src/entities/Vaqueiro.ts`), `CARRANCA_STATS` (`src/entities/Carranca.ts`), `SENTADO_STATS` (`src/entities/Sentado.ts`), `COLETOR_STATS` (`src/entities/Coletor.ts`), `GUIA_STATS` e `ONCA_STATS` (`src/entities/Guia.ts`), `CAPIVARA_STATS` (`src/entities/Capivara.ts`), `JACARE_STATS` (`src/entities/Jacare.ts`), `BOSSES` (`src/entities/Boss.ts`), `src/systems/Weapons.ts` e `src/systems/Progress.ts`.

## Estrutura

- `src/main.ts`: configuração do jogo (tela de 640x360, com posições e física em unidades de 320x180)
- `src/input/Controls.ts`: teclado, controle e toque numa única leitura
- `src/entities/`: jogador e inimigos
- `src/audio/`: efeitos e músicas originais, criados por código ao abrir o jogo
- `arte/`: programas em Python (numpy e Pillow) que pintam o jogo e gravam em `src/art/imagens/`. Para refazer: `cd arte && python3 maceio.py && python3 regioes.py && python3 pantanal.py && python3 gente.py && python3 criaturas.py && python3 cenario.py && python3 enfeites.py && python3 chefes.py && python3 virada.py && python3 menu.py` (o `menu.py` usa os desenhos das armas, então vem por último). O contorno do Brasil em `mapa.json` vem do Natural Earth, de domínio público
- `src/art/`: imagens prontas e os nomes dos quadros de cada uma
- `src/world/`: salas, moradores de Maceió, correntezas, céu, luz e escuridão
- `src/systems/`: Saudade, níveis, armas, itens e salvamento
- `src/ui/`: barras, menus e caixa de diálogo
- `src/scenes/`: tela inicial, cena de abertura e jogo

Em desenvolvimento, abrir o endereço com `#jogo` no fim pula a tela inicial.

As letras são Cinzel e Alegreya Sans, ambas com licença SIL Open Font License.
