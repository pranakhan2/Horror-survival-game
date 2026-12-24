/**
 * Plays one-shot sounds and keeps their number in check. Each playing sound is a "voice";
 * when too many sound at once, the least important gives way.
 */
import { SOUNDS, type SoundName } from './effects/sounds';
import type { Mixer } from './mixer';
import type { NoiseBank } from './noise';
import { Patch } from './patch';

export interface PlayOptions {
  /** Seconds to wait before it sounds. */
  delaySeconds?: number;
  /** Scales the sound's own level. */
  loudness?: number;
  /** -1 left .. 1 right; when absent the sound sits in the centre. */
  pan?: number;
}

interface Voice {
  patch: Patch;
  priority: number;
  endTime: number;
  beingSilenced: boolean;
}

const MOST_VOICES = 24;
/** Voices still fading after being told to give way; they may briefly exceed the cap by this many. */
const MOST_VOICES_BEING_SILENCED = 4;
const SILENCING_SECONDS = 0.04;
/** Web Audio needs a moment's notice to start a sound exactly on time. */
const SCHEDULING_MARGIN_SECONDS = 0.005;
const SPARE_SECONDS_BEFORE_DISPOSAL = 0.05;

export class VoicePool {
  private readonly voices: Voice[] = [];
  private readonly lastPlayedAt = new Map<SoundName, number>();

  constructor(
    private readonly context: BaseAudioContext,
    private readonly mixer: Mixer,
    private readonly noiseBank: NoiseBank,
  ) {}

  get activeVoiceCount(): number {
    return this.voices.length;
  }

  get activeNodeCount(): number {
    return this.voices.reduce((total, voice) => total + voice.patch.nodeCount, 0);
  }

  /** Plays a sound, unless it has only just been played or everything sounding matters more. */
  play(name: SoundName, options: PlayOptions = {}): boolean {
    const sound = SOUNDS[name];
    const now = this.context.currentTime;
    const startTime = now + SCHEDULING_MARGIN_SECONDS + (options.delaySeconds ?? 0);
    this.releaseFinishedVoices();
    if (Math.abs(startTime - (this.lastPlayedAt.get(name) ?? -Infinity)) < sound.shortestGapSeconds) return false;
    if (!this.makeRoomFor(sound.priority)) return false;
    this.lastPlayedAt.set(name, startTime);

    const patch = new Patch(this.context, this.noiseBank);
    patch.output.gain.value = sound.level * (options.loudness ?? 1);
    sound.perform(patch, startTime);
    this.connectToBus(patch, name, options.pan ?? 0);
    this.voices.push({ patch, priority: sound.priority, endTime: patch.endTime, beingSilenced: false });
    return true;
  }

  /** Takes apart voices that have finished. Cheap; called regularly by the control loop. */
  releaseFinishedVoices(): void {
    const finishedBefore = this.context.currentTime - SPARE_SECONDS_BEFORE_DISPOSAL;
    for (let index = this.voices.length - 1; index >= 0; index--) {
      const voice = this.voices[index];
      if (!voice || voice.endTime > finishedBefore) continue;
      voice.patch.dispose();
      this.voices.splice(index, 1);
    }
  }

  dispose(): void {
    for (const voice of this.voices) voice.patch.dispose();
    this.voices.length = 0;
  }

  private connectToBus(patch: Patch, name: SoundName, pan: number): void {
    const sound = SOUNDS[name];
    const bus = this.mixer.bus(sound.bus);
    const position = patch.panner(pan);
    const reverbSend = patch.gain(sound.reverb);
    patch.output.connect(position);
    position.connect(bus.dry);
    position.connect(reverbSend);
    reverbSend.connect(bus.reverb);
  }

  /** Ensures there is a free voice, silencing the oldest of the least important if need be. */
  private makeRoomFor(priority: number): boolean {
    let sounding = 0;
    let leastImportant: Voice | null = null;
    for (const voice of this.voices) {
      if (voice.beingSilenced) continue;
      sounding++;
      if (!leastImportant || voice.priority < leastImportant.priority) leastImportant = voice;
    }
    if (sounding < MOST_VOICES) return true;
    const alreadySilencing = this.voices.length - sounding;
    if (!leastImportant || leastImportant.priority > priority || alreadySilencing >= MOST_VOICES_BEING_SILENCED) return false;
    this.silence(leastImportant);
    return true;
  }

  private silence(voice: Voice): void {
    const now = this.context.currentTime;
    voice.patch.output.gain.setTargetAtTime(0, now, SILENCING_SECONDS / 4);
    voice.endTime = Math.min(voice.endTime, now + SILENCING_SECONDS);
    voice.beingSilenced = true;
  }
}
