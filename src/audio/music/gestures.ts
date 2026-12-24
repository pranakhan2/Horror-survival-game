/**
 * Set pieces: short, composed answers to things that happen, as opposed to the music
 * that goes on by itself. Each says how long the conductor should then keep quiet.
 */
import type { SiteKind } from '../../world/types';
import { harmoniseHymn, HYMN_BROKEN_OFF_AFTER, hymnSeconds, setHymn } from './hymn';
import type { InstrumentName } from './instruments';
import { OCTAVE, pitchOfStep, TONIC_MIDI, type ModeName } from './modes';
import type { Note } from './score';
import { colourOf } from './siteColours';

export type Gesture =
  | { kind: 'arrival' }
  | { kind: 'nightFalls' }
  | { kind: 'dayBreaks' }
  | { kind: 'siteDiscovered'; siteKind: SiteKind | null }
  | { kind: 'levelGained' }
  | { kind: 'questCompleted' }
  | { kind: 'barricadeStruck' }
  | { kind: 'victory' }
  | { kind: 'fled' }
  | { kind: 'defeat' }
  | { kind: 'ending'; ending: MusicalEnding };

/** The two deaths have no music. */
export type MusicalEnding = 'ritual_undone' | 'escaped' | 'joined_the_fog';

export interface GestureScore {
  notes: Note[];
  /** Calm music stays silent for this long, counted from the start of the gesture. Danger may still break in. */
  quietSeconds: number;
}

const HYMN_TONIC = TONIC_MIDI + OCTAVE;
const BASS_TONIC = TONIC_MIDI - OCTAVE;

/** The ferry's horn has the first word; the piano waits for it. */
const ARRIVAL_PIANO_ENTERS_SECONDS = 6.5;
const ARRIVAL_SECONDS_PER_BEAT = 1.2;
const VICTORY_BREATH_SECONDS = 1.5;
const LONG_SILENCE_SECONDS = 26;

/** Several scale steps in a row on one instrument. */
function line(options: {
  mode: ModeName; tonicMidi: number; steps: readonly number[]; instrument: InstrumentName;
  velocity: number; secondsEach: number; at?: number; lastSeconds?: number;
}): Note[] {
  const { mode, tonicMidi, steps, instrument, velocity, secondsEach, at = 0, lastSeconds = secondsEach * 2 } = options;
  return steps.map((step, index) => ({
    at: at + index * secondsEach, midi: pitchOfStep(mode, step, tonicMidi), seconds: index === steps.length - 1 ? lastSeconds : secondsEach * 1.2,
    velocity, instrument, role: 'melody',
  }));
}

/** Several scale steps at once. */
function chord(options: {
  mode: ModeName; tonicMidi: number; steps: readonly number[]; instrument: InstrumentName; velocity: number; at: number; seconds: number;
}): Note[] {
  const { mode, tonicMidi, steps, instrument, velocity, at, seconds } = options;
  return steps.map((step, index) => ({
    at, midi: pitchOfStep(mode, step, tonicMidi), seconds, velocity, instrument, role: 'harmony', pan: (index - 1) * 0.3,
  }));
}

