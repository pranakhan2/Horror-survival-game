/** The players themselves: turns the conductor's notes into sound, each cue on its own fader. */
import type { Bus, Mixer } from '../mixer';
import type { NoiseBank } from '../noise';
import { VoicePool } from '../voices';
import type { Ensemble } from './conductor';
import { INSTRUMENTS } from './instruments';
import { midiToHertz } from './modes';
import type { Note, NoteRole } from './score';

/** One cue's fader pair: the notes, and their share of the reverb. */
export interface Strip extends Bus {
  dry: GainNode;
  reverb: GainNode;
  /** When it has faded away and may be taken apart; Infinity while in use. */
  closesAt: number;
}

/** Notes waiting their turn on the audio clock count too, so this is more than are ever heard at once. */
const MOST_MUSIC_VOICES = 28;
/** Who keeps their seat when there are too many: the tune and the beat before the padding. */
const PRIORITY_OF_ROLE: Readonly<Record<NoteRole, number>> = { colour: 0, harmony: 1, bass: 2, pulse: 2, melody: 3 };
/** An exponential fade is inaudible after about this many time constants. */
const TIME_CONSTANTS_PER_FADE = 4;
const SPARE_FADE = 1.6;

export class SynthEnsemble implements Ensemble<Strip> {
  private readonly pool: VoicePool;
  private readonly strips: Strip[] = [];

  constructor(private readonly context: BaseAudioContext, private readonly mixer: Mixer, noiseBank: NoiseBank) {
    this.pool = new VoicePool(context, noiseBank, MOST_MUSIC_VOICES);
  }

  get activeVoiceCount(): number {
    return this.pool.activeVoiceCount;
  }

  get activeNodeCount(): number {
    return this.pool.activeNodeCount + this.strips.length * 2;
  }

  openStrip(now: number, fadeInSeconds: number, level: number): Strip {
    const music = this.mixer.bus('music');
    const strip: Strip = { dry: this.fader(music.dry), reverb: this.fader(music.reverb), closesAt: Infinity };
    for (const fader of [strip.dry, strip.reverb]) {
      fader.gain.value = fadeInSeconds === 0 ? level : 0;
      if (fadeInSeconds > 0) fader.gain.setTargetAtTime(level, now, fadeInSeconds / TIME_CONSTANTS_PER_FADE);
    }
    this.strips.push(strip);
    return strip;
  }

  closeStrip(strip: Strip, now: number, fadeOutSeconds: number): void {
    for (const fader of [strip.dry, strip.reverb]) fader.gain.setTargetAtTime(0, now, fadeOutSeconds / TIME_CONSTANTS_PER_FADE);
    strip.closesAt = now + fadeOutSeconds * SPARE_FADE;
  }

  play(note: Note, startTime: number, strip: Strip): void {
    const { perform, level, reverb } = INSTRUMENTS[note.instrument];
    const played = { startTime, hertz: midiToHertz(note.midi), seconds: note.seconds, velocity: note.velocity };
    this.pool.start({
      perform: (patch) => perform(patch, played), startTime, level, reverb, bus: strip, priority: PRIORITY_OF_ROLE[note.role],
      pan: note.pan ?? 0, transposeCents: note.detuneCents ?? 0,
    });
  }

  tidy(now: number): void {
    this.pool.releaseFinishedVoices();
    for (let index = this.strips.length - 1; index >= 0; index--) {
      const strip = this.strips[index];
      if (!strip || strip.closesAt > now) continue;
      this.pool.releaseBus(strip);
      strip.dry.disconnect();
      strip.reverb.disconnect();
      this.strips.splice(index, 1);
    }
  }

  dispose(): void {
    this.pool.dispose();
    for (const strip of this.strips) {
      strip.dry.disconnect();
      strip.reverb.disconnect();
    }
    this.strips.length = 0;
  }

  private fader(destination: AudioNode): GainNode {
    const fader = this.context.createGain();
    fader.connect(destination);
    return fader;
  }
}
