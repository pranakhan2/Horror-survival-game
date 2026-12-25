/**
 * Buildings, raised from the footprints that world generation lays out.
 *
 * Every building shares one skeleton (floor, four clad walls with openings, a
 * swinging door, a pitched roof) and each kind adds what makes it itself: a
 * steeple, a sign, a widow's walk.
 *
 * Structure of the result, for the world view:
 *   body
 *     floor, wall_north, wall_east, wall_south, wall_west, details   baked, identity transforms
 *     door    a pivot at the hinge; `rotation.y` = `userData.openAngle` or `userData.closedAngle`
 *     tower   lighthouse only: hide or fade it while the player is inside
 *   roof      hidden while the player is inside
 *   doorBarricade, windowBoards   separate objects, for the view to add and toggle
 *
 * The wreck keeps the same contract but shares none of the carpentry: see wreck.ts.
 */
import * as THREE from 'three';
import { mixSeeds, Rng } from '../../../core/rng';
import type { Direction } from '../../../core/grid';
import type { Building, BuildingKind } from '../../../world/types';
import type { BuildingModel } from '../../api';
import { PALETTE } from '../../palette';
import { mixColours, Sculptor, shadeColour, type Vec2, type Vec3 } from '../geometry';
import { ELDER_SIGN, sculptSign } from '../signs';
import { sculptDoorBarricade, sculptWindowBoards } from './barricades';
import { gableProfile, gambrelProfile, ridgeHeight, sculptChimney, sculptGableEnd, sculptPitchedRoof, type RoofCovering, type RoofLook } from './roofs';
import { createWreckModel } from './wreck';
import { DOOR_HEIGHT, DOOR_WIDTH, sculptDoorway, sculptWall, sculptWindow, WALL_THICKNESS, type WallLook, type WallOpening } from './walls';

/** Distance from the footprint's edge to the outer wall face, so walls stand within the outer ring of tiles. */
const WALL_INSET = 0.34;
const ROOF_OVERHANG = 0.26;
/** Lifts the roof clear of the wall plate so its trim never pokes through the slates. */
const EAVE_LIFT = 0.07;
const SIDES: readonly Direction[] = ['north', 'east', 'south', 'west'];

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

interface BuildingStyle extends Omit<WallLook, 'isBroken'> {
  roofForm: 'gable' | 'gambrel' | 'flat';
  covering: RoofCovering;
  /** Rise over run of a gable roof. */
  pitch: number;
  doorColour: number;
  floorColour: number;
  /** Wall length per window; Infinity for none. */
  windowSpacing: number;
  windowSize: Vec2;
  /** Chance for each window to be boarded over. */
  boardedChance: number;
  hasChimney: boolean;
}

function chooseStyle(kind: Exclude<BuildingKind, 'ship_hull'>, rng: Rng): BuildingStyle {
  const paint = rng.pick(PALETTE.paintFaded);
  const isShingled = rng.chance(0.4);
  const base: BuildingStyle = {
    cladding: isShingled ? 'shingle' : 'clapboard',
    colour: isShingled ? mixColours(PALETTE.shingleGrey, PALETTE.woodWeathered, rng.range(0, 0.45)) : paint,
    trim: isShingled ? PALETTE.clapboardWhite : rng.pick([PALETTE.clapboardWhite, PALETTE.whitewash, shadeColour(paint, 0.62)]),
    height: rng.range(1.62, 1.75),
    interior: rng.pick([PALETTE.plaster, PALETTE.linen, mixColours(PALETTE.plaster, paint, 0.5)]),
    roofForm: 'gable',
    covering: rng.pick<RoofCovering>(['slate', 'cedar', 'asphalt']),
    pitch: rng.range(0.72, 0.92),
    doorColour: rng.pick([PALETTE.pine, PALETTE.hullBlue, PALETTE.lighthouseRed, PALETTE.woodDark]),
    floorColour: PALETTE.woodWeathered,
    windowSpacing: 1.7,
    windowSize: [0.62, 0.74],
    boardedChance: 0.25,
    hasChimney: true,
  };
  return { ...base, ...KIND_STYLES[kind](rng) };
}

const KIND_STYLES: Record<Exclude<BuildingKind, 'ship_hull'>, (rng: Rng) => Partial<BuildingStyle>> = {
  house: () => ({}),
  family_home: () => ({
    cladding: 'clapboard', colour: mixColours(PALETTE.paintFaded[5], PALETTE.clapboardWhite, 0.25), trim: PALETTE.clapboardWhite,
    height: 1.9, covering: 'slate', pitch: 1.0, doorColour: PALETTE.pineDark, floorColour: PALETTE.woodDark,
    windowSpacing: 1.5, windowSize: [0.64, 0.98], boardedChance: 0.12, interior: mixColours(PALETTE.plaster, PALETTE.oak, 0.3),
  }),
  shop: (rng) => ({ cladding: 'clapboard', colour: rng.pick([PALETTE.paintFaded[2], PALETTE.paintFaded[1]]), trim: PALETTE.clapboardWhite, height: 1.8, pitch: 0.6, boardedChance: 0.1 }),
  tavern: () => ({ cladding: 'shingle', colour: mixColours(PALETTE.shingleGrey, PALETTE.woodDark, 0.35), trim: PALETTE.lighthouseRed, height: 1.8, covering: 'slate', pitch: 0.85, floorColour: PALETTE.woodDark, boardedChance: 0.08 }),
  church: () => ({
    cladding: 'clapboard', colour: PALETTE.clapboardWhite, trim: PALETTE.whitewash, height: 1.95, covering: 'slate', pitch: 1.05,
    doorColour: PALETTE.woodDark, windowSpacing: 1.6, windowSize: [0.52, 0.98], boardedChance: 0.15, hasChimney: false,
  }),
  lighthouse: () => ({
    cladding: 'stone', colour: mixColours(PALETTE.whitewash, PALETTE.stone, 0.35), trim: PALETTE.stoneDark, height: 1.75, covering: 'slate', pitch: 0.42,
    doorColour: PALETTE.lighthouseRed, floorColour: PALETTE.stone, windowSpacing: 2.4, boardedChance: 0, hasChimney: false,
  }),
  barn: () => ({
    cladding: 'board', colour: mixColours(PALETTE.lighthouseRed, PALETTE.woodWeathered, 0.5), trim: mixColours(PALETTE.clapboardWhite, PALETTE.woodWeathered, 0.35),
    height: 1.9, roofForm: 'gambrel', covering: 'cedar', floorColour: PALETTE.earthFresh, interior: PALETTE.woodWeathered,
    doorColour: PALETTE.lighthouseRed, windowSpacing: 3, windowSize: [0.42, 0.42], hasChimney: false,
  }),
  shed: (rng) => ({
    cladding: 'board', colour: PALETTE.woodWeathered, trim: PALETTE.woodDark, height: 1.6, covering: rng.pick<RoofCovering>(['tin', 'cedar']), pitch: 0.55,
    interior: PALETTE.woodDark, doorColour: PALETTE.woodWeathered, windowSpacing: 3, windowSize: [0.4, 0.4], hasChimney: false,
  }),
  cabin: () => ({
    cladding: 'log', colour: mixColours(PALETTE.woodWeathered, PALETTE.woodDark, 0.35), trim: PALETTE.woodPale, interior: PALETTE.woodWeathered,
    height: 1.62, covering: 'cedar', pitch: 0.75, doorColour: PALETTE.woodDark, windowSpacing: 2.2, windowSize: [0.48, 0.46],
  }),
  boathouse: () => ({
    cladding: 'shingle', colour: PALETTE.shingleGrey, trim: PALETTE.woodWeathered, height: 1.8, covering: 'tin', pitch: 0.62,
    interior: PALETTE.woodWeathered, doorColour: PALETTE.hullBlue, windowSpacing: 2.4, windowSize: [0.45, 0.45], hasChimney: false,
  }),
  radio_station: () => ({
    cladding: 'concrete', colour: PALETTE.concrete, trim: PALETTE.metalDark, height: 1.75, roofForm: 'flat', interior: PALETTE.plaster,
    doorColour: PALETTE.metalRust, floorColour: PALETTE.concrete, windowSpacing: 2, windowSize: [0.8, 0.38], boardedChance: 0.1, hasChimney: false,
  }),
  ferry_office: () => ({
    cladding: 'clapboard', colour: PALETTE.clapboardWhite, trim: PALETTE.hullBlue, height: 1.7, covering: 'asphalt', pitch: 0.6,
    doorColour: PALETTE.hullBlue, windowSpacing: 1.5, boardedChance: 0,
  }),
  crypt: () => ({
    cladding: 'stone', colour: PALETTE.stone, trim: PALETTE.stoneDark, interior: PALETTE.stoneDark, height: 1.6, covering: 'stone', pitch: 0.42,
    doorColour: PALETTE.metalRust, floorColour: PALETTE.stoneDark, windowSpacing: Infinity, hasChimney: false,
  }),
  ruin: (rng) => ({
    cladding: rng.pick(['stone', 'stone', 'brick'] as const), colour: rng.pick([PALETTE.stone, mixColours(PALETTE.brick, PALETTE.stone, 0.3)]),
    trim: PALETTE.stoneDark, interior: PALETTE.stoneDark, height: 1.7, windowSpacing: 2, floorColour: PALETTE.stoneMossy, hasChimney: false,
  }),
};

