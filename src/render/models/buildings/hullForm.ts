/**
 * The lines of the wreck: where her plating runs, how it leans, and where the way in is.
 *
 * Everything here is in the ship's own frame: x across the beam, y up, z along the
 * keel, the origin amidships at floor level. One end is at -Z (the shaped one, when
 * she has only one) and the other at +Z. `wreck.ts` turns that frame to lie along
 * the footprint.
 */
import { Rng, mixSeeds } from '../../../core/rng';
import type { Direction } from '../../../core/grid';
import type { Building } from '../../../world/types';
import type { Vec2, Vec3 } from '../geometry';

/** Floor to weather deck. The same as an ordinary house wall, so the cutaway treats her alike. */
export const DECK_HEIGHT = 1.72;
/** From the footprint's edge to the plating at deck level, and to the lining inside. */
const RAIL_INSET = 0.16;
export const LINING_INSET = 0.58;
/** Length over which a shaped end rounds in. All of the narrowing happens within the ring of wall tiles. */
export const ROUNDED_LENGTH = 1.7;
/** At a torn end the last bulkhead stands this far in, and the shell runs on past it in rags. */
export const TORN_BULKHEAD_INSET = 0.7;
export const TORN_BULKHEAD_THICKNESS = 0.16;
export const BREACH = { halfWidth: 0.48, top: 1.5 };
/** Usual spacing of the frames, in tiles. */
const FRAME_SPACING = 1.15;

/** World generation's stern sections are twelve tiles long and its bows nine. */
const SHORTEST_STERN_SECTION = 11;

export type HullEnd = 'bow' | 'stern' | 'torn';

/** One frame of the ship: where plating and lining stand there. */
export interface Station {
  rail: Vec2;
  lining: Vec2;
}

/** A place on the plating: x along it, +Z outboard. */
export interface PlateFrame {
  at: Vec3;
  turn: Vec3;
}

export interface HullPlan {
  beam: number;
  length: number;
  forward: Exclude<HullEnd, 'torn'>;
  aft: Exclude<HullEnd, 'bow'>;
  /** Heading of the ship's frame in the building's. */
  heading: number;
  /** Round the hull from the after end up the +X side, about the forward end and back down the -X side. */
  stations: readonly Station[];
  /** Index of the pair of stations between which the shell is breached, or null when the way in is through a torn end. */
  breachedPanel: number | null;
  breach: PlateFrame;
  /** Height of the old waterline at a point: she lies down by one end and over on one side. */
  waterlineAt(x: number, z: number): number;
}

const HEADINGS: Record<Direction, number> = { south: 0, east: Math.PI / 2, north: Math.PI, west: -Math.PI / 2 };

/**
 * Reads the ship from the building.
 *  - A door in a short end means a broken section, parted there: that end is torn, and the
 *    other is the stern in the longer sections (cabins and engine room) and the bow in the shorter.
 *  - A door in a long side means a whole ship holed amidships: her bow points south or east
 *    when `styleSeed` is even, north or west when it is odd.
 */
export function planHull(building: Building): HullPlan {
  const { footprint, door, doorFacing, styleSeed } = building;
  const liesNorthSouth = footprint.h >= footprint.w;
  const [beam, length] = liesNorthSouth ? [footprint.w, footprint.h] : [footprint.h, footprint.w];
  const isEven = styleSeed % 2 === 0;
  const isBrokenSection = (doorFacing === 'north' || doorFacing === 'south') === liesNorthSouth;
  const forwardDirection: Direction = liesNorthSouth ? (isEven ? 'south' : 'north') : isEven ? 'east' : 'west';
  // The after end is the ship's +Z, so she heads the way opposite to her bow.
  const heading = isBrokenSection ? HEADINGS[doorFacing] : HEADINGS[forwardDirection] + Math.PI;

  const fromCentre: Vec2 = [door.x + 0.5 - footprint.x - footprint.w / 2, door.y + 0.5 - footprint.y - footprint.h / 2];
  const [cos, sin] = [Math.cos(heading), Math.sin(heading)];
  const doorAt: Vec2 = [fromCentre[0] * cos - fromCentre[1] * sin, fromCentre[0] * sin + fromCentre[1] * cos];
  const forward = isBrokenSection && length >= SHORTEST_STERN_SECTION ? 'stern' : 'bow';
  const aft = isBrokenSection ? 'torn' : 'stern';
  const doorSide = doorAt[0] > 0 ? 1 : -1;
  const { stations, breachedPanel } = layStations(beam, length, forward, aft, isBrokenSection ? null : { side: doorSide, z: doorAt[1] });

  const rng = new Rng(mixSeeds(styleSeed, 0x4b11));
  const trim = rng.range(0.08, 0.16) * (rng.chance(0.5) ? 1 : -1);
  const list = rng.range(0.1, 0.17) * (rng.chance(0.5) ? 1 : -1);
  return {
    beam, length, forward, aft, heading, stations, breachedPanel,
    breach: isBrokenSection
      ? { at: [doorAt[0], 0, length / 2 - TORN_BULKHEAD_INSET], turn: [0, 0, 0] }
      : { at: [doorSide * (beam / 2 - 0.33), 0, doorAt[1]], turn: [0, (doorSide * Math.PI) / 2, 0] },
    waterlineAt: (x, z) => 0.62 + (z / (length / 2)) * trim + (x / (beam / 2)) * list,
  };
}

