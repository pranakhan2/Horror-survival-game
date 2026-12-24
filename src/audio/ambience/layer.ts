/** One strand of the ambience: something continuous, or something that happens now and then. */
import type { PlayOptions } from '../voices';
import type { SoundName } from '../effects/sounds';
import type { Mood } from './mood';

export interface AmbienceLayer {
  /** Called a few times a second to steer the layer towards the mood. */
  update(mood: Mood, elapsedSeconds: number, now: number): void;
}

/** Plays a one-shot sound; how the occasional layers make themselves heard. */
export type PlaySound = (name: SoundName, options?: PlayOptions) => void;