/** @param rootMidi the root of whatever harmony is sounding now, which struck gestures should land on */
export function composeGesture(gesture: Gesture, rootMidi: number): GestureScore {
  switch (gesture.kind) {
    case 'arrival': return arrival();
    case 'nightFalls': return {
      // Three steps down into the dark, and the organ's lowest reed to stand on.
      notes: [
        ...line({ mode: 'phrygian', tonicMidi: TONIC_MIDI, steps: [4, 2, 1, 0], instrument: 'strings', velocity: 0.5, secondsEach: 2.1, at: 3.5, lastSeconds: 6 }),
        ...chord({ mode: 'phrygian', tonicMidi: BASS_TONIC, steps: [0, 4], instrument: 'harmonium', velocity: 0.35, at: 9.8, seconds: 6 }),
      ],
      quietSeconds: 20,
    };
    case 'dayBreaks': return {
      notes: [
        ...line({ mode: 'dorian', tonicMidi: HYMN_TONIC, steps: [0, 1, 2, 4], instrument: 'feltPiano', velocity: 0.45, secondsEach: 1.2, at: 2.5 }),
        ...chord({ mode: 'dorian', tonicMidi: TONIC_MIDI, steps: [0, 4, 8], instrument: 'strings', velocity: 0.35, at: 5.5, seconds: 6 }),
      ],
      quietSeconds: 18,
    };
    case 'siteDiscovered': return discovery(gesture.siteKind);
    case 'levelGained': return {
      notes: line({ mode: 'dorian', tonicMidi: HYMN_TONIC, steps: [0, 3, 4], instrument: 'feltPiano', velocity: 0.55, secondsEach: 0.55, at: 0.4, lastSeconds: 2.5 }),
      quietSeconds: 6,
    };
    case 'questCompleted': return {
      // Root, fifth and octave of whatever was already sounding: agreement, and nothing more.
      notes: [0, 7, 12].map((semitones): Note => ({
        at: 0.9, midi: rootMidi + semitones, seconds: 3.5, velocity: 0.35, instrument: 'strings', role: 'harmony',
      })),
      quietSeconds: 8,
    };
    case 'barricadeStruck': return {
      notes: [
        { at: 0, midi: rootMidi, seconds: 1, velocity: 0.9, instrument: 'timpani', role: 'pulse' },
        { at: 0, midi: rootMidi, seconds: 1, velocity: 0.8, instrument: 'struckString', role: 'pulse' },
      ],
      quietSeconds: 0,
    };
    case 'victory': return {
      // The pulse has stopped. A breath; one chord that is simply right; and then nothing, for a good while.
      notes: [
        ...chord({ mode: 'major', tonicMidi: TONIC_MIDI, steps: [0, 4, 9], instrument: 'strings', velocity: 0.5, at: VICTORY_BREATH_SECONDS, seconds: 4 }),
        { at: VICTORY_BREATH_SECONDS, midi: BASS_TONIC, seconds: 3, velocity: 0.4, instrument: 'feltPiano', role: 'harmony' },
      ],
      quietSeconds: LONG_SILENCE_SECONDS,
    };
    case 'fled': return { notes: runningAway(), quietSeconds: 18 };
    case 'defeat': return {
      notes: [{ at: 0, midi: BASS_TONIC, seconds: 7, velocity: 0.7, instrument: 'lowBrass', role: 'harmony' }], quietSeconds: LONG_SILENCE_SECONDS,
    };
    case 'ending': return { notes: ending(gesture.ending), quietSeconds: Infinity };
  }
}

/** The first statement of the hymn: one hand, one finger, on a piano in an empty room. */
function arrival(): GestureScore {
  const notes = setHymn({
    mode: 'dorian', tonicMidi: HYMN_TONIC, instrument: 'feltPiano', secondsPerBeat: ARRIVAL_SECONDS_PER_BEAT, velocity: 0.7, at: ARRIVAL_PIANO_ENTERS_SECONDS, overlap: 1.4,
  });
  const tuneSeconds = hymnSeconds(ARRIVAL_SECONDS_PER_BEAT);
  const fogClosesAt = ARRIVAL_PIANO_ENTERS_SECONDS + tuneSeconds * 0.55;
  notes.push(...chord({ mode: 'dorian', tonicMidi: BASS_TONIC, steps: [0, 4, 8], instrument: 'strings', velocity: 0.35, at: fogClosesAt, seconds: tuneSeconds * 0.6 }));
  return { notes, quietSeconds: ARRIVAL_PIANO_ENTERS_SECONDS + tuneSeconds + 12 };
}

