/** The sea: each wave gathers as a low roar, breaks into a brighter wash, and draws back. No two take equally long. */
import { GlidingParameter } from '../envelope';
import { connectInSeries, type Patch } from '../patch';
import { randomBetween } from '../random';
import type { AmbienceLayer } from './layer';
import type { Mood } from './mood';

const GLIDE_SECONDS = 0.5;
const SHORTEST_WAVE_SECONDS = 7;
const LONGEST_WAVE_SECONDS = 13;
/** Fraction of a wave spent rising; the rest is the long withdrawal. */
const RISING_FRACTION = 0.35;
/** The wash follows the roar by this fraction of a wave. */
const WASH_DELAY_FRACTION = 0.14;

const ROAR_LEVEL = 0.3;
const WASH_LEVEL = 0.1;
/** Even in the middle of the island the sea is faintly there. */
const INLAND_LEVEL = 0.06;
const WASH_CALM_HERTZ = 500;
const WASH_BREAKING_HERTZ = 1500;

export class SeaLayer implements AmbienceLayer {
  private wavePhase = Math.random();
  private waveSeconds = randomBetween(SHORTEST_WAVE_SECONDS, LONGEST_WAVE_SECONDS);
  private waveHeight = 0.8;

  private readonly roarLevel: GlidingParameter;
  private readonly washLevel: GlidingParameter;
  private readonly washPitch: GlidingParameter;

  constructor(patch: Patch) {
    const now = patch.context.currentTime;
    const roar = patch.gain(0);
    connectInSeries(patch.noise('brown', now), patch.filter('lowpass', 260), roar, patch.output);
    const wash = patch.gain(0);
    const washFilter = patch.filter('bandpass', WASH_CALM_HERTZ, 0.6);
    connectInSeries(patch.noise('pink', now), washFilter, wash, patch.output);

    this.roarLevel = new GlidingParameter(roar.gain, GLIDE_SECONDS, 0);
    this.washLevel = new GlidingParameter(wash.gain, GLIDE_SECONDS, 0);
    this.washPitch = new GlidingParameter(washFilter.frequency, GLIDE_SECONDS, WASH_CALM_HERTZ);
  }

  update(mood: Mood, elapsedSeconds: number, now: number): void {
    this.advanceWave(elapsedSeconds);
    const closeness = INLAND_LEVEL + (1 - INLAND_LEVEL) * Math.pow(mood.nearSea, 1.4);
    const roarSwell = this.waveHeight * swellShape(this.wavePhase);
    const washSwell = this.waveHeight * swellShape((this.wavePhase + 1 - WASH_DELAY_FRACTION) % 1);

    this.roarLevel.glideTo(ROAR_LEVEL * closeness * (0.35 + 0.65 * roarSwell), now);
    // Distance takes the bright part of the sound first.
    this.washLevel.glideTo(WASH_LEVEL * closeness * mood.nearSea * (0.15 + 0.85 * washSwell * washSwell), now);
    this.washPitch.glideTo(WASH_CALM_HERTZ + (WASH_BREAKING_HERTZ - WASH_CALM_HERTZ) * washSwell, now);
  }

  private advanceWave(elapsedSeconds: number): void {
    this.wavePhase += elapsedSeconds / this.waveSeconds;
    if (this.wavePhase < 1) return;
    this.wavePhase %= 1;
    this.waveSeconds = randomBetween(SHORTEST_WAVE_SECONDS, LONGEST_WAVE_SECONDS);
    this.waveHeight = randomBetween(0.55, 1);
  }
}

/** Height of a wave, 0..1, at a point 0..1 through its life. */
function swellShape(phase: number): number {
  const progress = phase < RISING_FRACTION ? phase / RISING_FRACTION : (1 - phase) / (1 - RISING_FRACTION);
  return progress * progress * (3 - 2 * progress);
}
