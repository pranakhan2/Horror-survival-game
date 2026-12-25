/** The full catalogue of one-shot sounds, by name. */
import { COMBAT_SOUNDS } from './combat';
import { DEVICE_SOUNDS } from './devices';
import { ENDING_SOUNDS } from './endings';
import { ENVIRONMENT_SOUNDS } from './environment';
import { FOOTSTEP_SOUNDS } from './footsteps';
import { HANDLING_SOUNDS } from './handling';
import { OMEN_SOUNDS } from './omens';
import type { SoundDefinition } from './soundDefinition';
import { STORY_SOUNDS } from './story';

const CATALOGUE = {
  ...FOOTSTEP_SOUNDS,
  ...HANDLING_SOUNDS,
  ...COMBAT_SOUNDS,
  ...STORY_SOUNDS,
  ...DEVICE_SOUNDS,
  ...ENVIRONMENT_SOUNDS,
  ...ENDING_SOUNDS,
  ...OMEN_SOUNDS,
} as const;

export type SoundName = keyof typeof CATALOGUE;

export const SOUNDS: Readonly<Record<SoundName, SoundDefinition>> = CATALOGUE;
export const SOUND_NAMES = Object.keys(CATALOGUE) as SoundName[];
