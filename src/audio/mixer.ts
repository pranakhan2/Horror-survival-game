/**
 * The mixing desk: where every sound goes on its way to the speaker.
 *
 *   outdoors -> walls -----+
 *   ambience --------------+-> ambience volume --+
 *   effects  ----------------> effects volume  --+-> ducking --+
 *   music    -> dips under loud effects -> music volume +       |
 *   (reverb of all of them) ---------------------+             |
 *   foreground --------------> effects volume  ----------------+-> wobble -> compressor -> limiter -> master
 *
 * Foreground sounds are the ones heard when everything else is pushed down.
 */
import { GlidingParameter } from './envelope';
import { createReverb } from './reverb';

/** outdoors: muffled by walls when the player is inside. foreground: unaffected by ducking. */
export type BusName = 'outdoors' | 'ambience' | 'effects' | 'foreground' | 'music';

export interface AudioVolumes {
  master: number;
  ambience: number;
  effects: number;
  /** Follows `ambience` when absent. */
  music?: number;
}

/** The two inputs of a bus: the sound itself, and how much of it echoes in the fog. */
export interface Bus {
  dry: AudioNode;
  reverb: AudioNode;
}

const VOLUME_GLIDE_SECONDS = 0.05;
const REVERB_RETURN_LEVEL = 1.6;

/** Walls take away everything but the low end, and some of that too. */
const OPEN_AIR_CUTOFF_HERTZ = 16000;
const INDOOR_CUTOFF_HERTZ = 420;
const INDOOR_LEVEL = 0.6;
const MUFFLING_GLIDE_SECONDS = 0.35;

/** Low sanity bends the pitch of the whole world by sliding a very short delay back and forth. */
const WOBBLE_RATE_HERTZ = 0.31;
const WOBBLE_REST_DELAY_SECONDS = 0.008;
const WOBBLE_GREATEST_DEPTH_SECONDS = 0.006;
const WOBBLE_GLIDE_SECONDS = 1.5;

/** A gentle hand on the loudest moments. Browsers add make-up gain, which the trim takes back. */
const COMPRESSOR = { thresholdDecibels: -16, kneeDecibels: 12, ratio: 4, attackSeconds: 0.004, releaseSeconds: 0.28 };
const COMPRESSOR_TRIM = 0.62;
/** Nothing leaves the limiter louder than this, whatever goes in. */
const LIMITER_CEILING = 0.94;
/** Below this level the limiter is perfectly transparent. */
const LIMITER_KNEE = 0.6;
const LIMITER_CURVE_POINTS = 4097;

const DUCK_ATTACK_SECONDS = 0.06;
const MUSIC_DUCK_ATTACK_SECONDS = 0.025;
const MUSIC_DUCK_RETURN_SECONDS = 0.7;
const PAUSE_FADE_SECONDS = 0.03;

export class Mixer {
  private readonly buses: Readonly<Record<BusName, Bus>>;
  private readonly duckGain: GainNode;
  private readonly musicDuckGain: GainNode;
  private readonly pauseGain: GainNode;
  private readonly nodes: AudioNode[] = [];
  private readonly wobbleOscillator: OscillatorNode;

  private readonly masterVolume: GlidingParameter;
  private readonly ambienceVolumes: readonly GlidingParameter[];
  private readonly effectsVolumes: readonly GlidingParameter[];
  private readonly musicVolumes: readonly GlidingParameter[];
  private readonly mufflers: readonly GlidingParameter[];
  private readonly wallLevels: readonly GlidingParameter[];
  private readonly wobbleDepth: GlidingParameter;

  constructor(private readonly context: BaseAudioContext) {
    // From the speaker backwards.
    this.pauseGain = this.gain(1, context.destination);
    const master = this.gain(1, this.pauseGain);
    const limiter = this.keep(createLimiter(context), master);
    const trim = this.gain(COMPRESSOR_TRIM, limiter);
    const compressor = this.keep(createCompressor(context), trim);
    const wobble = this.keep(context.createDelay(0.1), compressor);
    wobble.delayTime.value = WOBBLE_REST_DELAY_SECONDS;
    const wobbleDepth = this.gain(0, wobble.delayTime);
    this.wobbleOscillator = this.keep(context.createOscillator(), wobbleDepth);
    this.wobbleOscillator.frequency.value = WOBBLE_RATE_HERTZ;
    this.wobbleOscillator.start();
    this.duckGain = this.gain(1, wobble);

    const reverbReturn = this.gain(REVERB_RETURN_LEVEL, this.duckGain);
    const reverb = this.keep(createReverb(context), reverbReturn);

    const ambience = this.busInto(this.duckGain, reverb);
    const effects = this.busInto(this.duckGain, reverb);
    const foreground = this.busInto(wobble, reverb);
    this.musicDuckGain = this.gain(1, this.duckGain);
    const music = this.busInto(this.musicDuckGain, reverb);
    const walls = [this.gain(1, ambience.dry), this.gain(1, ambience.reverb)] as const;
    const outdoorMuffler = this.lowPass(OPEN_AIR_CUTOFF_HERTZ, walls[0]);
    const outdoorReverbMuffler = this.lowPass(OPEN_AIR_CUTOFF_HERTZ, walls[1]);
    this.buses = { outdoors: { dry: outdoorMuffler, reverb: outdoorReverbMuffler }, ambience, effects, foreground, music };

    const volume = (node: GainNode): GlidingParameter => new GlidingParameter(node.gain, VOLUME_GLIDE_SECONDS, 1);
    this.masterVolume = volume(master);
    this.ambienceVolumes = [ambience.dry, ambience.reverb].map(volume);
    this.effectsVolumes = [effects.dry, effects.reverb, foreground.dry, foreground.reverb].map(volume);
    this.musicVolumes = [music.dry, music.reverb].map(volume);
    this.mufflers = [outdoorMuffler, outdoorReverbMuffler].map(
      (filter) => new GlidingParameter(filter.frequency, MUFFLING_GLIDE_SECONDS, OPEN_AIR_CUTOFF_HERTZ),
    );
    this.wallLevels = walls.map((wall) => new GlidingParameter(wall.gain, MUFFLING_GLIDE_SECONDS, 1));
    this.wobbleDepth = new GlidingParameter(wobbleDepth.gain, WOBBLE_GLIDE_SECONDS, 0);
  }

