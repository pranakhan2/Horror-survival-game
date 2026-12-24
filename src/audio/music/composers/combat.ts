/**
 * Fighting music, written one bar at a time so that it answers the fight as it changes.
 * The metre is lopsided, five beats or seven, so the feet never quite find it. Under
 * everything the first notes of the hymn go by in the bass.
 */
import { clampToUnit } from '../../random';
import type { Threat } from '../cues';
import { HYMN, setHymn } from '../hymn';
import { OCTAVE, pitchOfStep, TONIC_MIDI } from '../modes';
import { pick, type Composer, type Moment, type Note, type Passage } from '../score';

const MODE = 'phrygian';
const BASS_TONIC = TONIC_MIDI - OCTAVE;

interface Metre {
  /** Half-beats in a bar. */
  steps: number;
  /** Which of them are leaned on. */
  accents: readonly number[];
}

/** Five beats as 3+3+2+2 half-beats, and seven half-beats as 3+2+2. */
const METRES = [{ steps: 10, accents: [0, 3, 6, 8] }, { steps: 7, accents: [0, 3, 5] }] as const satisfies readonly Metre[];
const STEP_SECONDS = { calm: 0.36, frantic: 0.3 };
/** The ground shifts every two bars, never far: home, the note above, home, the note below. */
const ROOT_STEPS = [0, 0, 1, 1, 0, 0, -1, -1];
const BARS_BETWEEN_SWELLS = 4;
const HYMN_OPENING_NOTES = 5;
/** Past this the highest strings join. */
const DESPERATE_INTENSITY = 0.8;

/** How far a layer has come in, 0..1, as intensity passes between two points. */
function entering(intensity: number, from: number, to: number): number {
  return clampToUnit((intensity - from) / (to - from));
}

/** Most of what is out there. Layers join as the fight worsens. */
class OstinatoComposer implements Composer {
  private bar = 0;
  private metre: Metre | null = null;

  compose(moment: Moment): Passage {
    const { rng, combatIntensity: intensity } = moment;
    const metre = (this.metre ??= pick(rng, METRES));
    const stepSeconds = STEP_SECONDS.calm + (STEP_SECONDS.frantic - STEP_SECONDS.calm) * intensity;
    const seconds = metre.steps * stepSeconds;
    const rootStep = ROOT_STEPS[this.bar % ROOT_STEPS.length] ?? 0;
    const rootMidi = pitchOfStep(MODE, rootStep, BASS_TONIC);

    const notes = [
      ...this.beatTime(metre, stepSeconds, rootMidi, intensity),
      ...this.sustain(seconds, rootStep, intensity),
      ...this.passHymnBeneath(metre, stepSeconds, intensity),
    ];
    if (this.bar % BARS_BETWEEN_SWELLS === 1) {
      notes.push({
        at: 0, midi: rootMidi + 2 * OCTAVE, seconds: seconds * 1.6, velocity: 0.3 + 0.5 * intensity, instrument: 'bowedMetal', role: 'colour', pan: rng.range(-0.6, 0.6),
      });
    }
    this.bar++;
    return { seconds, notes, rootMidi };
  }

  /** Struck strings on the accents; then every half-beat; then drums, then sticks. */
  private beatTime(metre: Metre, stepSeconds: number, rootMidi: number, intensity: number): Note[] {
    const notes: Note[] = [];
    const between = entering(intensity, 0.15, 0.55);
    const sticks = entering(intensity, 0.4, 0.85);
    for (let step = 0; step < metre.steps; step++) {
      const at = step * stepSeconds;
      const isAccent = metre.accents.includes(step);
      const velocity = isAccent ? 0.5 + 0.45 * intensity : 0.55 * between;
      if (velocity > 0) {
        notes.push({ at, midi: rootMidi + (isAccent ? 0 : OCTAVE), seconds: stepSeconds, velocity, instrument: 'struckString', role: 'pulse' });
      }
      if (step === 0 || (isAccent && intensity > 0.45)) {
        notes.push({ at, midi: BASS_TONIC, seconds: 0.8, velocity: (step === 0 ? 0.45 : 0.25) + 0.25 * intensity, instrument: 'timpani', role: 'pulse' });
      }
      if (sticks > 0 && !isAccent) {
        notes.push({ at, midi: TONIC_MIDI, seconds: 0.05, velocity: 0.25 + 0.75 * sticks, instrument: 'dryStrike', role: 'pulse', pan: step % 2 === 0 ? 0.35 : -0.35 });
      }
    }
    return notes;
  }