// ---------------------------------------------------------------------------
// Construction site: everything the recipes need to know about one building
// ---------------------------------------------------------------------------

interface Site {
  kind: BuildingKind;
  rng: Rng;
  style: BuildingStyle;
  wallLook: WallLook;
  width: number;
  depth: number;
  isRuined: boolean;
  door: { side: Direction; offset: number };
  lightPoints: THREE.Vector3[];
  /** Every opening cut so far, filled in as the walls go up. */
  openings: { side: Direction; opening: WallOpening }[];
}

/** Where a wall's local frame sits: x along the wall, +Z outdoors. */
function wallFrame(site: Site, side: Direction): { at: Vec3; turn: Vec3; length: number } {
  const { width, depth } = site;
  const alongX = width - WALL_INSET * 2;
  const alongZ = depth - WALL_INSET * 2;
  switch (side) {
    case 'south': return { at: [width / 2, 0, depth - WALL_INSET], turn: [0, 0, 0], length: alongX };
    case 'north': return { at: [width / 2, 0, WALL_INSET], turn: [0, Math.PI, 0], length: alongX };
    case 'east': return { at: [width - WALL_INSET, 0, depth / 2], turn: [0, Math.PI / 2, 0], length: alongZ };
    case 'west': return { at: [WALL_INSET, 0, depth / 2], turn: [0, -Math.PI / 2, 0], length: alongZ };
  }
}

function toBuildingSpace(frame: { at: Vec3; turn: Vec3 }, local: Vec3): THREE.Vector3 {
  return new THREE.Vector3(...local).applyEuler(new THREE.Euler(...frame.turn)).add(new THREE.Vector3(...frame.at));
}

/** Finds which wall the door tile is in and how far along it, in that wall's frame. */
function locateDoor(building: Building): Site['door'] {
  const { footprint, door, doorFacing } = building;
  const fromCentreX = door.x + 0.5 - (footprint.x + footprint.w / 2);
  const fromCentreZ = door.y + 0.5 - (footprint.y + footprint.h / 2);
  const offsets: Record<Direction, number> = { south: fromCentreX, north: -fromCentreX, east: -fromCentreZ, west: fromCentreZ };
  return { side: doorFacing, offset: offsets[doorFacing] };
}

/** Raises a building from its footprint. The result's origin is the footprint's north-west corner. */
export function createBuildingModel(building: Building): BuildingModel {
  if (building.kind === 'ship_hull') return createWreckModel(building);
  const rng = new Rng(mixSeeds(building.styleSeed, 0xb17d));
  const style = chooseStyle(building.kind, rng.fork('style'));
  const isRuined = building.ruined || building.kind === 'ruin';
  const site: Site = {
    kind: building.kind, rng, style, isRuined,
    wallLook: { ...style, isBroken: isRuined },
    width: building.footprint.w, depth: building.footprint.h,
    door: locateDoor(building), lightPoints: [], openings: [],
  };

  const body = new THREE.Group();
  body.name = 'body';
  const addPart = (name: string, sculpt: (sculptor: Sculptor) => void, parent: THREE.Object3D | null = body): THREE.Group => {
    const sculptor = new Sculptor(rng.fork(name));
    sculpt(sculptor);
    const part = sculptor.build({ groundShade: 0.62, groundShadeHeight: 0.6 });
    part.name = name;
    parent?.add(part);
    return part;
  };

  if (site.kind === 'lighthouse') addPart('tower', (sculptor) => sculptLighthouseTower(sculptor, site));
  addPart('floor', (sculptor) => sculptFloor(sculptor, site));
  for (const side of SIDES) addPart(`wall_${side}`, (sculptor) => sculptBuildingWall(sculptor, site, side));
  addPart('details', (sculptor) => {
    if (isRuined) sculptRubble(sculptor, site);
    else BODY_DETAILS[site.kind]?.(sculptor, site);
  });
  if (!isRuined) body.add(createDoorLeaf(site, building.keyItem !== null));

  if (isRuined) return { body, roof: null, lightPoints: [], doorBarricade: null, windowBoards: null };
  const roof = new THREE.Group();
  roof.name = 'roof';
  addPart('covering', (sculptor) => sculptRoof(sculptor, site), roof);
  const doorBarricade = addPart('doorBarricade', (sculptor) => forEachOpening(sculptor, site, 'door', sculptDoorBarricade), null);
  const windowBoards = addPart('windowBoards', (sculptor) => forEachOpening(sculptor, site, 'window', sculptWindowBoards), null);
  return { body, roof, lightPoints: site.lightPoints, doorBarricade, windowBoards };
}

/** Runs a sculpt in the wall frame of every opening of one type. */
function forEachOpening(sculptor: Sculptor, site: Site, type: WallOpening['type'], sculpt: (sculptor: Sculptor, opening: WallOpening) => void): void {
  for (const { side, opening } of site.openings) {
    if (opening.type === type) sculptor.within(wallFrame(site, side), () => sculpt(sculptor, opening));
  }
}

// ---------------------------------------------------------------------------
// The shared skeleton
// ---------------------------------------------------------------------------

function sculptFloor(sculptor: Sculptor, site: Site): void {
  const { rng } = sculptor;
  const { width, depth, style } = site;
  const inner = WALL_INSET + 0.04;
  sculptor.box([width - WALL_INSET * 2 + 0.1, 0.1, depth - WALL_INSET * 2 + 0.1], PALETTE.stoneDark, { at: [width / 2, -0.09, depth / 2] });
  const isPlanked = style.floorColour === PALETTE.woodWeathered || style.floorColour === PALETTE.woodDark;
  const pieceWidth = isPlanked ? 0.32 : 0.8;
  const span = depth - inner * 2;
  const rows = Math.round(span / pieceWidth);
  const columns = isPlanked ? 3 : Math.round((width - inner * 2) / pieceWidth);
  const length = (width - inner * 2) / columns;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      if (site.isRuined && rng.chance(0.3)) continue;
      const left = inner + column * length;
      const near = inner + (row * span) / rows;
      const far = inner + ((row + 1) * span) / rows - 0.012;
      const y = 0.02;
      sculptor.facet([[left, y, far], [left + length - 0.012, y, far], [left + length - 0.012, y, near], [left, y, near]], shadeColour(style.floorColour, site.isRuined ? rng.range(0.85, 1.05) : rng.range(1.15, 1.45)));
    }
  }
}

