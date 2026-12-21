# Metroidvania Avesso

Metroidvania 2D em pixel art para navegador, no celular e no PC, com suporte a controle externo.
Feito com [Phaser](https://phaser.io), TypeScript e Vite.

Por enquanto há só uma sala de teste para validar tela, física e controles.

## Rodar

```sh
npm install
npm run dev
```

O terminal mostra um endereço "Network": abra-o no celular, na mesma rede Wi-Fi, para testar o toque.
`npm run build` gera a versão final em `dist/`.

## Controles

| Ação  | Teclado            | Controle            | Celular        |
| ----- | ------------------ | ------------------- | -------------- |
| Andar | Setas ou A/D       | Direcional/analógico | Botões `<` `>` |
| Pular | Espaço, W ou cima  | A / X               | Botão `^`      |

## Estrutura

- `src/main.ts`: configuração do jogo (resolução base de 320x180)
- `src/input/Controls.ts`: teclado, controle e toque numa única leitura
- `src/scenes/`: cenas do jogo
