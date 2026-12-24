/** Keeps an even beat (a clock, a heart) even though the control loop itself is irregular. */

/** Beats are handed to Web Audio this far ahead, which is longer than the control loop ever lags. */
const LOOK_AHEAD_SECONDS = 0.25;

export class SteadyRhythm {
  private nextBeatTime = 0;

  /** Calls back with the delay until each beat now due to be scheduled. */
  scheduleBeats(now: number, secondsBetweenBeats: number, scheduleBeat: (delaySeconds: number) => void): void {
    if (this.nextBeatTime < now) this.nextBeatTime = now;
    while (this.nextBeatTime < now + LOOK_AHEAD_SECONDS) {
      scheduleBeat(this.nextBeatTime - now);
      this.nextBeatTime += secondsBetweenBeats;
    }
  }
}
