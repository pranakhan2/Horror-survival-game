/** The hymn still going on at the ring of stones: voices without words, each a little off from the next. */
import { choir } from '../effects/instruments';
import { GlidingParameter } from '../envelope';
import { connectInSeries, type Patch } from '../patch';
import { Wanderer } from '../random';
import type { AmbienceLayer } from './layer';
import type { Mood } from './mood';

const GLIDE_SECONDS = 2.5;
/** A chord that is almost A minor: the third is sour, the fifth is wide, and a tritone sits where nothing should. */
const WRONG_CHORD_HERTZ = [110, 134.5, 157.5, 168.6, 227];
const LOUDEST_LEVEL = 0.5;
/** Beyond this nearness (0..1) the choir can be heard at all. */
const AUDIBLE_FROM = 0.08;
/** The mouth drifts between "oh" and "ah". */
const FIRST_FORMANT_HERTZ = { closed: 430, open: 680 };
const SECOND_FORMANT_HERTZ = { closed: 790, open: 1120 };
/** Singers drift up to this far from their note, each at their own pace. */
const DRIFT_CENTS = 45;

export class ChoirLayer implements AmbienceLayer {
  private readonly vowel = new Wanderer(3, 9);
  private readonly swell = new Wanderer(4, 11);
  private readonly drifts: readonly { wanderer: Wanderer; centre: number; detune: GlidingParameter }[];
  private readonly level: GlidingParameter;
  private readonly firstFormant: GlidingParameter | null;
  private readonly secondFormant: GlidingParameter | null;

  constructor(patch: Patch) {
    const level = patch.gain(0);
    connectInSeries(level, patch.output);
    const { singers, formants } = choir(patch, level, WRONG_CHORD_HERTZ, patch.context.currentTime);

    this.level = new GlidingParameter(level.gain, GLIDE_SECONDS, 0);
    this.drifts = singers.map((singer) => ({
      wanderer: new Wanderer(3, 12),
      centre: singer.detune.value,
      detune: new GlidingParameter(singer.detune, GLIDE_SECONDS, singer.detune.value),
    }));
    const [first, second] = formants;
    this.firstFormant = first ? new GlidingParameter(first.frequency, GLIDE_SECONDS, FIRST_FORMANT_HERTZ.closed) : null;
    this.secondFormant = second ? new GlidingParameter(second.frequency, GLIDE_SECONDS, SECOND_FORMANT_HERTZ.closed) : null;
  }

  update(mood: Mood, elapsedSeconds: number, now: number): void {
    const nearness = Math.max(0, (mood.nearRitualSite - AUDIBLE_FROM) / (1 - AUDIBLE_FROM));
    const swell = 0.55 + 0.45 * this.swell.advance(elapsedSeconds);
    this.level.glideTo(LOUDEST_LEVEL * Math.pow(nearness, 1.6) * swell, now);
    if (nearness === 0) return;

    const openness = this.vowel.advance(elapsedSeconds);
    this.firstFormant?.glideTo(FIRST_FORMANT_HERTZ.closed + (FIRST_FORMANT_HERTZ.open - FIRST_FORMANT_HERTZ.closed) * openness, now);
    this.secondFormant?.glideTo(SECOND_FORMANT_HERTZ.closed + (SECOND_FORMANT_HERTZ.open - SECOND_FORMANT_HERTZ.closed) * openness, now);
    for (const { wanderer, centre, detune } of this.drifts) {
      detune.glideTo(centre + (wanderer.advance(elapsedSeconds) - 0.5) * 2 * DRIFT_CENTS, now);
    }
  }
}
