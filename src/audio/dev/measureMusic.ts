/** Offline renderings of the score: each state by itself, how intensity builds, and the journeys between states. */
import type { AudioConditions } from '../conditions';
import type { Soundscape } from '../soundscape';
import { CALM_DAY, measureBuffer, renderPlay, type Levels } from './measure';
import { EXPECTATIONS } from './musicChecks';

const STATE_SECONDS = 40;
const SETTLING_SECONDS = 6;
const MUSIC_ALONE = { master: 1, ambience: 0, effects: 0, music: 1 };
const AMBIENCE_ALONE = { master: 1, ambience: 1, effects: 1, music: 0 };
const EVERYTHING = { master: 1, ambience: 1, effects: 1, music: 1 };

export interface StateLevels extends Levels {
  /** The same state with only the ambience sounding, dB RMS. */
  ambienceDecibels: number;
}

/** Every state for forty seconds, music and ambience measured apart. */
export async function measureMusicStates(): Promise<StateLevels[]> {
  const results: StateLevels[] = [];
  for (const { name, conditions } of EXPECTATIONS) {
    const full = { ...CALM_DAY, ...conditions };
    const music = await renderPlay({ seconds: STATE_SECONDS, volumes: MUSIC_ALONE, conditionsAt: () => full });
    const ambience = await renderPlay({ seconds: STATE_SECONDS, volumes: AMBIENCE_ALONE, conditionsAt: () => full });
    results.push({
      ...measureBuffer(name, music, SETTLING_SECONDS), ambienceDecibels: measureBuffer(name, ambience, SETTLING_SECONDS).averageDecibels,
    });
  }
  return results;
}

export interface IntensityLevels extends Levels {
  /** Centre of gravity of the spectrum: higher is brighter. */
  centroidHertz: number;
}

/** The music is partly chance, so each intensity is judged by the average of several fights. */
const FIGHT_SEEDS = [1978, 1928, 46];
const FIGHT_SECONDS = 40;

/** The same fight at rising intensity. Loudness and brightness should both climb. */
export async function measureIntensities(threatKind: AudioConditions['threatKind']): Promise<IntensityLevels[]> {
  const results: IntensityLevels[] = [];
  for (const combatIntensity of [0, 0.25, 0.5, 0.75, 1]) {
    const conditions: AudioConditions = { ...CALM_DAY, inCombat: true, combatIntensity, threatKind };
    const fights: IntensityLevels[] = [];
    for (const musicSeed of FIGHT_SEEDS) {
      const buffer = await renderPlay({ seconds: FIGHT_SECONDS, volumes: MUSIC_ALONE, conditionsAt: () => conditions, musicSeed });
      fights.push({ ...measureBuffer('', buffer, 3), centroidHertz: spectralCentroid(buffer, 3) });
    }
    const average = (read: (fight: IntensityLevels) => number): number =>
      fights.reduce((total, fight) => total + read(fight), 0) / fights.length;
    results.push({
      name: `${threatKind} at ${combatIntensity}`, finite: fights.every((fight) => fight.finite),
      peak: Math.max(...fights.map((fight) => fight.peak)), peakDecibels: Math.max(...fights.map((fight) => fight.peakDecibels)),
      loudestDecibels: average((fight) => fight.loudestDecibels), averageDecibels: average((fight) => fight.averageDecibels),
      audibleSeconds: average((fight) => fight.audibleSeconds), centroidHertz: average((fight) => fight.centroidHertz),
    });
  }
  return results;
}

interface Stage {
  name: string;
  seconds: number;
  /** Conditions at a point 0..1 through the stage. */
  conditions: (progress: number) => Partial<AudioConditions>;
  /** Something that happens as the stage begins. */
  onEnter?: (soundscape: Soundscape) => void;
}

const FIGHT = { inCombat: true, threatKind: 'thrall' } as const;
const still = (conditions: Partial<AudioConditions>) => (): Partial<AudioConditions> => conditions;

