/**
 * Sounds the island makes by itself, at long and irregular intervals: buoys, timber,
 * mud, and at night a few things that are probably nothing.
 */
import { connectInSeries, type Patch } from '../patch';
import { randomBetween, randomChoice } from '../random';
import { creak, noiseSwell, strike, sustainedTone, thump, type Overtone } from './instruments';
import { defineSound, PRIORITY } from './soundDefinition';
import { gullCry } from './story';

const BUOY_BELL: readonly Overtone[] = [
  { ratio: 1, level: 0.5, decaySeconds: 2.4 },
  { ratio: 2.32, level: 0.3, decaySeconds: 1.5 },
  { ratio: 3.93, level: 0.12, decaySeconds: 0.7 },
];

/** A two-note diaphone far down the coast: the long blast, and the grunt that ends it. */
function fogHorn(patch: Patch, startTime: number): void {
  for (const detune of [1, 1.006]) {
    sustainedTone(patch, {
      startTime, type: 'sawtooth', frequencyHertz: 116.5 * detune, brightnessHertz: 420, riseSeconds: 0.5, holdSeconds: 2.1, fallSeconds: 0.5, level: 0.5,
    });
    sustainedTone(patch, {
      startTime: startTime + 2.95, type: 'sawtooth', frequencyHertz: 87.3 * detune, brightnessHertz: 320, riseSeconds: 0.12, holdSeconds: 0.5, fallSeconds: 1.1, level: 0.55,
    });
  }
}

/** A bell-buoy rolling in the swell: a few strokes with no rhythm to them. */
function bellBuoy(patch: Patch, startTime: number): void {
  let strokeTime = startTime;
  const strokes = Math.round(randomBetween(2, 5));
  for (let stroke = 0; stroke < strokes; stroke++) {
    strike(patch, { startTime: strokeTime, frequencyHertz: 415, partials: BUOY_BELL, level: randomBetween(0.4, 0.9), attackSeconds: 0.008 });
    strokeTime += randomBetween(0.7, 1.9);
  }
}

/** Two or three knocks on wood, some way off, by someone in no hurry. */
function distantKnock(patch: Patch, startTime: number): void {
  let knockTime = startTime;
  const knocks = Math.round(randomBetween(2, 3));
  for (let knock = 0; knock < knocks; knock++) {
    thump(patch, { startTime: knockTime, fromHertz: 185, toHertz: 115, decaySeconds: 0.13, level: 1 });
    knockTime += randomBetween(0.55, 0.8);
  }
}

/** It might be a gull. It is the wrong time of night for gulls. */
function farCry(patch: Patch, startTime: number): void {
  gullCry(patch, startTime, randomBetween(430, 620), 1, randomBetween(0.9, 1.5));
}

/** Wet cloth dragged over stone: two pulls and a rest, then perhaps another. */
function wetDragging(patch: Patch, startTime: number): void {
  let pullTime = startTime;
  for (let pull = 0; pull < 3; pull++) {
    noiseSwell(patch, {
      startTime: pullTime, colour: 'pink', filter: 'bandpass', fromHertz: randomBetween(500, 700), toHertz: 330, quality: 1.6,
      riseSeconds: 0.35, holdSeconds: 0.25, fallSeconds: 0.4, level: 1,
    });
    pullTime += pull === 0 ? 1.25 : randomBetween(1.8, 2.6);
  }
}

/** The house settling. Houses do. */
function timberCreak(patch: Patch, startTime: number): void {
  creak(patch, {
    startTime, durationSeconds: randomBetween(0.6, 1.6), fromHertz: randomBetween(18, 30), toHertz: randomBetween(40, 75),
    resonanceHertz: randomBetween(330, 620), level: 1.8,
  });
}

/** A mantel clock's escapement, the pitch alternating between tick and tock. */
function clockTick(patch: Patch, startTime: number, frequencyHertz: number): void {
  strike(patch, {
    startTime, frequencyHertz, level: 1, attackSeconds: 0.001,
    partials: [{ ratio: 1, level: 0.5, decaySeconds: 0.035 }, { ratio: 2.6, level: 0.4, decaySeconds: 0.018 }],
  });
}

