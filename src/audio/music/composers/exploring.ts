/**
 * Music for walking about: now and then a few notes, over a chord so quiet it might be
 * the wind, and between them long stretches of nothing. It is written as it goes, and
 * keeps account of how much it has played so that silence always gets its share.
 */
import { HYMN, harmoniseHymn, setHymn, type HymnShape } from '../hymn';
import type { InstrumentName } from '../instruments';
import { OCTAVE, pitchOfStep, TONIC_MIDI, type ModeName } from '../modes';
import { chance, pick, type Composer, type Moment, type Note, type Passage } from '../score';
import type { SiteColour } from '../siteColours';

/** What distinguishes one kind of exploring from another. */
export interface ExploringStyle {
  mode: ModeName;
  melody: SiteColour['melody'];
  bed: InstrumentName;
  hymnChance: number;
  harmonised: boolean;
  /** Share of the time, 0..1, that a tune is allowed to be sounding. */
  melodyShare: number;
  secondsPerBeat: number;
  /** Octaves above or below the usual register for the tune. */
  octaveShift: number;
  velocity: number;
  /** Likelihood of a quiet chord beneath a passage. */
  bedChance: number;
  healed?: true;
}

/** Where the harmony may go from each step of the scale. Repeats are likelier choices. */
const NEXT_ROOT_STEP: Readonly<Record<number, readonly [number, ...number[]]>> = {
  0: [3, 6, 2, 5, 0], 2: [6, 3, 0], 3: [0, 0, 4, 6], 4: [0, 5, 3], 5: [2, 3, 6], 6: [0, 2, 0],
};
/** Wandering tunes mostly step, seldom leap. */
const WANDERING_STEPS = [-1, -1, -1, 1, 1, -2, 2, 3, -3] as const;
const LOWEST_WANDERING_STEP = -2;
const HIGHEST_WANDERING_STEP = 8;

const REST_SECONDS = { shortest: 7, longest: 15 };
const BREATH_SECONDS = { shortest: 1.5, longest: 4 };
/** How sharply the balance of tune and silence corrects itself. */
const CORRECTION = 5;
/** How much of its share the tune gives up as dread takes its place, 0..1. */
const TUNE_LOST_TO_DREAD = 0.65;
/** Below this much unease the hymn keeps its shape. */
const INVERSION_UNEASE = 0.25;

export class ExploringComposer implements Composer {
  private rootStep = 0;
  private secondsWritten = 0;
  private secondsOfMelody = 0;

  constructor(private readonly style: ExploringStyle) {}

  compose(moment: Moment): Passage {
    const { rng } = moment;
    this.rootStep = pick(rng, NEXT_ROOT_STEP[this.rootStep] ?? [0]);
    const share = this.secondsWritten === 0 ? 0 : this.secondsOfMelody / this.secondsWritten;
    const playsMelody = chance(rng, 0.5 + (this.style.melodyShare * (1 - TUNE_LOST_TO_DREAD * moment.dread) - share) * CORRECTION);
    const passage = playsMelody ? this.writeTune(moment) : this.writeRest(moment);
    this.secondsWritten += passage.seconds;
    return passage;
  }

  private writeRest(current: Moment): Passage {
    const seconds = current.rng.range(REST_SECONDS.shortest, REST_SECONDS.longest);
    return { seconds, notes: this.writeBed(current, seconds), rootMidi: this.rootMidi() };
  }

  private writeTune(current: Moment): Passage {
    const { rng } = current;
    // Rubato: no two phrases go at quite the same speed.
    const secondsPerBeat = this.style.secondsPerBeat * rng.range(0.88, 1.15);
    const tune = chance(rng, this.style.hymnChance) ? this.quoteHymn(current, secondsPerBeat) : this.wander(current, secondsPerBeat);
    const melodySeconds = Math.max(...tune.filter((note) => note.role === 'melody').map((note) => note.at + note.seconds));
    this.secondsOfMelody += melodySeconds;
    const seconds = melodySeconds + rng.range(BREATH_SECONDS.shortest, BREATH_SECONDS.longest);
    const isHarmonised = tune.some((note) => note.role === 'harmony');
    return { seconds, notes: isHarmonised ? tune : [...this.writeBed(current, seconds), ...tune], rootMidi: this.rootMidi() };
  }

