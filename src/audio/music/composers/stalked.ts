/**
 * Something has seen you. The tune stops, and there is one held clash of two notes and a
 * pulse under it. Nothing develops; it only gets, by degrees, less bearable.
 */
import { OCTAVE, pitchOfStep, TONIC_MIDI } from '../modes';
import { type Composer, type Moment, type Note, type Passage } from '../score';

const MODE = 'phrygian';
const PULSE_SECONDS = { slow: 1.5, quick: 1.02 };
/** How long being hunted takes to reach its full pitch. */
const SECONDS_TO_FULL_TENSION = 45;
const BEATS_PER_PASSAGE = 4;

export class StalkedComposer implements Composer {
  compose({ secondsInCue }: Moment): Passage {
    const tension = Math.min(1, secondsInCue / SECONDS_TO_FULL_TENSION);
    const beatSeconds = PULSE_SECONDS.slow + (PULSE_SECONDS.quick - PULSE_SECONDS.slow) * tension;
    const seconds = beatSeconds * BEATS_PER_PASSAGE;
    const notes: Note[] = [];
    for (let beat = 0; beat < BEATS_PER_PASSAGE; beat++) {
      const at = beat * beatSeconds;
      const velocity = 0.45 + 0.4 * tension;
      notes.push({ at, midi: TONIC_MIDI - OCTAVE, seconds: 0.5, velocity, instrument: 'lowPulse', role: 'pulse' });
      notes.push({ at: at + 0.27, midi: TONIC_MIDI - OCTAVE, seconds: 0.5, velocity: velocity * 0.6, instrument: 'lowPulse', role: 'pulse' });
    }
    // The clash: the tonic and the note pressed against it, an octave apart, then closer.
    const upperOctave = tension > 0.6 ? 2 : 1;
    const held = [[0, 1], [1, upperOctave]] as const;
    for (const [step, octave] of held) {
      notes.push({
        at: 0, midi: pitchOfStep(MODE, step, TONIC_MIDI + OCTAVE * octave), seconds: seconds + 0.8, velocity: 0.22 + 0.4 * tension,
        instrument: tension > 0.35 ? 'tremoloStrings' : 'strings', role: 'colour', pan: step === 0 ? -0.4 : 0.4,
      });
    }
    return { seconds, notes, rootMidi: TONIC_MIDI };
  }
}
