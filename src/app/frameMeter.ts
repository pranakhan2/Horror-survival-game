/** Averages how long frames take, over about a second, so the figures can be read. */

const SECONDS_PER_AVERAGE = 1;

export class FrameMeter {
  /** Averages over the last full second. */
  framesPerSecond = 0;
  /** Milliseconds from one frame to the next. */
  frameMilliseconds = 0;
  /** Milliseconds of that spent in the game's own code; the rest is the graphics chip and waiting for the screen. */
  workMilliseconds = 0;

  private frames = 0;
  private elapsed = 0;
  private worked = 0;

  /** Call once per frame with the time since the last one and the time this one took to prepare. */
  record(milliseconds: number, workMilliseconds: number): void {
    this.frames++;
    this.elapsed += milliseconds;
    this.worked += workMilliseconds;
    if (this.elapsed < SECONDS_PER_AVERAGE * 1000) return;
    this.framesPerSecond = (this.frames * 1000) / this.elapsed;
    this.frameMilliseconds = this.elapsed / this.frames;
    this.workMilliseconds = this.worked / this.frames;
    this.frames = this.elapsed = this.worked = 0;
  }
}
