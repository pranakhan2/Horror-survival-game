/** The sounds that are not on the island at all: whispering, the player's own heart, a ringing in the ears. */
import { GlidingParameter } from '../envelope';
import { connectInSeries, type Patch } from '../patch';
import { clampToUnit, IrregularTimer, randomBetween } from '../random';
import type { AmbienceLayer, PlaySound } from './layer';
import type { Mood } from './mood';
import { SteadyRhythm } from './rhythm';

/** The heart is heard from here down. */
const HEARTBEAT_BEGINS_AT_SANITY = 0.3;
const SLOWEST_HEARTBEAT_SECONDS = 1.15;
const FASTEST_HEARTBEAT_SECONDS = 0.72;

const TINNITUS_BEGINS_AT_SANITY = 0.18;
const TINNITUS_LEVEL = 0.012;
const TINNITUS_HERTZ = [6120, 6133];
const TINNITUS_GLIDE_SECONDS = 3;

export class MindLayer implements AmbienceLayer {
  private readonly whispers = new IrregularTimer(4, 13);
  private readonly heart = new SteadyRhythm();
  private readonly tinnitusLevel: GlidingParameter;
  private heartStrength = 0;

  constructor(patch: Patch, private readonly play: PlaySound) {
    const level = patch.gain(0);
    for (const frequencyHertz of TINNITUS_HERTZ) {
      patch.oscillator('sine', frequencyHertz, patch.context.currentTime).connect(level);
    }
    connectInSeries(level, patch.output);
    this.tinnitusLevel = new GlidingParameter(level.gain, TINNITUS_GLIDE_SECONDS, 0);
  }

  update(mood: Mood, elapsedSeconds: number, now: number): void {
    const ringing = clampToUnit((TINNITUS_BEGINS_AT_SANITY - mood.sanity) / TINNITUS_BEGINS_AT_SANITY);
    this.tinnitusLevel.glideTo(TINNITUS_LEVEL * ringing, now);
    this.beatHeart(mood, now);

    // The closer to the edge, the faster this timer runs.
    const whispering = mood.unease > 0 && this.whispers.goesOff(elapsedSeconds * (0.5 + 2 * mood.unease));
    if (!whispering) return;
    const side = Math.random() < 0.5 ? -1 : 1;
    this.play('whisperPhrase', { pan: side * randomBetween(0.5, 0.95), loudness: 0.25 + 0.75 * mood.unease });
  }

  private beatHeart(mood: Mood, now: number): void {
    this.heartStrength = clampToUnit((HEARTBEAT_BEGINS_AT_SANITY - mood.sanity) / HEARTBEAT_BEGINS_AT_SANITY);
    if (this.heartStrength === 0) return;
    const pace = SLOWEST_HEARTBEAT_SECONDS + (FASTEST_HEARTBEAT_SECONDS - SLOWEST_HEARTBEAT_SECONDS) * this.heartStrength;
    this.heart.scheduleBeats(now, pace, this.beatOnce);
  }

  private readonly beatOnce = (delaySeconds: number): void => {
    this.play('heartbeat', { delaySeconds, loudness: 0.3 + 0.7 * this.heartStrength });
  };
}