/** Openings for one wall: the door if it is here, and windows spread along the rest. */
function planOpenings(site: Site, side: Direction, length: number): WallOpening[] {
  const { style, rng } = site;
  const openings: WallOpening[] = [];
  const hasDoor = site.door.side === side;
  if (hasDoor) openings.push({ type: 'door', x: site.door.offset, width: DOOR_WIDTH, bottom: 0, top: DOOR_HEIGHT });
  if (site.kind === 'shop' && hasDoor) return [...openings, ...planShopFront(site, length)];

  const [windowWidth, windowHeight] = style.windowSize;
  const isGrandWindow = windowHeight > 0.8;
  const bottom = isGrandWindow ? 0.5 : 0.58;
  const count = Math.min(6, Math.floor((length - 0.5) / style.windowSpacing));
  for (let index = 0; index < count; index++) {
    const x = ((index + 0.5) / count - 0.5) * (length - 0.3);
    if (hasDoor && Math.abs(x - site.door.offset) < DOOR_WIDTH / 2 + windowWidth / 2 + 0.22) continue;
    openings.push({
      type: 'window', x, width: windowWidth, bottom, top: bottom + windowHeight,
      isBoarded: rng.chance(style.boardedChance), isArched: site.kind === 'church',
    });
  }
  return openings;
}

/** Display windows filling whatever the door leaves free. */
function planShopFront(site: Site, length: number): WallOpening[] {
  const half = length / 2 - 0.22;
  const doorLeft = site.door.offset - DOOR_WIDTH / 2 - 0.2;
  const doorRight = site.door.offset + DOOR_WIDTH / 2 + 0.2;
  return ([[-half, doorLeft], [doorRight, half]] as const)
    .filter(([left, right]) => right - left > 0.6)
    .map(([left, right]) => ({ type: 'window', x: (left + right) / 2, width: Math.min(right - left, 2.2), bottom: 0.42, top: 1.35 }));
}

function sculptBuildingWall(sculptor: Sculptor, site: Site, side: Direction): void {
  const frame = wallFrame(site, side);
  const openings = planOpenings(site, side, frame.length);
  site.openings.push(...openings.map((opening) => ({ side, opening })));
  sculptor.within(frame, () => {
    sculptWall(sculptor, frame.length, openings, site.wallLook);
    if (site.style.cladding === 'log') sculptLogEnds(sculptor, site, frame.length);
    for (const opening of openings) {
      if (opening.type === 'door') {
        if (!site.isRuined) sculptDoorway(sculptor, opening, site.wallLook);
        continue;
      }
      if (site.isRuined) continue;
      sculptWindow(sculptor, opening, site.wallLook);
      if (!opening.isBoarded) site.lightPoints.push(toBuildingSpace(frame, [opening.x, (opening.bottom + opening.top) / 2, 0.1]));
    }
  });
}

/** Crossed log ends poking past the corners. */
function sculptLogEnds(sculptor: Sculptor, site: Site, length: number): void {
  if (site.isRuined) return;
  const logs = 7;
  for (const side of [-1, 1]) {
    for (let log = 0; log < logs; log++) {
      const y = (site.style.height / logs) * (log + 0.5);
      const from = side * (length / 2 - 0.05);
      sculptor.strut([from, y, -WALL_THICKNESS / 2], [from + side * 0.2, y, -WALL_THICKNESS / 2], 0.11, 0.105, PALETTE.woodPale, { sides: 6 });
    }
  }
}

/** The door itself, hung on a pivot so the view may swing it. Locked buildings start closed. */
function createDoorLeaf(site: Site, isLocked: boolean): THREE.Object3D {
  const frame = wallFrame(site, site.door.side);
  const sculptor = new Sculptor(site.rng.fork('door'));
  const { doorColour } = site.style;
  const width = DOOR_WIDTH - 0.06;
  sculptor.box([width, DOOR_HEIGHT - 0.04, 0.055], doorColour, { at: [width / 2, 0.02, 0], mottle: 0.05 });
  for (const y of [0.18, 0.8]) {
    for (const side of [-1, 1]) sculptor.box([width * 0.32, 0.46, 0.07], shadeColour(doorColour, 0.8), { at: [width / 2 + side * width * 0.21, y, 0] });
  }
  if (site.kind === 'barn' || site.kind === 'boathouse' || site.kind === 'shed') {
    for (const [from, to] of [[[0.05, 0.1], [width - 0.05, 1.3]], [[width - 0.05, 0.1], [0.05, 1.3]]] as const) {
      sculptor.strut([from[0], from[1], 0.045], [to[0], to[1], 0.045], 0.035, 0.035, site.style.trim);
    }
  }
  sculptor.lump([0.03, 0.03, 0.045], PALETTE.brass, { at: [width - 0.09, 0.68, 0.045], surface: 'gloss' });

  const pivot = sculptor.build({ groundShade: 0.75 });
  pivot.name = 'door';
  const hinge = toBuildingSpace(frame, [site.door.offset - width / 2, 0, -WALL_THICKNESS * 0.5]);
  pivot.position.copy(hinge);
  const closedAngle = frame.turn[1];
  const openAngle = closedAngle + 1.9; // swings inwards, almost flat against the wall
  pivot.userData['closedAngle'] = closedAngle;
  pivot.userData['openAngle'] = openAngle;
  pivot.rotation.y = isLocked ? closedAngle : openAngle;
  return pivot;
}

function sculptRubble(sculptor: Sculptor, site: Site): void {
  const { rng } = sculptor;
  const { width, depth, style } = site;
  const isDoorstep = (x: number, z: number): boolean => {
    const door = toBuildingSpace(wallFrame(site, site.door.side), [site.door.offset, 0, 0]);
    return Math.hypot(door.x - x, door.z - z) < 1;
  };
  for (let piece = 0; piece < width * depth * 0.9; piece++) {
    const x = rng.range(0.4, width - 0.4);
    const z = rng.range(0.4, depth - 0.4);
    const isNearWall = Math.min(x, z, width - x, depth - z) < 1.1;
    if (!isNearWall || isDoorstep(x, z)) continue;
    const size = rng.range(0.1, 0.24);
    sculptor.box([size * 1.4, size, size], shadeColour(style.colour, rng.range(0.75, 1.05)), { at: [x, -0.02, z], turn: [rng.range(-0.4, 0.4), rng.range(0, 3), rng.range(-0.4, 0.4)], wobble: 0.02, topColour: PALETTE.stoneMossy });
  }
  // Fallen rafters
  for (let rafter = 0; rafter < 3; rafter++) {
    const x = width * (0.25 + rafter * 0.25);
    sculptor.strut([x, rng.range(0.7, 1.2), WALL_INSET + 0.15], [x + rng.range(-0.5, 0.5), 0.05, depth * rng.range(0.5, 0.75)], 0.07, 0.055, PALETTE.soot);
  }
}

// ---------------------------------------------------------------------------
// Roofs
// ---------------------------------------------------------------------------

interface RoofPlan {
  look: RoofLook;
  /** True when the ridge runs north-south. */
  isTurned: boolean;
  /** Half-width of the gable wall under the roof. */
  gableHalfWidth: number;
  /** Distance from the centre to the gable wall face. */
  gablePosition: number;
}

