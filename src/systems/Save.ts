import { Progress, TEST_ALL_WEAPONS } from './Progress';

const KEY = 'metroidvania-avesso:save';
const VERSION = 1;

/** Grava o progresso neste navegador. Se ele bloquear o armazenamento, o jogo segue sem salvar. */
export function saveProgress(p: Progress): void {
  const { saudade, points, weapons, equipped, shortcutOpen, stain, vaqueiroDefeated, doubleJump, lampRoom, memories } = p;
  const data = { saudade, points, weapons, equipped, shortcutOpen, stain, vaqueiroDefeated, doubleJump, lampRoom, memories };
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: VERSION, ...data }));
  } catch {
    // Sem armazenamento disponível.
  }
}

export function loadProgress(): Progress {
  const progress = new Progress();
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (data?.version !== VERSION) return progress;
    progress.saudade = data.saudade;
    Object.assign(progress.points, data.points);
    if (!TEST_ALL_WEAPONS) progress.weapons.splice(0, Infinity, ...data.weapons);
    progress.equipped = data.equipped;
    progress.shortcutOpen = data.shortcutOpen;
    progress.stain = data.stain;
    // Campos que não existiam nos primeiros salvamentos.
    progress.vaqueiroDefeated = data.vaqueiroDefeated ?? false;
    progress.doubleJump = data.doubleJump ?? false;
    progress.lampRoom = data.lampRoom ?? 'pouso';
    progress.memories.push(...(data.memories ?? []));
    return progress;
  } catch {
    return new Progress();
  }
}

export function clearProgress(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Sem armazenamento disponível.
  }
}