  /** Shaking strings in the middle, and when things are truly bad a knot of high notes on top. */
  private sustain(seconds: number, rootStep: number, intensity: number): Note[] {
    const notes: Note[] = [];
    const tremolo = entering(intensity, 0.1, 0.8);
    if (tremolo > 0) {
      for (const step of [rootStep, rootStep + 4]) {
        notes.push({
          at: 0, midi: pitchOfStep(MODE, step, TONIC_MIDI + OCTAVE), seconds, velocity: 0.15 + 0.65 * tremolo, instrument: 'tremoloStrings', role: 'colour', pan: step === rootStep ? -0.4 : 0.4,
        });
      }
    }
    const cluster = entering(intensity, 0.55, 1);
    if (cluster > 0) {
      const steps = intensity > DESPERATE_INTENSITY ? [7, 8, 11] : [7, 8];
      for (const step of steps) {
        notes.push({
          at: 0, midi: pitchOfStep(MODE, step, TONIC_MIDI + 2 * OCTAVE), seconds, velocity: (0.25 + 0.75 * cluster) * (step === 11 ? 0.55 : 1), instrument: 'tremoloStrings', role: 'colour', pan: step === 7 ? 0.6 : -0.6,
        });
      }
    }
    return notes;
  }

  /** One note of the hymn's opening each accent, deep in the brass, every other pair of bars. */
  private passHymnBeneath(metre: Metre, stepSeconds: number, intensity: number): Note[] {
    const barOfPhrase = this.bar % 4;
    if (barOfPhrase > 1) return [];
    const accentIndexBefore = barOfPhrase * metre.accents.length;
    const hymn = setHymn({
      mode: MODE, tonicMidi: BASS_TONIC, instrument: 'lowBrass', secondsPerBeat: stepSeconds * 2, velocity: 0.45 + 0.4 * intensity, count: HYMN_OPENING_NOTES, role: 'bass',
    });
    return metre.accents.flatMap((step, index) => {
      const note = hymn[accentIndexBefore + index];
      return note ? [{ ...note, at: step * stepSeconds }] : [];
    });
  }
}

/** A Deep One: no hurry at all. Blows a long way apart, and the hymn at the speed of a tide. */
class DeepOneComposer implements Composer {
  private hymnIndex = 0;

  compose({ combatIntensity: intensity }: Moment): Passage {
    const blowSeconds = 1.75 - 0.35 * intensity;
    const blows = 4;
    const notes: Note[] = [];
    for (let blow = 0; blow < blows; blow++) {
      const at = blow * blowSeconds;
      const velocity = 0.6 + 0.4 * intensity;
      // The third blow comes late, as if the weight behind it had shifted.
      const lateness = blow === 2 ? 0.3 : 0;
      notes.push({ at: at + lateness, midi: BASS_TONIC, seconds: 2.4, velocity, instrument: 'abyssalHit', role: 'pulse' });
      if (intensity > 0.35) {
        notes.push({ at: at + blowSeconds / 2, midi: BASS_TONIC, seconds: 0.8, velocity: 0.2 + 0.35 * intensity, instrument: 'timpani', role: 'pulse' });
      }
    }
    for (const half of [0, 1]) {
      const [note] = setHymn({
        mode: MODE, tonicMidi: BASS_TONIC, instrument: 'lowBrass', secondsPerBeat: blowSeconds * 2, velocity: 0.6 + 0.35 * intensity,
        from: this.hymnIndex, count: 1, role: 'bass', at: half * blowSeconds * 2,
      });
      if (note) notes.push({ ...note, seconds: blowSeconds * 2 });
      this.hymnIndex = (this.hymnIndex + 1) % HYMN.length;
    }
    const seconds = blows * blowSeconds;
    const shivers = entering(intensity, 0, 1);
    if (shivers > 0) {
      for (const [octave, share] of [[1, 1], [2, 0.8]] as const) {
        notes.push({
          at: 0, midi: pitchOfStep(MODE, 1, TONIC_MIDI + octave * OCTAVE), seconds, velocity: (0.1 + 0.85 * shivers) * share, instrument: 'tremoloStrings', role: 'colour',
        });
      }
    }
    return { seconds, notes, rootMidi: BASS_TONIC };
  }
}