function planRoof(site: Site): RoofPlan {
  const { width, depth, style, rng } = site;
  // Chapels and shops turn a gable to the street; everything else runs along its longer side.
  const doorOnNorthOrSouth = site.door.side === 'north' || site.door.side === 'south';
  const facesStreet = site.kind === 'church' || site.kind === 'barn' || site.kind === 'boathouse' || site.kind === 'crypt';
  const isTurned = facesStreet ? doorOnNorthOrSouth : depth > width;
  const ridgeRun = (isTurned ? depth : width) - WALL_INSET * 2;
  const span = (isTurned ? width : depth) - WALL_INSET * 2;
  const isGrand = site.kind === 'family_home' || site.kind === 'church';
  // Deep buildings get shallower roofs, or the roof would dwarf the walls from above.
  const highestRidge = isGrand ? 2.5 : 1.75;
  const pitch = Math.min(style.pitch, highestRidge / (span / 2));
  const profile = style.roofForm === 'gambrel' ? gambrelProfile(span, ROOF_OVERHANG) : gableProfile(span, pitch, ROOF_OVERHANG);
  return {
    look: {
      covering: style.covering, profile, eaveHeight: style.height + EAVE_LIFT, trim: style.trim,
      length: ridgeRun + ROOF_OVERHANG * 1.6,
      sag: isGrand || site.kind === 'crypt' ? 0.04 : rng.range(0.04, 0.12),
      missing: site.kind === 'crypt' ? 0 : rng.range(0.005, 0.05),
    },
    isTurned, gableHalfWidth: span / 2, gablePosition: ridgeRun / 2 - 0.02,
  };
}

function sculptRoof(sculptor: Sculptor, site: Site): void {
  if (site.style.roofForm === 'flat') {
    sculptFlatRoof(sculptor, site);
    return;
  }
  const plan = planRoof(site);
  if (site.kind === 'lighthouse') {
    sculptLighthouseRoof(sculptor, site);
    return;
  }
  // Within this frame the ridge runs along x and the building's centre is the origin.
  sculptor.within({ at: [site.width / 2, 0, site.depth / 2], turn: [0, plan.isTurned ? Math.PI / 2 : 0, 0] }, () => {
    sculptPitchedRoof(sculptor, plan.look);
    for (const end of [-1, 1]) {
      sculptGableEnd(sculptor, end * plan.gablePosition, plan.gableHalfWidth, plan.look, site.style.colour);
      if (KINDS_WITH_ATTIC.has(site.kind)) sculptAtticWindow(sculptor, site, plan, end);
    }
    if (site.style.hasChimney) {
      const ridge = ridgeHeight(plan.look.profile);
      const colour = site.kind === 'cabin' || site.kind === 'tavern' ? PALETTE.stone : PALETTE.brick;
      const x = (site.rng.chance(0.5) ? 1 : -1) * (plan.gablePosition - 0.55);
      sculptChimney(sculptor, [x, site.style.height + ridge * 0.55, 0.12], ridge * 0.45 + 0.55, colour, site.kind === 'tavern' ? 0.6 : 0.42);
    }
    ROOF_DETAILS[site.kind]?.(sculptor, site, plan);
  });
}

const KINDS_WITH_ATTIC: ReadonlySet<BuildingKind> = new Set<BuildingKind>(['house', 'family_home', 'shop', 'tavern', 'ferry_office', 'boathouse']);

/** A small window high in the gable, where somebody might be standing. */
function sculptAtticWindow(sculptor: Sculptor, site: Site, plan: RoofPlan, end: number): void {
  const ridge = ridgeHeight(plan.look.profile);
  const size = Math.min(0.62, ridge * 0.38);
  const frame = { ...site.wallLook, isBroken: false };
  sculptor.within({ at: [end * (plan.gablePosition + 0.03), plan.look.eaveHeight, 0], turn: [0, (end * Math.PI) / 2, 0] }, () => {
    const windowCount = site.kind === 'family_home' ? 2 : 1;
    for (let index = 0; index < windowCount; index++) {
      const x = (index - (windowCount - 1) / 2) * 1.1;
      // Wall windows sit in a hole; this one is mounted on the face, so bring it forward by the same depth.
      sculptor.within({ at: [0, 0, 0.09] }, () => {
        sculptWindow(sculptor, { type: 'window', x, width: size * 0.85, bottom: ridge * 0.3, top: ridge * 0.3 + size }, frame);
      });
    }
  });
}

function sculptFlatRoof(sculptor: Sculptor, site: Site): void {
  const { width, depth, style } = site;
  const span: Vec3 = [width - WALL_INSET * 2 + 0.2, 0.12, depth - WALL_INSET * 2 + 0.2];
  sculptor.box(span, mixColours(PALETTE.concrete, PALETTE.soot, 0.45), { at: [width / 2, style.height, depth / 2] });
  for (const z of [WALL_INSET, depth - WALL_INSET]) sculptor.box([span[0], 0.3, 0.14], style.colour, { at: [width / 2, style.height, z] });
  for (const x of [WALL_INSET, width - WALL_INSET]) sculptor.box([0.14, 0.3, span[2]], style.colour, { at: [x, style.height, depth / 2] });
  const deck = style.height + 0.12;
  sculptDish(sculptor, [width * 0.3, deck, depth * 0.35], 0.85, 0.5);
  sculptDish(sculptor, [width * 0.7, deck, depth * 0.65], 0.5, -0.4);
  sculptor.box([0.7, 0.4, 0.55], PALETTE.metalPale, { at: [width * 0.68, deck, depth * 0.3], surface: 'gloss' });
  sculptor.box([0.5, 0.05, 0.4], PALETTE.metalDark, { at: [width * 0.68, deck + 0.4, depth * 0.3] });
  sculptor.strut([width * 0.5, deck, depth * 0.5], [width * 0.5, deck + 2.6, depth * 0.5], 0.05, 0.02, PALETTE.metalPale);
  for (let bar = 0; bar < 4; bar++) {
    const half = 0.42 - bar * 0.07;
    sculptor.strut([width * 0.5 - half, deck + 1.4 + bar * 0.28, depth * 0.5], [width * 0.5 + half, deck + 1.4 + bar * 0.28, depth * 0.5], 0.016, 0.016, PALETTE.metalPale, { sides: 3 });
  }
  sculptor.lump([0.05, 0.05, 0.05], PALETTE.lamplight, { at: [width * 0.5, deck + 2.64, depth * 0.5], surface: 'glow' });
}

function sculptDish(sculptor: Sculptor, at: Vec3, radius: number, heading: number): void {
  sculptor.strut(at, [at[0], at[1] + radius * 0.9, at[2]], 0.06, 0.05, PALETTE.metalDark);
  sculptor.within({ at: [at[0], at[1] + radius, at[2]], turn: [0.85, heading, 0] }, () => {
    const sides = 10;
    const ring = (distance: number, lift: number): Vec3[] => Array.from({ length: sides }, (_, index): Vec3 => {
      const angle = (index / sides) * Math.PI * 2;
      return [Math.cos(angle) * distance, lift, Math.sin(angle) * distance];
    });
    const rim = ring(radius, radius * 0.32);
    const middle = ring(radius * 0.5, radius * 0.08);
    for (let index = 0; index < sides; index++) {
      const next = (index + 1) % sides;
      sculptor.sheet([rim[index]!, rim[next]!, middle[next]!, middle[index]!], PALETTE.whitewash);
      sculptor.sheet([middle[index]!, middle[next]!, [0, 0, 0]], PALETTE.whitewash);
    }
    for (const index of [0, 3, 7]) sculptor.strut(rim[index]!, [0, radius * 0.75, 0], 0.015, 0.015, PALETTE.metalDark, { sides: 3 });
    sculptor.lump([0.07, 0.07, 0.07], PALETTE.metalDark, { at: [0, radius * 0.75, 0] });
  });
}

// ---------------------------------------------------------------------------
// What makes each kind itself: details that stay with the walls
// ---------------------------------------------------------------------------

type BodyDetail = (sculptor: Sculptor, site: Site) => void;

/** Sculpts in the frame of the door wall with x = 0 at the door's centre and +Z outdoors. */
function atDoor(sculptor: Sculptor, site: Site, sculpt: (frame: { at: Vec3; turn: Vec3 }) => void): void {
  const frame = wallFrame(site, site.door.side);
  const centre = toBuildingSpace(frame, [site.door.offset, 0, 0]);
  const doorFrame = { at: [centre.x, 0, centre.z] as Vec3, turn: frame.turn };
  sculptor.within(doorFrame, () => sculpt(doorFrame));
}

