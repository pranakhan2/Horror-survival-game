/** The marks the story leaves: discoveries, dread, nightfall and morning, collapse. */
import { connectInSeries, type Patch } from '../patch';
import { randomBetween } from '../random';
import { bow, noiseSwell, strike, sustainedTone, thump, type Overtone } from './instruments';
import { defineSound, PRIORITY } from './soundDefinition';

/** A small bronze bell: its partials disagree slightly, as a real bell's do. */
const BELL: readonly Overtone[] = [
  { ratio: 0.5, level: 0.25, decaySeconds: 3.2 },
  { ratio: 1, level: 0.5, decaySeconds: 2.6 },
  { ratio: 1.19, level: 0.18, decaySeconds: 1.8 },
  { ratio: 2, level: 0.2, decaySeconds: 1.2 },
  { ratio: 2.74, level: 0.08, decaySeconds: 0.7 },
];

/** A piano's bass string, stiff with age: each overtone a little sharper than it should be. */
const OLD_PIANO_STRING: readonly Overtone[] = [
  { ratio: 1, level: 0.6, decaySeconds: 4 },
  { ratio: 2.004, level: 0.45, decaySeconds: 3 },
  { ratio: 3.016, level: 0.3, decaySeconds: 2.2 },
  { ratio: 4.04, level: 0.2, decaySeconds: 1.5 },
  { ratio: 5.08, level: 0.12, decaySeconds: 1 },
  { ratio: 7.2, level: 0.06, decaySeconds: 0.5 },
];

/** Two quiet bell notes, A down to D: a place has been given its name. */
function siteDiscovered(patch: Patch, startTime: number): void {
  strike(patch, { startTime, frequencyHertz: 440, partials: BELL, level: 0.8, attackSeconds: 0.006 });
  strike(patch, { startTime: startTime + 0.62, frequencyHertz: 293.7, partials: BELL, level: 0.7, attackSeconds: 0.006 });
}

/** One low bell-like note, more thought than heard. */
function questStarted(patch: Patch, startTime: number): void {
  strike(patch, { startTime, frequencyHertz: 220, partials: BELL, level: 0.7, attackSeconds: 0.03 });
}

/** The same note answered by the fifth above: the nearest this island comes to reassurance. */
function questCompleted(patch: Patch, startTime: number): void {
  questStarted(patch, startTime);
  strike(patch, { startTime: startTime + 0.45, frequencyHertz: 330, partials: BELL, level: 0.55, attackSeconds: 0.03 });
}

/** A single low key pressed on a piano nobody has tuned, with its neighbour faintly caught. */
function incident(patch: Patch, startTime: number): void {
  strike(patch, { startTime, frequencyHertz: 65.4, partials: OLD_PIANO_STRING, level: 1, attackSeconds: 0.004 });
  strike(patch, { startTime: startTime + 0.01, frequencyHertz: 69.6, partials: OLD_PIANO_STRING, level: 0.35, attackSeconds: 0.004 });
}

/** Night: one long low horn note that sags at the end, from no ship on any register. */
function nightFell(patch: Patch, startTime: number): void {
  for (const [frequencyHertz, level] of [[73.4, 0.7], [74.1, 0.6], [110.5, 0.35]] as const) {
    sustainedTone(patch, {
      startTime, type: 'sawtooth', frequencyHertz, endFrequencyHertz: frequencyHertz * 0.93, brightnessHertz: 380,
      riseSeconds: 1.6, holdSeconds: 2.4, fallSeconds: 3.4, level,
    });
  }
}

/** Morning: the wind thins out, and there are gulls, or something doing their part. */
function dayBegan(patch: Patch, startTime: number): void {
  noiseSwell(patch, {
    startTime, colour: 'pink', filter: 'bandpass', fromHertz: 520, toHertz: 1500, riseSeconds: 1.4, fallSeconds: 4.2, level: 0.7,
  });
  for (const delay of [1.5, 1.95, 2.35, 4.1]) {
    gullCry(patch, startTime + delay + randomBetween(0, 0.12), randomBetween(1050, 1250), 0.35);
  }
}

