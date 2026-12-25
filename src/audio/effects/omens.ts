/**
 * The sounds of foreshadowing. The faint ones are meant to be doubted: a cry that could
 * be a gull, a lamp's hum sagging, a step too many. The stingers are the opposite, and
 * are rationed by the simulation; they startle by the silence after them, not by volume.
 */
import { connectInSeries, type Patch } from '../patch';
import { randomBetween } from '../random';
import { whisperPhrase } from './environment';
import { bow, noiseBurst, noiseSwell, strike, sustainedTone, thump, type Overtone } from './instruments';
import { defineSound, PRIORITY } from './soundDefinition';

/** The church's one bell: a slow hum note under a minor third, dying over many seconds. */
const CHURCH_BELL: readonly Overtone[] = [
  { ratio: 0.5, level: 0.4, decaySeconds: 11 },
  { ratio: 1, level: 0.45, decaySeconds: 8 },
  { ratio: 1.2, level: 0.3, decaySeconds: 6 },
  { ratio: 1.5, level: 0.12, decaySeconds: 3.5 },
  { ratio: 2, level: 0.3, decaySeconds: 3 },
  { ratio: 2.67, level: 0.1, decaySeconds: 1.4 },
  { ratio: 4.1, level: 0.06, decaySeconds: 0.6 },
];
const WINDOW_PANE: readonly Overtone[] = [
  { ratio: 1, level: 0.5, decaySeconds: 0.09 }, { ratio: 2.41, level: 0.35, decaySeconds: 0.05 }, { ratio: 3.9, level: 0.2, decaySeconds: 0.03 },
];

/** Hertz of a note pressed upon by its neighbour a semitone up and by the tritone above: nothing in it can rest. */
function clash(rootHertz: number): readonly number[] {
  return [rootHertz, rootHertz * 1.0595, rootHertz * 1.4142];
}

/** Many bows landing at once on notes that do not agree. */
function stab(patch: Patch, startTime: number, notesHertz: readonly number[], slide: number, holdSeconds: number, fallSeconds: number): void {
  for (const frequencyHertz of notesHertz) {
    bow(patch, {
      startTime: startTime + randomBetween(0, 0.012), frequencyHertz, endFrequencyHertz: frequencyHertz * slide, riseSeconds: 0.012, holdSeconds, fallSeconds, level: 1,
    });
  }
  // Rosin: the scrape of the hair before the string has found its note.
  noiseBurst(patch, {
    startTime, colour: 'white', filter: 'bandpass', fromHertz: 3600, toHertz: 1700, quality: 1.4, attackSeconds: 0.003, decaySeconds: 0.11, level: 0.9,
  });
}

function lowThud(patch: Patch, startTime: number, level: number): void {
  thump(patch, { startTime, fromHertz: 110, toHertz: 38, decaySeconds: 0.5, level });
}

/** High strings, struck once and cut short. */
function stingerStab(patch: Patch, startTime: number): void {
  stab(patch, startTime, clash(587), 0.985, 0.1, 0.75);
  lowThud(patch, startTime, 1.3);
}

/** Lower, and sagging as it goes: more felt than heard. */
function stingerSag(patch: Patch, startTime: number): void {
  stab(patch, startTime, [...clash(233), 247 * 2], 0.84, 0.14, 1.1);
  lowThud(patch, startTime + 0.02, 1.6);
}

/** Two bows, the second a hair late and a semitone out, scraping upward. */
function stingerScrape(patch: Patch, startTime: number): void {
  stab(patch, startTime, clash(415), 1.09, 0.05, 0.3);
  stab(patch, startTime + 0.13, clash(440), 1.12, 0.05, 0.7);
  lowThud(patch, startTime, 1.2);
}

/** Someone is there: one held breath, and a tone almost too high and too soft to be sure of. */
function presence(patch: Patch, startTime: number): void {
  noiseSwell(patch, {
    startTime, colour: 'pink', filter: 'bandpass', fromHertz: 380, toHertz: 620, quality: 2.2, riseSeconds: 1.3, holdSeconds: 0.1, fallSeconds: 0.5, level: 0.8,
  });
  for (const frequencyHertz of [1174, 1182]) {
    sustainedTone(patch, { startTime: startTime + 0.4, type: 'sine', frequencyHertz, riseSeconds: 1.4, holdSeconds: 0.3, fallSeconds: 1.8, level: 0.1 });
  }
}

