/**
 * Everything audible, wired together on one audio context. It knows nothing of user
 * gestures or the event bus, so the test page can render it offline and measure it.
 */
import { Ambience, type Epilogue } from './ambience/ambience';
import type { AudioConditions } from './conditions';
import type { SoundName } from './effects/sounds';
import { COLLAPSE_SILENCE_SECONDS } from './effects/story';
import { Mixer } from './mixer';
import { createNoiseBank } from './noise';
import { VoicePool, type PlayOptions } from './voices';
import type { GameEventMap } from '../sim/events';

export type Ending = GameEventMap['gameEnded']['ending'];

/** The ambience is steered this often; the glides between steps are done by the audio thread. */
export const CONTROL_STEP_SECONDS = 0.1;
/** After a long stall, time is not made up all at once. */
const LONGEST_CONTROL_STEP_SECONDS = 0.5;

const COLLAPSE_RETURN_SECONDS = 4;

interface EndingScore {
  lastSound: SoundName;
  epilogue: Epilogue;
  /** True when the whole world should be cut off, reverberation and all. */
  cutsToSilence: boolean;
}

const SILENCE: Epilogue = { wind: 0, sea: 0, drone: 0, choir: 0, mind: 0 };

const ENDING_SCORES: Readonly<Record<Ending, EndingScore>> = {
  ritual_undone: { lastSound: 'sealCloses', epilogue: { ...SILENCE, wind: 1, sea: 0.3 }, cutsToSilence: false },
  escaped: { lastSound: 'ferryDeparts', epilogue: { ...SILENCE, wind: 0.4, sea: 0.7 }, cutsToSilence: false },
  joined_the_fog: { lastSound: 'choirResolves', epilogue: { ...SILENCE, sea: 1 }, cutsToSilence: false },
  died: { lastSound: 'finalRinging', epilogue: SILENCE, cutsToSilence: true },
  lost_mind: { lastSound: 'finalRinging', epilogue: SILENCE, cutsToSilence: true },
};

export class Soundscape {
  readonly mixer: Mixer;
  readonly voices: VoicePool;
  private readonly ambience: Ambience;
  private secondsSinceControlStep = 0;

  constructor(context: BaseAudioContext) {
    const noiseBank = createNoiseBank(context);
    this.mixer = new Mixer(context);
    this.voices = new VoicePool(context, this.mixer, noiseBank);
    this.ambience = new Ambience(context, this.mixer, noiseBank, (name, options) => this.voices.play(name, options));
  }

  /** Nodes currently alive, apart from the fixed mixing desk. Used to check that nothing leaks. */
  get nodeCount(): number {
    return this.ambience.nodeCount + this.voices.activeNodeCount;
  }

  update(conditions: AudioConditions, deltaSeconds: number): void {
    this.secondsSinceControlStep += deltaSeconds;
    if (this.secondsSinceControlStep < CONTROL_STEP_SECONDS) return;
    const elapsedSeconds = Math.min(this.secondsSinceControlStep, LONGEST_CONTROL_STEP_SECONDS);
    this.secondsSinceControlStep = 0;
    this.ambience.update(conditions, elapsedSeconds);
    this.voices.releaseFinishedVoices();
  }

  play(name: SoundName, options?: PlayOptions): void {
    this.voices.play(name, options);
  }

  /** The player blacks out: the world drops away, the heart slows and stops, and later the world returns. */
  collapse(): void {
    this.mixer.duck(0, COLLAPSE_SILENCE_SECONDS, COLLAPSE_RETURN_SECONDS);
    this.play('collapse');
  }

  end(ending: Ending): void {
    const score = ENDING_SCORES[ending];
    this.ambience.beginEpilogue(score.epilogue);
    if (score.cutsToSilence) this.mixer.duck(0, Infinity, 0);
    this.play(score.lastSound);
  }

  dispose(): void {
    this.voices.dispose();
    this.ambience.dispose();
    this.mixer.dispose();
  }
}
