/** The ferry, and the American cars and trucks of 1978 in every state of repair. */
import { PALETTE } from '../palette';
import { mixColours, shadeColour, type FinishOptions, type Sculptor, type Vec2, type Vec3 } from './geometry';

// ---------------------------------------------------------------------------
// Cars
// ---------------------------------------------------------------------------

export interface CarLook {
  paint: number;
  body: 'sedan' | 'wagon';
  /** 0 is a maintained car, 1 a rusted shell on flat tyres. */
  decay: number;
  /** Corners (0..3) that have lost their wheel. */
  missingWheels?: readonly number[];
}

const CAR_LENGTH = 2.6;
const CAR_WIDTH = 1.02;
const SILL_HEIGHT = 0.17;
const BELT_HEIGHT = 0.5;
const ROOF_HEIGHT = 0.82;
const WHEEL_RADIUS = 0.17;
const AXLE_POSITION = 0.8;

/** Turns the extrusion plane so that outline x runs along the car, towards its bonnet (+Z). */
const ALONG_VEHICLE: Vec3 = [0, -Math.PI / 2, 0];

/** The side view of the lower body between two z positions, with wheel arches cut out. */
function carBodyOutline(rear: number, front: number, axles: readonly number[]): Vec2[] {
  const outline: Vec2[] = [[rear + 0.03, SILL_HEIGHT + 0.06]];
  for (const axle of axles) {
    outline.push([axle - 0.23, SILL_HEIGHT], [axle - 0.17, 0.33], [axle, 0.38], [axle + 0.17, 0.33], [axle + 0.23, SILL_HEIGHT]);
  }
  outline.push([front - 0.03, SILL_HEIGHT + 0.06], [front, 0.42], [front - 0.04, BELT_HEIGHT - 0.03], [front - 0.8, BELT_HEIGHT], [rear + 0.55, BELT_HEIGHT], [rear + 0.04, BELT_HEIGHT - 0.01], [rear, 0.4]);
  return outline;
}

export function sculptWheel(sculptor: Sculptor, at: Vec3, radius: number, width: number, side: number): void {
  const turn: Vec3 = [0, 0, Math.PI / 2];
  sculptor.tube(radius, radius, width, 9, PALETTE.tyre, { at: [at[0] + width / 2, at[1], at[2]], turn, mottle: 0.05 });
  const hubX = at[0] + side * (width / 2) + 0.012;
  sculptor.tube(radius * 0.55, radius * 0.55, 0.024, 7, PALETTE.metalPale, { at: [hubX, at[1], at[2]], turn, surface: 'gloss' });
}

/** The glasshouse: dark glass with painted pillars and roof. */
function sculptCabin(sculptor: Sculptor, paint: number, rearBase: number, rearTop: number, frontTop: number, frontBase: number): void {
  const baseHalf = CAR_WIDTH / 2 - 0.05;
  const topHalf = CAR_WIDTH / 2 - 0.14;
  const corner = (x: number, y: number, z: number): Vec3 => [x, y, z];
  sculptor.hexahedron(
    [corner(-baseHalf, BELT_HEIGHT - 0.02, rearBase), corner(baseHalf, BELT_HEIGHT - 0.02, rearBase), corner(baseHalf, BELT_HEIGHT - 0.02, frontBase), corner(-baseHalf, BELT_HEIGHT - 0.02, frontBase)],
    [corner(-topHalf, ROOF_HEIGHT - 0.03, rearTop), corner(topHalf, ROOF_HEIGHT - 0.03, rearTop), corner(topHalf, ROOF_HEIGHT - 0.03, frontTop), corner(-topHalf, ROOF_HEIGHT - 0.03, frontTop)],
    PALETTE.glassDark, { surface: 'windows' },
  );
  const roofLength = frontTop - rearTop;
  sculptor.box([topHalf * 2 + 0.05, 0.05, roofLength + 0.06], paint, { at: [0, ROOF_HEIGHT - 0.04, (rearTop + frontTop) / 2], taper: [0.9, 0.92], surface: 'gloss' });
  const middleBase = (rearBase + frontBase) / 2 - 0.03;
  const middleTop = (rearTop + frontTop) / 2 - 0.03;
  for (const side of [-1, 1]) {
    for (const [baseZ, topZ] of [[rearBase, rearTop], [middleBase, middleTop], [frontBase, frontTop]] as const) {
      sculptor.strut([side * baseHalf, BELT_HEIGHT - 0.02, baseZ], [side * topHalf, ROOF_HEIGHT - 0.02, topZ], 0.035, 0.03, paint, { surface: 'gloss' });
    }
  }
}

