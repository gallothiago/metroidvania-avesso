export const ARARA = 'arara-oca';
export const PIRANHA = 'piranha';
/** As duas criaturas que não pisam no chão usam os mesmos quadros. */
export const VoadorFrames = { move: [0, 1, 2, 3], windup: [4, 5], strike: 6, hurt: 7 };
export const AmazoniaProps = { root: 'raiz-de-sumauma', fern: 'samambaia', mushroom: 'cogumelo', recorder: 'gravador', tent: 'barraca', horn: 'poste-de-corneta' } as const;
/** Quadros na ordem em que arte/chefes.py pinta. */
export const COLETOR = 'coletor';
export const ColetorFrames = { walk: [0, 1, 2, 3], poleUp: 4, pole: 5, breathe: 6, shout: 7, listen: 8, hang: 9, stunned: 10 } as const;
