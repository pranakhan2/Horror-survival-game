/**
 * Keeps the number of simultaneous sounds in check. Each playing sound or note is a
 * "voice"; when too many sound at once, the least important gives way.
 */
import type { Bus, Mixer } from './mixer';
import type { NoiseBank } from './noise';
import { Patch } from './patch';
import { SOUNDS, type SoundName } from './effects/sounds';

export interface VoiceRequest {
  /** Builds the sound out of patch nodes, starting at the given context time. */
  perform: (patch: Patch, startTime: number) => void;
  startTime: number;
  level: number;
  /** -1 left .. 1 right */
  pan: number;
  /** How much of it echoes. */
  reverb: number;
  bus: Bus;
  priority: number;
  /** Moves the pitch of everything tuned in the sound. */
  transposeCents: number;
}

interface Voice {
  patch: Patch;
  bus: Bus;
  priority: number;
  endTime: number;
  beingSilenced: boolean;
}

/** Voices still fading after being told to give way; they may briefly exceed the cap by this many. */
const MOST_VOICES_BEING_SILENCED = 4;
const SILENCING_SECONDS = 0.04;
const SPARE_SECONDS_BEFORE_DISPOSAL = 0.05;

export class VoicePool {
  private readonly voices: Voice[] = [];

  constructor(
    private readonly context: BaseAudioContext, private readonly noiseBank: NoiseBank, private readonly mostVoices: number,
  ) {}

  get activeVoiceCount(): number {
    return this.voices.length;
  }

  get activeNodeCount(): number {
    return this.voices.reduce((total, voice) => total + voice.patch.nodeCount, 0);
  }

  /** Starts a voice, unless everything already sounding matters more. */
  start(request: VoiceRequest): boolean {
    this.releaseFinishedVoices();
    if (!this.makeRoomFor(request.priority)) return false;
    const patch = new Patch(this.context, this.noiseBank, request.transposeCents);
    patch.output.gain.value = request.level;
    request.perform(patch, request.startTime);
    const position = patch.panner(request.pan);
    const reverbSend = patch.gain(request.reverb);
    patch.output.connect(position);
    position.connect(request.bus.dry);
    position.connect(reverbSend);
    reverbSend.connect(request.bus.reverb);
    this.voices.push({ patch, bus: request.bus, priority: request.priority, endTime: patch.endTime, beingSilenced: false });
    return true;
  }

  /** Takes apart voices that have finished. Cheap; called regularly by the control loop. */
  releaseFinishedVoices(): void {
    const finishedBefore = this.context.currentTime - SPARE_SECONDS_BEFORE_DISPOSAL;
    for (let index = this.voices.length - 1; index >= 0; index--) {
      const voice = this.voices[index];
      if (voice && voice.endTime <= finishedBefore) this.release(index, voice);
    }
  }

  /** Drops every voice on a bus at once. For buses that have already faded to silence. */
  releaseBus(bus: Bus): void {
    for (let index = this.voices.length - 1; index >= 0; index--) {
      const voice = this.voices[index];
      if (voice?.bus === bus) this.release(index, voice);
    }
  }

  dispose(): void {
    for (const voice of this.voices) voice.patch.dispose();
    this.voices.length = 0;
  }

  private release(index: number, voice: Voice): void {
    voice.patch.dispose();
    this.voices.splice(index, 1);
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
    if (sounding < this.mostVoices) return true;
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

export interface PlayOptions {
  /** Seconds to wait before it sounds. */
  delaySeconds?: number;
  /** Scales the sound's own level. */
  loudness?: number;
  /** -1 left .. 1 right; when absent the sound sits in the centre. */
  pan?: number;
  /** Moves a tuned sound to agree with the music. */
  transposeSemitones?: number;
  /** Heard in the head and not in the world: no echo, and no walls or weather between. */
  isInTheMind?: boolean;
}

const MOST_EFFECT_VOICES = 24;
/** Web Audio needs a moment's notice to start a sound exactly on time. */
const SCHEDULING_MARGIN_SECONDS = 0.005;
const CENTS_PER_SEMITONE = 100;

/** Plays the catalogue's one-shot sounds by name. */
export class EffectPlayer {
  private readonly pool: VoicePool;
  private readonly lastPlayedAt = new Map<SoundName, number>();

  constructor(private readonly context: BaseAudioContext, private readonly mixer: Mixer, noiseBank: NoiseBank) {
    this.pool = new VoicePool(context, noiseBank, MOST_EFFECT_VOICES);
  }

  get activeVoiceCount(): number {
    return this.pool.activeVoiceCount;
  }

  get activeNodeCount(): number {
    return this.pool.activeNodeCount;
  }

  /** Plays a sound, unless it has only just been played or there is no room for it. */
  play(name: SoundName, options: PlayOptions = {}): void {
    const { perform, level, reverb, bus, priority, shortestGapSeconds, duckMusic } = SOUNDS[name];
    const isInTheMind = options.isInTheMind ?? false;
    const delaySeconds = SCHEDULING_MARGIN_SECONDS + (options.delaySeconds ?? 0);
    const startTime = this.context.currentTime + delaySeconds;
    if (Math.abs(startTime - (this.lastPlayedAt.get(name) ?? -Infinity)) < shortestGapSeconds) return;
    const started = this.pool.start({
      perform, startTime, priority, reverb: isInTheMind ? 0 : reverb, bus: this.mixer.bus(isInTheMind ? 'effects' : bus), level: level * (options.loudness ?? 1), pan: options.pan ?? 0,
      transposeCents: (options.transposeSemitones ?? 0) * CENTS_PER_SEMITONE,
    });
    if (!started) return;
    this.lastPlayedAt.set(name, startTime);
    if (duckMusic) this.mixer.duckMusic(duckMusic.level, startTime, duckMusic.seconds);
  }

  tidy(): void {
    this.pool.releaseFinishedVoices();
  }

  dispose(): void {
    this.pool.dispose();
  }
}
