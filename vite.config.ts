import { defineConfig } from 'vite';

export default defineConfig({
  // Caminhos relativos, para o jogo funcionar em qualquer subpasta (ex.: GitHub Pages).
  base: './',
  // O Phaser sozinho passa do limite padrão de aviso (500 kB).
  build: { chunkSizeWarningLimit: 2000 },
});
