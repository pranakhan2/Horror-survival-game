/**
 * Describing rounded bodies: a form is a stack of oval cross-sections, bottom to
 * top or top to bottom, that can be skinned whole (a limb, a skull) or in part
 * (a coat open at the front, hair around the back of a head).
 *
 * Angles run round the body from the front: 0 is +Z, a quarter turn is the figure's
 * left (+X), half a turn is its back.
 */
import { shadeColour, type Sculptor, type ShellOptions, type Vec3 } from '../geometry';

/** One horizontal slice. Front and back differ, because people do. */
export interface Section {
  y: number;
  side: number;
  front: number;
  back: number;
  /** Where the slice's own centre lies. */
  x?: number;
  z?: number;
  /** Brightness here, 1 being the plain colour: worn shoulders above 1, creases at the joints below. */
  shade?: number;
}

export type Form = readonly Section[];

const TAU = Math.PI * 2;

/** A round slice, for limbs. */
export function round(y: number, radius: number, more: { x?: number; z?: number; shade?: number } = {}): Section {
  return { y, side: radius, front: radius, back: radius, ...more };
}

/** A point on a slice's edge, or `lift` outside it. */
export function pointOn(section: Section, angle: number, lift = 0): Vec3 {
  const depth = Math.cos(angle) > 0 ? section.front : section.back;
  return [
    (section.x ?? 0) + Math.sin(angle) * (section.side + lift),
    section.y,
    (section.z ?? 0) + Math.cos(angle) * (depth + lift),
  ];
}

/** The slice at any height, blended from its neighbours. The form must run from low to high. */
export function sectionAt(form: Form, y: number): Section {
  const above = form.findIndex((section) => section.y >= y);
  if (above === 0) return { ...form[0]!, y };
  if (above === -1) return { ...form[form.length - 1]!, y };
  const [low, high] = [form[above - 1]!, form[above]!];
  const blend = (y - low.y) / (high.y - low.y);
  const between = (from: number, to: number): number => from + (to - from) * blend;
  return {
    y, side: between(low.side, high.side), front: between(low.front, high.front), back: between(low.back, high.back),
    x: between(low.x ?? 0, high.x ?? 0), z: between(low.z ?? 0, high.z ?? 0), shade: between(low.shade ?? 1, high.shade ?? 1),
  };
}

/** The same form a little larger all round: a layer of clothing. */
export function grow(form: Form, amount: number): Section[] {
  return form.map((section) => ({ ...section, side: section.side + amount, front: section.front + amount, back: section.back + amount }));
}

/** Skins a whole form. `columns` is how many sides it has. */
export function loft(sculptor: Sculptor, form: Form, columns: number, colour: number, options: ShellOptions = {}): void {
  const rows = form.map((section) => Array.from({ length: columns }, (_, column) => pointOn(section, (column / columns) * TAU)));
  const paint = (row: number): number => shadeColour(colour, form[row]!.shade ?? 1);
  sculptor.shell(rows, colour, { paint, ...options, isClosed: true });
}

/** One row of a wrap: a slice and the angles its edges reach. */
export interface WrapRow {
  section: Section;
  from: number;
  to: number;
  lift?: number;
}

/** Skins part of the way round a form: an open coat, a lapel, a shirt front, a collar. */
export function wrap(sculptor: Sculptor, rows: readonly WrapRow[], steps: number, colour: number, options: ShellOptions = {}): void {
  const points = rows.map(({ section, from, to, lift }) =>
    Array.from({ length: steps + 1 }, (_, step) => pointOn(section, from + ((to - from) * step) / steps, lift ?? 0)));
  const paint = (row: number): number => shadeColour(colour, rows[row]!.section.shade ?? 1);
  sculptor.shell(points, colour, { paint, ...options });
}

/** Rows of a wrap at evenly spaced heights over a form. */
export function wrapRows(
  form: Form, fromY: number, toY: number, count: number, edges: (progress: number, y: number) => { from: number; to: number; lift?: number },
): WrapRow[] {
  return Array.from({ length: count }, (_, index) => {
    const progress = index / (count - 1);
    const y = fromY + (toY - fromY) * progress;
    return { section: sectionAt(form, y), ...edges(progress, y) };
  });
}
