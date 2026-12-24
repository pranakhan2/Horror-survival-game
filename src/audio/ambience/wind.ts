/** The wind: a low body of moving air, and a thin whistle that only the gusts bring out. */
import { GlidingParameter } from '../envelope';
import { connectInSeries, type Patch } from '../patch';
import { Wanderer } from '../random';
import type { AmbienceLayer } from './layer';
import type { Mood } from './mood';

const GLIDE_SECONDS = 0.9;
const LOWEST_BODY_HERTZ = 190;
const HIGHEST_BODY_HERTZ = 620;
const LOWEST_WHISTLE_HERTZ = 620;
const HIGHEST_WHISTLE_HERTZ = 1150;
const BODY_LEVEL = 0.13;
const WHISTLE_LEVEL = 0.055;
/** Gust strength below which nothing whistles. */
const WHISTLE_THRESHOLD = 0.45;
const COMBAT_LEVEL = 0.55;
const WALKING_LEVEL = 0.85;
/** How far the wind wanders from the centre of the stereo field. */
const PAN_WIDTH = 0.7;

export class WindLayer implements AmbienceLayer {
  private readonly gust = new Wanderer(2.5, 9);
  private readonly pitch = new Wanderer(4, 13);
  private readonly direction = new Wanderer(8, 25);

  private readonly bodyLevel: GlidingParameter;
  private readonly bodyPitch: GlidingParameter;
  private readonly whistleLevel: GlidingParameter;
  private readonly whistlePitch: GlidingParameter;
  private readonly pan: GlidingParameter;

  constructor(patch: Patch) {
    const now = patch.context.currentTime;
    const position = patch.panner(0);
    const bodyFilter = patch.filter('bandpass', LOWEST_BODY_HERTZ, 0.8);
    const bodyGain = patch.gain(0);
    connectInSeries(patch.noise('pink', now), bodyFilter, bodyGain, position);
    const whistleFilter = patch.filter('bandpass', LOWEST_WHISTLE_HERTZ, 11);
    const whistleGain = patch.gain(0);
    connectInSeries(patch.noise('pink', now), whistleFilter, whistleGain, position);
    position.connect(patch.output);

    this.bodyLevel = new GlidingParameter(bodyGain.gain, GLIDE_SECONDS, 0);
    this.bodyPitch = new GlidingParameter(bodyFilter.frequency, GLIDE_SECONDS, LOWEST_BODY_HERTZ);
    this.whistleLevel = new GlidingParameter(whistleGain.gain, GLIDE_SECONDS, 0);
    this.whistlePitch = new GlidingParameter(whistleFilter.frequency, GLIDE_SECONDS, LOWEST_WHISTLE_HERTZ);
    this.pan = new GlidingParameter(position.pan, GLIDE_SECONDS, 0);
  }

  update(mood: Mood, elapsedSeconds: number, now: number): void {
    const gust = this.gust.advance(elapsedSeconds);
    const pitch = 0.6 * this.pitch.advance(elapsedSeconds) + 0.4 * gust;
    const strength = (mood.inCombat ? COMBAT_LEVEL : 1) * (mood.listening ? 1 : WALKING_LEVEL);
    const whistling = Math.max(0, (gust - WHISTLE_THRESHOLD) / (1 - WHISTLE_THRESHOLD));

    this.bodyLevel.glideTo(BODY_LEVEL * strength * (0.4 + 0.6 * gust), now);
    this.bodyPitch.glideTo(LOWEST_BODY_HERTZ + (HIGHEST_BODY_HERTZ - LOWEST_BODY_HERTZ) * pitch, now);
    this.whistleLevel.glideTo(WHISTLE_LEVEL * strength * whistling * (0.6 + 0.4 * mood.night), now);
    this.whistlePitch.glideTo(LOWEST_WHISTLE_HERTZ + (HIGHEST_WHISTLE_HERTZ - LOWEST_WHISTLE_HERTZ) * pitch, now);
    this.pan.glideTo((this.direction.advance(elapsedSeconds) - 0.5) * PAN_WIDTH, now);
  }
}