  /** Three to six notes of the hymn, as though someone had it on the brain; the whole of it where it is at home. */
  private quoteHymn({ rng, unease }: Moment, secondsPerBeat: number): Note[] {
    this.rootStep = 0;
    const whole = this.style.harmonised && chance(rng, 0.5);
    const from = whole ? 0 : pick(rng, [0, 0, 0, 4, 6] as const);
    const count = whole ? HYMN.length : Math.min(HYMN.length - from, rng.int(3, 6));
    const setting = {
      mode: this.style.mode, instrument: pick(rng, this.style.melody), secondsPerBeat, from, count,
      velocity: this.style.velocity * rng.range(0.8, 1), shape: this.hymnShape(rng.next(), unease),
      tonicMidi: this.melodyTonic(), pan: rng.range(-0.25, 0.25),
    };
    const tune = setHymn(setting);
    if (!this.style.harmonised) return tune;
    const chords = harmoniseHymn({
      ...setting, tonicMidi: TONIC_MIDI, velocity: setting.velocity * 0.45, mistaken: chance(rng, unease * 0.6),
    });
    return [...tune, ...chords];
  }

  private hymnShape(roll: number, unease: number): HymnShape {
    if (this.style.healed) return 'healed';
    return unease > INVERSION_UNEASE && roll < unease ? 'inverted' : 'plain';
  }

  /** A short line that starts on the chord and drifts, never insisting on anything. */
  private wander({ rng }: Moment, secondsPerBeat: number): Note[] {
    const instrument = pick(rng, this.style.melody);
    const pan = rng.range(-0.3, 0.3);
    const noteCount = rng.int(3, 7);
    const notes: Note[] = [];
    let step = this.rootStep + pick(rng, [0, 2, 4] as const);
    if (step > HIGHEST_WANDERING_STEP) step -= 7;
    let at = 0;
    for (let index = 0; index < noteCount; index++) {
      const isLast = index === noteCount - 1;
      const beats = isLast ? 3 : pick(rng, [1, 1, 1.5, 2, 0.5] as const);
      const seconds = beats * secondsPerBeat * rng.range(0.94, 1.08);
      notes.push({
        at, midi: pitchOfStep(this.style.mode, step, this.melodyTonic()), seconds: seconds * 1.1,
        velocity: this.style.velocity * rng.range(0.65, 1), instrument, role: 'melody', pan,
      });
      at += seconds;
      step = Math.min(HIGHEST_WANDERING_STEP, Math.max(LOWEST_WANDERING_STEP, step + pick(rng, WANDERING_STEPS)));
    }
    return notes;
  }

  /** An open fifth, sometimes with one more note in it, lasting the passage through. */
  private writeBed({ rng }: Pick<Moment, 'rng'>, seconds: number): Note[] {
    if (!chance(rng, this.style.bedChance)) return [];
    const steps = [this.rootStep, this.rootStep + 4];
    if (chance(rng, 0.45)) steps.push(this.rootStep + pick(rng, [2, 8, 7] as const));
    return steps.map((step, index) => ({
      at: 0, midi: pitchOfStep(this.style.mode, step, TONIC_MIDI - (index === 0 ? OCTAVE : 0)), seconds: seconds + 0.5,
      velocity: 0.3 * rng.range(0.8, 1), instrument: this.style.bed, role: 'harmony', pan: (index - 1) * 0.35,
    }));
  }

  private melodyTonic(): number {
    return TONIC_MIDI + OCTAVE * (1 + this.style.octaveShift);
  }

  private rootMidi(): number {
    return pitchOfStep(this.style.mode, this.rootStep);
  }
}