/** A lantern beside a door: a lit glow mesh and a light point. */
function hangLantern(sculptor: Sculptor, site: Site, frame: { at: Vec3; turn: Vec3 }, at: Vec3): void {
  sculptor.strut([at[0], at[1] + 0.2, 0], [at[0], at[1] + 0.22, at[2]], 0.016, 0.016, PALETTE.metalDark, { sides: 3 });
  sculptor.cone(0.09, 0.08, 4, PALETTE.metalDark, { at: [at[0], at[1] + 0.13, at[2]] });
  sculptor.tube(0.05, 0.06, 0.13, 4, PALETTE.lamplight, { at, surface: 'glow' });
  site.lightPoints.push(toBuildingSpace(frame, at));
}

/** A small pitched hood on brackets over the door. */
function sculptDoorHood(sculptor: Sculptor, site: Site): void {
  const top = DOOR_HEIGHT + 0.18;
  for (const side of [-1, 1]) {
    sculptor.strut([side * 0.45, top - 0.35, 0.02], [side * 0.45, top, 0.42], 0.03, 0.03, site.style.trim);
    sculptor.hexahedron(
      [[side * 0.62, top - 0.02, 0], [side * 0.62, top - 0.02, 0.5], [0, top + 0.3, 0.5], [0, top + 0.3, 0]],
      [[side * 0.62, top + 0.05, 0], [side * 0.62, top + 0.05, 0.52], [0, top + 0.37, 0.52], [0, top + 0.37, 0]],
      PALETTE.roofSlate,
    );
  }
}

function sculptSignBoard(sculptor: Sculptor, at: Vec3, width: number, colour: number): void {
  sculptor.box([width, 0.3, 0.05], colour, { at, wobble: 0.006 });
  sculptor.box([width + 0.08, 0.035, 0.08], PALETTE.clapboardWhite, { at: [at[0], at[1] + 0.3, at[2]] });
  // Lettering suggested by blocks of pale paint
  let x = -width / 2 + 0.14;
  while (x < width / 2 - 0.18) {
    const letterWidth = sculptor.rng.range(0.05, 0.1);
    sculptor.box([letterWidth, 0.13, 0.014], PALETTE.paper, { at: [at[0] + x + letterWidth / 2, at[1] + 0.085, at[2] + 0.028] });
    x += letterWidth + (sculptor.rng.chance(0.2) ? 0.13 : 0.035);
  }
}