  bus(name: BusName): Bus {
    return this.buses[name];
  }

  setVolumes(volumes: AudioVolumes): void {
    const now = this.context.currentTime;
    this.masterVolume.glideTo(volumes.master, now);
    for (const volume of this.ambienceVolumes) volume.glideTo(volumes.ambience, now);
    for (const volume of this.effectsVolumes) volume.glideTo(volumes.effects, now);
    for (const volume of this.musicVolumes) volume.glideTo(volumes.music ?? volumes.ambience, now);
  }

  /** Makes room in the music for something loud, then lets it well up again. */
  duckMusic(level: number, startTime: number, holdSeconds: number): void {
    const gain = this.musicDuckGain.gain;
    gain.cancelScheduledValues(startTime);
    gain.setTargetAtTime(level, startTime, MUSIC_DUCK_ATTACK_SECONDS);
    gain.setTargetAtTime(1, startTime + holdSeconds, MUSIC_DUCK_RETURN_SECONDS);
  }

  /** Puts walls between the player and the weather, or takes them away. */
  setIndoors(indoors: boolean): void {
    const cutoff = indoors ? INDOOR_CUTOFF_HERTZ : OPEN_AIR_CUTOFF_HERTZ;
    const now = this.context.currentTime;
    for (const muffler of this.mufflers) muffler.glideTo(cutoff, now);
    for (const level of this.wallLevels) level.glideTo(indoors ? INDOOR_LEVEL : 1, now);
  }

  /** @param amount 0 is a steady world, 1 is one whose pitch sways like a deck */
  setPitchWobble(amount: number): void {
    this.wobbleDepth.glideTo(amount * WOBBLE_GREATEST_DEPTH_SECONDS, this.context.currentTime);
  }

  /** Pushes everything except the foreground down, holds it there, then lets the world return. */
  duck(level: number, holdSeconds: number, returnSeconds: number): void {
    const now = this.context.currentTime;
    const gain = this.duckGain.gain;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(level, now, DUCK_ATTACK_SECONDS);
    // An exponential approach is 95% complete after three time constants.
    if (Number.isFinite(holdSeconds)) gain.setTargetAtTime(1, now + holdSeconds, returnSeconds / 3);
  }

  /** Fades the final output out or in; used either side of suspending the context. */
  setMuted(muted: boolean): void {
    const now = this.context.currentTime;
    this.pauseGain.gain.cancelScheduledValues(now);
    this.pauseGain.gain.setTargetAtTime(muted ? 0 : 1, now, PAUSE_FADE_SECONDS);
  }

  dispose(): void {
    this.wobbleOscillator.stop();
    for (const node of this.nodes) node.disconnect();
  }

  private busInto(destination: AudioNode, reverb: AudioNode): { dry: GainNode; reverb: GainNode } {
    return { dry: this.gain(1, destination), reverb: this.gain(1, reverb) };
  }

  private lowPass(cutoffHertz: number, destination: AudioNode): BiquadFilterNode {
    const filter = this.keep(this.context.createBiquadFilter(), destination);
    filter.type = 'lowpass';
    filter.frequency.value = cutoffHertz;
    return filter;
  }

  private gain(level: number, destination: AudioNode | AudioParam): GainNode {
    const node = this.keep(this.context.createGain(), destination);
    node.gain.value = level;
    return node;
  }

  private keep<Node extends AudioNode>(node: Node, destination: AudioNode | AudioParam): Node {
    if (destination instanceof AudioParam) node.connect(destination);
    else node.connect(destination);
    this.nodes.push(node);
    return node;
  }
}

function createCompressor(context: BaseAudioContext): DynamicsCompressorNode {
  const compressor = context.createDynamicsCompressor();
  compressor.threshold.value = COMPRESSOR.thresholdDecibels;
  compressor.knee.value = COMPRESSOR.kneeDecibels;
  compressor.ratio.value = COMPRESSOR.ratio;
  compressor.attack.value = COMPRESSOR.attackSeconds;
  compressor.release.value = COMPRESSOR.releaseSeconds;
  return compressor;
}

/**
 * The compressor is too slow to catch a gunshot's first instant, so a wave-shaper rounds
 * off whatever is left. Its curve is straight up to the knee, then bends towards the ceiling.
 */
function createLimiter(context: BaseAudioContext): WaveShaperNode {
  const curve = new Float32Array(LIMITER_CURVE_POINTS);
  const headroom = LIMITER_CEILING - LIMITER_KNEE;
  for (let index = 0; index < curve.length; index++) {
    const input = (index / (curve.length - 1)) * 2 - 1;
    const excess = Math.max(0, Math.abs(input) - LIMITER_KNEE);
    const magnitude = Math.min(Math.abs(input), LIMITER_KNEE) + headroom * Math.tanh(excess / headroom);
    curve[index] = Math.sign(input) * magnitude;
  }
  const limiter = context.createWaveShaper();
  limiter.curve = curve;
  return limiter;
}
