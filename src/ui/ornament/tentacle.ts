/**
 * Draws tentacles: a line to follow becomes a tapering limb with a lit edge, a row
 * of suckers, and a tip that can be swayed separately by the stylesheet.
 */

export type Point = readonly [x: number, y: number];

export interface TentacleShape {
  /** Points the limb passes through, from its root to its tip. */
  spine: readonly Point[];
  /** Thickness at the root; it tapers to almost nothing. */
  width: number;
  /** Which side the suckers are on, looking along the limb: 1 is right, -1 is left. */
  suckerSide?: 1 | -1;
  /** Share of the length, from the root, that stays still. */
  still?: number;
  /** Share of the length over which the root thins away, for a limb whose beginning is in plain sight. */
  rootTaper?: number;
}

const SAMPLES_PER_SPAN = 7;
const TIP_WIDTH = 0.7;
/** How quickly the limb narrows: below 1 it stays thick for longer. */
const TAPER = 0.95;
/** Suckers, relative to the thickness where they sit. */
const SUCKER_SIZE = 0.13;
const SUCKER_OFFSET = 0.29;
const SUCKER_SPACING = 0.46;

interface Sample { x: number; y: number; normalX: number; normalY: number; width: number }

/** Points along a spiral, for a limb that ends in a curl. Angles are in turns; positive runs clockwise on screen. */
export function coil(centre: Point, from: { radius: number; turn: number }, to: { radius: number; turn: number }, steps = 8): Point[] {
  return Array.from({ length: steps + 1 }, (_, step) => {
    const share = step / steps;
    const radius = from.radius + (to.radius - from.radius) * share;
    const angle = (from.turn + (to.turn - from.turn) * share) * Math.PI * 2;
    return [centre[0] + Math.cos(angle) * radius, centre[1] + Math.sin(angle) * radius] as const;
  });
}

/** The limb as SVG markup, coloured by the classes `tentacle__flesh`, `__belly`, `__edge` and `__suckers`. */
export function tentacle({ spine, width, suckerSide = 1, still = 0.6, rootTaper = 0 }: TentacleShape): string {
  const samples = sampleSpine(spine, width, rootTaper);
  const joint = Math.round((samples.length - 1) * still);
  const root = drawPart(samples.slice(0, joint + 1), suckerSide);
  const pivot = samples[joint]!;
  // A disc at the joint hides the seam while the tip sways about it.
  const seam = `<circle class="tentacle__flesh" cx="${round(pivot.x)}" cy="${round(pivot.y)}" r="${round(pivot.width / 2)}"/>`;
  const tip = drawPart(samples.slice(joint), suckerSide);
  return `<g class="tentacle">${root}${seam}<g class="tentacle__tip" style="transform-origin:${round(pivot.x)}px ${round(pivot.y)}px">${tip}</g></g>`;
}

function drawPart(samples: readonly Sample[], suckerSide: 1 | -1): string {
  const along = (side: number): string[] => samples.map(({ x, y, normalX, normalY, width }) => `${round(x + normalX * side * width / 2)} ${round(y + normalY * side * width / 2)}`);
  const lit = along(suckerSide === 1 ? -1 : 1);
  const under = along(suckerSide);
  return `<path class="tentacle__flesh" d="M${lit.join('L')}L${[...under].reverse().join('L')}z"/>`
    + `<path class="tentacle__belly" d="M${along(suckerSide * 0.12).join('L')}L${[...under].reverse().join('L')}z"/>`
    + `<path class="tentacle__edge" d="M${lit.join('L')}"/>`
    + `<g class="tentacle__suckers">${suckersAlong(samples, suckerSide)}</g>`;
}

function suckersAlong(samples: readonly Sample[], side: 1 | -1): string {
  let markup = '';
  let untilNext = 0;
  samples.forEach((sample, index) => {
    const before = samples[index - 1];
    if (before) untilNext -= Math.hypot(sample.x - before.x, sample.y - before.y);
    if (untilNext > 0 || sample.width < 2.6) return;
    untilNext = sample.width * SUCKER_SPACING;
    const reach = sample.width * SUCKER_OFFSET * side;
    markup += `<circle cx="${round(sample.x + sample.normalX * reach)}" cy="${round(sample.y + sample.normalY * reach)}" r="${round(sample.width * SUCKER_SIZE)}"/>`;
  });
  return markup;
}

/** Smooths the spine (Catmull-Rom) and works out the thickness and sideways direction at each step. */
function sampleSpine(spine: readonly Point[], width: number, rootTaper: number): Sample[] {
  const at = (index: number): Point => spine[Math.min(spine.length - 1, Math.max(0, index))]!;
  const points: Point[] = [];
  for (let span = 0; span < spine.length - 1; span++) {
    for (let step = 0; step < SAMPLES_PER_SPAN; step++) points.push(between(at(span - 1), at(span), at(span + 1), at(span + 2), step / SAMPLES_PER_SPAN));
  }
  points.push(at(spine.length - 1));
  return points.map(([x, y], index) => {
    const [aheadX, aheadY] = points[Math.min(points.length - 1, index + 1)]!;
    const [behindX, behindY] = points[Math.max(0, index - 1)]!;
    const length = Math.hypot(aheadX - behindX, aheadY - behindY) || 1;
    const share = index / (points.length - 1);
    return { x, y, normalX: -(aheadY - behindY) / length, normalY: (aheadX - behindX) / length, width: TIP_WIDTH + (width - TIP_WIDTH) * (1 - share) ** TAPER * Math.min(1, rootTaper > 0 ? share / rootTaper : 1) };
  });
}

function between(before: Point, from: Point, to: Point, after: Point, share: number): Point {
  const blend = (axis: 0 | 1): number => {
    const [a, b, c, d] = [before[axis], from[axis], to[axis], after[axis]];
    return 0.5 * (2 * b + (c - a) * share + (2 * a - 5 * b + 4 * c - d) * share ** 2 + (3 * b - a - 3 * c + d) * share ** 3);
  };
  return [blend(0), blend(1)];
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}
