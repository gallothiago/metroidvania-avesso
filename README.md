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

## Combate

- Atacar e esquivar gastam fôlego (barra verde), que volta depois de um instante sem agir.
- A esquiva ignora dano durante boa parte do rolamento.
- O Hospedeiro mostra `!` antes de atacar. O tempo do aviso varia, e bater nele nessa hora não o interrompe.
- O Candeeiro recupera tudo, mas traz os inimigos de volta. Ao morrer, você renasce nele.

Os números ficam em `PLAYER` (`src/entities/Player.ts`) e `HOST` (`src/entities/Host.ts`).

## Estrutura

- `src/main.ts`: configuração do jogo (resolução base de 320x180)
- `src/input/Controls.ts`: teclado, controle e toque numa única leitura
- `src/entities/`: jogador e inimigos
- `src/ui/`: barras de vida e fôlego
- `src/scenes/`: cenas do jogo
