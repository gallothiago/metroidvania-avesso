# Metroidvania Avesso

Metroidvania 2D em pixel art para navegador, no celular e no PC, com suporte a controle externo.
Feito com [Phaser](https://phaser.io), TypeScript e Vite.

O jogo abre numa tela inicial e conta a história de abertura em cinco quadros. O refúgio é a orla de Maceió, com forja, loja e viagem de jangada. Além dela há o Sertão, com sete salas e o primeiro chefe, e o Velho Chico, com quatro salas e a segunda chefe. São quatro tipos de inimigo. A arte é pixel art sombria, toda desenhada por código em `src/art/`.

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
| Aparar  | L ou clique direito   | LT ou RT / L2 ou R2           | Botão `◊`      |
| Descer da plataforma fina | Baixo + pular | Baixo + pular           | Botão `v`      |
| Trocar de arma | Q, ou 1, 2 e 3  | RB / R1                       | Botão `⇄`      |
| Frasco de Luz | F                | LB / L1                       | Botão `+`      |
| Som ligado ou mudo | M ou clique no ícone  | Não tem                       | Ícone no alto  |
| Menu do personagem | Tab, I, Esc ou clique no ícone `≡` | Start | Ícone `≡` no alto |
| Mapa    | N ou clique no ícone  | Select / Share                | Ícone no alto  |
| Nadar (com o Mergulho) | Cima e baixo, ou espaço para subir | Direcional ou analógico | Botões `^` e `v` |
| Interagir (descansar, falar, abrir, viajar) | E | Y / Triângulo               | Botão `☼`      |

## Combate

- Atacar e esquivar gastam fôlego (barra verde), que volta depois de um instante sem agir.
- A esquiva ignora dano durante boa parte do rolamento.
- Aparar funciona só nos primeiros 200 ms do gesto, e segurar o botão não ajuda. Errar a hora deixa você exposto.
- O `!` fica dourado e maior pouco antes do golpe: é a hora de aparar. Quem é aparado fica tonto, e o golpe seguinte dá o dobro de dano.
- Dá para aparar o golpe do Hospedeiro e do Porteiro, o laço e a investida do Vaqueiro e os espinhos, que voltam contra o Espinheiro.
- O Hospedeiro mostra `!` antes de atacar. O tempo do aviso varia, e só o machado o interrompe nessa hora.
- O Espinheiro não sai do lugar, mas cospe espinhos de longe. Dá para desviar, esquivar ou cortar o espinho no ar, e qualquer golpe interrompe o disparo.
- O Porteiro bloqueia pela frente com uma porta. Ataque pelas costas, espere ele errar o golpe ou abra a guarda com o machado.
- A Carranca morde (apare ou role), cospe gotas (aparadas, voltam contra ela), enche a arena (suba numa plataforma) e mergulha para sair embaixo de você (saia de cima das bolhas).
- O Remeiro dá dois golpes seguidos com o remo. Aparar qualquer um deles interrompe a sequência.
- São três Frascos de Luz (há um quarto escondido), que curam 45 cada. Ser atingido antes do fim do gole interrompe a cura.
- Descansar no Candeeiro recupera tudo, inclusive os frascos, mas traz os inimigos de volta. Ao morrer, você renasce no último em que descansou.

## Armas

| Arma    | Estilo                                   | Dano cresce com  |
| ------- | ---------------------------------------- | ---------------- |
| Espada  | Rápida e equilibrada                     | Força e Destreza |
| Machado | Lento, caro e forte; interrompe ataques  | Força            |
| Lança   | Longo alcance, golpe estreito            | Destreza         |

Na fase de testes, as três já vêm liberadas (`TEST_ALL_WEAPONS` em `src/systems/Progress.ts`).
Com `false`, o jogo começa só com a espada, e as outras aparecem no Sertão.

## Personagem e itens

- O menu do personagem tem atributos, armas, itens, memórias e sistema (som, controles e volta à tela inicial). O jogo fica parado enquanto ele está aberto.
- Amuletos mudam o personagem. Dá para usar dois ao mesmo tempo: três são vendidos em Maceió e dois estão escondidos no Velho Chico.
- Inimigos às vezes deixam Fragmentos do Avesso. Com eles e Saudade, a Ferreira melhora cada arma até o nível 5, com 12% de dano a mais por nível.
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
Praia da Pajuçara (começo) ---> Orla de Maceió (Candeeiro) ---> Pouso do Candeeiro

Alto do Sol Preto  <---  Garganta de Sal (topo)
      |                        ^
   (atalho)                    |
      v                        |
Pouso do Candeeiro ---> Chão Rachado ---> Garganta de Sal (base) ---> Vereda dos Espinhos
                                                                             |
                                                                             v
                                              Cacimba Funda <--- Casa de Farinha (Candeeiro)
                                                    |
                                                    v
                     Velho Chico:  Margem que Sobe (Candeeiro) ---> Barcos nas Árvores ---> Leito Contrário (Candeeiro) ---> Igreja Afundada
```

No Velho Chico, a água rasa empurra para um lado, para e inverte. As colunas de água que sobem carregam o jogador para o alto.

O chefe, o Vaqueiro de Couro Vivo, fica atrás da porta no Alto do Sol Preto e dá o Salto Duplo.

A Carranca espera na proa do Leito Contrário e dá o Mergulho, que deixa nadar na água funda. Sem ele, o corpo só boia.

A Cartógrafa entrega o mapa do jogo, que mostra as salas visitadas, e vende o contorno das regiões. Ele é montado sozinho a partir das saídas das salas, em `src/world/atlas.ts`.

As salas são desenhadas em texto em `src/world/rooms.ts`, com a legenda dos símbolos no próprio arquivo.
Cair num abismo tira 25 de vida e devolve o jogador ao último chão firme.

Os números ficam em `PLAYER` (`src/entities/Player.ts`), `HOST` (`src/entities/Host.ts`), `ESPINHEIRO_STATS` (`src/entities/Espinheiro.ts`), `PORTEIRO_STATS` (`src/entities/Porteiro.ts`), `REMEIRO_STATS` (`src/entities/Remeiro.ts`), `RIVER` (`src/world/River.ts`), `PARRY` (`src/entities/Enemy.ts`), `BOSS` (`src/entities/Vaqueiro.ts`), `CARRANCA_STATS` (`src/entities/Carranca.ts`), `BOSSES` (`src/entities/Boss.ts`), `src/systems/Weapons.ts` e `src/systems/Progress.ts`.

## Estrutura

- `src/main.ts`: configuração do jogo (resolução base de 320x180)
- `src/input/Controls.ts`: teclado, controle e toque numa única leitura
- `src/entities/`: jogador e inimigos
- `src/audio/`: efeitos e músicas originais, criados por código ao abrir o jogo
- `src/art/`: pixel art desenhada por código
- `src/world/`: salas, moradores de Maceió, correntezas, céu, luz e escuridão
- `src/systems/`: Saudade, níveis, armas, itens e salvamento
- `src/ui/`: barras, menus e caixa de diálogo
- `src/scenes/`: tela inicial, história de abertura e jogo

Em desenvolvimento, abrir o endereço com `#jogo` no fim pula a tela inicial.