/** Light, fast feet on grit, too many for two legs. Half the crossing; it is played once on either side of the road. */
function scurry(patch: Patch, startTime: number): void {
  let time = startTime;
  for (let foot = 0; foot < 5; foot++) {
    thump(patch, { startTime: time, fromHertz: randomBetween(150, 210), toHertz: 90, decaySeconds: 0.05, level: 0.5 });
    noiseBurst(patch, {
      startTime: time, colour: 'white', filter: 'bandpass', fromHertz: randomBetween(1900, 2900), toHertz: 1300, quality: 1.6, attackSeconds: 0.003, decaySeconds: 0.05, level: 0.8,
    });
    time += randomBetween(0.06, 0.1);
  }
}

/** A nail, or a fingertip, against the pane. */
function windowTap(patch: Patch, startTime: number): void {
  for (const delay of [0, 0.17]) strike(patch, { startTime: startTime + delay, frequencyHertz: randomBetween(1900, 2050), partials: WINDOW_PANE, level: 1, attackSeconds: 0.001 });
}

/** Water lifted from below, and running back. */
function waterSwell(patch: Patch, startTime: number): void {
  noiseSwell(patch, { startTime, colour: 'brown', filter: 'lowpass', fromHertz: 170, toHertz: 520, riseSeconds: 1.4, holdSeconds: 0.3, fallSeconds: 1.9, level: 1.6 });
  for (const delay of [1.5, 2.1, 2.9]) {
    noiseBurst(patch, {
      startTime: startTime + delay + randomBetween(0, 0.2), colour: 'pink', filter: 'bandpass', fromHertz: 520, toHertz: randomBetween(800, 1100), quality: 3,
      attackSeconds: 0.09, decaySeconds: 0.22, level: 0.45,
    });
  }
}

/** A tree or a shore emptying itself: wingbeats crowding together, then thinning overhead. */
function wingsRise(patch: Patch, startTime: number): void {
  const beats = 26;
  for (let beat = 0; beat < beats; beat++) {
    const progress = beat / beats;
    noiseBurst(patch, {
      startTime: startTime + 1.9 * progress ** 1.25 + randomBetween(0, 0.05), colour: 'pink', filter: 'bandpass', fromHertz: randomBetween(700, 1200), toHertz: randomBetween(350, 500),
      quality: 1.1, attackSeconds: 0.012, decaySeconds: 0.07, level: (0.35 + progress) * (1 - progress) * 2.2,
    });
  }
}

/** The hum of the street lamps, noticed only because it sags; and the tick of the filament coming back. */
function lampsDip(patch: Patch, startTime: number): void {
  for (const [frequencyHertz, level] of [[120, 0.8], [240, 0.35], [361, 0.18]] as const) {
    sustainedTone(patch, {
      startTime, type: 'triangle', frequencyHertz, endFrequencyHertz: frequencyHertz * 0.78, riseSeconds: 0.25, holdSeconds: 0.35, fallSeconds: 0.5, level, brightnessHertz: 900,
    });
  }
  for (const delay of [0.05, 0.62, 1.2, 1.27]) {
    noiseBurst(patch, {
      startTime: startTime + delay, colour: 'white', filter: 'highpass', fromHertz: 3000, toHertz: 2600, attackSeconds: 0.001, decaySeconds: 0.012, level: randomBetween(0.3, 0.6),
    });
  }
}

/** Heavy old timber meeting its frame, and the latch jumping after it. */
function doorSlam(patch: Patch, startTime: number): void {
  thump(patch, { startTime, fromHertz: 165, toHertz: 52, decaySeconds: 0.35, level: 1.4, attackSeconds: 0.002 });
  noiseBurst(patch, {
    startTime, colour: 'pink', filter: 'lowpass', fromHertz: 2400, toHertz: 380, attackSeconds: 0.002, decaySeconds: 0.16, level: 1.3,
  });
  for (const delay of [0.07, 0.13]) {
    noiseBurst(patch, {
      startTime: startTime + delay, colour: 'white', filter: 'bandpass', fromHertz: 1900, toHertz: 1500, quality: 5, attackSeconds: 0.001, decaySeconds: 0.03, level: 0.7,
    });
  }
}

