/**
 * The players: a parlour with a felt-damped piano and a reed organ, a few string players,
 * a chapel choir, a music box, and some things that are not instruments at all.
 * Each function plays one note into a patch.
 */
import { strikeEnvelope, swellEnvelope } from '../envelope';
import { bow, choir, noiseBurst, strike, thump, type Overtone } from '../effects/instruments';
import { connectInSeries, type Patch } from '../patch';
import { clampToUnit } from '../random';

export interface PlayedNote {
  startTime: number;
  hertz: number;
  seconds: number;
  /** 0..1 */
  velocity: number;
}

/** Overtones of a real string run slightly sharp; more so the stiffer the string. */
function stiffStringOvertones(count: number, stiffness: number, brightness: number, longestDecay: number): Overtone[] {
  return Array.from({ length: count }, (_, index) => {
    const number = index + 1;
    return {
      ratio: number * Math.sqrt(1 + stiffness * number * number),
      level: Math.pow(brightness, index) * 0.55,
      decaySeconds: longestDecay / (1 + 0.55 * index),
    };
  });
}

/** An upright piano with a strip of felt across the strings: more hammer than ring. */
function feltPiano(patch: Patch, { startTime, hertz, velocity }: PlayedNote): void {
  const ringSeconds = 3.4 * Math.pow(220 / hertz, 0.35);
  strike(patch, {
    startTime, frequencyHertz: hertz, level: velocity, attackSeconds: 0.012,
    partials: stiffStringOvertones(5, 0.0006, 0.3 + 0.18 * velocity, ringSeconds),
  });
  noiseBurst(patch, {
    startTime, colour: 'pink', filter: 'lowpass', fromHertz: 700, toHertz: 250, attackSeconds: 0.004, decaySeconds: 0.06, level: velocity * 0.22,
  });
}

/** A chapel harmonium: two ranks of reeds, not quite agreeing, behind a wooden shutter. */
function harmonium(patch: Patch, { startTime, hertz, seconds, velocity }: PlayedNote): void {
  const amplitude = patch.gain(0);
  const stopTime = swellEnvelope(amplitude.gain, startTime, 0.22, velocity * 0.42, Math.max(0, seconds - 0.22), 0.45);
  const shutter = patch.filter('lowpass', 900 + 1100 * velocity);
  const throat = patch.filter('peaking', 620, 1.6);
  throat.gain.value = 7;
  for (const [type, ratio, cents, level] of [['sawtooth', 1, -4, 0.5], ['square', 1, 5, 0.22], ['sawtooth', 2, 3, 0.16]] as const) {
    const reed = patch.oscillator(type, hertz * ratio, startTime, stopTime);
    reed.detune.value += cents;
    connectInSeries(reed, patch.gain(level), throat);
  }
  connectInSeries(throat, shutter, amplitude, patch.output);
}

interface StringSection { riseSeconds: number; fallSeconds: number; brightnessHertz: number; trembleHertz: number }

/** Three desks of strings, muted, each leaning a little sharp or flat of the others. */
function bowStrings(patch: Patch, note: PlayedNote, section: StringSection): void {
  const { startTime, hertz, seconds, velocity } = note;
  const riseSeconds = Math.min(section.riseSeconds, seconds * 0.5);
  const amplitude = patch.gain(0);
  const stopTime = swellEnvelope(amplitude.gain, startTime, riseSeconds, velocity * 0.4, Math.max(0, seconds - riseSeconds), section.fallSeconds);
  const mute = patch.filter('lowpass', section.brightnessHertz * (0.6 + 0.8 * velocity) + hertz);
  const vibrato = patch.oscillator('sine', 4.7, startTime, stopTime);
  const vibratoDepthCents = patch.gain(6);
  vibrato.connect(vibratoDepthCents);
  for (const cents of [-8, 1, 9]) {
    const desk = patch.oscillator('sawtooth', hertz, startTime, stopTime);
    desk.detune.value += cents;
    vibratoDepthCents.connect(desk.detune);
    desk.connect(mute);
  }
  if (section.trembleHertz === 0) {
    connectInSeries(mute, amplitude, patch.output);
    return;
  }
  const bowing = patch.gain(0.6);
  const trembleDepth = patch.gain(0.4);
  connectInSeries(patch.oscillator('triangle', section.trembleHertz, startTime, stopTime), trembleDepth);
  trembleDepth.connect(bowing.gain);
  connectInSeries(mute, bowing, amplitude, patch.output);
}

