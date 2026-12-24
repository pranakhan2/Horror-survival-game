/** The last sound of the game, one for each way it can close. */
import { swellEnvelope } from '../envelope';
import { connectInSeries, type Patch } from '../patch';
import { choir, noiseSwell, sustainedTone } from './instruments';
import { defineSound, PRIORITY } from './soundDefinition';

/** The seal holds: a long exhalation as the pressure leaves the air. The clean wind afterwards is the ambience's. */
function sealCloses(patch: Patch, startTime: number): void {
  sustainedTone(patch, {
    startTime, type: 'triangle', frequencyHertz: 98, endFrequencyHertz: 49, riseSeconds: 0.05, holdSeconds: 0.1, fallSeconds: 2.4, level: 0.8,
  });
  noiseSwell(patch, {
    startTime: startTime + 0.2, colour: 'pink', filter: 'bandpass', fromHertz: 300, toHertz: 2200, riseSeconds: 2.5, fallSeconds: 5, level: 0.5,
  });
}

/** The ferry's diesel, close underfoot, then further and further off across the water. */
function ferryDeparts(patch: Patch, startTime: number): void {
  const amplitude = patch.gain(0);
  const endTime = swellEnvelope(amplitude.gain, startTime, 1.5, 0.8, 4, 15);
  const distance = patch.filter('lowpass', 520);
  distance.frequency.setValueAtTime(520, startTime + 4);
  distance.frequency.exponentialRampToValueAtTime(110, endTime);
  for (const firingHertz of [31, 31.4, 62.3]) patch.oscillator('sawtooth', firingHertz, startTime, endTime).connect(distance);
  const wake = patch.gain(0.6);
  connectInSeries(patch.noise('brown', startTime, endTime), wake, distance);
  connectInSeries(distance, amplitude, patch.output);
}

/** Where each singer begins, and where all of them arrive: from the wrong chord into an open D major. */
const CHOIR_RESOLUTION_HERTZ = [[110, 110], [138, 146.8], [158, 185], [169, 220], [226, 293.7]] as const;

/** The choir you have been hearing all along finds its chord, and you know the words. */
function choirResolves(patch: Patch, startTime: number): void {
  const amplitude = patch.gain(0);
  amplitude.connect(patch.output);
  const endTime = swellEnvelope(amplitude.gain, startTime, 3.5, 1.6, 9, 9);
  const { singers } = choir(patch, amplitude, CHOIR_RESOLUTION_HERTZ.map(([from]) => from), startTime, endTime);
  singers.forEach((singer, index) => {
    const [fromHertz, toHertz] = CHOIR_RESOLUTION_HERTZ[Math.floor(index / 2)] ?? CHOIR_RESOLUTION_HERTZ[0];
    singer.frequency.setValueAtTime(fromHertz, startTime + 2.5);
    singer.frequency.exponentialRampToValueAtTime(toHertz, startTime + 7);
  });
}

/** Everything stops at once, and what is left is the ringing in your own ears, and then not that. */
function finalRinging(patch: Patch, startTime: number): void {
  for (const frequencyHertz of [5210, 5224]) {
    sustainedTone(patch, { startTime, type: 'sine', frequencyHertz, riseSeconds: 0.02, holdSeconds: 1.2, fallSeconds: 7, level: 0.5 });
  }
}

const LAST_SOUND = { bus: 'foreground', priority: PRIORITY.essential } as const;

export const ENDING_SOUNDS = {
  sealCloses: defineSound(sealCloses, { ...LAST_SOUND, level: 0.4, reverb: 0.5 }),
  ferryDeparts: defineSound(ferryDeparts, { ...LAST_SOUND, level: 0.25, reverb: 0.15 }),
  choirResolves: defineSound(choirResolves, { ...LAST_SOUND, level: 0.5, reverb: 0.6 }),
  finalRinging: defineSound(finalRinging, { ...LAST_SOUND, level: 0.08, reverb: 0 }),
} as const;
