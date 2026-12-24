/**
 * Cosmetic randomness for sound. Audio never influences the simulation, so unlike
 * worldgen and sim it may use Math.random() without breaking determinism.
 */

/** A uniformly random number between two bounds. */
export function randomBetween(minimum: number, maximum: number): number {
  return minimum + Math.random() * (maximum - minimum);
}

/** One element of a non-empty list, chosen at random. */
export function randomChoice<Choices extends readonly [unknown, ...unknown[]]>(choices: Choices): Choices[number] {
  return choices[Math.floor(Math.random() * choices.length)] ?? choices[0];
}

/** Limits a value to the range 0..1. */
export function clampToUnit(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/**
 * A value that drifts aimlessly between 0 and 1, never repeating. It drives everything
 * that should feel like weather: gusts, wandering filters, shifting vowels.
 */
export class Wanderer {
  private current = Math.random();
  private destination = Math.random();
  private secondsUntilNewDestination = 0;

  /** @param shortestLeg @param longestLeg how long, in seconds, it heads for one destination before choosing another */
  constructor(private readonly shortestLeg: number, private readonly longestLeg: number) {}

  advance(deltaSeconds: number): number {
    this.secondsUntilNewDestination -= deltaSeconds;
    if (this.secondsUntilNewDestination <= 0) {
      this.destination = Math.random();
      this.secondsUntilNewDestination = randomBetween(this.shortestLeg, this.longestLeg);
    }
    const easing = 1 - Math.exp((-3 * deltaSeconds) / this.longestLeg);
    this.current += (this.destination - this.current) * easing;
    return this.current;
  }
}

/** Goes off at long, irregular intervals: the clockwork behind creaks, fog-horns and far-off knocks. */
export class IrregularTimer {
  private secondsRemaining: number;

  constructor(private readonly shortestWait: number, private readonly longestWait: number) {
    this.secondsRemaining = randomBetween(shortestWait * 0.3, longestWait);
  }

  /** Advances the timer; true on the step when it goes off, after which it rewinds itself. */
  goesOff(deltaSeconds: number): boolean {
    this.secondsRemaining -= deltaSeconds;
    if (this.secondsRemaining > 0) return false;
    this.secondsRemaining = randomBetween(this.shortestWait, this.longestWait);
    return true;
  }
}