function strings(patch: Patch, note: PlayedNote): void {
  bowStrings(patch, note, { riseSeconds: 1.4, fallSeconds: 1.8, brightnessHertz: 520, trembleHertz: 0 });
}

/** The same players shaking their bows as fast as they can: nerves. */
function tremoloStrings(patch: Patch, note: PlayedNote): void {
  bowStrings(patch, note, { riseSeconds: 0.35, fallSeconds: 0.5, brightnessHertz: 1500, trembleHertz: 9.3 });
}

/** A swell that grows and is cut off, like a note played backwards. */
function reversedStrings(patch: Patch, note: PlayedNote): void {
  bowStrings(patch, note, { riseSeconds: note.seconds * 0.5, fallSeconds: 0.06, brightnessHertz: 900, trembleHertz: 0 });
}

/** Sheet metal under a bow, tuned as nearly as such a thing can be. */
function bowedMetal(patch: Patch, { startTime, hertz, seconds, velocity }: PlayedNote): void {
  bow(patch, {
    startTime, frequencyHertz: hertz, riseSeconds: seconds * 0.45, holdSeconds: seconds * 0.15, fallSeconds: seconds * 0.4, level: velocity * 0.5,
  });
}

/** Horns a long way off, breathed rather than blown. */
function lowBrass(patch: Patch, { startTime, hertz, seconds, velocity }: PlayedNote): void {
  const riseSeconds = Math.min(0.3, seconds * 0.35);
  const amplitude = patch.gain(0);
  const stopTime = swellEnvelope(amplitude.gain, startTime, riseSeconds, velocity * 0.55, Math.max(0, seconds - riseSeconds), 0.5);
  const bell = patch.filter('lowpass', 200);
  bell.frequency.setValueAtTime(180, startTime);
  bell.frequency.linearRampToValueAtTime(260 + 700 * velocity, startTime + riseSeconds * 1.5);
  bell.frequency.linearRampToValueAtTime(200, stopTime);
  for (const cents of [-6, 7]) {
    const horn = patch.oscillator('sawtooth', hertz, startTime, stopTime);
    horn.detune.value += cents;
    horn.connect(bell);
  }
  connectInSeries(bell, amplitude, patch.output);
}

/** One line of the choir, on an open vowel. */
function choirVoice(patch: Patch, { startTime, hertz, seconds, velocity }: PlayedNote): void {
  const riseSeconds = Math.min(0.7, seconds * 0.4);
  const amplitude = patch.gain(0);
  amplitude.connect(patch.output);
  const stopTime = swellEnvelope(amplitude.gain, startTime, riseSeconds, velocity * 0.75, Math.max(0, seconds - riseSeconds), 0.9);
  choir(patch, amplitude, [hertz], startTime, stopTime);
}

const MUSIC_BOX_TINE: readonly Overtone[] = [
  { ratio: 1, level: 0.55, decaySeconds: 1.9 },
  { ratio: 2, level: 0.1, decaySeconds: 0.9 },
  { ratio: 5.8, level: 0.07, decaySeconds: 0.22 },
];

/** A small comb of steel tines in a wooden box; somebody's mother's. */
function musicBox(patch: Patch, { startTime, hertz, velocity }: PlayedNote): void {
  strike(patch, { startTime, frequencyHertz: hertz, partials: MUSIC_BOX_TINE, level: velocity, attackSeconds: 0.003 });
}

/** A wetted glass rim: nearly nothing but its own pitch, and a slow beat against itself. */
function glass(patch: Patch, { startTime, hertz, seconds, velocity }: PlayedNote): void {
  const amplitude = patch.gain(0);
  const riseSeconds = Math.min(1.2, seconds * 0.45);
  const stopTime = swellEnvelope(amplitude.gain, startTime, riseSeconds, velocity * 0.3, Math.max(0, seconds - riseSeconds), 1.2);
  for (const [ratio, level] of [[1, 0.6], [1.004, 0.5], [2.76, 0.07]] as const) {
    connectInSeries(patch.oscillator('sine', hertz * ratio, startTime, stopTime), patch.gain(level), amplitude);
  }
  amplitude.connect(patch.output);
}

