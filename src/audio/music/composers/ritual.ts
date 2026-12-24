/** Near the ring of stones: the choir has the hymn, over a cluster that thickens the closer you come. */
import { hymnSeconds, setHymn, HYMN } from '../hymn';
import { OCTAVE, pitchOfStep, TONIC_MIDI } from '../modes';
import { chance, type Composer, type Moment, type Note, type Passage } from '../score';

const MODE = 'phrygian';
const SECONDS_PER_BEAT = 1.35;
/** Neighbouring notes held together, added from the bottom up as the ring gets nearer. */
const CLUSTER_STEPS = [0, 1, 4, 5, 8];
const SECOND_VOICE_NEARNESS = 0.7;

export class RitualComposer implements Composer {
  private hasSung = false;

  compose({ rng, nearRitualSite }: Moment): Passage {
    const secondsPerBeat = SECONDS_PER_BEAT * rng.range(0.92, 1.1);
    const sings = !this.hasSung || chance(rng, 0.35 + 0.35 * nearRitualSite);
    this.hasSung = sings;
    const count = chance(rng, nearRitualSite) ? HYMN.length : rng.int(4, 8);
    const seconds = sings ? hymnSeconds(secondsPerBeat, 0, count) + rng.range(3, 6) : rng.range(8, 13);
    const notes = holdCluster(nearRitualSite, seconds);
    if (sings) {
      const voice = {
        mode: MODE, tonicMidi: TONIC_MIDI + OCTAVE, instrument: 'choirVoice', secondsPerBeat, count, velocity: 0.4 + 0.5 * nearRitualSite,
      } as const;
      notes.push(...setHymn({ ...voice, pan: -0.2 }));
      // Up close there is a second singer, who is following the first at the wrong distance.
      if (nearRitualSite > SECOND_VOICE_NEARNESS) {
        notes.push(...setHymn({ ...voice, velocity: voice.velocity * 0.5, parallelSemitones: 6, at: 0.12, pan: 0.45 }));
      }
    }
    return { seconds, notes, rootMidi: TONIC_MIDI };
  }
}

function holdCluster(nearness: number, seconds: number): Note[] {
  const width = 2 + Math.round(nearness * (CLUSTER_STEPS.length - 2));
  return CLUSTER_STEPS.slice(0, width).map((step, index) => ({
    at: index * 0.4, midi: pitchOfStep(MODE, step, TONIC_MIDI), seconds: seconds + 0.5, velocity: 0.2 + 0.2 * nearness,
    instrument: index % 2 === 0 ? 'harmonium' : 'strings', role: 'harmony', pan: (index - 2) * 0.3,
  }));
}
