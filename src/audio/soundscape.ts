/**
 * Everything audible, wired together on one audio context. It knows nothing of user
 * gestures or the event bus, so the test page can render it offline and measure it.
 */
import { Ambience, type Epilogue } from './ambience/ambience';
import { createMood, readMood } from './ambience/mood';
import type { AudioConditions } from './conditions';
import { SOUNDS, type SoundName } from './effects/sounds';
import { COLLAPSE_SILENCE_SECONDS } from './effects/story';
import { Mixer } from './mixer';
import { Conductor } from './music/conductor';
import { SynthEnsemble, type Strip } from './music/ensemble';
import type { Gesture, MusicalEnding } from './music/gestures';
import { shortestTransposition } from './music/modes';
import { createNoiseBank } from './noise';
import { EffectPlayer, type PlayOptions } from './voices';
import type { GameEventMap } from '../sim/events';

export type Ending = GameEventMap['gameEnded']['ending'];

/** The ambience is steered this often; the glides between steps are done by the audio thread. */
export const CONTROL_STEP_SECONDS = 0.1;
/** After a long stall, time is not made up all at once. */
const LONGEST_CONTROL_STEP_SECONDS = 0.5;

const COLLAPSE_RETURN_SECONDS = 4;
/** The ferry is right beneath you, not down the coast like the usual horn. */
const ARRIVAL_HORN_LOUDNESS = 2.5;

interface EndingScore {
  lastSound: SoundName;
  epilogue: Epilogue;
  /** True when the whole world should be cut off, reverberation and all. */
  cutsToSilence: boolean;
}

const SILENCE: Epilogue = { wind: 0, sea: 0, drone: 0, choir: 0, mind: 0, dread: 0 };

const ENDING_SCORES: Readonly<Record<Ending, EndingScore>> = {
  ritual_undone: { lastSound: 'sealCloses', epilogue: { ...SILENCE, wind: 1, sea: 0.3 }, cutsToSilence: false },
  escaped: { lastSound: 'ferryDeparts', epilogue: { ...SILENCE, wind: 0.4, sea: 0.7 }, cutsToSilence: false },
  joined_the_fog: { lastSound: 'choirResolves', epilogue: { ...SILENCE, sea: 1 }, cutsToSilence: false },
  died: { lastSound: 'finalRinging', epilogue: SILENCE, cutsToSilence: true },
  lost_mind: { lastSound: 'finalRinging', epilogue: SILENCE, cutsToSilence: true },
};

function hasMusic(ending: Ending): ending is MusicalEnding {
  return ending !== 'died' && ending !== 'lost_mind';
}

export class Soundscape {
  readonly mixer: Mixer;
  readonly effects: EffectPlayer;
  private readonly ambience: Ambience;
  private readonly ensemble: SynthEnsemble;
  private readonly conductor: Conductor<Strip>;
  private readonly mood = createMood();
  private secondsSinceControlStep = 0;

  /** @param musicSeed decides everything the music will choose; a new one each session means it never repeats */
  constructor(private readonly context: BaseAudioContext, musicSeed: number) {
    const noiseBank = createNoiseBank(context);
    this.mixer = new Mixer(context);
    this.effects = new EffectPlayer(context, this.mixer, noiseBank);
    this.ensemble = new SynthEnsemble(context, this.mixer, noiseBank);
    this.conductor = new Conductor(this.ensemble, context.currentTime, musicSeed);
    this.ambience = new Ambience(context, this.mixer, noiseBank, (name, options) => this.play(name, options));
  }

  /** Nodes currently alive, apart from the fixed mixing desk. Used to check that nothing leaks. */
  get nodeCount(): number {
    return this.ambience.nodeCount + this.effects.activeNodeCount + this.ensemble.activeNodeCount;
  }

  get voiceCount(): number {
    return this.effects.activeVoiceCount + this.ensemble.activeVoiceCount;
  }

  update(conditions: AudioConditions, deltaSeconds: number): void {
    this.secondsSinceControlStep += deltaSeconds;
    if (this.secondsSinceControlStep < CONTROL_STEP_SECONDS) return;
    const elapsedSeconds = Math.min(this.secondsSinceControlStep, LONGEST_CONTROL_STEP_SECONDS);
    this.secondsSinceControlStep = 0;
    readMood(conditions, this.mood);
    this.conductor.update(this.mood, elapsedSeconds, this.context.currentTime);
    this.ambience.update(this.mood, elapsedSeconds);
    this.effects.tidy();
  }

  /** Plays an effect. Those with a clear pitch are moved to agree with whatever harmony the music is on. */
  play(name: SoundName, options?: PlayOptions): void {
    const { tuneToRootMidi } = SOUNDS[name];
    if (tuneToRootMidi === undefined) return this.effects.play(name, options);
    this.effects.play(name, { ...options, transposeSemitones: shortestTransposition(tuneToRootMidi, this.conductor.currentRootMidi) });
  }

  /** Has the musicians answer something that happened. */
  gesture(gesture: Gesture): void {
    this.conductor.play(gesture, this.context.currentTime);
  }

  /** After a fright: the music and the weather stop, as one does oneself, and come back by degrees. */
  holdBreath(): void {
    this.mixer.holdBreath();
  }

  /** A new game: the ferry's horn across the water, and then the hymn for the first time. */
  arrive(): void {
    this.play('fogHorn', { loudness: ARRIVAL_HORN_LOUDNESS });
    this.gesture({ kind: 'arrival' });
  }

  /** The player blacks out: the world drops away, the heart slows and stops, and later the world returns. */
  collapse(): void {
    this.mixer.duck(0, COLLAPSE_SILENCE_SECONDS, COLLAPSE_RETURN_SECONDS);
    this.gesture({ kind: 'defeat' });
    this.play('collapse');
  }

  end(ending: Ending): void {
    const score = ENDING_SCORES[ending];
    this.ambience.beginEpilogue(score.epilogue);
    if (hasMusic(ending)) this.gesture({ kind: 'ending', ending });
    else this.conductor.silence(this.context.currentTime);
    if (score.cutsToSilence) this.mixer.duck(0, Infinity, 0);
    this.play(score.lastSound);
  }

  dispose(): void {
    this.effects.dispose();
    this.ensemble.dispose();
    this.ambience.dispose();
    this.mixer.dispose();
  }
}