const JOURNEYS: readonly { name: string; stages: readonly Stage[] }[] = [
  { name: 'a whole encounter', stages: [
    { name: 'explore', seconds: 25, conditions: still({}) },
    { name: 'stalked', seconds: 25, conditions: still({ stalked: true, threatKind: 'thrall' }), onEnter: (soundscape) => soundscape.play('monsterNoticed') },
    { name: 'combat, low', seconds: 20, conditions: still({ ...FIGHT, combatIntensity: 0.15 }), onEnter: (soundscape) => soundscape.play('combatStarted') },
    { name: 'combat, high', seconds: 20, conditions: still({ ...FIGHT, combatIntensity: 0.95 }) },
    { name: 'victory', seconds: 9, conditions: still({}), onEnter: (soundscape) => soundscape.gesture({ kind: 'victory' }) },
    { name: 'the silence after', seconds: 14, conditions: still({}) },
  ] },
  { name: 'losing', stages: [
    { name: 'combat', seconds: 20, conditions: still({ ...FIGHT, combatIntensity: 0.9 }) },
    { name: 'defeat', seconds: 10, conditions: still({}), onEnter: (soundscape) => soundscape.gesture({ kind: 'defeat' }) },
    { name: 'afterwards', seconds: 12, conditions: still({}) },
  ] },
  { name: 'running', stages: [
    { name: 'combat', seconds: 15, conditions: still({ ...FIGHT, combatIntensity: 0.7 }) },
    { name: 'fled', seconds: 9, conditions: still({}), onEnter: (soundscape) => soundscape.gesture({ kind: 'fled' }) },
  ] },
  { name: 'nightfall', stages: [
    { name: 'day', seconds: 25, conditions: still({ hourOfDay: 17 }) },
    { name: 'dusk', seconds: 20, conditions: (progress) => ({ hourOfDay: 17.5 + 2.5 * progress }), onEnter: (soundscape) => soundscape.gesture({ kind: 'nightFalls' }) },
    { name: 'night', seconds: 30, conditions: still({ hourOfDay: 22 }) },
  ] },
  { name: 'walking to the ring', stages: [
    { name: 'far', seconds: 20, conditions: still({}) },
    { name: 'approaching', seconds: 30, conditions: (progress) => ({ nearRitualSite: progress }) },
    { name: 'there', seconds: 25, conditions: still({ nearRitualSite: 1 }) },
  ] },
  { name: 'sanity 1 to 0', stages: [
    { name: 'whole', seconds: 20, conditions: still({}) },
    { name: 'going', seconds: 50, conditions: (progress) => ({ sanity: 1 - progress }) },
    { name: 'gone', seconds: 30, conditions: still({ sanity: 0 }) },
  ] },
  { name: 'arrival', stages: [
    { name: 'horn and hymn', seconds: 28, conditions: still({ siteKind: 'ferry_dock', nearSea: 1 }), onEnter: (soundscape) => soundscape.arrive() },
  ] },
];

/** Plays each journey through with everything sounding, and measures it stage by stage. */
export async function measureJourneys(): Promise<Levels[]> {
  const results: Levels[] = [];
  for (const { name, stages } of JOURNEYS) {
    const seconds = stages.reduce((total, stage) => total + stage.seconds, 0);
    const beginnings = stages.map((_, index) => stages.slice(0, index).reduce((total, stage) => total + stage.seconds, 0));
    const conditionsAt = (time: number): AudioConditions => {
      const index = beginnings.filter((beginning) => beginning <= time).length - 1;
      const stage = stages[index];
      return { ...CALM_DAY, ...stage?.conditions((time - (beginnings[index] ?? 0)) / stage.seconds) };
    };
    const cues = stages.flatMap(({ onEnter }, index) => (onEnter ? [{ atSeconds: beginnings[index] ?? 0, perform: onEnter }] : []));
    const buffer = await renderPlay({ seconds, volumes: EVERYTHING, conditionsAt, cues });
    const musicOnly = await renderPlay({ seconds, volumes: MUSIC_ALONE, conditionsAt, cues });
    stages.forEach((stage, index) => {
      const from = beginnings[index] ?? 0;
      results.push(measureBuffer(`${name}: ${stage.name}`, buffer, from, from + stage.seconds));
      results.push(measureBuffer('   music alone', musicOnly, from, from + stage.seconds));
    });
  }
  return results;
}

const TRANSFORM_SIZE = 4096;

/** The average pitch, weighted by energy, of everything in a recording. */
function spectralCentroid(buffer: AudioBuffer, fromSeconds: number): number {
  const samples = buffer.getChannelData(0);
  let weighted = 0;
  let total = 0;
  for (let start = Math.floor(fromSeconds * buffer.sampleRate); start + TRANSFORM_SIZE <= samples.length; start += TRANSFORM_SIZE) {
    const spectrum = powerSpectrum(samples.subarray(start, start + TRANSFORM_SIZE));
    spectrum.forEach((power, bin) => {
      weighted += power * bin;
      total += power;
    });
  }
  return (weighted / total) * (buffer.sampleRate / TRANSFORM_SIZE);
}

/** Power at each frequency of a short, windowed stretch of sound, by the usual radix-2 fast Fourier transform. */
function powerSpectrum(samples: Float32Array): Float64Array {
  const size = samples.length;
  const real = Float64Array.from(samples, (sample, index) => sample * (0.5 - 0.5 * Math.cos((2 * Math.PI * index) / size)));
  const imaginary = new Float64Array(size);
  for (let index = 1, reversed = 0; index < size; index++) {
    let bit = size >> 1;
    for (; reversed & bit; bit >>= 1) reversed ^= bit;
    reversed ^= bit;
    if (index < reversed) [real[index], real[reversed]] = [real[reversed]!, real[index]!];
  }
  for (let span = 2; span <= size; span *= 2) {
    for (let start = 0; start < size; start += span) {
      for (let offset = 0; offset < span / 2; offset++) {
        const angle = (-2 * Math.PI * offset) / span;
        const low = start + offset;
        const high = low + span / 2;
        const turnedReal = real[high]! * Math.cos(angle) - imaginary[high]! * Math.sin(angle);
        const turnedImaginary = real[high]! * Math.sin(angle) + imaginary[high]! * Math.cos(angle);
        real[high] = real[low]! - turnedReal;
        imaginary[high] = imaginary[low]! - turnedImaginary;
        real[low]! += turnedReal;
        imaginary[low]! += turnedImaginary;
      }
    }
  }
  return Float64Array.from({ length: size / 2 }, (_, bin) => real[bin]! ** 2 + imaginary[bin]! ** 2);
}