function layStations(
  beam: number, length: number, forward: 'bow' | 'stern', aft: 'stern' | 'torn', door: { side: number; z: number } | null,
): { stations: Station[]; breachedPanel: number | null } {
  const halfLength = length / 2;
  const after = aft === 'torn' ? halfLength - TORN_BULKHEAD_INSET : halfLength - ROUNDED_LENGTH;
  const side = (sign: number): Station[] => frameSpots(-halfLength + ROUNDED_LENGTH, after, door?.side === sign ? door.z : null)
    .map((z): Station => ({ rail: [sign * (beam / 2 - RAIL_INSET), z], lining: [sign * (beam / 2 - LINING_INSET), z] }));
  const starboard = side(1).reverse();
  const port = side(-1);
  const fore = roundedEnd(beam, halfLength, forward).map((station) => mirror(station, 1, -1));
  const stations = [...starboard, ...fore, ...[...fore].reverse().slice(1).map((station) => mirror(station, -1, 1)), ...port];
  if (aft === 'stern') {
    const stern = roundedEnd(beam, halfLength, 'stern');
    stations.push(...stern.map((station) => mirror(station, -1, 1)), ...[...stern].reverse().slice(1));
    stations.push(stations[0]!);
  }
  const breachedPanel = door === null ? null : stations.findIndex(({ rail }, index) => {
    const next = stations[index + 1]?.rail;
    return next !== undefined && Math.sign(rail[0]) === door.side && Math.sign(next[0]) === door.side
      && Math.abs((rail[1] + next[1]) / 2 - door.z) < 0.01 && Math.abs(rail[1] - next[1]) < BREACH.halfWidth * 2 + 0.01;
  });
  return { stations, breachedPanel };
}

/** Evenly spaced frames between two points, with one pair either side of a breach. */
function frameSpots(from: number, to: number, breachAt: number | null): number[] {
  const spread = (start: number, end: number): number[] => {
    const spans = Math.max(1, Math.round((end - start) / FRAME_SPACING));
    return Array.from({ length: spans + 1 }, (_, index) => start + ((end - start) * index) / spans);
  };
  if (breachAt === null) return spread(from, to);
  return [...spread(from, breachAt - BREACH.halfWidth), ...spread(breachAt + BREACH.halfWidth, to)];
}

/** From the +X side round to the middle of the +Z end; the first station of the curve is left to the side. */
function roundedEnd(beam: number, halfLength: number, kind: 'bow' | 'stern'): Station[] {
  const half = beam / 2;
  const nose = kind === 'bow' ? 0.04 : 0.14;
  const curve: readonly (readonly [railX: number, railZ: number, liningX: number, liningZ: number])[] = [
    [half - 0.27, 1.12, half - LINING_INSET, 1.12],
    [half - 0.58, 0.64, half - 0.72, 0.8],
    [half - 1.15, 0.34, half - 1.15, LINING_INSET],
    [half * 0.4, 0.13 + nose * 0.6, half * 0.4, LINING_INSET],
    [0, nose, 0, LINING_INSET],
  ];
  return curve.map(([railX, railZ, liningX, liningZ]) => ({ rail: [railX, halfLength - railZ], lining: [liningX, halfLength - liningZ] }));
}

function mirror({ rail, lining }: Station, x: number, z: number): Station {
  return { rail: [rail[0] * x, rail[1] * z], lining: [lining[0] * x, lining[1] * z] };
}

/** A point on the plating between station `index` and the next. The sides fall in towards the bilge. */
export function platePoint(plan: HullPlan, index: number, along: number, height: number, outboard = 0): Vec3 {
  const at = (station: Station): Vec2 => {
    const rise = Math.max(0, height / DECK_HEIGHT) ** 0.6;
    const reach = 0.5 + 0.5 * rise; // 1 at the rail, half-way in to the lining at the ground
    return [station.lining[0] + (station.rail[0] - station.lining[0]) * reach, station.lining[1] + (station.rail[1] - station.lining[1]) * reach];
  };
  const [from, to] = [plan.stations[index]!, plan.stations[Math.min(index + 1, plan.stations.length - 1)]!];
  const [a, b] = [at(from), at(to)];
  const [dx, dz] = [to.rail[0] - from.rail[0], to.rail[1] - from.rail[1]];
  const span = Math.hypot(dx, dz) || 1;
  return [a[0] + (b[0] - a[0]) * along - (dz / span) * outboard, height, a[1] + (b[1] - a[1]) * along + (dx / span) * outboard];
}