const BODY_DETAILS: Partial<Record<BuildingKind, BodyDetail>> = {
  house: (sculptor, site) => {
    atDoor(sculptor, site, () => {
      if (site.rng.chance(0.75)) sculptDoorHood(sculptor, site);
      if (sculptor.rng.chance(0.5)) { // rain barrel by the step
        sculptor.lathe([[0.13, 0], [0.16, 0.2], [0.13, 0.4]], 8, PALETTE.woodDark, { at: [0.78, 0, 0.2] });
      }
    });
  },

  family_home: (sculptor, site) => {
    atDoor(sculptor, site, (frame) => {
      const { trim } = site.style;
      const reach = 0.92;
      const half = 1.25;
      sculptor.box([half * 2, 0.09, reach], PALETTE.woodWeathered, { at: [0, 0, reach / 2] });
      for (const x of [-half + 0.08, -0.55, 0.55, half - 0.08]) sculptor.lathe([[0.07, 0], [0.05, 0.12], [0.045, 1.4], [0.075, 1.5]], 6, trim, { at: [x, 0.09, reach - 0.1] });
      for (const [from, to] of [[-half + 0.08, -0.55], [0.55, half - 0.08]] as const) {
        sculptor.box([to - from, 0.05, 0.05], trim, { at: [(from + to) / 2, 0.52, reach - 0.1] });
        for (let baluster = 1; baluster < 5; baluster++) sculptor.box([0.025, 0.42, 0.025], trim, { at: [from + ((to - from) * baluster) / 5, 0.09, reach - 0.1] });
      }
      for (let course = 0; course < 4; course++) {
        const near = (course * (reach + 0.12)) / 4;
        const far = ((course + 1) * (reach + 0.12)) / 4;
        const slope = (z: number): number => 1.88 - z * 0.24;
        sculptor.hexahedron(
          [[-half - 0.1, slope(near) - 0.06, near], [half + 0.1, slope(near) - 0.06, near], [half + 0.1, slope(far) - 0.06, far], [-half - 0.1, slope(far) - 0.06, far]],
          [[-half - 0.1, slope(near), near], [half + 0.1, slope(near), near], [half + 0.1, slope(far) + 0.03, far], [-half - 0.1, slope(far) + 0.03, far]],
          PALETTE.roofSlate, { mottle: 0.12 },
        );
      }
      // The uncle's precaution, cut into the lintel and rubbed with salt.
      sculptor.box([0.3, 0.29, 0.03], PALETTE.woodDark, { at: [0, DOOR_HEIGHT + 0.09, 0.045] });
      sculptor.within({ at: [0, DOOR_HEIGHT + 0.115, 0.068] }, () => sculptSign(sculptor, ELDER_SIGN, { height: 0.24, strokeWidth: 0.026, relief: 0.02, colour: PALETTE.salt }));
      hangLantern(sculptor, site, frame, [0.55, 1.05, 0.14]);
    });
  },

  shop: (sculptor, site) => {
    const frame = wallFrame(site, site.door.side);
    sculptor.within(frame, () => {
      sculptSignBoard(sculptor, [0, 1.44, 0.09], Math.min(2.6, frame.length - 0.6), PALETTE.pine);
      const awningHalf = frame.length / 2 - 0.15;
      const stripes = Math.round(awningHalf * 5);
      for (let stripe = 0; stripe < stripes; stripe++) {
        const left = -awningHalf + (stripe * awningHalf * 2) / stripes;
        const right = left + (awningHalf * 2) / stripes;
        const colour = stripe % 2 === 0 ? mixColours(PALETTE.pine, PALETTE.canvas, 0.3) : PALETTE.linen;
        sculptor.sheet([[left, 1.5, 0.05], [left, 1.3, 0.55], [right, 1.3, 0.55], [right, 1.5, 0.05]], colour);
        sculptor.sheet([[left, 1.3, 0.55], [left + 0.02, 1.2, 0.55], [right - 0.02, 1.2, 0.55], [right, 1.3, 0.55]], shadeColour(colour, 0.9));
      }
    });
    atDoor(sculptor, site, () => {
      sculptor.box([0.4, 0.3, 0.3], PALETTE.woodPale, { at: [0.85, 0, 0.25] });
      for (let fruit = 0; fruit < 4; fruit++) sculptor.lump([0.06, 0.05, 0.06], PALETTE.oakAutumn, { at: [0.75 + (fruit % 2) * 0.18, 0.31, 0.18 + Math.floor(fruit / 2) * 0.14] });
    });
  },

  tavern: (sculptor, site) => {
    atDoor(sculptor, site, (frame) => {
      sculptor.strut([-0.75, 1.62, 0], [-0.75, 1.64, 0.85], 0.03, 0.03, PALETTE.metalDark);
      sculptor.strut([-0.75, 1.3, 0], [-0.75, 1.62, 0.4], 0.018, 0.018, PALETTE.metalDark, { sides: 3 });
      sculptor.within({ at: [-0.75, 1.02, 0.52], turn: [0, Math.PI / 2, 0.05] }, () => {
        sculptor.extrude([[-0.27, 0.05], [0, -0.04], [0.27, 0.05], [0.27, 0.5], [-0.27, 0.5]], 0.05, PALETTE.woodDark);
        // A gilt whale on both faces
        const whale: Vec2[] = [[-0.2, 0.24], [-0.08, 0.15], [0.1, 0.17], [0.16, 0.26], [0.22, 0.36], [0.14, 0.33], [0.06, 0.38], [0.09, 0.28], [-0.05, 0.35], [-0.18, 0.33]];
        sculptor.extrude(whale, 0.075, PALETTE.brass);
        for (const x of [-0.2, 0.2]) sculptor.strut([x, 0.5, 0], [x, 0.6, 0], 0.01, 0.01, PALETTE.metalDark, { sides: 3 });
      });
      hangLantern(sculptor, site, frame, [0.6, 1.1, 0.16]);
      for (let keg = 0; keg < 2; keg++) sculptor.lathe([[0.14, 0], [0.18, 0.21], [0.14, 0.42]], 8, PALETTE.woodWeathered, { at: [0.85 + keg * 0.38, 0, 0.22] });
    });
  },

  church: (sculptor, site) => {
    atDoor(sculptor, site, () => {
      sculptor.box([1.5, 0.08, 0.62], PALETTE.stone, { at: [0, 0, 0.3], wobble: 0.01 });
      for (const side of [-1, 1]) sculptor.box([0.14, 1.62, 0.12], PALETTE.whitewash, { at: [side * 0.58, 0.05, 0.06] });
      sculptor.extrude([[-0.75, 1.58], [0.75, 1.58], [0, 1.95]], 0.16, PALETTE.whitewash, { at: [0, 0, 0.07] });
    });
  },

  barn: (sculptor, site) => {
    atDoor(sculptor, site, () => {
      for (const side of [-1, 1]) {
        const x = side * 0.88;
        sculptor.box([0.76, 1.5, 0.05], site.style.doorColour, { at: [x, 0.04, 0.06], mottle: 0.1 });
        for (const [from, to] of [[-0.33, 0.33], [0.33, -0.33]] as const) sculptor.strut([x + from, 0.1, 0.1], [x + to, 1.48, 0.1], 0.035, 0.035, site.style.trim);
        for (const y of [0.05, 1.46]) sculptor.box([0.76, 0.07, 0.04], site.style.trim, { at: [x, y, 0.09] });
      }
      sculptor.box([2.6, 0.06, 0.06], PALETTE.metalRust, { at: [0, 1.58, 0.09] });
    });
  },

  shed: (sculptor, site) => {
    atDoor(sculptor, site, () => {
      sculptor.strut([0.62, 0, 0.3], [0.7, 1.05, 0.05], 0.018, 0.018, PALETTE.woodPale, { sides: 4 }); // a spade left leaning
      sculptor.box([0.15, 0.2, 0.02], PALETTE.metalRust, { at: [0.62, 0, 0.31], turn: [-0.2, 0, 0] });
    });
  },

  cabin: (sculptor, site) => {
    atDoor(sculptor, site, () => {
      for (let log = 0; log < 7; log++) {
        const row = Math.floor(log / 4);
        const x = 0.75 + (log % 4) * 0.16 + row * 0.08;
        sculptor.strut([x, 0.08 + row * 0.14, 0.05], [x, 0.08 + row * 0.14, 0.42], 0.08, 0.08, PALETTE.woodDark, { sides: 6 });
      }
      sculptor.limb([[-0.09, 1.72, 0.08], [-0.26, 1.86, 0.12], [-0.3, 2.04, 0.1]], 0.022, 0.008, PALETTE.bone, { sides: 3 });
      sculptor.limb([[0.09, 1.72, 0.08], [0.26, 1.86, 0.12], [0.3, 2.04, 0.1]], 0.022, 0.008, PALETTE.bone, { sides: 3 });
    });
  },

  boathouse: (sculptor, site) => {
    atDoor(sculptor, site, () => {
      const buoyColours = [PALETTE.lighthouseRed, PALETTE.clapboardWhite, PALETTE.hullBlue, PALETTE.oakAutumn, PALETTE.lighthouseRed];
      buoyColours.forEach((colour, index) => {
        const x = 0.72 + (index % 3) * 0.24;
        const y = index < 3 ? 1.02 : 0.62;
        sculptor.lathe([[0.02, 0], [0.075, 0.07], [0.075, 0.22], [0.02, 0.3]], 6, colour, { at: [x, y, 0.1] });
        sculptor.strut([x, y + 0.28, 0.1], [x, y + 0.4, 0.03], 0.008, 0.008, PALETTE.rope, { sides: 3 });
      });
      for (const x of [-0.75, -0.9]) {
        sculptor.strut([x, 0, 0.25], [x - 0.05, 1.5, 0.06], 0.02, 0.02, PALETTE.woodPale);
        sculptor.box([0.1, 0.34, 0.02], PALETTE.woodPale, { at: [x - 0.05, 1.3, 0.08], turn: [-0.12, 0, 0] });
      }
    });
  },

  radio_station: (sculptor, site) => {
    atDoor(sculptor, site, (frame) => {
      sculptor.box([1.2, 0.1, 0.6], site.style.colour, { at: [0, DOOR_HEIGHT + 0.12, 0.3] });
      sculptor.box([0.32, 0.4, 0.12], PALETTE.metalPale, { at: [0.75, 0.75, 0.07], surface: 'gloss' });
      sculptor.strut([0.75, 1.15, 0.06], [0.75, 1.75, 0.03], 0.02, 0.02, PALETTE.metalDark);
      hangLantern(sculptor, site, frame, [-0.6, 1.2, 0.12]);
    });
  },

  ferry_office: (sculptor, site) => {
    const frame = wallFrame(site, site.door.side);
    sculptor.within(frame, () => sculptSignBoard(sculptor, [0, 1.44, 0.09], Math.min(2, frame.length - 0.5), PALETTE.hullBlue));
    atDoor(sculptor, site, (doorFrame) => {
      hangLantern(sculptor, site, doorFrame, [-0.62, 1.05, 0.15]);
      const segments = 8;
      const point = (index: number): Vec3 => [0.85 + Math.cos((index / segments) * Math.PI * 2) * 0.2, 0.85 + Math.sin((index / segments) * Math.PI * 2) * 0.2, 0.08];
      for (let index = 0; index < segments; index++) sculptor.strut(point(index), point(index + 1), 0.05, 0.05, index % 4 < 2 ? PALETTE.lighthouseRed : PALETTE.whitewash);
    });
  },

  crypt: (sculptor, site) => {
    atDoor(sculptor, site, () => {
      for (const side of [-1, 1]) {
        sculptor.lathe([[0.17, 0], [0.13, 0.1], [0.115, 1.35], [0.17, 1.48]], 8, PALETTE.stone, { at: [side * 0.62, 0, 0.2], wobble: 0.008 });
      }
      sculptor.box([1.7, 0.16, 0.42], PALETTE.stoneDark, { at: [0, 1.48, 0.16], wobble: 0.01 });
      sculptor.extrude([[-0.85, 1.64], [0.85, 1.64], [0, 2.05]], 0.34, PALETTE.stone, { at: [0, 0, 0.16], topColour: PALETTE.stoneMossy });
      sculptor.box([1.5, 0.08, 0.6], PALETTE.stoneDark, { at: [0, 0, 0.3], wobble: 0.012 });
    });
  },
};

// ---------------------------------------------------------------------------
// Roof details, sculpted with the ridge along x and the building centre at the origin
// ---------------------------------------------------------------------------

type RoofDetail = (sculptor: Sculptor, site: Site, plan: RoofPlan) => void;

