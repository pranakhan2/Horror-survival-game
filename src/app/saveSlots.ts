/** The five places where the player can keep copies of a game, beside the one that is kept automatically. */
import { type SaveSummary, type SummarisedState, summariseGame } from './savedGame';

export const SLOT_COUNT = 5;
const KEY_PREFIX = 'horror-survival-game/slot';

/** As much of a game as keeping it needs. */
interface KeepableGame {
  readonly state: SummarisedState;
  save(): string;
}

/** What is known of a filled slot. Kept apart from the game itself, which is long. */
export interface SlotDetails {
  /** The player's own name for it, or where he was standing. */
  name: string;
  /** Milliseconds since 1970. */
  savedAt: number;
  summary: SaveSummary;
}

/** One entry per slot, null where it is empty. */
export function listSlots(): (SlotDetails | null)[] {
  return Array.from({ length: SLOT_COUNT }, (_, slot) => {
    try {
      return JSON.parse(window.localStorage.getItem(detailsKey(slot)) ?? 'null') as SlotDetails | null;
    } catch {
      return null;
    }
  });
}

/** Returns false when the browser has no room for it, leaving the slot as it was. */
export function storeInSlot(slot: number, game: KeepableGame, name: string): boolean {
  const details: SlotDetails = { name, savedAt: Date.now(), summary: summariseGame(game.state) };
  try {
    window.localStorage.setItem(gameKey(slot), game.save());
    window.localStorage.setItem(detailsKey(slot), JSON.stringify(details));
    return true;
  } catch {
    return false;
  }
}

/** The saved text of a slot, or null when it is empty. */
export function readSlot(slot: number): string | null {
  return window.localStorage.getItem(gameKey(slot));
}

export function renameSlot(slot: number, name: string): void {
  const details = listSlots()[slot];
  if (details && name.trim() !== '') window.localStorage.setItem(detailsKey(slot), JSON.stringify({ ...details, name: name.trim() }));
}

export function clearSlot(slot: number): void {
  window.localStorage.removeItem(gameKey(slot));
  window.localStorage.removeItem(detailsKey(slot));
}

function gameKey(slot: number): string { return `${KEY_PREFIX}/${slot}/game`; }
function detailsKey(slot: number): string { return `${KEY_PREFIX}/${slot}/details`; }
