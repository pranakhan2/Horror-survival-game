/**
 * Renders sounds faster than real time through the real mixing desk and measures them,
 * so that levels can be judged by number as well as by ear.
 */
import type { AudioConditions } from '../conditions';
import { SOUND_NAMES, type SoundName } from '../effects/sounds';
import { Mixer } from '../mixer';
import { createNoiseBank } from '../noise';
import { CONTROL_STEP_SECONDS, Soundscape } from '../soundscape';
import { VoicePool } from '../voices';

const SAMPLE_RATE_HERTZ = 44100;
const RENDER_QUANTUM_FRAMES = 128;
/** The ear judges loudness over a moment about this long. */
const LOUDNESS_WINDOW_SECONDS = 0.4;
const SILENCE_DECIBELS = -60;
const FLOOR_DECIBELS = -120;

const ONE_SHOT_RENDER_SECONDS = 14;
const LONG_RENDER_SECONDS = 26;
const LONG_SOUNDS: readonly SoundName[] = ['generatorStarts', 'ferryDeparts', 'choirResolves', 'finalRinging', 'sealCloses'];

const SCENE_SECONDS = 26;
/** Layers glide in from silence, so the opening seconds of a scene are not measured. */
const SCENE_SETTLING_SECONDS = 9;

export interface Levels {
  name: string;
  /** Largest sample, linear; 1 is full scale. */
  peak: number;
  peakDecibels: number;
  /** RMS of the loudest moment. */
  loudestDecibels: number;
  /** RMS over the whole measured span. */
  averageDecibels: number;
  /** Time from the start until it falls below -60 dB for good. */
  audibleSeconds: number;
  /** False if any sample was NaN or infinite. */
  finite: boolean;
}

export interface Scene {
  name: string;
  conditions: AudioConditions;
  /** Something to do part-way through, such as ending the game. */
  action?: { atSeconds: number; perform: (soundscape: Soundscape) => void };
  /** Where to begin measuring, when the usual settling time is not enough. */
  measureFromSeconds?: number;
}

const CALM_DAY: AudioConditions = {
  hourOfDay: 12, sanity: 1, inCombat: false, indoors: false, nearSea: 0.1, nearRitualSite: 0, moving: false, terrainUnderfoot: 'grass',
};
const WORST_NIGHT: AudioConditions = {
  hourOfDay: 1, sanity: 0, inCombat: true, indoors: false, nearSea: 1, nearRitualSite: 1, moving: false, terrainUnderfoot: 'marsh',
};
const AFTER_ENDING_SECONDS = 19;
const ending = (name: string, end: Parameters<Soundscape['end']>[0]): Scene => ({
  name, conditions: { ...WORST_NIGHT, inCombat: false }, measureFromSeconds: AFTER_ENDING_SECONDS,
  action: { atSeconds: 3, perform: (soundscape) => soundscape.end(end) },
});

export const SCENES: readonly Scene[] = [
  { name: 'day, inland', conditions: CALM_DAY },
  { name: 'day, on the beach', conditions: { ...CALM_DAY, nearSea: 1, terrainUnderfoot: 'sand' } },
  { name: 'day, indoors', conditions: { ...CALM_DAY, indoors: true, terrainUnderfoot: 'floor' } },
  { name: 'night, inland', conditions: { ...CALM_DAY, hourOfDay: 1 } },
  { name: 'night, marsh', conditions: { ...CALM_DAY, hourOfDay: 1, terrainUnderfoot: 'marsh' } },
  { name: 'night, indoors', conditions: { ...CALM_DAY, hourOfDay: 1, indoors: true, terrainUnderfoot: 'floor' } },
  { name: 'approaching the ring', conditions: { ...CALM_DAY, hourOfDay: 22, nearRitualSite: 0.5, nearSea: 0 } },
  { name: 'at the ring, night', conditions: { ...CALM_DAY, hourOfDay: 1, nearRitualSite: 1, nearSea: 0 } },
  { name: 'combat, day', conditions: { ...CALM_DAY, inCombat: true } },
  { name: 'sanity 0.35', conditions: { ...CALM_DAY, sanity: 0.35 } },
  { name: 'sanity 0.15', conditions: { ...CALM_DAY, sanity: 0.15 } },
  { name: 'sanity 0', conditions: { ...CALM_DAY, sanity: 0 } },
  { name: 'everything at once', conditions: WORST_NIGHT },
  {
    name: 'during a collapse', conditions: CALM_DAY, measureFromSeconds: 21,
    action: { atSeconds: 19, perform: (soundscape) => soundscape.mixer.duck(0, 7, 4) },
  },
  ending('after ending: seal', 'ritual_undone'),
  ending('after ending: escaped', 'escaped'),
  ending('after ending: joined the fog', 'joined_the_fog'),
  ending('after ending: died', 'died'),
];

