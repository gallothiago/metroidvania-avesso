import body from '@fontsource/alegreya-sans/files/alegreya-sans-latin-500-normal.woff2?inline';
import bodyBold from '@fontsource/alegreya-sans/files/alegreya-sans-latin-800-normal.woff2?inline';
import title from '@fontsource/cinzel/files/cinzel-latin-700-normal.woff2?inline';

/** Letra dos textos corridos e letra dos títulos. As duas vão dentro do jogo. */
export const BODY = '"Alegreya Sans", sans-serif';
export const TITLE = 'Cinzel, serif';

/** O Phaser desenha o texto uma vez só, então as letras precisam estar prontas antes da primeira tela. */
export async function loadFonts(): Promise<void> {
  const faces = [
    new FontFace('Alegreya Sans', `url(${body})`, { weight: '500' }),
    new FontFace('Alegreya Sans', `url(${bodyBold})`, { weight: '800' }),
    new FontFace('Cinzel', `url(${title})`, { weight: '700' }),
  ];
  // Se a página não deixar, o jogo segue com as letras do aparelho.
  const loaded = await Promise.allSettled(faces.map((face) => face.load()));
  for (const face of loaded) if (face.status === 'fulfilled') document.fonts.add(face.value);
}
