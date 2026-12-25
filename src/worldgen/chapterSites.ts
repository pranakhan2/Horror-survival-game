/**
 * Lays out the four places that each hide a piece of the seal: the chapel with its
 * burying ground, the light and the buildings that served it, the wreck, and the walls
 * about the inmost marsh shrine. Which floor plans they get, and how they lie, differs
 * from island to island.
 */
import { DIRECTION_VECTORS, Direction, GridPoint, Rect, distance } from '../core/grid';
import { Building, Terrain } from '../world/types';
import {
  doorstep, footprintAround, footprintAt, hasRoomFor, plannedRequest, raiseBuilding, stepFrom,
} from './buildings';
import { innermostShrine } from './chapters';
import { forEachTileInCircle, rectAround } from './draft';
import {
  BROKEN_BOWS, BROKEN_STERNS, CHAPELS_WITHOUT_CRYPT, CHAPELS_WITH_CRYPT, CRYPT_KEY, DROWNED_CHAPELS, ENGINE_HOUSES,
  GENERATOR_SHEDS, KEEPERS_COTTAGES, LIGHTHOUSES, MAUSOLEUMS, REED_CUTTERS_HUTS, RoomRole, WHOLE_HULLS,
} from './floorPlans';
import { SHIP_HULL_SCALE } from './footprints';
import { LayoutContext, buildFromPlans, buildNearShore, buildOnSite, clearGround, setAnchor } from './groundwork';
import { roomsOf } from './rooms';
import { CHURCH_ACROSS, CHURCH_FRONT_ALONG } from './sites';

const ALL_FACINGS: readonly Direction[] = ['north', 'east', 'south', 'west'];

/** How often the Order's dead lie under the chapel itself rather than across the burying ground. */
const CRYPT_UNDER_CHAPEL_CHANCE = 0.65;
/** The burying ground, along Main Street's line and across it. */
const CEMETERY_LENGTH = 25;
const CEMETERY_BREADTH = 15;

const BROKEN_HULL_CHANCE = 0.4;
/** Open sand between the halves of a broken hull, and how far they may have slewed apart sideways. */
const BREAK_LENGTH = 3;
const BREAK_SLEW = 2;

// ---------------------------------------------------------------------------
// The chapel
// ---------------------------------------------------------------------------

/** The chapel stands end-on to the town, its doors looking back down Main Street. */
export function layOutChurch(context: LayoutContext): boolean {
  const { draft, site, rng } = context;
  clearGround(draft, rng, site.centre, site.radius);
  const { frame } = draft.town!;
  const facing = frame.direction(-1, 0);
  const plans = rng.chance(CRYPT_UNDER_CHAPEL_CHANCE) ? CHAPELS_WITH_CRYPT : CHAPELS_WITHOUT_CRYPT;
  const request = plannedRequest(rng, rng.pick(plans), { kind: 'church', siteId: site.id, keyItem: 'church_key' });
  const { width, depth } = request;
  const footprint = frame.rect(CHURCH_FRONT_ALONG, CHURCH_ACROSS - Math.floor(width / 2), depth, width);
  if (!hasRoomFor(draft, footprint)) return false;
  const church = raiseBuilding(draft, rng, request, footprint, facing);
  setAnchor(draft, site, stepFrom(church.door, facing, 3));
  return true;
}

export function layOutCemetery(context: LayoutContext): boolean {
  const { draft, site, rng, enclosures } = context;
  clearGround(draft, rng, site.centre, site.radius + 1);
  const { frame } = draft.town!;
  const isLongEastToWest = frame.along.x !== 0;
  const outline = isLongEastToWest
    ? rectAround(site.centre, CEMETERY_LENGTH, CEMETERY_BREADTH)
    : rectAround(site.centre, CEMETERY_BREADTH, CEMETERY_LENGTH);
  enclosures.push({ siteId: site.id, outline, barrier: 'stone_wall' });

  const townward = frame.direction(-1, 0);
  const needsMausoleum = !draft.rooms.some((room) => room.role === 'vault');
  if (needsMausoleum && !raiseMausoleum(context, outline, townward)) return false;

  // The gate end is all graves, the uncle's among them.
  const gateEnd = stepFrom(site.centre, townward, CEMETERY_LENGTH / 2 - 5.5);
  setAnchor(draft, site, gateEnd);
  const sideways = DIRECTION_VECTORS[isLongEastToWest ? 'south' : 'east'];
  const offset = rng.pick([-3, 3]);
  const graveTile = { x: gateEnd.x + sideways.x * offset, y: gateEnd.y + sideways.y * offset };
  draft.addDevice({ kind: 'grave', tile: graveTile, siteId: site.id, buildingId: null, rotation: 0 });
  for (const side of [-1, 1]) draft.keepClear(graveTile.x + side, graveTile.y);
  draft.reserveRect(outline);
  return true;
}