/** A bass string hit with the wood of the bow, or a piano's lowest wire struck directly. */
function struckString(patch: Patch, { startTime, hertz, velocity }: PlayedNote): void {
  strike(patch, {
    startTime, frequencyHertz: hertz, level: velocity, attackSeconds: 0.003,
    partials: stiffStringOvertones(6, 0.0012, 0.45 + 0.35 * velocity, 0.75),
  });
  noiseBurst(patch, {
    startTime, colour: 'pink', filter: 'bandpass', fromHertz: 700 + 1100 * velocity, toHertz: 300, attackSeconds: 0.002, decaySeconds: 0.05, level: velocity * 0.5,
  });
}

/** A kettledrum in a stone room. */
function timpani(patch: Patch, { startTime, hertz, velocity }: PlayedNote): void {
  thump(patch, { startTime, fromHertz: hertz * 1.25, toHertz: hertz * 0.97, decaySeconds: 0.9, level: velocity, attackSeconds: 0.004 });
  strike(patch, {
    startTime, frequencyHertz: hertz, level: velocity * 0.4, partials: [{ ratio: 1.5, level: 0.5, decaySeconds: 0.5 }, { ratio: 1.99, level: 0.3, decaySeconds: 0.3 }],
  });
  noiseBurst(patch, {
    startTime, colour: 'brown', filter: 'lowpass', fromHertz: 900, toHertz: 200, attackSeconds: 0.002, decaySeconds: 0.09, level: velocity * 0.6,
  });
}

/** Something the size of a boat, set down on the sea bed. */
function abyssalHit(patch: Patch, { startTime, hertz, velocity }: PlayedNote): void {
  thump(patch, { startTime, fromHertz: hertz * 1.7, toHertz: hertz * 0.8, decaySeconds: 2.6, level: velocity * 1.3, attackSeconds: 0.006 });
  noiseBurst(patch, {
    startTime, colour: 'brown', filter: 'lowpass', fromHertz: 520, toHertz: 90, attackSeconds: 0.02, decaySeconds: 1.8, level: velocity * 0.9,
  });
}

/** Two dry sticks, or bones; pitch is not the point. */
function dryStrike(patch: Patch, { startTime, velocity }: PlayedNote): void {
  noiseBurst(patch, {
    startTime, colour: 'white', filter: 'bandpass', fromHertz: 2300, toHertz: 1500, quality: 3, attackSeconds: 0.001, decaySeconds: 0.05, level: velocity,
  });
}

/** A pulse at the edge of hearing: a soft-headed beat that could be your own. */
function lowPulse(patch: Patch, { startTime, hertz, velocity }: PlayedNote): void {
  const amplitude = patch.gain(0);
  const stopTime = strikeEnvelope(amplitude.gain, startTime, 0.03, velocity, 0.55);
  const tone = patch.oscillator('triangle', hertz, startTime, stopTime);
  connectInSeries(tone, patch.filter('lowpass', 150 + 200 * clampToUnit(velocity)), amplitude, patch.output);
}

export interface Instrument {
  perform: (patch: Patch, note: PlayedNote) => void;
  /** Linear gain that brings the instruments level with one another; set from measurement. */
  level: number;
  /** Everything here is some way off. */
  reverb: number;
}

export const INSTRUMENTS = {
  feltPiano: { perform: feltPiano, level: 0.3, reverb: 0.35 },
  harmonium: { perform: harmonium, level: 0.34, reverb: 0.45 },
  strings: { perform: strings, level: 0.2, reverb: 0.5 },
  tremoloStrings: { perform: tremoloStrings, level: 0.24, reverb: 0.4 },
  reversedStrings: { perform: reversedStrings, level: 0.22, reverb: 0.6 },
  bowedMetal: { perform: bowedMetal, level: 0.22, reverb: 0.6 },
  lowBrass: { perform: lowBrass, level: 0.3, reverb: 0.4 },
  choirVoice: { perform: choirVoice, level: 0.3, reverb: 0.8 },
  musicBox: { perform: musicBox, level: 0.2, reverb: 0.35 },
  glass: { perform: glass, level: 0.2, reverb: 0.8 },
  struckString: { perform: struckString, level: 0.34, reverb: 0.15 },
  timpani: { perform: timpani, level: 0.45, reverb: 0.3 },
  abyssalHit: { perform: abyssalHit, level: 0.6, reverb: 0.45 },
  dryStrike: { perform: dryStrike, level: 0.2, reverb: 0.25 },
  lowPulse: { perform: lowPulse, level: 0.4, reverb: 0.05 },
} as const satisfies Record<string, Instrument>;

export type InstrumentName = keyof typeof INSTRUMENTS;