/** A Colour out of space: no pulse, no bass, no key; light through a substance that is not glass. */
class ColourComposer implements Composer {
  compose({ rng, combatIntensity: intensity }: Moment): Passage {
    const seconds = rng.range(3.2, 4.4);
    const width = 3 + Math.round(3 * intensity);
    // It climbs as it brightens.
    const lowestStep = Math.round(7 * intensity);
    const notes: Note[] = Array.from({ length: width }, (_, index) => ({
      at: rng.range(0, 1.4), midi: pitchOfStep('outside', lowestStep + rng.int(0, 4) + (index % 2) * 7, TONIC_MIDI + 2 * OCTAVE), seconds: seconds + rng.range(0, 1.2),
      velocity: 0.45 + 0.5 * intensity, instrument: 'glass', role: 'colour', pan: rng.range(-0.9, 0.9),
    }));
    const glints = Math.round(2 + 6 * intensity);
    for (let glint = 0; glint < glints; glint++) {
      notes.push({
        at: rng.range(0, seconds), midi: pitchOfStep('outside', lowestStep + rng.int(0, 9), TONIC_MIDI + 3 * OCTAVE), seconds: 1, velocity: rng.range(0.2, 0.4 + 0.5 * intensity), instrument: 'musicBox', role: 'colour', pan: rng.range(-0.9, 0.9),
      });
    }
    return { seconds, notes, rootMidi: TONIC_MIDI };
  }
}

/** The Unravelled: the entire hymn, organ and full choir, magnificent, with every chord a tritone astray. */
class UnravelledComposer implements Composer {
  private from = 0;

  compose({ combatIntensity: intensity }: Moment): Passage {
    const secondsPerBeat = 0.95 - 0.2 * intensity;
    const hymnNote = HYMN[this.from] ?? { beats: 1 };
    const seconds = hymnNote.beats * secondsPerBeat;
    const setting = { mode: MODE, secondsPerBeat, from: this.from, count: 1 } as const;
    const force = 0.55 + 0.4 * intensity;
    const notes = [
      ...setHymn({ ...setting, tonicMidi: TONIC_MIDI + OCTAVE, instrument: 'choirVoice', velocity: force, pan: -0.3 }),
      ...setHymn({ ...setting, tonicMidi: TONIC_MIDI, instrument: 'harmonium', velocity: force, pan: 0.2 }),
      ...setHymn({ ...setting, tonicMidi: TONIC_MIDI + OCTAVE, instrument: 'choirVoice', velocity: force * 0.8, parallelSemitones: 6, pan: 0.4 }),
      ...setHymn({ ...setting, tonicMidi: BASS_TONIC, instrument: 'lowBrass', velocity: 0.55 + 0.2 * intensity, role: 'bass' }),
    ];
    notes.push({ at: 0, midi: BASS_TONIC, seconds: 1, velocity: 0.5, instrument: 'timpani', role: 'pulse' });
    if (intensity > 0) {
      notes.push({ at: 0, midi: pitchOfStep(MODE, 8, TONIC_MIDI + 2 * OCTAVE), seconds, velocity: 0.1 + 0.85 * intensity, instrument: 'tremoloStrings', role: 'colour' });
    }
    if (intensity > DESPERATE_INTENSITY) {
      notes.push({ at: 0, midi: pitchOfStep(MODE, 11, TONIC_MIDI + 2 * OCTAVE), seconds, velocity: intensity * 0.7, instrument: 'tremoloStrings', role: 'colour' });
    }
    this.from = (this.from + 1) % HYMN.length;
    return { seconds, notes, rootMidi: BASS_TONIC };
  }
}

export function createCombatComposer(threat: Threat): Composer {
  switch (threat) {
    case 'ordinary': return new OstinatoComposer();
    case 'deepOne': return new DeepOneComposer();
    case 'colour': return new ColourComposer();
    case 'unravelled': return new UnravelledComposer();
  }
}
