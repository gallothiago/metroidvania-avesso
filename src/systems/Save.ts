import type { RoomId } from '../world/rooms';
import { DIFFICULTIES, setDifficulty } from './Difficulty';
import { Progress } from './Progress';
import type { PowerId } from './Powers';
import type { WeaponId } from './Weapons';

const KEY = 'metroidvania-avesso:save';
const VERSION = 1;

/** Armas que se juntaram a outras quando passaram de dezoito para quinze. */
const MERGED: Record<string, WeaponId> = { facao: 'faca', alfaia: 'marreta', enxada: 'borduna' };
const currentWeapon = (id: string): WeaponId => MERGED[id] ?? (id as WeaponId);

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
  setDifficulty(progress.difficulty);
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (data?.version !== VERSION) return progress;
    progress.saudade = data.saudade;
    Object.assign(progress.points, data.points);
    progress.shortcutOpen = data.shortcutOpen;
    progress.stain = data.stain;
    // Campos que não existiam nos primeiros salvamentos.
    progress.defeatedBosses.push(...(data.defeatedBosses ?? (data.vaqueiroDefeated ? ['vaqueiro'] : [])));
    progress.doubleJump = data.doubleJump ?? false;
    progress.lampRoom = data.lampRoom ?? 'pouso';
    if (data.starter) {
      progress.starter = data.starter;
      progress.weapons.push(...new Set<WeaponId>(data.weapons.map(currentWeapon)));
      progress.equipped = currentWeapon(data.equipped);
      const spare = data.spare ? currentWeapon(data.spare) : null;
      progress.spare = spare === progress.equipped ? (progress.weapons.find((id) => id !== spare) ?? null) : spare;
    }
    progress.memories.push(...(data.memories ?? []));
    progress.lamps.push(...(data.lamps ?? [progress.lampRoom]).filter((room: RoomId) => !progress.lamps.includes(room)));
    progress.dive = data.dive ?? false;
    progress.climb = data.climb ?? false;
    progress.step = data.step ?? false;
    progress.hasMap = data.hasMap ?? false;
    progress.maps.push(...(data.maps ?? []));
    progress.visited.push(...(data.visited ?? progress.lamps));
    progress.fragments = data.fragments ?? 0;
    for (const [old, level] of Object.entries<number>(data.weaponLevels ?? {})) {
      const id = currentWeapon(old);
      progress.weaponLevels[id] = Math.max(progress.weaponLevels[id], level);
    }
    progress.amulets.push(...(data.amulets ?? []));
    progress.wornAmulets.push(...(data.wornAmulets ?? []));
    progress.powers.push(...(data.powers ?? []));
    (data.heldPowers ?? []).forEach((id: PowerId | null, slot: number) => (progress.heldPowers[slot] = id));
    progress.visits = data.visits ?? 0;
    progress.opened.push(...(data.opened ?? []));
    if (data.difficulty in DIFFICULTIES) progress.difficulty = data.difficulty;
    setDifficulty(progress.difficulty);
    // Jogos da fase de testes, com as três armas liberadas, voltam à Ferreira para escolher uma.
    if (!progress.starter && progress.lampRoom !== 'orla') progress.lampRoom = 'orla';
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
