/**
 * The raw material of wind, water, breath and cloth: a few seconds of noise in three
 * "colours", generated once and shared by every sound.
 */

/** white: hiss, all frequencies alike. pink: wind and breath. brown: deep, like surf heard through a wall. */
export type NoiseColour = 'white' | 'pink' | 'brown';

export type NoiseBank = Readonly<Record<NoiseColour, AudioBuffer>>;

/** Long enough that, with a random starting point and moving filters, no loop is ever recognised. */
const NOISE_DURATION_SECONDS = 9;
/** The end is blended into the beginning over this span so that looping makes no click. */
const LOOP_BLEND_SECONDS = 0.25;
const NOISE_PEAK = 0.9;

export function createNoiseBank(context: BaseAudioContext): NoiseBank {
  return {
    white: createNoiseBuffer(context, () => Math.random() * 2 - 1),
    pink: createNoiseBuffer(context, createPinkGenerator()),
    brown: createNoiseBuffer(context, createBrownGenerator()),
  };
}

/** Pink noise falls 3 dB per octave; this is Paul Kellet's economical three-pole approximation. */
function createPinkGenerator(): () => number {
  let slow = 0;
  let middle = 0;
  let fast = 0;
  return () => {
    const white = Math.random() * 2 - 1;
    slow = 0.99765 * slow + white * 0.099046;
    middle = 0.963 * middle + white * 0.2965164;
    fast = 0.57 * fast + white * 1.0526913;
    return slow + middle + fast + white * 0.1848;
  };
}

/** Brown noise falls 6 dB per octave: a random walk with a slight pull back to the centre. */
function createBrownGenerator(): () => number {
  let position = 0;
  return () => {
    position = (position + (Math.random() * 2 - 1) * 0.02) / 1.02;
    return position;
  };
}

function createNoiseBuffer(context: BaseAudioContext, nextSample: () => number): AudioBuffer {
  const length = Math.floor(NOISE_DURATION_SECONDS * context.sampleRate);
  const blendLength = Math.floor(LOOP_BLEND_SECONDS * context.sampleRate);
  const raw = new Float32Array(length + blendLength);
  for (let index = 0; index < raw.length; index++) raw[index] = nextSample();

  const buffer = context.createBuffer(1, length, context.sampleRate);
  const samples = buffer.getChannelData(0);
  samples.set(raw.subarray(0, length));
  for (let index = 0; index < blendLength; index++) {
    const progress = (index / blendLength) * (Math.PI / 2);
    samples[index] = (raw[index] ?? 0) * Math.sin(progress) + (raw[length + index] ?? 0) * Math.cos(progress);
  }
  scaleToPeak(samples, NOISE_PEAK);
  return buffer;
}

function scaleToPeak(samples: Float32Array, targetPeak: number): void {
  let peak = 0;
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
  if (peak === 0) return;
  for (let index = 0; index < samples.length; index++) samples[index] = (samples[index] ?? 0) * (targetPeak / peak);
}