const ROOF_DETAILS: Partial<Record<BuildingKind, RoofDetail>> = {
  family_home: (sculptor, site, plan) => {
    const { look } = plan;
    const ridge = look.eaveHeight + ridgeHeight(look.profile);
    const { trim, colour } = site.style;
    // Widow's walk: a railed platform where someone once watched for sails
    const platform = ridge - 0.12;
    const [halfLength, halfDepth] = [Math.min(1.1, look.length * 0.2), 0.5];
    sculptor.box([halfLength * 2, 0.32, halfDepth * 2], trim, { at: [0, platform - 0.22, 0], mottle: 0.05 });
    sculptor.box([halfLength * 2 + 0.14, 0.05, halfDepth * 2 + 0.14], PALETTE.woodWeathered, { at: [0, platform + 0.1, 0] });
    for (const z of [-halfDepth, halfDepth]) {
      sculptor.box([halfLength * 2, 0.04, 0.04], trim, { at: [0, platform + 0.5, z] });
      for (let post = 0; post <= 6; post++) sculptor.box([0.035, 0.4, 0.035], trim, { at: [-halfLength + (post * halfLength * 2) / 6, platform + 0.13, z] });
    }
    for (const x of [-halfLength, halfLength]) {
      sculptor.box([0.04, 0.04, halfDepth * 2], trim, { at: [x, platform + 0.5, 0] });
      for (let post = 1; post < 3; post++) sculptor.box([0.035, 0.4, 0.035], trim, { at: [x, platform + 0.13, -halfDepth + (post * halfDepth * 2) / 3] });
    }
    // Two dormers to each slope
    const dormerOffset = look.length * 0.31;
    for (const side of [-1, 1]) {
      for (const x of [-dormerOffset, dormerOffset]) {
        sculptor.within({ at: [x, look.eaveHeight, side * (plan.gableHalfWidth - 0.18)], turn: [0, side === 1 ? 0 : Math.PI, 0] }, () => sculptDormer(sculptor, colour, trim));
      }
    }
    // A second chimney, for symmetry's sake
    sculptChimney(sculptor, [plan.gablePosition - 0.5, look.eaveHeight + ridgeHeight(look.profile) * 0.45, -0.35], ridgeHeight(look.profile) * 0.55 + 0.7, PALETTE.brick);
  },

  church: (sculptor, site, plan) => {
    // The steeple rises over the door end of the ridge.
    const doorEnd = steepleEnd(site);
    const baseHeight = plan.look.eaveHeight + ridgeHeight(plan.look.profile) * 0.35;
    const { colour, trim } = site.style;
    sculptor.within({ at: [doorEnd * (plan.gablePosition - 0.62), baseHeight, 0] }, () => {
      const towerHeight = ridgeHeight(plan.look.profile) * 0.65 + 0.95;
      const courses = 8;
      for (let course = 0; course < courses; course++) sculptor.box([1.24, towerHeight / courses, 1.24], colour, { at: [0, (towerHeight * course) / courses, 0], taper: [0.965, 0.965], mottle: 0.06 });
      sculptor.box([1.42, 0.1, 1.42], trim, { at: [0, towerHeight, 0] });
      // Open belfry with the bell in shadow
      const belfry = towerHeight + 0.1;
      for (const x of [-0.44, 0.44]) for (const z of [-0.44, 0.44]) sculptor.box([0.18, 0.72, 0.18], colour, { at: [x, belfry, z] });
      sculptor.box([0.8, 0.02, 0.8], PALETTE.woodDark, { at: [0, belfry, 0] });
      sculptor.lathe([[0.22, 0], [0.16, 0.12], [0.13, 0.28], [0, 0.34]], 8, PALETTE.brass, { at: [0, belfry + 0.24, 0], surface: 'gloss' });
      sculptor.box([1.26, 0.1, 1.26], trim, { at: [0, belfry + 0.7, 0] });
      // Spire, a degree or two out of true
      sculptor.within({ at: [0, belfry + 0.8, 0], turn: [0.02, 0, 0.035] }, () => {
        const tiers = 6;
        const spireHeight = 3.1;
        for (let tier = 0; tier < tiers; tier++) {
          const radiusAt = (progress: number): number => 0.72 * (1 - progress) + 0.02;
          sculptor.tube(radiusAt(tier / tiers) + 0.025, radiusAt((tier + 1) / tiers), spireHeight / tiers, 8, PALETTE.roofSlate, { at: [0, (spireHeight * tier) / tiers, 0], mottle: 0.12 });
        }
        sculptor.box([0.05, 0.62, 0.05], PALETTE.brass, { at: [0, spireHeight - 0.05, 0], surface: 'gloss' });
        // The crossbar runs across the street front, so the cross reads from the door side.
        sculptor.box([0.05, 0.05, 0.36], PALETTE.brass, { at: [0, spireHeight + 0.32, 0], surface: 'gloss' });
      });
    });
  },

  barn: (sculptor, site, plan) => {
    const ridge = plan.look.eaveHeight + ridgeHeight(plan.look.profile);
    sculptor.box([0.55, 0.4, 0.55], site.style.trim, { at: [0, ridge - 0.12, 0] });
    sculptor.box([0.66, 0.3, 0.66], PALETTE.shingleGrey, { at: [0, ridge + 0.28, 0], taper: [0.1, 0.1] });
    sculptor.strut([0, ridge + 0.55, 0], [0, ridge + 0.95, 0], 0.015, 0.01, PALETTE.metalDark, { sides: 3 });
    sculptor.within({ at: [0, ridge + 0.85, 0], turn: [0, 0.6, 0] }, () => sculptor.extrude([[-0.2, 0], [0.05, 0.02], [0.18, -0.03], [0.24, 0.07], [0.1, 0.1], [-0.05, 0.09], [-0.22, 0.12]], 0.02, PALETTE.metalRust)); // cod weathervane
    for (const end of [-1, 1]) {
      const x = end * (plan.gablePosition + 0.045);
      const y = plan.look.eaveHeight + 0.3;
      sculptor.box([0.04, 0.62, 0.62], PALETTE.soot, { at: [x, y, 0] });
      for (const z of [-0.33, 0.33]) sculptor.box([0.06, 0.68, 0.07], site.style.trim, { at: [x, y - 0.03, z] });
      sculptor.box([0.06, 0.07, 0.73], site.style.trim, { at: [x, y + 0.62, 0] });
    }
  },

  crypt: (sculptor, _site, plan) => {
    const ridge = plan.look.eaveHeight + ridgeHeight(plan.look.profile);
    sculptor.box([0.3, 0.12, 0.3], PALETTE.stoneDark, { at: [0, ridge, 0] });
    sculptor.box([0.12, 0.7, 0.12], PALETTE.stone, { at: [0, ridge + 0.1, 0], turn: [0.05, 0, 0.04], wobble: 0.01 });
    sculptor.box([0.12, 0.12, 0.44], PALETTE.stone, { at: [0, ridge + 0.48, 0], turn: [0.05, 0, 0.04], wobble: 0.01 });
  },
};

/** Which end of the ridge (+1 or -1 along local x) the chapel door is under. */
function steepleEnd(site: Site): 1 | -1 {
  // Turned roofs map local +x to north (-Z); unturned ones keep +x as east.
  return site.door.side === 'north' || site.door.side === 'east' ? 1 : -1;
}

function sculptDormer(sculptor: Sculptor, colour: number, trim: number): void {
  const [half, wallTop, depth] = [0.4, 0.86, 1.05];
  sculptor.box([half * 2, wallTop, depth], colour, { at: [0, 0.05, -depth / 2], mottle: 0.05 });
  sculptor.extrude([[-half, wallTop + 0.04], [half, wallTop + 0.04], [0, wallTop + 0.42]], depth, colour, { at: [0, 0, -depth / 2] });
  sculptor.box([0.42, 0.52, 0.03], PALETTE.glassDark, { at: [0, 0.34, 0.005], surface: 'windows' });
  for (const x of [-0.24, 0, 0.24]) sculptor.box([x === 0 ? 0.03 : 0.06, 0.56, 0.05], trim, { at: [x, 0.32, 0.012] });
  for (const y of [0.29, 0.585, 0.86]) sculptor.box([0.54, 0.045, 0.05], trim, { at: [0, y, 0.012] });
  for (const side of [-1, 1]) {
    sculptor.hexahedron(
      [[side * (half + 0.12), wallTop - 0.06, 0.12], [side * (half + 0.12), wallTop - 0.06, -depth], [0, wallTop + 0.42, -depth], [0, wallTop + 0.42, 0.12]],
      [[side * (half + 0.12), wallTop + 0.01, 0.12], [side * (half + 0.12), wallTop + 0.01, -depth], [0, wallTop + 0.5, -depth], [0, wallTop + 0.5, 0.12]],
      PALETTE.roofSlate, { mottle: 0.12 },
    );
  }
}

