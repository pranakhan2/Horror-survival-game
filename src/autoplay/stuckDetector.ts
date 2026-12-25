/**
 * Notices when a game has stopped getting anywhere, so that a run ends with a reason
 * instead of going round in circles until the clock runs out.
 */

export interface StuckLimits {
  /** Seconds of play allowed without anything new happening. */
  playSeconds: number;
  /** Game minutes allowed without anything new, for a player who only sleeps. */
  gameMinutes: number;
  /** The same intent refused this many times with nothing new in between. */
  refusals: number;
  /** Decisions taken with nothing new in between, for a player who dithers without time passing. */
  decisions: number;
}

export const DEFAULT_STUCK_LIMITS: Readonly<StuckLimits> = {
  playSeconds: 60 * 60,
  gameMinutes: 6 * 24 * 60,
  refusals: 40,
  decisions: 1500,
};

export type StuckKind = 'no_progress' | 'refused' | 'dithering';

export interface StuckVerdict {
  kind: StuckKind;
  reason: string;
}

/** The two clocks of a game: real seconds played, and minutes on the island. */
export interface GameClocks {
  playSeconds: number;
  clockMinutes: number;
}

export class StuckDetector {
  private lastProgress: GameClocks & { what: string };
  private readonly refusals = new Map<string, number>();
  private decisions = 0;

  constructor(start: GameClocks, private readonly limits: Readonly<StuckLimits> = DEFAULT_STUCK_LIMITS) {
    this.lastProgress = { ...start, what: 'the start' };
  }

  /** Something new happened: a step done, a place found, a box opened. Forgives everything before it. */
  noteProgress(what: string, now: GameClocks): void {
    this.lastProgress = { playSeconds: now.playSeconds, clockMinutes: now.clockMinutes, what };
    this.refusals.clear();
    this.decisions = 0;
  }

  /** The game would not let the player do something. */
  noteRefusal(intent: string, reason: string): void {
    const key = `${intent}: ${reason}`;
    this.refusals.set(key, (this.refusals.get(key) ?? 0) + 1);
  }

  noteDecision(): void {
    this.decisions++;
  }

  /** Why the game should be given up, or null while there is still hope. */
  verdict(now: GameClocks): StuckVerdict | null {
    const since = `since ${this.lastProgress.what}`;
    for (const [key, times] of this.refusals) {
      if (times >= this.limits.refusals) return { kind: 'refused', reason: `refused ${times} times ${since}: ${key}` };
    }
    if (this.decisions >= this.limits.decisions) return { kind: 'dithering', reason: `${this.decisions} decisions and nothing new ${since}` };
    const idleSeconds = now.playSeconds - this.lastProgress.playSeconds;
    const idleMinutes = now.clockMinutes - this.lastProgress.clockMinutes;
    if (idleSeconds < this.limits.playSeconds && idleMinutes < this.limits.gameMinutes) return null;
    return { kind: 'no_progress', reason: `nothing new for ${Math.round(idleSeconds / 60)} minutes of play (${(idleMinutes / 1440).toFixed(1)} days) ${since}` };
  }
}