/** Gas rising through marsh water: each bubble's note climbs as it breaks. */
function marshBubble(patch: Patch, startTime: number): void {
  const bubbles = Math.round(randomBetween(1, 4));
  let bubbleTime = startTime;
  for (let bubble = 0; bubble < bubbles; bubble++) {
    const pitch = randomBetween(130, 320);
    sustainedTone(patch, {
      startTime: bubbleTime, type: 'sine', frequencyHertz: pitch, endFrequencyHertz: pitch * randomBetween(1.7, 2.6),
      riseSeconds: 0.025, holdSeconds: 0.02, fallSeconds: randomBetween(0.05, 0.12), level: randomBetween(0.4, 1),
    });
    bubbleTime += randomBetween(0.12, 0.5);
  }
}

/** Mouth shapes the whisper moves between: first, second and third resonance, in hertz. */
const WHISPERED_VOWELS = [
  [320, 1000, 2500], [520, 1750, 2600], [700, 1200, 2550], [420, 800, 2400], [300, 2100, 2900],
] as const;
const WHISPER_FORMANT_LEVELS = [0.8, 1, 0.6] as const;

/**
 * Someone speaking just behind you, backwards: breath shaped into syllables that swell
 * slowly and stop dead. It has the rhythm of speech and nothing else; no word is there to find.
 */
export function whisperPhrase(patch: Patch, startTime: number, syllables = Math.round(randomBetween(4, 9))): void {
  const mouth = patch.gain(0);
  mouth.connect(patch.output);
  mouth.gain.setValueAtTime(0, startTime);
  const formants = WHISPER_FORMANT_LEVELS.map((level, index) => {
    const formant = patch.filter('bandpass', WHISPERED_VOWELS[0][index] ?? 1000, 7);
    formant.frequency.setValueAtTime(formant.frequency.value, startTime);
    connectInSeries(formant, patch.gain(level), mouth);
    return formant;
  });

  let time = startTime;
  for (let syllable = 0; syllable < syllables; syllable++) {
    const duration = randomBetween(0.13, 0.32);
    const vowel = randomChoice(WHISPERED_VOWELS);
    formants.forEach((formant, index) => {
      formant.frequency.linearRampToValueAtTime((vowel[index] ?? 1000) * randomBetween(0.93, 1.07), time + duration);
    });
    mouth.gain.setValueAtTime(0, time);
    mouth.gain.linearRampToValueAtTime(randomBetween(0.5, 1), time + duration * 0.8);
    mouth.gain.linearRampToValueAtTime(0, time + duration * 0.95);
    time += duration + (Math.random() < 0.25 ? randomBetween(0.1, 0.3) : 0.01);
  }
  const breath = patch.noise('pink', startTime, time);
  for (const formant of formants) breath.connect(formant);
}

const FAR_AWAY = { bus: 'outdoors', reverb: 0.9, priority: PRIORITY.incidental } as const;
const IN_THE_ROOM = { bus: 'ambience', reverb: 0.15, priority: PRIORITY.incidental } as const;

export const ENVIRONMENT_SOUNDS = {
  fogHorn: defineSound(fogHorn, { ...FAR_AWAY, level: 0.07 }),
  bellBuoy: defineSound(bellBuoy, { ...FAR_AWAY, level: 0.06 }),
  distantKnock: defineSound(distantKnock, { ...FAR_AWAY, level: 0.13 }),
  farCry: defineSound(farCry, { ...FAR_AWAY, level: 0.07 }),
  wetDragging: defineSound(wetDragging, { ...FAR_AWAY, level: 0.15, reverb: 0.6 }),
  marshBubble: defineSound(marshBubble, { ...FAR_AWAY, level: 0.1, reverb: 0.15 }),
  timberCreak: defineSound(timberCreak, { ...IN_THE_ROOM, level: 0.15 }),
  clockTick: defineSound((patch, startTime) => clockTick(patch, startTime, 1850), { ...IN_THE_ROOM, level: 0.25 }),
  clockTock: defineSound((patch, startTime) => clockTick(patch, startTime, 1480), { ...IN_THE_ROOM, level: 0.25 }),
  whisperPhrase: defineSound((patch, startTime) => whisperPhrase(patch, startTime), { bus: 'ambience', level: 1, reverb: 0.25 }),
} as const;