/** Rust blooming around the arches and sills, more of it with decay. */
function sculptRust(sculptor: Sculptor, paint: number, decay: number, rear: number, front: number): void {
  const { rng } = sculptor;
  const patches = Math.round(decay * 12);
  for (let patch = 0; patch < patches; patch++) {
    const side = rng.chance(0.5) ? 1 : -1;
    const width = rng.range(0.1, 0.3);
    const height = rng.range(0.05, 0.13);
    sculptor.box([0.012, height, width], mixColours(PALETTE.metalRust, PALETTE.woodDark, rng.range(0, 0.5)), {
      at: [side * (CAR_WIDTH / 2 + 0.002), rng.range(0.2, 0.36), rng.range(rear + 0.2, front - 0.2)], taper: [1, rng.range(0.4, 0.9)],
    });
  }
  for (let patch = 0; patch < patches / 3; patch++) {
    sculptor.box([rng.range(0.15, 0.4), 0.012, rng.range(0.12, 0.35)], mixColours(paint, PALETTE.metalRust, 0.65), {
      at: [rng.range(-0.25, 0.25), BELT_HEIGHT - 0.004, front - rng.range(0.25, 0.6)], turn: [0, rng.range(0, 1), 0],
    });
  }
}

export function sculptCar(sculptor: Sculptor, look: CarLook): void {
  const front = CAR_LENGTH / 2;
  const rear = -front;
  const isWreck = look.decay > 0.6;
  const paint = mixColours(look.paint, PALETTE.metalRust, look.decay * 0.35);
  const axles = [-AXLE_POSITION, AXLE_POSITION];

  sculptor.within({ turn: ALONG_VEHICLE }, () => {
    sculptor.extrude(carBodyOutline(rear, front, axles), CAR_WIDTH, paint, {
      surface: 'gloss', taperDepth: (_, height) => (height > 0.47 ? 0.93 : height < 0.25 ? 0.95 : 1),
    });
  });
  // A dark core so the wheel arches read as deep.
  sculptor.box([CAR_WIDTH * 0.8, 0.26, CAR_LENGTH * 0.9], PALETTE.tyre, { at: [0, 0.14, 0] });

  if (look.body === 'wagon') {
    sculptCabin(sculptor, paint, -1.24, -1.12, 0.12, 0.46);
    for (const side of [-1, 1]) {
      sculptor.box([0.014, 0.16, 2.0], PALETTE.woodWeathered, { at: [side * (CAR_WIDTH / 2), 0.31, -0.1] }); // fake-wood panelling
      sculptor.strut([side * 0.3, ROOF_HEIGHT + 0.05, -0.95], [side * 0.3, ROOF_HEIGHT + 0.05, -0.05], 0.014, 0.014, PALETTE.metalPale, { surface: 'gloss' });
    }
  } else {
    sculptCabin(sculptor, paint, -0.78, -0.52, 0.1, 0.42);
  }

  sculptCarNose(sculptor, front);
  sculptCarTail(sculptor, rear, look.body === 'wagon');
  // Side trim and door shut-lines.
  for (const side of [-1, 1]) {
    for (const z of [-0.42, 0.02, 0.46]) {
      sculptor.box([0.01, 0.26, 0.014], shadeColour(paint, 0.5), { at: [side * (CAR_WIDTH / 2), 0.21, z] });
    }
  }
  sculptRust(sculptor, paint, look.decay, rear, front);

  axles.forEach((axle, axleIndex) => {
    [-1, 1].forEach((side, sideIndex) => {
      if (look.missingWheels?.includes(axleIndex * 2 + sideIndex)) return;
      const radius = isWreck ? WHEEL_RADIUS * 0.88 : WHEEL_RADIUS;
      sculptWheel(sculptor, [side * (CAR_WIDTH / 2 - 0.08), radius, axle], radius, 0.13, side);
    });
  });
}

function sculptCarNose(sculptor: Sculptor, front: number): void {
  sculptor.box([CAR_WIDTH + 0.04, 0.075, 0.09], PALETTE.metalPale, { at: [0, 0.22, front + 0.015], surface: 'gloss' });
  sculptor.box([0.5, 0.11, 0.03], PALETTE.metalDark, { at: [0, 0.32, front - 0.005], surface: 'gloss' });
  for (let bar = 0; bar < 5; bar++) sculptor.box([0.012, 0.11, 0.04], PALETTE.metalPale, { at: [-0.2 + bar * 0.1, 0.32, front], surface: 'gloss' });
  for (const side of [-1, 1]) {
    sculptor.box([0.17, 0.1, 0.035], PALETTE.whitewash, { at: [side * 0.37, 0.325, front], surface: 'gloss' });
  }
}