/** Each place says its own three notes, over an open fifth. */
function discovery(siteKind: SiteKind | null): GestureScore {
  const { mode, melody, bed, signature } = colourOf(siteKind);
  return {
    notes: [
      ...line({ mode, tonicMidi: HYMN_TONIC, steps: signature, instrument: melody[0], velocity: 0.6, secondsEach: 1.05, at: 1.3, lastSeconds: 3 }),
      ...chord({ mode, tonicMidi: TONIC_MIDI, steps: [0, 4], instrument: bed, velocity: 0.3, at: 1.3, seconds: 6 }),
    ],
    quietSeconds: 14,
  };
}

/** The pulse of the fight turns into footsteps, and the footsteps into distance. Nothing is resolved. */
function runningAway(): Note[] {
  const steps = 11;
  const notes: Note[] = [];
  let at = 0;
  for (let step = 0; step < steps; step++) {
    const fading = 1 - step / steps;
    notes.push({ at, midi: BASS_TONIC, seconds: 0.4, velocity: 0.75 * fading, instrument: 'lowPulse', role: 'pulse', pan: step % 2 === 0 ? -0.15 : 0.15 });
    at += 0.3 + step * 0.035;
  }
  notes.push({ at: 0.5, midi: TONIC_MIDI + 13, seconds: 6, velocity: 0.35, instrument: 'strings', role: 'harmony', altered: true });
  return notes;
}

function ending(which: MusicalEnding): Note[] {
  switch (which) {
    case 'ritual_undone': return sealCadence();
    case 'escaped': return [
      // The tune gets as far as its wrong note, and the water takes it.
      ...setHymn({
        mode: 'dorian', tonicMidi: HYMN_TONIC, instrument: 'feltPiano', secondsPerBeat: 1.25, velocity: 0.6, count: HYMN_BROKEN_OFF_AFTER, at: 5, overlap: 1.4,
      }),
      ...chord({ mode: 'aeolian', tonicMidi: TONIC_MIDI, steps: [0, 4], instrument: 'strings', velocity: 0.3, at: 5, seconds: 9 }),
    ];
    case 'joined_the_fog': return homecoming();
  }
}

/** The organ gives out the opening; this time it is answered, by the plainest ending there is: four, five, one. */
function sealCadence(): Note[] {
  const secondsPerBeat = 1.2;
  const openingNotes = 5;
  const opening = {
    mode: 'dorian', instrument: 'harmonium', secondsPerBeat, count: openingNotes, at: 4,
  } as const;
  const cadenceStart = 4 + hymnSeconds(secondsPerBeat, 0, openingNotes) + 0.6;
  return [
    ...setHymn({ ...opening, tonicMidi: HYMN_TONIC, velocity: 0.6 }),
    ...harmoniseHymn({ ...opening, tonicMidi: TONIC_MIDI, velocity: 0.35 }),
    ...([[[3, 5, 7], 2.4], [[4, 6, 8], 2.4], [[0, 2, 4, 7], 7]] as const).flatMap(([steps, seconds], index) =>
      chord({ mode: 'major', tonicMidi: TONIC_MIDI, steps, instrument: 'harmonium', velocity: 0.45, at: cadenceStart + index * 2.4, seconds })),
    { at: cadenceStart + 4.8, midi: BASS_TONIC, seconds: 7, velocity: 0.45, instrument: 'harmonium', role: 'bass' },
  ];
}

/** The whole hymn at last with every note where it should be, and all the voices you have ever lost singing it. */
function homecoming(): Note[] {
  const setting = { mode: 'major', shape: 'healed', secondsPerBeat: 1.25, at: 5.5 } as const;
  return [
    ...setHymn({ ...setting, tonicMidi: HYMN_TONIC, instrument: 'choirVoice', velocity: 0.85, overlap: 1.3 }),
    ...setHymn({ ...setting, tonicMidi: HYMN_TONIC + OCTAVE, instrument: 'musicBox', velocity: 0.4, pan: 0.3 }),
    ...harmoniseHymn({ ...setting, tonicMidi: TONIC_MIDI, instrument: 'harmonium', velocity: 0.35 }),
  ];
}
