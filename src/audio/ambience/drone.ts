/** The drone: barely a sound by day; by night, and near the ring of stones, the ground itself seems to hum. */
import { GlidingParameter } from '../envelope';
import { connectInSeries, type Patch } from '../patch';
import { clampToUnit, Wanderer } from '../random';
import type { AmbienceLayer } from './layer';
import type { Mood } from './mood';

const GLIDE_SECONDS = 4;
const FUNDAMENTAL_HERTZ = 55;
/** Partner tones beat slowly against the fundamental; the octaves are what a tablet speaker can actually play. */
const TONES = [
  { ratio: 1, type: 'triangle', level: 0.5 },
  { ratio: 1.008, type: 'triangle', level: 0.45 },
  { ratio: 2.004, type: 'sawtooth', level: 0.16 },
] as const satisfies readonly { ratio: number; type: OscillatorType; level: number }[];
/** An interval of three whole tones, long avoided in church music; it comes up only near the ring. */
const TRITONE_RATIO = 2.84;

const DAY_LEVEL = 0.032;
const NIGHT_ADDS = 0.045;
const RITUAL_ADDS = 0.12;
const DAY_BRIGHTNESS_HERTZ = 130;
const DARK_BRIGHTNESS_HERTZ = 330;
/** The drone sits on A by day, sinks to G at night, and to F by night at the ring: all at home in the music's key of D. */
const NIGHT_DETUNE_CENTS = -200;
const RITUAL_DETUNE_CENTS = -200;

export class DroneLayer implements AmbienceLayer {
  private readonly breathing = new Wanderer(6, 18);
  private readonly level: GlidingParameter;
  private readonly brightness: GlidingParameter;
  private readonly tritoneLevel: GlidingParameter;
  private readonly detunes: readonly GlidingParameter[];

  constructor(patch: Patch) {
    const now = patch.context.currentTime;
    const brightness = patch.filter('lowpass', DAY_BRIGHTNESS_HERTZ);
    const level = patch.gain(0);
    connectInSeries(brightness, level, patch.output);

    const oscillators = TONES.map(({ ratio, type, level: toneLevel }) => {
      const tone = patch.oscillator(type, FUNDAMENTAL_HERTZ * ratio, now);
      connectInSeries(tone, patch.gain(toneLevel), brightness);
      return tone;
    });
    const tritone = patch.oscillator('sawtooth', FUNDAMENTAL_HERTZ * TRITONE_RATIO, now);
    const tritoneGain = patch.gain(0);
    connectInSeries(tritone, tritoneGain, brightness);

    this.level = new GlidingParameter(level.gain, GLIDE_SECONDS, 0);
    this.brightness = new GlidingParameter(brightness.frequency, GLIDE_SECONDS, DAY_BRIGHTNESS_HERTZ);
    this.tritoneLevel = new GlidingParameter(tritoneGain.gain, GLIDE_SECONDS, 0);
    this.detunes = [...oscillators, tritone].map((tone) => new GlidingParameter(tone.detune, GLIDE_SECONDS, 0));
  }

  update(mood: Mood, elapsedSeconds: number, now: number): void {
    const breathing = 0.7 + 0.3 * this.breathing.advance(elapsedSeconds);
    const darkness = clampToUnit(0.6 * mood.night + 0.7 * mood.nearRitualSite + 0.2 * mood.unease);
    const level = DAY_LEVEL + NIGHT_ADDS * mood.night + RITUAL_ADDS * mood.nearRitualSite;

    this.level.glideTo(level * breathing, now);
    this.brightness.glideTo(DAY_BRIGHTNESS_HERTZ + (DARK_BRIGHTNESS_HERTZ - DAY_BRIGHTNESS_HERTZ) * darkness, now);
    this.tritoneLevel.glideTo(0.12 * mood.nearRitualSite, now);
    const pitch = NIGHT_DETUNE_CENTS * mood.night + RITUAL_DETUNE_CENTS * mood.nearRitualSite;
    for (const detune of this.detunes) detune.glideTo(pitch, now);
  }
}
