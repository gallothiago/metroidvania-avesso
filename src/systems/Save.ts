import { Progress } from './Progress';

const KEY = 'metroidvania-avesso:save';
const VERSION = 1;

/** Grava o progresso neste navegador. Se ele bloquear o armazenamento, o jogo segue sem salvar. */
export function saveProgress(p: Progress): void {
  const { saudade, points, weapons, equipped, shortcutOpen, stain } = p;
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: VERSION, saudade, points, weapons, equipped, shortcutOpen, stain }));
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
    progress.weapons.splice(0, Infinity, ...data.weapons);
    progress.equipped = data.equipped;
    progress.shortcutOpen = data.shortcutOpen;
    progress.stain = data.stain;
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
