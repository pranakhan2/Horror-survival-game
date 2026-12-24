/**
 * Shapes of loudness over time. Every sound fades in and out through one of these,
 * however briefly, because an abrupt start or stop is heard as a click.
 */

/** Exponential ramps cannot reach zero; this is -80 dB, inaudible. */
const NEARLY_SILENT = 0.0001;
/** The last sliver from nearly silent to truly silent. */
export const CLOSING_SECONDS = 0.01;

/** Struck, plucked or thrown: a quick rise, then a natural exponential dying-away. Returns when it has ended. */
export function strikeEnvelope(
  parameter: AudioParam, startTime: number, attackSeconds: number, peak: number, decaySeconds: number,
): number {
  const peakTime = startTime + attackSeconds;
  const endTime = peakTime + decaySeconds;
  parameter.setValueAtTime(0, startTime);
  parameter.linearRampToValueAtTime(peak, peakTime);
  parameter.exponentialRampToValueAtTime(NEARLY_SILENT, endTime);
  parameter.linearRampToValueAtTime(0, endTime + CLOSING_SECONDS);
  return endTime + CLOSING_SECONDS;
}

/** Bowed, blown or breathed: a rise, a sustained level, a fall. Returns when it has ended. */
export function swellEnvelope(
  parameter: AudioParam, startTime: number, riseSeconds: number, peak: number, holdSeconds: number, fallSeconds: number,
): number {
  const holdTime = startTime + riseSeconds;
  const fallTime = holdTime + holdSeconds;
  const endTime = fallTime + fallSeconds;
  parameter.setValueAtTime(0, startTime);
  parameter.linearRampToValueAtTime(peak, holdTime);
  parameter.setValueAtTime(peak, fallTime);
  parameter.linearRampToValueAtTime(0, endTime);
  return endTime;
}

/** Slides a pitch or filter from one frequency to another in even musical steps. */
export function slideFrequency(
  parameter: AudioParam, startTime: number, fromHertz: number, toHertz: number, durationSeconds: number,
): void {
  parameter.setValueAtTime(fromHertz, startTime);
  parameter.exponentialRampToValueAtTime(toHertz, startTime + durationSeconds);
}

/**
 * An AudioParam that is steered towards targets by the control loop. It skips writes
 * that would change nothing, so a steady scene costs the audio thread nothing.
 */
export class GlidingParameter {
  private target: number;

  constructor(private readonly parameter: AudioParam, private readonly glideSeconds: number, initialValue: number) {
    this.target = initialValue;
    parameter.value = initialValue;
  }

  glideTo(value: number, now: number): void {
    if (Math.abs(value - this.target) <= Math.abs(this.target) * 0.002) return;
    this.target = value;
    this.parameter.setTargetAtTime(value, now, this.glideSeconds);
  }
}
