/** Plays the Order's hymn by itself, dressed as each of the game's states dresses it. */
import { createAudioContext } from '../context';
import { Mixer } from '../mixer';
import { SynthEnsemble } from '../music/ensemble';
import { harmoniseHymn, HYMN_BROKEN_OFF_AFTER, setHymn, type HymnSetting } from '../music/hymn';
import { OCTAVE, TONIC_MIDI } from '../music/modes';
import type { Note } from '../music/score';
import { createNoiseBank } from '../noise';

export interface HymnGuise {
  name: string;
  notes: () => Note[];
}

const TUNE: HymnSetting = {
  mode: 'dorian', tonicMidi: TONIC_MIDI + OCTAVE, instrument: 'feltPiano', secondsPerBeat: 1.05, velocity: 0.75,
};
const CHORDS: HymnSetting = { ...TUNE, tonicMidi: TONIC_MIDI, instrument: 'harmonium', velocity: 0.35 };

export const HYMN_GUISES: readonly HymnGuise[] = [
  { name: 'felt piano (as written)', notes: () => setHymn(TUNE) },
  { name: 'harmonium, in chapel', notes: () => [...setHymn({ ...TUNE, instrument: 'harmonium' }), ...harmoniseHymn(CHORDS)] },
  { name: 'choir, at the ring', notes: () => [
    ...setHymn({ ...TUNE, mode: 'phrygian', instrument: 'choirVoice' }),
    ...setHymn({ ...TUNE, mode: 'phrygian', instrument: 'choirVoice', velocity: 0.4, parallelSemitones: 6, at: 0.12 }),
  ] },
  { name: 'inverted', notes: () => setHymn({ ...TUNE, shape: 'inverted', instrument: 'strings' }) },
  { name: 'wrong chords', notes: () => [...setHymn(TUNE), ...harmoniseHymn({ ...CHORDS, mistaken: true })] },
  { name: 'in the bass', notes: () => setHymn({ ...TUNE, mode: 'phrygian', tonicMidi: TONIC_MIDI - OCTAVE, instrument: 'lowBrass', secondsPerBeat: 0.65 }) },
  { name: 'broken off', notes: () => setHymn({ ...TUNE, count: HYMN_BROKEN_OFF_AFTER }) },
  { name: 'music box, at home', notes: () => setHymn({ ...TUNE, mode: 'major', shape: 'healed', instrument: 'musicBox' }) },
  { name: 'whole and healed', notes: () => [
    ...setHymn({ ...TUNE, mode: 'major', shape: 'healed', instrument: 'choirVoice' }), ...harmoniseHymn({ ...CHORDS, mode: 'major', shape: 'healed' }),
  ] },
];

const LEAD_SECONDS = 0.2;

let ensemble: SynthEnsemble | null = null;
let context: AudioContext | null = null;

/** Uses a context of its own, so it can be heard whether or not the game's sound is unlocked. */
export async function playGuise(guise: HymnGuise): Promise<void> {
  context ??= createAudioContext();
  if (!context) return;
  await context.resume();
  const players = (ensemble ??= new SynthEnsemble(context, new Mixer(context), createNoiseBank(context)));
  const now = context.currentTime;
  const strip = players.openStrip(now, 0, 1);
  // Handed out one at a time, as the conductor would, since the players can only hold so many notes at once.
  for (const note of guise.notes()) setTimeout(() => players.play(note, now + LEAD_SECONDS + note.at, strip), note.at * 1000);
}
