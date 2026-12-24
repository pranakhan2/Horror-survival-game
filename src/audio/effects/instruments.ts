/**
 * The small orchestra from which every one-shot is assembled: struck metal and wood,
 * a dull thump, a burst of filtered noise, a bow drawn over something that should not
 * be bowed, a creak, and a choir of no one in particular.
 */
import { CLOSING_SECONDS, slideFrequency, strikeEnvelope, swellEnvelope } from '../envelope';
import type { NoiseColour } from '../noise';
import { connectInSeries, type Patch } from '../patch';
import { randomBetween } from '../random';

/** One of the simple tones that together make a struck object's voice. */
export interface Overtone {
  /** Frequency relative to the fundamental. Whole numbers sound musical; others sound like metal or bells. */
  ratio: number;
  level: number;
  decaySeconds: number;
}

/** Digital sound cannot hold frequencies above half its sample rate; the ear loses interest sooner. */
const HIGHEST_PARTIAL_SHARE_OF_SAMPLE_RATE = 0.4;

/** A bell, key, latch or string being struck once: several partials dying away at their own rates. */
export function strike(patch: Patch, options: {
  startTime: number; frequencyHertz: number; partials: readonly Overtone[]; level: number; attackSeconds?: number;
}): void {
  const { startTime, frequencyHertz, partials, level, attackSeconds = 0.002 } = options;
  const highestPlayable = patch.context.sampleRate * HIGHEST_PARTIAL_SHARE_OF_SAMPLE_RATE;
  for (const partial of partials) {
    if (frequencyHertz * partial.ratio > highestPlayable) continue;
    const amplitude = patch.gain(0);
    const endTime = strikeEnvelope(amplitude.gain, startTime, attackSeconds, level * partial.level, partial.decaySeconds);
    const tone = patch.oscillator('sine', frequencyHertz * partial.ratio, startTime, endTime);
    connectInSeries(tone, amplitude, patch.output);
  }
}

/** A dull blow: a low tone that drops as it dies, like a boot on boards or a heart. */
export function thump(patch: Patch, options: {
  startTime: number; fromHertz: number; toHertz: number; decaySeconds: number; level: number; attackSeconds?: number;
}): void {
  const { startTime, fromHertz, toHertz, decaySeconds, level, attackSeconds = 0.004 } = options;
  const amplitude = patch.gain(0);
  const endTime = strikeEnvelope(amplitude.gain, startTime, attackSeconds, level, decaySeconds);
  // A triangle's faint overtones let small tablet speakers suggest a bass they cannot play.
  const tone = patch.oscillator('triangle', fromHertz, startTime, endTime);
  slideFrequency(tone.frequency, startTime, fromHertz, toHertz, decaySeconds * 0.6);
  connectInSeries(tone, amplitude, patch.output);
}

/** Air, cloth, grit, water: noise through a filter that sweeps from one frequency to another. */
export function noiseBurst(patch: Patch, options: {
  startTime: number; colour: NoiseColour; filter: BiquadFilterType; fromHertz: number; toHertz: number;
  quality?: number; attackSeconds: number; decaySeconds: number; level: number;
}): void {
  const { startTime, colour, filter, fromHertz, toHertz, quality = 0.8, attackSeconds, decaySeconds, level } = options;
  const amplitude = patch.gain(0);
  const endTime = strikeEnvelope(amplitude.gain, startTime, attackSeconds, level, decaySeconds);
  const colouring = patch.filter(filter, fromHertz, quality);
  slideFrequency(colouring.frequency, startTime, fromHertz, toHertz, attackSeconds + decaySeconds);
  connectInSeries(patch.noise(colour, startTime, endTime), colouring, amplitude, patch.output);
}

/** Noise that swells in and out evenly instead of being struck: breath, dragging, a wave. */
export function noiseSwell(patch: Patch, options: {
  startTime: number; colour: NoiseColour; filter: BiquadFilterType; fromHertz: number; toHertz: number;
  quality?: number; riseSeconds: number; holdSeconds?: number; fallSeconds: number; level: number;
}): void {
  const {
    startTime, colour, filter, fromHertz, toHertz, quality = 0.8, riseSeconds, holdSeconds = 0, fallSeconds, level,
  } = options;
  const amplitude = patch.gain(0);
  const endTime = swellEnvelope(amplitude.gain, startTime, riseSeconds, level, holdSeconds, fallSeconds);
  const colouring = patch.filter(filter, fromHertz, quality);
  slideFrequency(colouring.frequency, startTime, fromHertz, toHertz, endTime - startTime);
  connectInSeries(patch.noise(colour, startTime, endTime), colouring, amplitude, patch.output);
}

