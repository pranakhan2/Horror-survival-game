/**
 * Roofs: overlapping courses of slate, cedar or tin laid over a ridge.
 *
 * A roof is sculpted with its ridge along local x, centred on the origin, eaves
 * at `eaveHeight`. Its cross-section is a list of (distance from the ridge line,
 * height above the eaves) points, so the same code lays gables and gambrels.
 */
import { PALETTE } from '../../palette';
import { mixColours, shadeColour, type Sculptor, type Vec2, type Vec3 } from '../geometry';

export type RoofCovering = 'slate' | 'cedar' | 'asphalt' | 'tin' | 'stone';

export interface RoofLook {
  covering: RoofCovering;
  /** From eave to ridge: (distance from the centre line, height above the eaves). */
  profile: readonly Vec2[];
  /** Ridge length, overhang included. */
  length: number;
  eaveHeight: number;
  /** How far the ridge droops at mid-span. */
  sag: number;
  /** 0..1 chance for each patch of covering to have slipped off. */
  missing: number;
  trim: number;
}

interface CoveringStyle {
  colour: number;
  courseLength: number;
  pieceWidth: number;
  contrast: number;
}

const COVERING_STYLES: Record<RoofCovering, CoveringStyle> = {
  slate: { colour: PALETTE.roofSlate, courseLength: 0.3, pieceWidth: 0.55, contrast: 0.14 },
  cedar: { colour: mixColours(PALETTE.shingleGrey, PALETTE.woodWeathered, 0.55), courseLength: 0.27, pieceWidth: 0.42, contrast: 0.16 },
  asphalt: { colour: mixColours(PALETTE.roofSlate, PALETTE.pine, 0.4), courseLength: 0.34, pieceWidth: 0.9, contrast: 0.08 },
  tin: { colour: mixColours(PALETTE.metalPale, PALETTE.metalRust, 0.45), courseLength: 1.1, pieceWidth: 0.4, contrast: 0.17 },
  stone: { colour: PALETTE.stone, courseLength: 0.55, pieceWidth: 0.8, contrast: 0.1 },
};

/** A simple pitched cross-section for a building `span` deep, eaves included. */
export function gableProfile(span: number, pitch: number, overhang: number): Vec2[] {
  const reach = span / 2 + overhang;
  return [[reach, -overhang * pitch], [0, (span / 2) * pitch]];
}

/** The barn's broken-backed section: steep below, shallow above. */
export function gambrelProfile(span: number, overhang: number): Vec2[] {
  const half = span / 2;
  return [[half + overhang, -overhang * 1.4], [half * 0.62, half * 0.62], [0, half * 0.95]];
}

export function ridgeHeight(profile: readonly Vec2[]): number {
  return profile[profile.length - 1]![1];
}

export function sculptPitchedRoof(sculptor: Sculptor, look: RoofLook): void {
  const style = COVERING_STYLES[look.covering];
  const halfLength = look.length / 2;
  const ridge = ridgeHeight(look.profile);
  const sagAt = (x: number, height: number): number => {
    const alongRidge = Math.cos((x / look.length) * Math.PI);
    return -look.sag * alongRidge * Math.max(0, height / ridge);
  };
  const surfacePoint = (x: number, section: Vec2, side: number, lift: number): Vec3 => [
    x, look.eaveHeight + section[1] + sagAt(x, section[1]) + lift, section[0] * side,
  ];

  for (const side of [-1, 1]) {
    for (let segment = 0; segment + 1 < look.profile.length; segment++) {
      const lower = look.profile[segment]!;
      const upper = look.profile[segment + 1]!;
      const slopeLength = Math.hypot(upper[0] - lower[0], upper[1] - lower[1]);
      const courses = Math.max(1, Math.round(slopeLength / style.courseLength));
      const sectionAt = (progress: number): Vec2 => [lower[0] + (upper[0] - lower[0]) * progress, lower[1] + (upper[1] - lower[1]) * progress];
      for (let course = 0; course < courses; course++) {
        layCourse(sculptor, look, style, (x, edge, lift) => surfacePoint(x, sectionAt((course + edge) / courses), side, lift), side);
      }
      // Dark underside, seen from low angles and through the eaves.
      const from = surfacePoint(-halfLength, lower, side, -0.05);
      const to = surfacePoint(halfLength, lower, side, -0.05);
      const topTo = surfacePoint(halfLength, upper, side, -0.05);
      const topFrom = surfacePoint(-halfLength, upper, side, -0.05);
      sculptor.facet(side === 1 ? [from, topFrom, topTo, to] : [from, to, topTo, topFrom], PALETTE.woodDark);
      for (const end of [-1, 1]) {
        sculptor.strut(surfacePoint(end * (halfLength - 0.02), lower, side, 0), surfacePoint(end * (halfLength - 0.02), upper, side, 0), 0.055, 0.055, look.trim);
      }
    }
  }
  const ridgePieces = 4;
  for (let piece = 0; piece < ridgePieces; piece++) {
    const from = -halfLength + (look.length * piece) / ridgePieces;
    const to = from + look.length / ridgePieces;
    const top = look.profile[look.profile.length - 1]!;
    sculptor.strut(surfacePoint(from, top, 1, 0.02), surfacePoint(to, top, 1, 0.02), 0.075, 0.075, shadeColour(style.colour, 0.85));
  }
}

