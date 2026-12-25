/**
 * Unease that grows with the walk to the house: two high notes too close together, and
 * under them a low one that throbs. It arrives so slowly that it is only noticed when it stops.
 */
import { GlidingParameter } from '../envelope';
import { connectInSeries, type Patch } from '../patch';
import { Wanderer } from '../random';
import type { AmbienceLayer } from './layer';
import type { Mood } from './mood';

const GLIDE_SECONDS = 2.5;
/** D and the E flat pressed against it, two octaves up; at home in the music's key, and at odds with it. */
const HIGH_NOTES_HERTZ = [587.3, 622.3] as const;
const LOW_NOTES_HERTZ = [73.4, 74.6] as const;
const HIGH_LEVEL = 0.009;
const LOW_LEVEL = 0.028;
/** Lets the low notes be heard on a tablet's small speakers without making them bright. */
const LOW_BRIGHTNESS_HERTZ = 420;

export class DreadLayer implements AmbienceLayer {
  private readonly trembling = new Wanderer(3, 9);
  private readonly highLevel: GlidingParameter;
  private readonly lowLevel: GlidingParameter;

  constructor(patch: Patch) {
    const now = patch.context.currentTime;
    const high = patch.gain(0);
    for (const frequencyHertz of HIGH_NOTES_HERTZ) patch.oscillator('sine', frequencyHertz, now).connect(high);
    high.connect(patch.output);
    const low = patch.gain(0);
    const brightness = patch.filter('lowpass', LOW_BRIGHTNESS_HERTZ);
    for (const frequencyHertz of LOW_NOTES_HERTZ) patch.oscillator('sawtooth', frequencyHertz, now).connect(brightness);
    connectInSeries(brightness, low, patch.output);
    this.highLevel = new GlidingParameter(high.gain, GLIDE_SECONDS, 0);
    this.lowLevel = new GlidingParameter(low.gain, GLIDE_SECONDS, 0);
  }

  update({ dread }: Mood, elapsedSeconds: number, now: number): void {
    const trembling = 0.6 + 0.4 * this.trembling.advance(elapsedSeconds);
    // The low notes come first; the high ones only once the unease is well established.
    this.lowLevel.glideTo(LOW_LEVEL * dread, now);
    this.highLevel.glideTo(HIGH_LEVEL * dread * dread * trembling, now);
  }
}