// ---------------------------------------------------------------------------
// The lighthouse
// ---------------------------------------------------------------------------

const TOWER_HEIGHT = 7;

function towerRadius(site: Site): number {
  return Math.min(1.7, Math.min(site.width, site.depth) / 2 - WALL_INSET - 0.45);
}

function lanternBase(site: Site): number {
  return site.style.height + TOWER_HEIGHT;
}

/** The striped shaft, gallery and lantern room, standing on the walls of the keeper's base. */
function sculptLighthouseTower(sculptor: Sculptor, site: Site): void {
  const { width, depth, style } = site;
  const bottomRadius = towerRadius(site);
  const topRadius = bottomRadius * 0.62;
  const sides = 12;
  const bands = 7;
  sculptor.within({ at: [width / 2, 0, depth / 2] }, () => {
    for (let band = 0; band < bands; band++) {
      const radiusAt = (progress: number): number => topRadius + (bottomRadius - topRadius) * (1 - progress) ** 1.25;
      const colour = band % 2 === 0 ? PALETTE.whitewash : PALETTE.lighthouseRed;
      const base = style.height + (TOWER_HEIGHT * band) / bands;
      sculptor.tube(radiusAt(band / bands), radiusAt((band + 1) / bands), TOWER_HEIGHT / bands, sides, colour, { at: [0, base, 0], mottle: 0.05 });
      // Damp and rust below each band
      for (let streak = 0; streak < 3; streak++) {
        const angle = ((sculptor.rng.int(0, sides - 1) + 1) / sides) * Math.PI * 2;
        const flat = radiusAt((band + 0.8) / bands) * Math.cos(Math.PI / sides) + 0.012;
        const lowFlat = radiusAt((band + 0.25) / bands) * Math.cos(Math.PI / sides) + 0.012;
        const across: Vec3 = [-Math.sin(angle) * 0.09, 0, Math.cos(angle) * 0.09];
        const high = base + (TOWER_HEIGHT / bands) * 0.8;
        const low = base + (TOWER_HEIGHT / bands) * 0.25;
        sculptor.sheet([
          [Math.cos(angle) * flat - across[0], high, Math.sin(angle) * flat - across[2]],
          [Math.cos(angle) * flat + across[0], high, Math.sin(angle) * flat + across[2]],
          [Math.cos(angle) * lowFlat, low, Math.sin(angle) * lowFlat],
        ], mixColours(colour, PALETTE.metalRust, 0.45));
      }
    }
    // Slit windows climbing with the stair
    for (let slit = 0; slit < 4; slit++) {
      const angle = slit * 1.6 + 0.8;
      const y = style.height + 0.9 + slit * 1.45;
      const progress = (y - style.height + 0.2) / TOWER_HEIGHT;
      const radius = topRadius + (bottomRadius - topRadius) * (1 - progress) ** 1.25;
      sculptor.box([0.3, 0.5, 0.12], PALETTE.stoneDark, { at: [Math.sin(angle) * radius * 0.96, y, Math.cos(angle) * radius * 0.96], turn: [0, angle, 0] });
      sculptor.box([0.18, 0.38, 0.16], PALETTE.glassDark, { at: [Math.sin(angle) * radius * 0.965, y + 0.06, Math.cos(angle) * radius * 0.965], turn: [0, angle, 0], surface: 'windows' });
    }
    const gallery = lanternBase(site);
    const galleryRadius = topRadius + 0.5;
    sculptor.lathe([[topRadius, -0.3], [galleryRadius, 0], [galleryRadius, 0.09]], sides, PALETTE.stoneDark, { at: [0, gallery, 0] });
    for (let post = 0; post < sides; post++) {
      const pointAt = (index: number, y: number): Vec3 => [Math.cos((index / sides) * Math.PI * 2) * (galleryRadius - 0.06), gallery + y, Math.sin((index / sides) * Math.PI * 2) * (galleryRadius - 0.06)];
      sculptor.strut(pointAt(post, 0.08), pointAt(post, 0.55), 0.02, 0.02, PALETTE.metalDark, { sides: 3 });
      for (const y of [0.32, 0.55]) sculptor.strut(pointAt(post, y), pointAt(post + 1, y), 0.016, 0.016, PALETTE.metalDark, { sides: 3 });
    }
    // Lantern room: dark glass until the lamp is lit
    const roomRadius = topRadius * 0.78;
    sculptor.tube(roomRadius, roomRadius, 0.3, 8, PALETTE.whitewash, { at: [0, gallery + 0.09, 0] });
    sculptor.tube(roomRadius * 0.95, roomRadius * 0.95, 0.85, 8, PALETTE.glassDark, { at: [0, gallery + 0.39, 0], surface: 'windows' });
    for (let bar = 0; bar < 8; bar++) {
      const angle = ((bar + 0.5) / 8) * Math.PI * 2;
      sculptor.box([0.05, 0.88, 0.05], PALETTE.metalDark, { at: [Math.cos(angle) * roomRadius * 0.97, gallery + 0.38, Math.sin(angle) * roomRadius * 0.97], turn: [0, -angle, 0] });
    }
  });
  site.lightPoints.push(new THREE.Vector3(width / 2, lanternBase(site) + 0.8, depth / 2)); // always first: the great lamp
}

/** The skirt roof over the keeper's rooms, and the domed cap of the lantern. */
function sculptLighthouseRoof(sculptor: Sculptor, site: Site): void {
  const { width, depth, style } = site;
  const inner = towerRadius(site) * 0.98;
  const rise = 0.6;
  sculptor.within({ at: [width / 2, 0, depth / 2] }, () => {
    const halfX = width / 2 - WALL_INSET + ROOF_OVERHANG;
    const halfZ = depth / 2 - WALL_INSET + ROOF_OVERHANG;
    const courses = 4;
    for (let course = 0; course < courses; course++) {
      const at = (progress: number, half: number): number => half + (inner * 0.72 - half) * progress;
      const [from, to] = [course / courses, (course + 1) / courses];
      const [lowX, lowZ, highX, highZ] = [at(from, halfX), at(from, halfZ), at(to, halfX), at(to, halfZ)];
      const [lowY, highY] = [style.height - 0.08 + rise * from, style.height - 0.12 + rise * to];
      const corners: Vec2[] = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
      corners.forEach(([x, z], index) => {
        const [nextX, nextZ] = corners[(index + 1) % 4]!;
        sculptor.facet([[x * lowX, lowY, z * lowZ], [nextX * lowX, lowY, nextZ * lowZ], [nextX * highX, highY, nextZ * highZ], [x * highX, highY, z * highZ]], PALETTE.roofSlate, { mottle: 0.1 });
        sculptor.facet([[x * lowX, lowY - 0.07, z * lowZ], [nextX * lowX, lowY - 0.07, nextZ * lowZ], [nextX * lowX, lowY, nextZ * lowZ], [x * lowX, lowY, z * lowZ]], shadeColour(PALETTE.roofSlate, 0.6));
      });
    }
    const capBase = lanternBase(site) + 1.24;
    const capRadius = towerRadius(site) * 0.62;
    sculptor.lathe([[capRadius, 0], [capRadius * 0.98, 0.08], [capRadius * 0.7, 0.36], [capRadius * 0.25, 0.56], [0.06, 0.62], [0.07, 0.75], [0, 0.82]], 10, PALETTE.lighthouseRed, { at: [0, capBase, 0] });
    sculptor.strut([0, capBase + 0.8, 0], [0, capBase + 1.5, 0], 0.018, 0.008, PALETTE.metalDark, { sides: 3 });
  });
}
