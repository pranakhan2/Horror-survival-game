/**
 * The Order's hymn: the tune the whole score is made from.
 *
 * In the chapel's key it runs
 *
 *     D  E  F  G | A -  G  A | E♭ -  F | D - -
 *
 * It climbs by step like any congregational tune, and then falls from A to E flat: a
 * tritone, where a hymn would fall a fourth to E. Everyone in the pews sings it without
 * noticing. Put that one note right and the tune is simply lovely, which is what the
 * player hears at the end of the road into the sea.
 */
import { pitchOfStep, TONIC_MIDI, type ModeName } from './modes';
import type { Note } from './score';

interface HymnNote {
  /** Step of the scale, 0 being the tonic. */
  step: number;
  beats: number;
  /** Step of the chord root an organist would put beneath it. */
  harmonyStep: number;
  /** The one note that is lowered to a semitone above the tonic, whatever the mode. */
  isWrong?: true;
}

export const HYMN: readonly HymnNote[] = [
  { step: 0, beats: 1, harmonyStep: 0 },
  { step: 1, beats: 1, harmonyStep: 4 },
  { step: 2, beats: 1, harmonyStep: 2 },
  { step: 3, beats: 1, harmonyStep: 3 },
  { step: 4, beats: 2, harmonyStep: 0 },
  { step: 3, beats: 1, harmonyStep: 3 },
  { step: 4, beats: 1, harmonyStep: 4 },
  { step: 1, beats: 2, harmonyStep: 1, isWrong: true },
  { step: 2, beats: 1, harmonyStep: 2 },
  { step: 0, beats: 3, harmonyStep: 0 },
];

/** Where the tune breaks off when it is not allowed to finish: hanging on the wrong note. */
export const HYMN_BROKEN_OFF_AFTER = 8;
const WRONG_NOTE_SEMITONES = 1;
const TRITONE_SEMITONES = 6;

/** plain: as written. inverted: every rise a fall. healed: the wrong note put right. */
export type HymnShape = 'plain' | 'inverted' | 'healed';

export interface HymnSetting {
  mode: ModeName;
  tonicMidi: number;
  instrument: Note['instrument'];
  secondsPerBeat: number;
  velocity: number;
  shape?: HymnShape;
  role?: Note['role'];
  /** First note to play, and how many; the whole tune when absent. */
  from?: number;
  count?: number;
  /** Seconds from the start of the passage. */
  at?: number;
  /** How far each note rings on into the next; 1 is exactly joined. */
  overlap?: number;
  pan?: number;
  /** Shifts every pitch, for a second voice that follows at a fixed distance. */
  parallelSemitones?: number;
}

/** Sets some or all of the hymn for one instrument. */
export function setHymn(setting: HymnSetting): Note[] {
  const { mode, tonicMidi, instrument, secondsPerBeat, velocity, shape = 'plain', role = 'melody', overlap = 1.15 } = setting;
  const from = setting.from ?? 0;
  const parallel = setting.parallelSemitones ?? 0;
  let at = setting.at ?? 0;
  return HYMN.slice(from, from + (setting.count ?? HYMN.length)).map((hymnNote, index) => {
    const { semitones, altered } = pitchInShape(hymnNote, mode, shape);
    const note: Note = {
      at, midi: tonicMidi + semitones + parallel, seconds: hymnNote.beats * secondsPerBeat * overlap,
      // The strong beats of a congregation finding its place.
      velocity: velocity * (hymnNote.beats > 1 ? 1 : 0.85),
      instrument, role, hymnIndex: from + index, altered: altered || parallel !== 0, pan: setting.pan ?? 0,
    };
    at += hymnNote.beats * secondsPerBeat;
    return note;
  });
}

function pitchInShape(hymnNote: HymnNote, mode: ModeName, shape: HymnShape): { semitones: number; altered: boolean } {
  if (hymnNote.isWrong && shape !== 'healed') {
    return { semitones: shape === 'inverted' ? -WRONG_NOTE_SEMITONES : WRONG_NOTE_SEMITONES, altered: true };
  }
  const step = shape === 'inverted' ? -hymnNote.step : hymnNote.step;
  return { semitones: pitchOfStep(mode, step, 0), altered: false };
}

/** The organist's left hand: a chord under every note of the tune. `mistaken` puts each one a tritone away from where it belongs. */
export function harmoniseHymn(setting: HymnSetting & { mistaken?: boolean }): Note[] {
  const { mode, tonicMidi, instrument, secondsPerBeat, velocity, shape = 'plain', mistaken = false } = setting;
  const from = setting.from ?? 0;
  const notes: Note[] = [];
  let at = setting.at ?? 0;
  for (const { beats, harmonyStep, isWrong } of HYMN.slice(from, from + (setting.count ?? HYMN.length))) {
    const chord = isWrong && shape !== 'healed'
      ? [WRONG_NOTE_SEMITONES, WRONG_NOTE_SEMITONES + 4, WRONG_NOTE_SEMITONES + 7]
      : [0, 2, 4].map((third) => pitchOfStep(mode, harmonyStep + third, 0));
    for (const semitones of chord) {
      notes.push({
        at, midi: tonicMidi + semitones + (mistaken ? TRITONE_SEMITONES : 0), seconds: beats * secondsPerBeat * 1.05, velocity,
        instrument, role: 'harmony', altered: mistaken || (isWrong === true && shape !== 'healed'),
      });
    }
    at += beats * secondsPerBeat;
  }
  return notes;
}

/** How long part of the hymn lasts. */
export function hymnSeconds(secondsPerBeat: number, from = 0, count = HYMN.length): number {
  return HYMN.slice(from, from + count).reduce((beats, note) => beats + note.beats, 0) * secondsPerBeat;
}

/** The hymn in its own key and mode, as note numbers: used by the checks. */
export const HYMN_MIDI = setHymn({
  mode: 'dorian', tonicMidi: TONIC_MIDI + 12, instrument: 'feltPiano', secondsPerBeat: 1, velocity: 1,
}).map((note) => note.midi);
