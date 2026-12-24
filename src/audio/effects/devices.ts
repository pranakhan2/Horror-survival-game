/** Old machinery and older stones answering a touch. */
import { slideFrequency, swellEnvelope } from '../envelope';
import { connectInSeries, type Patch } from '../patch';
import { randomBetween } from '../random';
import { noiseBurst, noiseSwell, strike, sustainedTone, thump } from './instruments';
import { defineSound, PRIORITY } from './soundDefinition';

/** Two dry coughs, then the engine catches and settles into a hum that lingers before the wind covers it. */
function generatorStarts(patch: Patch, startTime: number): void {
  for (const coughTime of [0, 0.55]) {
    for (let stroke = 0; stroke < 3; stroke++) {
      const strokeTime = startTime + coughTime + stroke * 0.085;
      thump(patch, { startTime: strokeTime, fromHertz: 130, toHertz: 70, decaySeconds: 0.08, level: 0.8 });
      noiseBurst(patch, {
        startTime: strokeTime, colour: 'pink', filter: 'lowpass', fromHertz: 1400, toHertz: 500,
        attackSeconds: 0.005, decaySeconds: 0.07, level: 0.7,
      });
    }
  }
  const catchTime = startTime + 1.25;
  const amplitude = patch.gain(0);
  const endTime = swellEnvelope(amplitude.gain, catchTime, 0.4, 0.6, 5, 9);
  const casing = patch.filter('lowpass', 420, 1.5);
  const firing = patch.oscillator('sawtooth', 28, catchTime, endTime);
  slideFrequency(firing.frequency, catchTime, 19, 30, 1.6);
  connectInSeries(firing, casing, amplitude, patch.output);
  // Mains hum: this side of the Atlantic it sits at 60 Hz and its octave.
  const hum = patch.gain(0.35);
  connectInSeries(patch.oscillator('sine', 120, catchTime, endTime), hum, amplitude);
}

/** Stone singing like a wet glass rim, in an interval no one would choose. */
function runeTone(patch: Patch, startTime: number): void {
  const frequencyHertz = randomBetween(505, 540);
  for (const [ratio, level] of [[1, 0.5], [1.007, 0.45], [1.468, 0.3], [2.83, 0.12]] as const) {
    sustainedTone(patch, {
      startTime, type: 'sine', frequencyHertz: frequencyHertz * ratio, endFrequencyHertz: frequencyHertz * ratio * 0.985,
      riseSeconds: 0.5, holdSeconds: 0.5, fallSeconds: 3, level,
    });
  }
  thump(patch, { startTime, fromHertz: 70, toHertz: 45, decaySeconds: 1.2, level: 0.5, attackSeconds: 0.05 });
}

/** A heavy switch, and the great lamp's glass and gears beginning to turn. */
function lampLit(patch: Patch, startTime: number): void {
  mechanism(patch, startTime);
  strike(patch, {
    startTime: startTime + 0.25, frequencyHertz: 1240, level: 0.35, attackSeconds: 0.2,
    partials: [{ ratio: 1, level: 0.5, decaySeconds: 2.5 }, { ratio: 1.504, level: 0.3, decaySeconds: 2 }],
  });
  sustainedTone(patch, {
    startTime: startTime + 0.2, type: 'sawtooth', frequencyHertz: 60, brightnessHertz: 260, riseSeconds: 1.2, holdSeconds: 1.5, fallSeconds: 3, level: 0.4,
  });
}

/** Static opening up, with a carrier whistle sliding through it: someone, or the sea. */
function radioWakes(patch: Patch, startTime: number): void {
  mechanism(patch, startTime);
  noiseSwell(patch, {
    startTime: startTime + 0.15, colour: 'white', filter: 'bandpass', fromHertz: 1500, toHertz: 2400, quality: 1.5,
    riseSeconds: 0.1, holdSeconds: 1.4, fallSeconds: 1.2, level: 0.5,
  });
  sustainedTone(patch, {
    startTime: startTime + 0.4, type: 'sine', frequencyHertz: 1900, endFrequencyHertz: 640, riseSeconds: 0.2, holdSeconds: 0.6, fallSeconds: 0.9, level: 0.12,
  });
}

/** Any other device: a stiff switch thrown. */
function mechanism(patch: Patch, startTime: number): void {
  strike(patch, {
    startTime, frequencyHertz: 540, level: 0.6,
    partials: [{ ratio: 1, level: 0.6, decaySeconds: 0.1 }, { ratio: 2.7, level: 0.3, decaySeconds: 0.06 }],
  });
  thump(patch, { startTime: startTime + 0.015, fromHertz: 180, toHertz: 90, decaySeconds: 0.14, level: 0.9 });
}

const MACHINE = { reverb: 0.25, priority: PRIORITY.important } as const;

export const DEVICE_SOUNDS = {
  generatorStarts: defineSound(generatorStarts, { ...MACHINE, level: 0.3 }),
  runeTone: defineSound(runeTone, { ...MACHINE, level: 0.14, reverb: 0.9 }),
  lampLit: defineSound(lampLit, { ...MACHINE, level: 0.4, reverb: 0.4 }),
  radioWakes: defineSound(radioWakes, { ...MACHINE, level: 0.45, reverb: 0.1 }),
  mechanism: defineSound(mechanism, { ...MACHINE, level: 0.4 }),
} as const;
