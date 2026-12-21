# Metroidvania Avesso

Metroidvania 2D em pixel art para navegador, no celular e no PC, com suporte a controle externo.
Feito com [Phaser](https://phaser.io), TypeScript e Vite.

Por enquanto há só uma sala de teste, com formas simples, para validar o combate e os controles.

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
| Trocar de arma | Q               | RB / R1                       | Botão `⇄`      |
| Descansar | E, perto do Candeeiro | Y / Triângulo               | Botão `☼`      |

## Combate

- Atacar e esquivar gastam fôlego (barra verde), que volta depois de um instante sem agir.
- A esquiva ignora dano durante boa parte do rolamento.
- O Hospedeiro mostra `!` antes de atacar. O tempo do aviso varia, e só o machado o interrompe nessa hora.
- Descansar no Candeeiro recupera tudo, mas traz os inimigos de volta. Ao morrer, você renasce nele.

## Armas

| Arma    | Estilo                                   | Dano cresce com  |
| ------- | ---------------------------------------- | ---------------- |
| Espada  | Rápida e equilibrada                     | Força e Destreza |
| Machado | Lento, caro e forte; interrompe ataques  | Força            |
| Lança   | Longo alcance, golpe estreito            | Destreza         |

O jogo começa com a espada. As outras duas estão nas plataformas da sala.

## Saudade e níveis

- Cada inimigo vencido deixa Saudade. No Candeeiro, ela sobe Vigor (vida), Fôlego, Força ou Destreza (dano).
- Ao morrer, toda a Saudade fica numa mancha no chão. Encoste nela para recuperar.
- Morrer de novo antes disso apaga a mancha anterior.
- O progresso ainda não é salvo: recarregar a página recomeça do zero.

Os números ficam em `PLAYER` (`src/entities/Player.ts`), `HOST` (`src/entities/Host.ts`), `src/systems/Weapons.ts` e `src/systems/Progress.ts`.

## Estrutura

- `src/main.ts`: configuração do jogo (resolução base de 320x180)
- `src/input/Controls.ts`: teclado, controle e toque numa única leitura
- `src/entities/`: jogador e inimigos
- `src/systems/`: Saudade, níveis e atributos
- `src/ui/`: barras e menu do Candeeiro
- `src/scenes/`: cenas do jogo
