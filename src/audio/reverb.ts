/**
 * The sense of distance. One shared reverb: an invented impulse response (noise that
 * dies away, losing its brightness first, as sound does in fog) fed to a ConvolverNode.
 */

const REVERB_DURATION_SECONDS = 3.6;
/** Time before the first reflections: the fog has no near walls. */
const PRE_DELAY_SECONDS = 0.028;
const REVERB_ONSET_SECONDS = 0.02;
/** How much quieter the tail has become by its end: -60 dB, the usual meaning of "reverb time". */
const AMPLITUDE_AT_END = 0.001;
/** Smoothing of the noise at the start and end of the tail; closer to 1 is darker. */
const DARKNESS_AT_START = 0.45;
const DARKNESS_AT_END = 0.965;

export function createReverb(context: BaseAudioContext): ConvolverNode {
  const convolver = context.createConvolver();
  // Safari and Chrome both scale the response to a sensible loudness when normalising.
  convolver.normalize = true;
  convolver.buffer = createImpulseResponse(context);
  return convolver;
}

function createImpulseResponse(context: BaseAudioContext): AudioBuffer {
  const length = Math.floor(REVERB_DURATION_SECONDS * context.sampleRate);
  const firstReflection = Math.floor(PRE_DELAY_SECONDS * context.sampleRate);
  const onsetLength = REVERB_ONSET_SECONDS * context.sampleRate;
  const buffer = context.createBuffer(2, length, context.sampleRate);

  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const samples = buffer.getChannelData(channel);
    let smoothed = 0;
    for (let index = firstReflection; index < length; index++) {
      const progress = index / length;
      const darkness = DARKNESS_AT_START + (DARKNESS_AT_END - DARKNESS_AT_START) * Math.sqrt(progress);
      smoothed = darkness * smoothed + (1 - darkness) * (Math.random() * 2 - 1);
      const onset = Math.min(1, (index - firstReflection) / onsetLength);
      samples[index] = smoothed * onset * Math.pow(AMPLITUDE_AT_END, progress);
    }
  }
  return buffer;
}