/** One mewing call: a quick scoop up, then a longer fall. Low-pitched, it stops sounding like a gull. */
export function gullCry(patch: Patch, startTime: number, pitchHertz: number, level: number, durationSeconds = 0.38): void {
  const endTime = startTime + durationSeconds;
  const voice = patch.oscillator('sawtooth', pitchHertz, startTime, endTime);
  voice.frequency.setValueAtTime(pitchHertz * 0.75, startTime);
  voice.frequency.exponentialRampToValueAtTime(pitchHertz * 1.2, startTime + durationSeconds * 0.25);
  voice.frequency.exponentialRampToValueAtTime(pitchHertz * 0.7, endTime);
  const amplitude = patch.gain(0);
  amplitude.gain.setValueAtTime(0, startTime);
  amplitude.gain.linearRampToValueAtTime(level, startTime + durationSeconds * 0.2);
  amplitude.gain.linearRampToValueAtTime(0, endTime);
  connectInSeries(voice, patch.filter('bandpass', pitchHertz * 1.8, 2), amplitude, patch.output);
}

/** Lub-dub, from the inside. */
function heartbeat(patch: Patch, startTime: number): void {
  thump(patch, { startTime, fromHertz: 96, toHertz: 48, decaySeconds: 0.17, level: 1, attackSeconds: 0.012 });
  thump(patch, { startTime: startTime + 0.24, fromHertz: 80, toHertz: 42, decaySeconds: 0.2, level: 0.7, attackSeconds: 0.012 });
}

/** Seconds from the start of the collapse to each heartbeat: slower, then not at all. */
const FAILING_HEARTBEATS_SECONDS = [0.35, 1.25, 2.3, 3.55, 5.1];

/** Blacking out: nothing left but your own heart, slowing. */
function collapse(patch: Patch, startTime: number): void {
  FAILING_HEARTBEATS_SECONDS.forEach((delay, index) => {
    const strength = 1 - index * 0.15;
    const beatTime = startTime + delay;
    thump(patch, { startTime: beatTime, fromHertz: 96, toHertz: 48, decaySeconds: 0.18, level: strength, attackSeconds: 0.012 });
    thump(patch, { startTime: beatTime + 0.27, fromHertz: 80, toHertz: 42, decaySeconds: 0.22, level: strength * 0.7, attackSeconds: 0.012 });
  });
  bow(patch, { startTime, frequencyHertz: 82, endFrequencyHertz: 55, riseSeconds: 0.2, holdSeconds: 0.1, fallSeconds: 2.2, level: 0.3 });
}

/** How long the rest of the world stays silent around a collapse: the heartbeats and a pause after them. */
export const COLLAPSE_SILENCE_SECONDS = 7;

const MARK = { reverb: 0.55, priority: PRIORITY.important } as const;

export const STORY_SOUNDS = {
  siteDiscovered: defineSound(siteDiscovered, { ...MARK, level: 0.22 }),
  questStarted: defineSound(questStarted, { ...MARK, tuneToRootMidi: 57, level: 0.15 }),
  questCompleted: defineSound(questCompleted, { ...MARK, tuneToRootMidi: 57, level: 0.17 }),
  incident: defineSound(incident, { ...MARK, tuneToRootMidi: 36, duckMusic: { level: 0.35, seconds: 1.5 }, level: 0.32 }),
  nightFell: defineSound(nightFell, { ...MARK, level: 0.14, reverb: 0.8 }),
  dayBegan: defineSound(dayBegan, { ...MARK, level: 0.25, reverb: 0.6 }),
  heartbeat: defineSound(heartbeat, { level: 0.35, reverb: 0, bus: 'ambience' }),
  collapse: defineSound(collapse, { level: 0.7, reverb: 0, bus: 'foreground', priority: PRIORITY.essential }),
} as const;