function sculptCarTail(sculptor: Sculptor, rear: number, isWagon: boolean): void {
  sculptor.box([CAR_WIDTH + 0.04, 0.075, 0.09], PALETTE.metalPale, { at: [0, 0.22, rear - 0.015], surface: 'gloss' });
  for (const side of [-1, 1]) {
    sculptor.box([isWagon ? 0.1 : 0.24, isWagon ? 0.16 : 0.09, 0.03], PALETTE.crossRed, { at: [side * (isWagon ? 0.42 : 0.35), 0.32, rear], surface: 'gloss' });
  }
  sculptor.box([0.2, 0.08, 0.02], PALETTE.paper, { at: [0, 0.32, rear - 0.003] });
}

/** The back half of a sedan under a tarpaulin, boot facing +Z, lid ajar: a searchable car trunk. */
export function sculptCarTrunk(sculptor: Sculptor): void {
  const paint = PALETTE.carPaint[3];
  // Built tail-first towards +Z, so the usual "front" of the outline is the boot.
  sculptor.within({ at: [0, 0, -0.12], turn: ALONG_VEHICLE }, () => {
    const outline: Vec2[] = [
      [-0.6, 0.17], [0.0, 0.17], [0.06, 0.33], [0.22, 0.38], [0.38, 0.33], [0.44, 0.17], [0.6, 0.22], [0.62, 0.42], [0.58, 0.5], [0.1, 0.52], [-0.6, 0.52],
    ];
    sculptor.extrude(outline, 0.96, paint, { surface: 'gloss' });
  });
  sculptor.box([0.76, 0.24, 1.05], PALETTE.tyre, { at: [0, 0.14, -0.12] });
  for (const side of [-1, 1]) {
    sculptWheel(sculptor, [side * 0.4, WHEEL_RADIUS, 0.1], WHEEL_RADIUS, 0.13, side);
    sculptor.box([0.22, 0.1, 0.03], PALETTE.crossRed, { at: [side * 0.33, 0.33, 0.5], surface: 'gloss' });
  }
  sculptor.box([1, 0.075, 0.09], PALETTE.metalPale, { at: [0, 0.2, 0.5], surface: 'gloss' });
  sculptor.box([0.2, 0.08, 0.02], PALETTE.paper, { at: [0, 0.34, 0.51] });
  sculptor.box([0.8, 0.02, 0.46], PALETTE.monsterDark, { at: [0, 0.515, 0.2] });
  sculptor.box([0.84, 0.04, 0.52], paint, { at: [0, 0.68, 0.19], turn: [-0.62, 0, 0], surface: 'gloss' });
  // Tarpaulin over the cabin.
  sculptor.hexahedron(
    [[-0.54, 0.16, -0.72], [0.54, 0.12, -0.74], [0.53, 0.32, -0.05], [-0.53, 0.28, -0.08]],
    [[-0.36, 0.8, -0.6], [0.38, 0.84, -0.58], [0.4, 0.8, -0.24], [-0.38, 0.77, -0.26]],
    PALETTE.canvas, { wobble: 0.025, mottle: 0.12 },
  );
  sculptor.strut([-0.5, 0.42, -0.1], [0.5, 0.45, -0.1], 0.013, 0.013, PALETTE.rope, { sides: 3 });
}

// ---------------------------------------------------------------------------
// Trucks
// ---------------------------------------------------------------------------

export type TruckBed = 'open' | 'crates' | 'canvas' | 'flatbed';