/** It begins as a gull would. A gull would have stopped sooner. */
function longCry(patch: Patch, startTime: number): void {
  const pitchHertz = randomBetween(520, 640);
  const seconds = randomBetween(1.9, 2.6);
  const endTime = startTime + seconds;
  const voice = patch.oscillator('sawtooth', pitchHertz, startTime, endTime);
  voice.frequency.setValueAtTime(pitchHertz * 0.8, startTime);
  voice.frequency.exponentialRampToValueAtTime(pitchHertz * 1.18, startTime + seconds * 0.18);
  voice.frequency.exponentialRampToValueAtTime(pitchHertz * 1.05, startTime + seconds * 0.55);
  voice.frequency.exponentialRampToValueAtTime(pitchHertz * 0.52, endTime);
  const amplitude = patch.gain(0);
  amplitude.gain.setValueAtTime(0, startTime);
  amplitude.gain.linearRampToValueAtTime(1, startTime + seconds * 0.2);
  amplitude.gain.linearRampToValueAtTime(0.7, startTime + seconds * 0.6);
  amplitude.gain.linearRampToValueAtTime(0, endTime);
  connectInSeries(voice, patch.filter('bandpass', pitchHertz * 1.7, 2.4), amplitude, patch.output);
}

function churchBell(patch: Patch, startTime: number): void {
  strike(patch, { startTime, frequencyHertz: 208, partials: CHURCH_BELL, level: 1, attackSeconds: 0.01 });
}

/** The player has stopped. One more step, and then a last one, put down carefully. */
function stepsBehind(patch: Patch, startTime: number): void {
  for (const [delay, weight] of [[0.12, 1], [0.66, 0.6]] as const) {
    const stepTime = startTime + delay;
    thump(patch, { startTime: stepTime, fromHertz: randomBetween(88, 100), toHertz: 55, decaySeconds: 0.12, level: weight });
    noiseBurst(patch, {
      startTime: stepTime + 0.015, colour: 'pink', filter: 'bandpass', fromHertz: 1500, toHertz: 900, quality: 1.3, attackSeconds: 0.012, decaySeconds: 0.11, level: 0.55 * weight,
    });
  }
}

/** Two or three syllables: too few for a sentence, enough for a name. */
function whisperClose(patch: Patch, startTime: number): void {
  whisperPhrase(patch, startTime, Math.round(randomBetween(2, 3)));
}

const STINGER = { bus: 'effects', reverb: 0.4, priority: PRIORITY.essential, shortestGapSeconds: 3 } as const;
/** Out in the weather: muffled by walls, and carried on the fog. */
const OUT_THERE = { bus: 'outdoors', reverb: 0.7, priority: PRIORITY.important, shortestGapSeconds: 1 } as const;
const NEARBY = { bus: 'effects', reverb: 0.25, priority: PRIORITY.important } as const;

export const OMEN_SOUNDS = {
  stingerStab: defineSound(stingerStab, { ...STINGER, level: 0.5 }),
  stingerSag: defineSound(stingerSag, { ...STINGER, level: 0.5 }),
  stingerScrape: defineSound(stingerScrape, { ...STINGER, level: 0.5 }),
  presence: defineSound(presence, { ...OUT_THERE, level: 0.16 }),
  scurry: defineSound(scurry, { ...NEARBY, level: 0.4 }),
  windowTap: defineSound(windowTap, { ...NEARBY, level: 0.22 }),
  waterSwell: defineSound(waterSwell, { ...OUT_THERE, level: 0.14, reverb: 0.3 }),
  wingsRise: defineSound(wingsRise, { ...OUT_THERE, level: 0.4, reverb: 0.35 }),
  lampsDip: defineSound(lampsDip, { ...OUT_THERE, level: 0.09, reverb: 0.15 }),
  doorSlam: defineSound(doorSlam, { ...NEARBY, level: 0.5, reverb: 0.45 }),
  longCry: defineSound(longCry, { ...OUT_THERE, level: 0.07, reverb: 1 }),
  churchBell: defineSound(churchBell, { ...OUT_THERE, level: 0.12, reverb: 0.9 }),
  stepsBehind: defineSound(stepsBehind, { ...NEARBY, level: 0.3, reverb: 0.06 }),
  whisperClose: defineSound(whisperClose, { bus: 'ambience', level: 0.8, reverb: 0.05, priority: PRIORITY.important }),
} as const;
