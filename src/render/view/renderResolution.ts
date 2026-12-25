/**
 * How sharply the world is drawn: a share chosen by the player, or one kept up to date
 * from the time frames take (the rules are in resolutionScaling.ts).
 */
import { recordFrame, renderScaleOf, startScaling } from './resolutionScaling';

/** 'automatic', or a fixed share of full resolution along each edge. */
export type Resolution = 'automatic' | number;

/** Sensible choices to offer the player. */
export const RESOLUTION_PRESETS = {
  automatic: 'automatic',
  full: 1,
  balanced: 0.7,
  fast: 0.5,
} as const satisfies Record<string, Resolution>;

const COARSEST_FIXED_SCALE = 0.25;

export class RenderResolution {
  private scaling = startScaling();
  private lastFrameAt: number | null = null;

  constructor(private choice: Resolution) {}

  /** The share of full resolution to draw at, along each edge. */
  get scale(): number {
    if (this.choice === 'automatic') return renderScaleOf(this.scaling);
    return Math.min(1, Math.max(COARSEST_FIXED_SCALE, this.choice));
  }

  choose(choice: Resolution): void {
    if (choice === this.choice) return;
    this.choice = choice;
    this.scaling = startScaling();
    this.lastFrameAt = null;
  }

  /** Call once at the start of every frame with the time in milliseconds. Returns true when the scale has just changed. */
  noteFrame(now: number): boolean {
    const previous = this.lastFrameAt;
    this.lastFrameAt = document.hidden ? null : now;
    if (this.choice !== 'automatic' || previous === null || document.hidden) return false;
    const scaleBefore = this.scale;
    this.scaling = recordFrame(this.scaling, now - previous);
    return this.scale !== scaleBefore;
  }
}