/** A bow drawn across sheet metal: rasping, unsteady, with no comfortable pitch. */
export function bow(patch: Patch, options: {
  startTime: number; frequencyHertz: number; endFrequencyHertz?: number;
  riseSeconds: number; holdSeconds: number; fallSeconds: number; level: number;
}): void {
  const { startTime, frequencyHertz, riseSeconds, holdSeconds, fallSeconds, level } = options;
  const endFrequencyHertz = options.endFrequencyHertz ?? frequencyHertz;
  const amplitude = patch.gain(0);
  const endTime = swellEnvelope(amplitude.gain, startTime, riseSeconds, level, holdSeconds, fallSeconds);
  const duration = endTime - startTime;

  // The bow catches and slips: noise slowed to a tremble shakes the loudness.
  const grip = patch.gain(0.7);
  const trembleDepth = patch.gain(1.4);
  connectInSeries(patch.noise('white', startTime, endTime), patch.filter('lowpass', 14), trembleDepth);
  trembleDepth.connect(grip.gain);

  const body = patch.filter('bandpass', frequencyHertz * 3.1, 1.1);
  const warmth = patch.filter('lowpass', frequencyHertz * 7);
  for (const detuneCents of [-9, 6]) {
    const string = patch.oscillator('sawtooth', frequencyHertz, startTime, endTime);
    string.detune.value += detuneCents;
    slideFrequency(string.frequency, startTime, frequencyHertz, endFrequencyHertz, duration);
    string.connect(body);
  }
  connectInSeries(body, warmth, grip, amplitude, patch.output);
}

/** Dry timber or a hinge under load: a rapid string of tiny knocks whose rate rises and falls. */
export function creak(patch: Patch, options: {
  startTime: number; durationSeconds: number; fromHertz: number; toHertz: number; resonanceHertz: number; level: number;
}): void {
  const { startTime, durationSeconds, fromHertz, toHertz, resonanceHertz, level } = options;
  const amplitude = patch.gain(0);
  const endTime = swellEnvelope(
    amplitude.gain, startTime, durationSeconds * 0.3, level, durationSeconds * 0.3, durationSeconds * 0.4,
  );
  const friction = patch.oscillator('sawtooth', fromHertz, startTime, endTime);
  const middleTime = startTime + durationSeconds * randomBetween(0.4, 0.7);
  friction.frequency.setValueAtTime(fromHertz, startTime);
  friction.frequency.exponentialRampToValueAtTime(toHertz, middleTime);
  friction.frequency.exponentialRampToValueAtTime(fromHertz * 1.15, endTime);
  for (const [ratio, quality] of [[1, 9], [2.3, 12]] as const) {
    const wood = patch.filter('bandpass', resonanceHertz * ratio, quality);
    connectInSeries(friction, wood, amplitude);
  }
  amplitude.connect(patch.output);
}

/** Mouth shapes: the three resonances that make a buzz sound like a human vowel. */
const OPEN_VOWEL_FORMANTS_HERTZ = [[560, 5, 1], [920, 7, 0.55], [2400, 9, 0.16]] as const;

export interface ChoirVoices {
  /** Two slightly mistuned singers per note, in the order the notes were given. */
  singers: OscillatorNode[];
  /** The first two mouth resonances, which can be moved to change the vowel. */
  formants: BiquadFilterNode[];
}

/** A wordless choir holding a chord. It sounds until the stop time, or for ever without one. */
export function choir(
  patch: Patch, destination: AudioNode, notesHertz: readonly number[], startTime: number, stopTime?: number,
): ChoirVoices {
  const chest = patch.gain(1 / notesHertz.length);
  const singers: OscillatorNode[] = [];
  for (const noteHertz of notesHertz) {
    for (const detuneCents of [randomBetween(-13, -6), randomBetween(5, 12)]) {
      const singer = patch.oscillator('sawtooth', noteHertz, startTime, stopTime);
      singer.detune.value += detuneCents;
      singer.connect(chest);
      singers.push(singer);
    }
  }
  const formants = OPEN_VOWEL_FORMANTS_HERTZ.map(([frequencyHertz, quality, level]) => {
    const formant = patch.filter('bandpass', frequencyHertz, quality);
    connectInSeries(chest, formant, patch.gain(level), destination);
    return formant;
  });
  return { singers, formants };
}

/** A plain sustained tone with a soft beginning and end. */
export function sustainedTone(patch: Patch, options: {
  startTime: number; type: OscillatorType; frequencyHertz: number; endFrequencyHertz?: number;
  riseSeconds: number; holdSeconds: number; fallSeconds: number; level: number; brightnessHertz?: number;
}): void {
  const { startTime, type, frequencyHertz, riseSeconds, holdSeconds, fallSeconds, level } = options;
  const amplitude = patch.gain(0);
  const endTime = swellEnvelope(amplitude.gain, startTime, riseSeconds, level, holdSeconds, fallSeconds);
  const tone = patch.oscillator(type, frequencyHertz, startTime, endTime + CLOSING_SECONDS);
  slideFrequency(tone.frequency, startTime, frequencyHertz, options.endFrequencyHertz ?? frequencyHertz, endTime - startTime);
  connectInSeries(tone, patch.filter('lowpass', options.brightnessHertz ?? 12000), amplitude, patch.output);
}
