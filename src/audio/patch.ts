/**
 * A patch is one self-contained cluster of Web Audio nodes: a footstep, a gunshot, the
 * wind. It remembers every node it creates so the whole cluster can be taken apart
 * at once, which is what keeps a long session from leaking nodes.
 */
import type { NoiseBank, NoiseColour } from './noise';
import { randomBetween } from './random';

export class Patch {
  /** Everything the patch makes should end up here. */
  readonly output: GainNode;
  /** Context time at which the last timed source stops. */
  endTime = 0;

  private readonly nodes: AudioNode[] = [];
  private readonly sources: AudioScheduledSourceNode[] = [];

  /** @param transposeCents moves every oscillator in the patch; add to `detune`, never overwrite it */
  constructor(
    readonly context: BaseAudioContext, private readonly noiseBank: NoiseBank, private readonly transposeCents = 0,
  ) {
    this.output = this.gain(1);
  }

  get nodeCount(): number {
    return this.nodes.length;
  }

  gain(level: number): GainNode {
    const node = this.remember(this.context.createGain());
    node.gain.value = level;
    return node;
  }

  filter(type: BiquadFilterType, frequencyHertz: number, quality = 0.707): BiquadFilterNode {
    const node = this.remember(this.context.createBiquadFilter());
    node.type = type;
    node.frequency.value = frequencyHertz;
    node.Q.value = quality;
    return node;
  }

  /** @param position -1 is hard left, 1 is hard right */
  panner(position: number): StereoPannerNode {
    const node = this.remember(this.context.createStereoPanner());
    node.pan.value = position;
    return node;
  }

  /** A running oscillator. Without a stop time it sounds until the patch is disposed. */
  oscillator(type: OscillatorType, frequencyHertz: number, startTime: number, stopTime?: number): OscillatorNode {
    const node = this.remember(this.context.createOscillator());
    node.type = type;
    node.frequency.value = frequencyHertz;
    node.detune.value = this.transposeCents;
    node.start(startTime);
    this.scheduleStop(node, stopTime);
    return node;
  }

  /** Running noise from a random place in the shared buffer, so no two uses are alike. */
  noise(colour: NoiseColour, startTime: number, stopTime?: number): AudioBufferSourceNode {
    const node = this.remember(this.context.createBufferSource());
    const buffer = this.noiseBank[colour];
    node.buffer = buffer;
    node.loop = true;
    node.start(startTime, randomBetween(0, buffer.duration));
    this.scheduleStop(node, stopTime);
    return node;
  }

  /** Stops every source and unplugs every node, leaving the cluster to the garbage collector. */
  dispose(): void {
    for (const source of this.sources) source.stop();
    for (const node of this.nodes) node.disconnect();
    this.sources.length = 0;
    this.nodes.length = 0;
  }

  private scheduleStop(source: AudioScheduledSourceNode, stopTime: number | undefined): void {
    this.sources.push(source);
    if (stopTime === undefined) return;
    source.stop(stopTime);
    this.endTime = Math.max(this.endTime, stopTime);
  }

  private remember<Node extends AudioNode>(node: Node): Node {
    this.nodes.push(node);
    return node;
  }
}

/** Plugs nodes one into the next, in order. */
export function connectInSeries(first: AudioNode, ...rest: AudioNode[]): void {
  let previous = first;
  for (const next of rest) {
    previous.connect(next);
    previous = next;
  }
}