/** A tired pickup or light delivery truck, cab towards +Z. */
export function sculptTruck(sculptor: Sculptor, look: { paint: number; bed: TruckBed }): void {
  const { rng } = sculptor;
  const paint = mixColours(look.paint, PALETTE.metalRust, 0.2);
  const width = 1.12;
  const half = width / 2;
  const frontFace = 1.45;

  sculptor.box([width * 0.75, 0.16, 2.8], PALETTE.tyre, { at: [0, 0.2, 0] });
  // Bonnet and wings
  sculptor.within({ turn: ALONG_VEHICLE }, () => {
    const nose: Vec2[] = [[0.35, 0.25], [0.68, 0.25], [0.74, 0.42], [0.92, 0.48], [1.1, 0.42], [1.16, 0.25], [frontFace, 0.27], [frontFace, 0.62], [1.38, 0.67], [0.35, 0.7]];
    sculptor.extrude(nose, width, paint, { surface: 'gloss', taperDepth: (_, height) => (height > 0.6 ? 0.92 : 1) });
  });
  // Cab
  sculptor.box([width, 0.46, 0.82], paint, { at: [0, 0.25, 0.28], surface: 'gloss' });
  sculptor.box([width - 0.08, 0.33, 0.78], PALETTE.glassDark, { at: [0, 0.7, 0.26], taper: [0.86, 0.76], surface: 'windows' });
  sculptor.box([width - 0.17, 0.06, 0.64], paint, { at: [0, 1.02, 0.26], taper: [0.92, 0.92], surface: 'gloss' });
  for (const side of [-1, 1]) {
    for (const [baseZ, topZ] of [[-0.12, -0.03], [0.65, 0.55]] as const) {
      sculptor.strut([side * (half - 0.04), 0.7, baseZ], [side * (half - 0.11), 1.04, topZ], 0.035, 0.03, paint, { surface: 'gloss' });
    }
  }
  // Nose
  sculptor.box([0.72, 0.18, 0.03], PALETTE.metalDark, { at: [0, 0.4, frontFace], surface: 'gloss' });
  sculptor.box([width + 0.06, 0.09, 0.08], PALETTE.metalRust, { at: [0, 0.24, frontFace + 0.03], turn: [0, 0, 0.03] });
  for (const side of [-1, 1]) {
    sculptor.tube(0.08, 0.08, 0.03, 7, PALETTE.whitewash, { at: [side * 0.45, 0.49, frontFace], turn: [Math.PI / 2, 0, 0], surface: 'gloss' });
    for (const z of [-0.88, 0.92]) sculptWheel(sculptor, [side * (half - 0.09), 0.2, z], 0.2, 0.15, side);
  }
  sculptTruckBed(sculptor, look.bed, look.bed === 'flatbed' ? PALETTE.woodWeathered : paint, width);
  for (let patch = 0; patch < 7; patch++) {
    sculptor.box([0.012, rng.range(0.06, 0.16), rng.range(0.1, 0.3)], PALETTE.metalRust, { at: [(rng.chance(0.5) ? 1 : -1) * (half + 0.002), rng.range(0.27, 0.45), rng.range(-0.05, 1.3)] });
  }
}

function sculptTruckBed(sculptor: Sculptor, bed: TruckBed, colour: number, width: number): void {
  const { rng } = sculptor;
  const bedRear = -1.45;
  const bedFront = -0.17;
  const length = bedFront - bedRear;
  const middle = (bedFront + bedRear) / 2;
  const floorHeight = 0.42;
  sculptor.box([width, 0.05, length], PALETTE.woodWeathered, { at: [0, floorHeight, middle] });
  if (bed !== 'flatbed') {
    for (const side of [-1, 1]) sculptor.box([0.05, 0.27, length], colour, { at: [side * (width / 2 - 0.025), floorHeight - 0.03, middle], surface: 'gloss' });
    sculptor.box([width, 0.27, 0.05], colour, { at: [0, floorHeight - 0.03, bedFront - 0.02], surface: 'gloss' });
    sculptor.box([width, 0.27, 0.05], shadeColour(colour, 0.85), { at: [0, bed === 'open' ? 0.2 : floorHeight - 0.03, bedRear], surface: 'gloss' });
  } else {
    for (const side of [-1, 1]) {
      for (let stake = 0; stake < 4; stake++) sculptor.box([0.05, 0.42, 0.05], PALETTE.woodDark, { at: [side * 0.52, floorHeight, bedRear + 0.1 + stake * 0.36], turn: [0, 0, rng.range(-0.08, 0.08)] });
      sculptor.box([0.03, 0.07, length], PALETTE.woodPale, { at: [side * 0.54, floorHeight + 0.28, middle], turn: [0.03, 0, 0] });
    }
  }
  if (bed === 'crates' || bed === 'flatbed') {
    sculptor.box([0.42, 0.32, 0.4], PALETTE.woodPale, { at: [-0.22, floorHeight + 0.05, middle + 0.3], turn: [0, 0.12, 0] });
    sculptor.box([0.36, 0.26, 0.36], PALETTE.woodWeathered, { at: [0.25, floorHeight + 0.05, middle - 0.1], turn: [0, -0.2, 0] });
    sculptor.tube(0.17, 0.17, 0.4, 8, PALETTE.metalRust, { at: [-0.2, floorHeight + 0.05, middle - 0.35] });
  }
  if (bed === 'canvas') {
    sculptor.within({ at: [0, 0, middle] }, () => {
      const hood: Vec2[] = [[-0.56, 0.6], [0.56, 0.6], [0.54, 1.0], [0.34, 1.17], [-0.34, 1.15], [-0.54, 0.98]];
      sculptor.extrude(hood, length, PALETTE.canvas, { wobble: 0.02, mottle: 0.08 });
    });
  }
}

