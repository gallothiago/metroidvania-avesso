import type { RoomId } from '../world/rooms';
import { Progress, TEST_ALL_WEAPONS } from './Progress';

const KEY = 'metroidvania-avesso:save';
const VERSION = 1;

/** Grava o progresso neste navegador. Se ele bloquear o armazenamento, o jogo segue sem salvar. */
export function saveProgress(p: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: VERSION, ...p }));
  } catch {
    // Sem armazenamento disponível.
  }
}

/** Há um jogo para continuar? */
export function hasSave(): boolean {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null')?.version === VERSION;
  } catch {
    return false;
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
    progress.defeatedBosses.push(...(data.defeatedBosses ?? (data.vaqueiroDefeated ? ['vaqueiro'] : [])));
    progress.doubleJump = data.doubleJump ?? false;
    progress.lampRoom = data.lampRoom ?? 'pouso';
    progress.memories.push(...(data.memories ?? []));
    progress.lamps.push(...(data.lamps ?? [progress.lampRoom]).filter((room: RoomId) => !progress.lamps.includes(room)));
    progress.dive = data.dive ?? false;
    progress.hasMap = data.hasMap ?? false;
    progress.maps.push(...(data.maps ?? []));
    progress.visited.push(...(data.visited ?? progress.lamps));
    progress.fragments = data.fragments ?? 0;
    Object.assign(progress.weaponLevels, data.weaponLevels);
    progress.amulets.push(...(data.amulets ?? []));
    progress.wornAmulets.push(...(data.wornAmulets ?? []));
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
