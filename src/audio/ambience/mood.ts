/** Turns the game's plain conditions into the handful of feelings the ambience layers respond to. */
import type { AudioConditions } from '../conditions';
import { clampToUnit } from '../random';

export interface Mood {
  /** 0 in full day, 1 in full night, gliding through dusk and dawn. */
  night: number;
  nearSea: number;
  nearRitualSite: number;
  /** 0 while sanity is above half, rising to 1 as the last of it goes. */
  unease: number;
  sanity: number;
  indoors: boolean;
  inCombat: boolean;
  inMarsh: boolean;
  /** Standing still; the island seems a little louder when you stop to listen. */
  listening: boolean;
}

const DAWN_BEGINS_HOUR = 5;
const DAWN_ENDS_HOUR = 7.5;
const DUSK_BEGINS_HOUR = 17.5;
const DUSK_ENDS_HOUR = 20;
/** Below this the world begins to sound wrong. */
const UNEASE_BEGINS_AT_SANITY = 0.5;

export function createMood(): Mood {
  return {
    night: 0, nearSea: 0, nearRitualSite: 0, unease: 0, sanity: 1, indoors: false, inCombat: false, inMarsh: false, listening: false,
  };
}

/** Rewrites the mood in place, so that the control loop allocates nothing. */
export function readMood(conditions: AudioConditions, mood: Mood): void {
  mood.night = nightness(conditions.hourOfDay);
  mood.nearSea = clampToUnit(conditions.nearSea);
  mood.nearRitualSite = clampToUnit(conditions.nearRitualSite);
  mood.sanity = clampToUnit(conditions.sanity);
  mood.unease = clampToUnit((UNEASE_BEGINS_AT_SANITY - conditions.sanity) / UNEASE_BEGINS_AT_SANITY);
  mood.indoors = conditions.indoors;
  mood.inCombat = conditions.inCombat;
  mood.inMarsh = conditions.terrainUnderfoot === 'marsh' && !conditions.indoors;
  mood.listening = !conditions.moving;
}

function nightness(hourOfDay: number): number {
  const hour = ((hourOfDay % 24) + 24) % 24;
  if (hour < 12) return 1 - clampToUnit((hour - DAWN_BEGINS_HOUR) / (DAWN_ENDS_HOUR - DAWN_BEGINS_HOUR));
  return clampToUnit((hour - DUSK_BEGINS_HOUR) / (DUSK_ENDS_HOUR - DUSK_BEGINS_HOUR));
}