// ---------------------------------------------------------------------------
// The ferry
// ---------------------------------------------------------------------------

const FERRY_HALF_LENGTH = 7;
const FERRY_HALF_BEAM = 2.6;
const DECK_HEIGHT = 0.75;
const BULWARK_HEIGHT = 0.55;

/** A cross-section of the hull: position along the keel and half-width at each height band. */
interface HullStation {
  z: number;
  keel: number;
  waterline: number;
  deck: number;
}

const HULL_STATIONS: readonly HullStation[] = [
  { z: -6.6, keel: 1.5, waterline: 2.1, deck: 2.4 },
  { z: -5.2, keel: 2.0, waterline: 2.45, deck: FERRY_HALF_BEAM },
  { z: 3.4, keel: 2.0, waterline: 2.45, deck: FERRY_HALF_BEAM },
  { z: 5.1, keel: 1.5, waterline: 2.1, deck: 2.42 },
  { z: 6.1, keel: 0.9, waterline: 1.75, deck: 2.15 },
];

/** Bow towards +Z, ramp half lowered, waterline at y = 0. */
export function sculptFerry(sculptor: Sculptor): FinishOptions {
  sculptFerryHull(sculptor);
  sculptFerryDeck(sculptor);
  sculptBowRamp(sculptor);
  sculptWheelhouseTower(sculptor);
  sculptPassengerShelter(sculptor);
  sculptFerryRailings(sculptor);
  return { groundShade: 0.7, groundShadeHeight: 0.7 };
}

function sculptFerryHull(sculptor: Sculptor): void {
  const { rng } = sculptor;
  const levels = [
    { height: -0.6, halfWidth: (station: HullStation) => station.keel },
    { height: 0.12, halfWidth: (station: HullStation) => station.waterline },
    { height: DECK_HEIGHT, halfWidth: (station: HullStation) => station.deck },
    { height: DECK_HEIGHT + BULWARK_HEIGHT, halfWidth: (station: HullStation) => station.deck + 0.03 },
  ];
  const bandColours = [PALETTE.metalRust, PALETTE.hullBlue, PALETTE.whitewash];
  for (let index = 0; index + 1 < HULL_STATIONS.length; index++) {
    const aft = HULL_STATIONS[index]!;
    const fore = HULL_STATIONS[index + 1]!;
    const plates = Math.max(1, Math.round((fore.z - aft.z) / 1.4));
    bandColours.forEach((colour, band) => {
      const lower = levels[band]!;
      const upper = levels[band + 1]!;
      for (let plate = 0; plate < plates; plate++) {
        const at = (progress: number, level: typeof lower, side: number): Vec3 => [
          side * (level.halfWidth(aft) + (level.halfWidth(fore) - level.halfWidth(aft)) * progress),
          level.height, aft.z + (fore.z - aft.z) * progress,
        ];
        const from = plate / plates;
        const to = (plate + 1) / plates;
        const tone = shadeColour(colour, rng.range(0.92, 1.05));
        sculptor.facet([at(from, lower, 1), at(from, upper, 1), at(to, upper, 1), at(to, lower, 1)], tone, { surface: 'gloss' });
        sculptor.facet([at(from, lower, -1), at(to, lower, -1), at(to, upper, -1), at(from, upper, -1)], tone, { surface: 'gloss' });
        if (band === 2) { // inner face of the bulwark
          const inset = 0.07;
          const inner = (progress: number, level: typeof lower, side: number): Vec3 => {
            const point = at(progress, level, side);
            return [point[0] - side * inset, point[1], point[2]];
          };
          const innerTone = shadeColour(tone, 0.85);
          sculptor.facet([inner(from, lower, 1), inner(to, lower, 1), inner(to, upper, 1), inner(from, upper, 1)], innerTone);
          sculptor.facet([inner(from, lower, -1), inner(from, upper, -1), inner(to, upper, -1), inner(to, lower, -1)], innerTone);
          for (const side of [-1, 1]) sculptor.strut(at(from, upper, side), at(to, upper, side), 0.06, 0.06, PALETTE.hullBlue);
        }
      }
    });
  }
  // Stern and bow transoms
  const stern = HULL_STATIONS[0]!;
  const bow = HULL_STATIONS[HULL_STATIONS.length - 1]!;
  const transom = (station: HullStation, lowest: number): Vec3[] => [
    [-station.keel, -0.6, station.z], [station.keel, -0.6, station.z], [station.waterline, 0.12, station.z],
    [station.deck, lowest, station.z], [-station.deck, lowest, station.z], [-station.waterline, 0.12, station.z],
  ];
  sculptor.facet([...transom(stern, DECK_HEIGHT + BULWARK_HEIGHT)].reverse(), PALETTE.hullBlue, { surface: 'gloss' });
  sculptor.box([4.8, BULWARK_HEIGHT, 0.08], PALETTE.whitewash, { at: [0, DECK_HEIGHT, stern.z + 0.02] });
  sculptor.facet(transom(bow, DECK_HEIGHT), PALETTE.hullBlue, { surface: 'gloss' });
  // Rubbing strake and rust weeping from the scuppers
  for (const side of [-1, 1]) {
    sculptor.box([0.1, 0.1, 8.6], PALETTE.tyre, { at: [side * (FERRY_HALF_BEAM + 0.03), 0.56, -0.9] });
    for (let scupper = 0; scupper < 9; scupper++) {
      const z = -4.8 + scupper + rng.range(-0.2, 0.2);
      const length = rng.range(0.25, 0.5);
      const top = DECK_HEIGHT + 0.06;
      const halfWidthAt = (height: number): number => 2.45 + (FERRY_HALF_BEAM - 2.45) * ((height - 0.12) / (DECK_HEIGHT - 0.12)) + 0.012;
      const streak: Vec3[] = [
        [side * halfWidthAt(top), top, z - 0.07], [side * halfWidthAt(top), top, z + 0.07],
        [side * halfWidthAt(top - length), top - length, z + 0.02], [side * halfWidthAt(top - length), top - length, z - 0.03],
      ];
      sculptor.sheet(streak, PALETTE.metalRust);
    }
  }
}

