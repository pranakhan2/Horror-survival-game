/** Which sounds answer each kind of omen, and where they come from. */
import type { GridPoint } from '../core/grid';
import type { Omen, OmenKind } from '../sim/events';
import type { SoundName } from './effects/sounds';
import { clampToUnit } from './random';
import type { PlayOptions } from './voices';

/** Where a tile is from where the player stands. */
export interface Bearing {
  /** -1 left .. 1 right, as the screen has it. */
  pan: number;
  distanceTiles: number;
}

/** What an omen needs of the soundscape. */
export interface OmenStage {
  play(name: SoundName, options?: PlayOptions): void;
  /** Pushes the music and the weather down, and lets them back slowly. */
  holdBreath(): void;
}

const STINGERS = ['stingerStab', 'stingerSag', 'stingerScrape'] as const satisfies readonly SoundName[];
/** The slam of the door is most of the shock by itself. */
const STINGER_UNDER_A_DOOR = 0.55;
/** How far the second half of a crossing is behind the first, in seconds. */
const SCURRY_ACROSS_SECONDS = 0.36;

/** The sound that belongs to each kind, and the least of it left at any distance (0..1). */
const VOICE: Readonly<Record<OmenKind, { sound: SoundName; farthestLoudness: number }>> = {
  figure_in_fog: { sound: 'presence', farthestLoudness: 0.6 },
  crossing: { sound: 'scurry', farthestLoudness: 0.4 },
  watcher_at_window: { sound: 'windowTap', farthestLoudness: 0.4 },
  shape_in_water: { sound: 'waterSwell', farthestLoudness: 0.4 },
  birds_rise: { sound: 'wingsRise', farthestLoudness: 0.4 },
  lamps_flicker: { sound: 'lampsDip', farthestLoudness: 0.5 },
  door_slams: { sound: 'doorSlam', farthestLoudness: 0.5 },
  // These are made to be heard from far away, and are quiet already.
  distant_cry: { sound: 'longCry', farthestLoudness: 0.8 },
  bell_tolls: { sound: 'churchBell', farthestLoudness: 0.55 },
  footsteps_behind: { sound: 'stepsBehind', farthestLoudness: 0.8 },
  whisper_close: { sound: 'whisperClose', farthestLoudness: 1 },
};

/** Up to here a sound has its full loudness; at the second distance it has lost half of what it can lose. */
const FULL_LOUDNESS_TILES = 4;
const HALF_LOUDNESS_TILES = 12;
/** A whisper has no place in the world, only an ear. */
const AT_THE_EAR = 0.9;

export function loudnessAt(distanceTiles: number, farthestLoudness: number): number {
  const beyond = Math.max(0, distanceTiles - FULL_LOUDNESS_TILES) / (HALF_LOUDNESS_TILES - FULL_LOUDNESS_TILES);
  return farthestLoudness + (1 - farthestLoudness) / (1 + beyond);
}

/** What is only in the mind has hardly any direction, and distance does nothing to it. */
const PAN_LEFT_IN_THE_MIND = 0.25;

/** Returns a function that performs omens. No stinger is heard twice running. */
export function createOmenVoice(stage: OmenStage, bearingOf: (tile: GridPoint) => Bearing | null): (omen: Omen) => void {
  let lastStinger = -1;

  const sting = (options: PlayOptions): void => {
    const others = STINGERS.map((_, index) => index).filter((index) => index !== lastStinger);
    lastStinger = others[Math.floor(Math.random() * others.length)] ?? 0;
    stage.play(STINGERS[lastStinger] ?? 'stingerStab', options);
    stage.holdBreath();
  };

  return ({ kind, tile, towards, intensity, unreal }) => {
    const { sound, farthestLoudness } = VOICE[kind];
    const place: PlayOptions & { pan: number } = placeOf(tile, bearingOf, farthestLoudness);
    if (unreal) Object.assign(place, { pan: place.pan * PAN_LEFT_IN_THE_MIND, loudness: 1, isInTheMind: true });
    if (intensity === 'sharp') sting({ pan: place.pan * 0.5, loudness: kind === 'door_slams' ? STINGER_UNDER_A_DOOR : 1 });
    if (kind === 'whisper_close') place.pan = Math.random() < 0.5 ? -AT_THE_EAR : AT_THE_EAR;
    stage.play(sound, place);
    if (kind === 'crossing' && towards) {
      stage.play(sound, { ...placeOf(towards, bearingOf, farthestLoudness), delaySeconds: SCURRY_ACROSS_SECONDS });
    }
  };
}

function placeOf(tile: GridPoint | null, bearingOf: (tile: GridPoint) => Bearing | null, farthestLoudness: number): { pan: number; loudness: number } {
  const bearing = tile && bearingOf(tile);
  if (!bearing) return { pan: 0, loudness: 1 };
  return { pan: Math.sign(bearing.pan) * clampToUnit(Math.abs(bearing.pan)), loudness: loudnessAt(bearing.distanceTiles, farthestLoudness) };
}