/** Renders one one-shot by itself, through reverb, compressor and limiter. */
export async function measureSound(name: SoundName): Promise<Levels> {
  const seconds = LONG_SOUNDS.includes(name) ? LONG_RENDER_SECONDS : ONE_SHOT_RENDER_SECONDS;
  const context = offlineContext(seconds);
  const voices = new VoicePool(context, new Mixer(context), createNoiseBank(context));
  voices.play(name);
  return measureBuffer(name, await context.startRendering());
}

export async function measureAllSounds(): Promise<Levels[]> {
  const results: Levels[] = [];
  for (const name of SOUND_NAMES) results.push(await measureSound(name));
  return results;
}

/** The worst case for the limiter: the loudest sounds in the game all starting on the same instant. */
export async function measurePileUp(): Promise<Levels> {
  const context = offlineContext(ONE_SHOT_RENDER_SECONDS);
  const voices = new VoicePool(context, new Mixer(context), createNoiseBank(context));
  const loudSounds: SoundName[] = [
    'gunshot', 'flareShot', 'fireBurst', 'heavyHit', 'hit', 'combatStarted', 'monsterKilled', 'monsterNoticed',
    'incident', 'nightFell', 'collapse', 'fallIntoVoid', 'choirResolves', 'ferryDeparts',
  ];
  for (const name of loudSounds) voices.play(name, { loudness: 2 });
  return measureBuffer('pile-up of every loud sound', await context.startRendering());
}

/** Runs the real ambience through a scene, pausing the rendering for each control step. */
export async function measureScene(scene: Scene): Promise<Levels> {
  const context = offlineContext(SCENE_SECONDS);
  const soundscape = new Soundscape(context);
  let actionPending = scene.action !== undefined;
  const steps = Math.floor(SCENE_SECONDS / CONTROL_STEP_SECONDS) - 1;
  for (let step = 0; step < steps; step++) {
    const quantum = Math.floor((step * CONTROL_STEP_SECONDS * SAMPLE_RATE_HERTZ) / RENDER_QUANTUM_FRAMES);
    const time = (quantum * RENDER_QUANTUM_FRAMES) / SAMPLE_RATE_HERTZ;
    void context.suspend(time).then(() => {
      soundscape.update(scene.conditions, CONTROL_STEP_SECONDS);
      if (actionPending && scene.action && time >= scene.action.atSeconds) {
        actionPending = false;
        scene.action.perform(soundscape);
      }
      return context.resume();
    });
  }
  const buffer = await context.startRendering();
  return measureBuffer(scene.name, buffer, scene.measureFromSeconds ?? SCENE_SETTLING_SECONDS);
}

function offlineContext(seconds: number): OfflineAudioContext {
  return new OfflineAudioContext(2, seconds * SAMPLE_RATE_HERTZ, SAMPLE_RATE_HERTZ);
}

function measureBuffer(name: string, buffer: AudioBuffer, fromSeconds = 0): Levels {
  const channels = [buffer.getChannelData(0), buffer.getChannelData(1)];
  const windowLength = Math.floor(LOUDNESS_WINDOW_SECONDS * buffer.sampleRate);
  const quietPeak = Math.pow(10, SILENCE_DECIBELS / 20);
  const firstFrame = Math.floor(fromSeconds * buffer.sampleRate);
  let peak = 0;
  let totalEnergy = 0;
  let loudestEnergy = 0;
  let lastAudibleFrame = 0;
  let finite = true;

  for (let start = firstFrame; start < buffer.length; start += windowLength) {
    const end = Math.min(buffer.length, start + windowLength);
    let windowEnergy = 0;
    for (const samples of channels) {
      for (let frame = start; frame < end; frame++) {
        const sample = samples[frame] ?? 0;
        if (!Number.isFinite(sample)) finite = false;
        const magnitude = Math.abs(sample);
        if (magnitude > peak) peak = magnitude;
        if (magnitude > quietPeak) lastAudibleFrame = Math.max(lastAudibleFrame, frame);
        windowEnergy += (sample * sample) / channels.length;
      }
    }
    totalEnergy += windowEnergy;
    loudestEnergy = Math.max(loudestEnergy, windowEnergy / windowLength);
  }
  return {
    name, peak, finite,
    peakDecibels: toDecibels(peak),
    loudestDecibels: toDecibels(Math.sqrt(loudestEnergy)),
    averageDecibels: toDecibels(Math.sqrt(totalEnergy / (buffer.length - firstFrame))),
    audibleSeconds: lastAudibleFrame / buffer.sampleRate,
  };
}

function toDecibels(amplitude: number): number {
  return Math.max(FLOOR_DECIBELS, 20 * Math.log10(amplitude));
}