function sculptFerryDeck(sculptor: Sculptor): void {
  const { rng } = sculptor;
  const plates = 9;
  const start = -6.6;
  const length = 12.7 / plates;
  for (let plate = 0; plate < plates; plate++) {
    const middle = start + length * (plate + 0.5);
    const halfWidth = middle < -5 ? 2.42 : middle > 5 ? 2.2 : middle > 3.6 ? 2.42 : 2.56;
    for (const side of [-1, 1]) {
      const colour = mixColours(PALETTE.concrete, PALETTE.metalDark, rng.range(0.45, 0.6));
      sculptor.box([halfWidth, 0.06, length - 0.02], colour, { at: [(side * halfWidth) / 2, DECK_HEIGHT - 0.06, middle] });
    }
    sculptor.box([0.07, 0.01, length * 0.55], PALETTE.whitewash, { at: [0.25, DECK_HEIGHT + 0.001, middle] }); // lane line
  }
  for (let chock = 0; chock < 4; chock++) {
    sculptor.box([0.24, 0.12, 0.12], PALETTE.woodWeathered, { at: [rng.range(0.6, 2), DECK_HEIGHT, -5.9 + chock * 0.18], turn: [0, rng.range(-0.4, 0.4), 0] });
  }
  sculptor.lathe([[0.26, 0], [0.28, 0.06], [0.16, 0.12]], 9, PALETTE.rope, { at: [-1.7, DECK_HEIGHT, 4.3] });
}

function sculptBowRamp(sculptor: Sculptor): void {
  const hinge = 6.1;
  const { rng } = sculptor;
  sculptor.within({ at: [0, DECK_HEIGHT - 0.04, hinge], turn: [0.16, 0, 0] }, () => {
    for (let plank = 0; plank < 6; plank++) {
      sculptor.box([0.62, 0.07, 1.35], mixColours(PALETTE.metalDark, PALETTE.metalRust, rng.range(0.1, 0.45)), { at: [-1.6 + plank * 0.64, 0, 0.66] });
    }
    for (let cleat = 0; cleat < 4; cleat++) sculptor.box([3.7, 0.03, 0.05], PALETTE.metalPale, { at: [0, 0.07, 0.25 + cleat * 0.3] });
  });
  for (const side of [-1, 1]) {
    sculptor.box([0.2, 1.35, 0.22], PALETTE.whitewash, { at: [side * 2.12, DECK_HEIGHT, 5.95], taper: [0.8, 0.8] });
    sculptor.strut([side * 2.1, DECK_HEIGHT + 1.3, 5.95], [side * 1.85, DECK_HEIGHT - 0.1, 7.2], 0.025, 0.025, PALETTE.metalRust, { sides: 3 });
  }
}