/** One horizontal row of covering. `pointAt(x, edge, lift)`: edge 0 is the row's lower lip, 1 its top. */
function layCourse(sculptor: Sculptor, look: RoofLook, style: CoveringStyle, pointAt: (x: number, edge: number, lift: number) => Vec3, side: number): void {
  const { rng } = sculptor;
  const pieces = Math.max(1, Math.round(look.length / style.pieceWidth));
  const lip = 0.04;
  for (let piece = 0; piece < pieces; piece++) {
    const left = -look.length / 2 + (look.length * piece) / pieces;
    const right = left + look.length / pieces;
    const isMissing = rng.chance(look.missing);
    const colour = isMissing ? PALETTE.woodDark : shadeColour(style.colour, 1 + rng.range(-style.contrast, style.contrast));
    const slip = isMissing ? 0 : lip + rng.range(0, 0.02);
    const [a, b, c, d] = [pointAt(left, 0, slip), pointAt(right, 0, slip), pointAt(right, 1, 0), pointAt(left, 1, 0)];
    sculptor.facet(side === 1 ? [a, b, c, d] : [b, a, d, c], colour, { mottle: 0.03 });
    if (isMissing) continue;
    const [e, f] = [pointAt(left, 0, -0.02), pointAt(right, 0, -0.02)];
    sculptor.facet(side === 1 ? [e, f, b, a] : [f, e, a, b], shadeColour(colour, 0.6), { mottle: 0 });
  }
}

/** The triangular (or gambrel) end wall under a pitched roof, at `x`, clad like the walls below. */
export function sculptGableEnd(sculptor: Sculptor, x: number, halfWidth: number, look: RoofLook, colour: number): void {
  const heightAt = (distance: number): number => {
    for (let index = 0; index + 1 < look.profile.length; index++) {
      const [outer, low] = look.profile[index]!;
      const [inner, high] = look.profile[index + 1]!;
      if (distance <= outer && distance >= inner) return low + ((outer - distance) / (outer - inner)) * (high - low);
    }
    return 0;
  };
  const ridge = ridgeHeight(look.profile);
  const courses = Math.max(3, Math.round(ridge / 0.17));
  const outward = Math.sign(x);
  const base = Math.max(0, heightAt(halfWidth));
  // Boarded in horizontal strips that narrow towards the peak.
  const halfWidthAtHeight = (height: number): number => {
    let low = 0;
    let high = halfWidth;
    for (let step = 0; step < 18; step++) {
      const middle = (low + high) / 2;
      if (heightAt(middle) > height) low = middle;
      else high = middle;
    }
    return low;
  };
  for (let course = -1; course < courses; course++) {
    const low = course < 0 ? 0 : base + ((ridge - base) * course) / courses;
    const high = course < 0 ? base : base + ((ridge - base) * (course + 1)) / courses;
    if (high - low < 0.005) continue;
    const lowHalf = course < 0 ? halfWidth : halfWidthAtHeight(low);
    const highHalf = halfWidthAtHeight(high - 0.001);
    const lap = 0.025 * outward;
    const y = look.eaveHeight;
    const quad: Vec3[] = [[x + lap, y + low, lowHalf], [x + lap, y + low, -lowHalf], [x, y + high - 0.01, -highHalf], [x, y + high - 0.01, highHalf]];
    sculptor.facet(outward > 0 ? quad : [...quad].reverse(), shadeColour(colour, 1 + sculptor.rng.range(-0.07, 0.07)));
    const back: Vec3[] = quad.map(([, height, z]): Vec3 => [x - outward * 0.04, height, z]);
    sculptor.facet(outward > 0 ? back.reverse() : back, PALETTE.woodDark);
  }
}

/** A brick or fieldstone stack with a pot, passing up through the slope. */
export function sculptChimney(sculptor: Sculptor, at: Vec3, height: number, colour: number, width = 0.42): void {
  const courses = Math.max(2, Math.round(height / 0.22));
  for (let course = 0; course < courses; course++) {
    const inset = course % 2 === 0 ? 0 : 0.015;
    sculptor.box([width - inset, height / courses, width * 0.85 - inset], shadeColour(colour, sculptor.rng.range(0.85, 1.1)), {
      at: [at[0], at[1] + (height * course) / courses, at[2]], wobble: 0.008,
    });
  }
  sculptor.box([width + 0.1, 0.09, width * 0.85 + 0.1], PALETTE.stoneDark, { at: [at[0], at[1] + height, at[2]] });
  sculptor.tube(0.09, 0.075, 0.2, 6, PALETTE.roofTile, { at: [at[0], at[1] + height + 0.09, at[2]] });
}