/** A range of tombs across the far end of the burying ground, looking back towards the gate. */
function raiseMausoleum({ draft, site, rng }: LayoutContext, outline: Rect, facing: Direction): boolean {
  const request = plannedRequest(rng, rng.pick(MAUSOLEUMS), { kind: 'crypt', siteId: site.id, keyItem: CRYPT_KEY });
  const { x, y } = DIRECTION_VECTORS[facing];
  const { w, h } = footprintAt(request, facing, outline);
  const middle = rectAround(site.centre, w, h);
  const footprint: Rect = {
    x: x === 0 ? middle.x : x > 0 ? outline.x + 1 : outline.x + outline.w - 1 - w,
    y: y === 0 ? middle.y : y > 0 ? outline.y + 1 : outline.y + outline.h - 1 - h,
    w, h,
  };
  if (!hasRoomFor(draft, footprint)) return false;
  raiseBuilding(draft, rng, request, footprint, facing);
  return true;
}

// ---------------------------------------------------------------------------
// The light
// ---------------------------------------------------------------------------

/** The tower, whatever engine shed and oil store its base lacks, the keeper's cottage, and a boathouse below. */
export function layOutLighthouse(context: LayoutContext): boolean {
  const { draft, site, rng } = context;
  clearGround(draft, rng, site.centre, site.radius);
  const inland = draft.landmark('village').centre;
  const tower = buildOnSite(context, LIGHTHOUSES, { kind: 'lighthouse', keyItem: 'lighthouse_key' }, inland, 0);
  if (!tower) return false;
  setAnchor(draft, site, stepFrom(tower.door, tower.doorFacing, 2));

  // The boathouse can only stand by the water, so it chooses first. Some headlands are too steep for one.
  buildNearShore(context, { kind: 'boathouse', siteId: site.id, width: 6, depth: 5 });
  const yard = doorstep(tower);
  const cottage = buildOnSite(context, KEEPERS_COTTAGES, { kind: 'house' }, yard, 10);
  if (!cottage) return false;
  const has = (role: RoomRole): boolean => roomsOf(draft, tower).some((room) => room.role === role);
  if (!has('generator_room')) {
    const sheds = has('oil_store') ? GENERATOR_SHEDS : ENGINE_HOUSES;
    if (!buildOnSite(context, sheds, { kind: 'shed' }, yard, 9)) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// The wreck
// ---------------------------------------------------------------------------

/** A hull to walk through, whole or broken in two, with sand to walk on all the way round. */
export function layOutShipwreck(context: LayoutContext): boolean {
  const { draft, site, rng } = context;
  clearGround(draft, rng, site.centre, site.radius - 1, Terrain.Beach);
  const kinds = rng.chance(BROKEN_HULL_CHANCE) ? [beachBrokenHull, beachWholeHull] : [beachWholeHull, beachBrokenHull];
  const wayIn = kinds[0]!(context) ?? kinds[1]!(context);
  if (!wayIn) return false;
  setAnchor(draft, site, stepFrom(wayIn.door, wayIn.doorFacing, 2));
  strandUpperworks(context);
  return true;
}

function beachWholeHull(context: LayoutContext): Building | null {
  const { draft, site, rng } = context;
  for (const plan of rng.shuffled(WHOLE_HULLS)) {
    const request = plannedRequest(rng, plan, { kind: 'ship_hull', siteId: site.id });
    const lie = findLie(context, (centre, facing) => {
      const footprint = footprintAround(request, facing, centre);
      return hasRoomFor(draft, footprint) ? [footprint] : null;
    });
    if (lie) return raiseBuilding(draft, rng, request, lie.footprints[0]!, lie.facing);
  }
  return null;
}

/** Stern and bow lie end to end with the break between them, and each is entered from the break. */
function beachBrokenHull(context: LayoutContext): Building | null {
  const { draft, site, rng } = context;
  const stern = plannedRequest(rng, rng.pick(BROKEN_STERNS), { kind: 'ship_hull', siteId: site.id });
  const bow = plannedRequest(rng, rng.pick(BROKEN_BOWS), { kind: 'ship_hull', siteId: site.id });
  const slew = rng.pick([-BREAK_SLEW, BREAK_SLEW]);
  const length = stern.depth + BREAK_LENGTH + bow.depth;
  const lie = findLie(context, (centre, facing) => {
    // `facing` is the way the stern's broken end looks, towards the bow.
    const { x, y } = DIRECTION_VECTORS[facing];
    const middleOf = (fromStern: number, sideways: number): GridPoint => ({
      x: centre.x + x * Math.round(fromStern - length / 2) + Math.abs(y) * sideways,
      y: centre.y + y * Math.round(fromStern - length / 2) + Math.abs(x) * sideways,
    });
    const footprints = [
      footprintAround(stern, facing, middleOf(stern.depth / 2, 0)),
      footprintAround(bow, facing, middleOf(length - bow.depth / 2, slew)),
    ];
    return footprints.every((footprint) => hasRoomFor(draft, footprint)) ? footprints : null;
  });
  if (!lie) return null;
  const sections = [
    raiseBuilding(draft, rng, stern, lie.footprints[0]!, lie.facing),
    raiseBuilding(draft, rng, bow, lie.footprints[1]!, oppositeOf(lie.facing)),
  ] as const;
  turnTornEndsInward(sections);
  return sections[0];
}

/**
 * A section's style seed says by being odd or even which of its ends is torn. The one
 * further north or west is always even and the other odd, so the torn ends can face.
 */
function turnTornEndsInward(sections: readonly Building[]): void {
  const fromNorthWest = [...sections].sort((a, b) => (a.footprint.x + a.footprint.y) - (b.footprint.x + b.footprint.y));
  fromNorthWest.forEach((section, parity) => {
    section.styleSeed += parity - (section.styleSeed % 2);
  });
}

interface HullLie {
  footprints: readonly Rect[];
  facing: Direction;
}

/** Tries every way a hull could lie about the middle of the site, and keeps to the one nearest the water. */
function findLie(
  { draft, site, rng }: LayoutContext, fit: (centre: GridPoint, facing: Direction) => Rect[] | null,
): HullLie | null {
  const reach = 6;
  let best: HullLie | null = null;
  let bestScore = -Infinity;
  forEachTileInCircle(site.centre, reach, (x, y) => {
    if (!draft.isLand(x, y)) return;
    for (const facing of ALL_FACINGS) {
      const score = rng.range(0, 3) - draft.coastDistance[draft.index(x, y)]! - distance(site.centre, { x, y }) * 0.5;
      if (score <= bestScore) continue;
      const footprints = fit({ x, y }, facing);
      if (!footprints) continue;
      best = { footprints, facing };
      bestScore = score;
    }
  });
  return best;
}

function oppositeOf(direction: Direction): Direction {
  return ALL_FACINGS[(ALL_FACINGS.indexOf(direction) + 2) % ALL_FACINGS.length]!;
}

/** Where there is sand enough, part of the ship's upperworks has come ashore beside her. */
function strandUpperworks({ draft, site, rng }: LayoutContext): void {
  const candidates: { tile: GridPoint; rotation: number; ground: Rect }[] = [];
  forEachTileInCircle(site.centre, site.radius - 2, (x, y) => {
    for (const rotation of [0, Math.PI / 2]) {
      const ground = rotation === 0 ? rectAround({ x, y }, 5, 9) : rectAround({ x, y }, 9, 5);
      if (hasRoomFor(draft, ground, 1)) candidates.push({ tile: { x, y }, rotation, ground });
    }
  });
  if (candidates.length === 0) return;
  const { tile, rotation, ground } = rng.pick(candidates);
  draft.addSolidProp('ship_hull', tile, true, { rotation, variant: rng.int(0, 3), scale: SHIP_HULL_SCALE });
  draft.reserveRect(ground);
}

// ---------------------------------------------------------------------------
// The marsh
// ---------------------------------------------------------------------------

/** The outer shrines stand in the open; the inmost has a drowned chapel about it, and a reed cutter's hut within call. */
export function layOutMarshShrine(context: LayoutContext): boolean {
  const { draft, site, rng } = context;
  if (innermostShrine(draft) !== site) {
    clearGround(draft, rng, site.centre, 3, Terrain.Marsh);
    draft.addDevice({ kind: 'shrine', tile: site.centre, siteId: site.id, buildingId: null, rotation: rng.range(0, Math.PI * 2) });
    setAnchor(draft, site, { x: site.centre.x, y: site.centre.y + 1 });
    draft.reserveRect(rectAround(site.centre, 3, 3));
    return true;
  }
  const faceTowards = stepFrom(site.centre, rng.pick(ALL_FACINGS), site.radius * 2);
  const chapel = buildFromPlans(context, DROWNED_CHAPELS, { kind: 'ruin', ruined: true }, {
    centre: site.centre, searchRadius: 4, faceTowards, preferredDistance: 0,
  });
  if (!chapel) return false;
  setAnchor(draft, site, stepFrom(chapel.door, chapel.doorFacing, 2));
  buildOnSite(context, REED_CUTTERS_HUTS, { kind: 'cabin' }, doorstep(chapel), 11);
  return true;
}