/** Side superstructure to starboard (-X), with the lit wheelhouse, funnel and mast on top. */
function sculptWheelhouseTower(sculptor: Sculptor): void {
  const { rng } = sculptor;
  const centreX = -1.95;
  sculptor.within({ at: [centreX, DECK_HEIGHT, -1.6] }, () => {
    const lowerHeight = 1.35;
    sculptor.box([1.15, lowerHeight, 4.4], PALETTE.whitewash, { mottle: 0.05 });
    sculptor.box([1.18, 0.16, 4.43], PALETTE.hullBlue);
    for (let porthole = 0; porthole < 4; porthole++) {
      const z = -1.6 + porthole * 0.8;
      sculptor.box([0.03, 0.3, 0.42], PALETTE.glassDark, { at: [0.58, 0.72, z], surface: 'windows' });
      sculptor.box([0.03, 0.3, 0.42], PALETTE.glassDark, { at: [-0.58, 0.72, z], surface: 'windows' });
    }
    sculptor.box([0.05, 0.95, 0.46], PALETTE.hullBlue, { at: [0.57, 0.1, 1.75] });
    // Bridge deck, overhanging
    sculptor.box([1.5, 0.08, 4.7], PALETTE.concrete, { at: [0.1, lowerHeight, 0] });

    sculptor.within({ at: [0.05, lowerHeight + 0.08, 1.15] }, () => {
      sculptor.box([1.25, 0.45, 1.5], PALETTE.whitewash, { mottle: 0.05 });
      sculptor.box([1.16, 0.4, 1.42], PALETTE.lamplight, { at: [0, 0.45, 0], surface: 'glow' });
      const mullions: Vec2[] = [[-0.6, -0.72], [-0.2, -0.72], [0.2, -0.72], [0.6, -0.72], [-0.6, 0.72], [-0.2, 0.72], [0.2, 0.72], [0.6, 0.72], [-0.6, -0.25], [-0.6, 0.25], [0.6, -0.25], [0.6, 0.25]];
      for (const [x, z] of mullions) sculptor.box([0.08, 0.42, 0.08], PALETTE.whitewash, { at: [x, 0.44, z] });
      sculptor.box([1.5, 0.1, 1.8], PALETTE.hullBlue, { at: [0, 0.85, 0.04], taper: [0.92, 0.92] });
      sculptor.strut([0, 0.95, -0.3], [0, 2.1, -0.4], 0.045, 0.025, PALETTE.whitewash);
      sculptor.strut([-0.4, 1.6, -0.36], [0.4, 1.6, -0.36], 0.02, 0.02, PALETTE.whitewash, { sides: 3 });
      sculptor.box([0.6, 0.07, 0.1], PALETTE.metalPale, { at: [0, 1.25, 0.1], turn: [0, 0.5, 0] });
      sculptor.tube(0.06, 0.08, 0.3, 5, PALETTE.metalPale, { at: [0, 0.95, 0.1] });
      sculptor.lump([0.06, 0.06, 0.06], PALETTE.lamplight, { at: [0, 2.13, -0.4], surface: 'glow' });
    });

    // Funnel, painted in the company's tired band
    sculptor.within({ at: [0, lowerHeight + 0.08, -0.95], turn: [-0.1, 0, 0] }, () => {
      sculptor.lathe([[0.38, 0], [0.36, 0.75]], 8, PALETTE.lighthouseRed, { stretch: [0.85, 1.15] });
      sculptor.lathe([[0.37, 0], [0.36, 0.22]], 8, PALETTE.whitewash, { at: [0, 0.4, 0], stretch: [0.87, 1.17] });
      sculptor.lathe([[0.36, 0], [0.38, 0.2], [0.28, 0.24]], 8, PALETTE.soot, { at: [0, 0.75, 0], stretch: [0.87, 1.17] });
    });
    for (let vent = 0; vent < 2; vent++) {
      const x = -0.3 + vent * 0.65;
      sculptor.tube(0.07, 0.07, 0.35, 6, PALETTE.whitewash, { at: [x, lowerHeight + 0.08, -1.85] });
      sculptor.lump([0.12, 0.12, 0.12], PALETTE.whitewash, { at: [x, lowerHeight + 0.48, -1.8] });
    }
    // Rust weeping down the white paint
    for (let streak = 0; streak < 7; streak++) {
      const z = rng.range(-2.1, 2.1);
      const length = rng.range(0.3, 0.8);
      sculptor.sheet([[0.582, lowerHeight, z - 0.05], [0.582, lowerHeight, z + 0.05], [0.582, lowerHeight - length, z]], mixColours(PALETTE.metalRust, PALETTE.whitewash, 0.35));
    }
    sculptLifebuoy(sculptor, [0.62, 0.72, 1.2]);
    sculptLifebuoy(sculptor, [0.62, 0.72, -2.0]);
    // Bridge railing
    for (const x of [-0.6, 0.8]) {
      sculptor.strut([x, lowerHeight + 0.5, -2.3], [x, lowerHeight + 0.5, 0.35], 0.018, 0.018, PALETTE.whitewash, { sides: 3 });
      for (let post = 0; post < 4; post++) sculptor.strut([x, lowerHeight, -2.3 + post * 0.85], [x, lowerHeight + 0.5, -2.3 + post * 0.85], 0.018, 0.018, PALETTE.whitewash, { sides: 3 });
    }
  });
}

/** A ring of red and white, hung facing +X. */
function sculptLifebuoy(sculptor: Sculptor, at: Vec3): void {
  const segments = 8;
  const radius = 0.15;
  const pointAt = (index: number): Vec3 => {
    const angle = (index / segments) * Math.PI * 2;
    return [at[0], at[1] + Math.sin(angle) * radius, at[2] + Math.cos(angle) * radius];
  };
  for (let index = 0; index < segments; index++) {
    sculptor.strut(pointAt(index), pointAt(index + 1), 0.045, 0.045, index % 2 === 0 ? PALETTE.lighthouseRed : PALETTE.whitewash);
  }
}

/** A low glazed shelter and a boat to port (+X), balancing the tower. */
function sculptPassengerShelter(sculptor: Sculptor): void {
  sculptor.within({ at: [2.1, DECK_HEIGHT, -3.6] }, () => {
    sculptor.box([0.85, 0.5, 2.6], PALETTE.whitewash, { mottle: 0.05 });
    sculptor.box([0.78, 0.45, 2.5], PALETTE.glassDark, { at: [0, 0.5, 0], surface: 'windows' });
    for (let post = 0; post < 4; post++) sculptor.box([0.84, 0.46, 0.09], PALETTE.whitewash, { at: [0, 0.5, -1.24 + post * 0.83] });
    sculptor.box([1.05, 0.09, 2.85], PALETTE.hullBlue, { at: [0, 0.95, 0], taper: [0.94, 0.97] });
    sculptLifebuoy(sculptor, [-0.46, 0.28, 0.4]);
  });
  // Lifeboat under canvas, on chocks above the shelter
  sculptor.within({ at: [2.1, DECK_HEIGHT + 1.1, -3.6] }, () => {
    sculptor.lathe([[0.1, 0], [0.33, 0.18], [0.36, 0.3], [0.1, 0.42]], 8, PALETTE.lighthouseRed, { stretch: [1, 2.5] });
    sculptor.lathe([[0.37, 0], [0.12, 0.14]], 8, PALETTE.canvas, { at: [0, 0.3, 0], stretch: [1, 2.5] });
    for (const z of [-0.5, 0.5]) sculptor.box([0.6, 0.1, 0.08], PALETTE.woodDark, { at: [0, -0.04, z] });
  });
}

function sculptFerryRailings(sculptor: Sculptor): void {
  const top = DECK_HEIGHT + BULWARK_HEIGHT;
  const railHeight = top + 0.32;
  for (const side of [-1, 1]) {
    const stretches = side === 1 ? [[-2, 3.4]] : [[-6.4, -4.1], [0.9, 3.4]];
    for (const [from, to] of stretches as [number, number][]) {
      const posts = Math.max(2, Math.round((to - from) / 0.9));
      const x = side * (FERRY_HALF_BEAM - 0.02);
      sculptor.strut([x, railHeight, from], [x, railHeight, to], 0.02, 0.02, PALETTE.whitewash, { sides: 3 });
      for (let post = 0; post <= posts; post++) {
        const z = from + ((to - from) * post) / posts;
        sculptor.strut([x, top, z], [x, railHeight, z], 0.018, 0.018, PALETTE.whitewash, { sides: 3 });
      }
    }
  }
  // Mooring bitts at the corners
  for (const x of [-1.9, 1.9]) {
    for (const z of [-6.2, 5.3]) sculptor.tube(0.09, 0.11, 0.24, 6, PALETTE.metalDark, { at: [x, DECK_HEIGHT, z] });
  }
}

/** Total length, for anything that needs to line the ferry up with a dock. */
export const FERRY_LENGTH = FERRY_HALF_LENGTH * 2;
