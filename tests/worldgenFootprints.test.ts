/**
 * Proves that the ground blocked by each solid object matches the model the player sees:
 * nothing solid sticks out into walkable tiles, and no blocked tile looks empty.
 */
import { Box3, Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { createModelLibrary } from '../src/render/models';
import type { DeviceSpot, PropKind } from '../src/world/types';
import {
  Footprint, SHIP_HULL_SCALE, VEHICLE_FOOTPRINT, deviceFootprint, footprintTiles, propFootprint, solidVariants,
} from '../src/worldgen/footprints';

/** How far a model may lean over the edge of its footprint, in tiles. */
const ALLOWED_OVERHANG = 0.25;
/** Least part of an outermost blocked tile that the model must reach into. */
const REQUIRED_REACH = 0.18;

/** Every kind of prop placed as an obstacle, at the largest scale it is placed at. */
const SOLID_PROPS: readonly (readonly [PropKind, number])[] = [
  ['fence', 1], ['stone_wall', 1], ['gravestone', 1], ['cross_grave', 1], ['lamppost', 1], ['signpost', 1], ['well', 1],
  ['scarecrow', 1], ['hay_bale', 1], ['cart', 1], ['wrecked_car', 1], ['abandoned_truck', 1], ['rowboat', 1],
  ['fishing_nets', 1], ['dock_post', 1], ['tent', 1], ['woodpile', 1], ['bench', 1], ['ship_hull', SHIP_HULL_SCALE],
  ['ritual_pillar', 1], ['standing_stone', 1.2], ['effigy', 1], ['boulder', 0.8], ['boulder', 1.3], ['fallen_log', 1],
  ['stump', 1], ['bed', 1], ['table', 1], ['chair', 1], ['bookshelf', 1], ['stove', 1], ['pew', 1], ['altar_table', 1],
  ['counter', 1],
];
const SOLID_DEVICES: readonly DeviceSpot['kind'][] = [
  'generator', 'radio_transmitter', 'lighthouse_lamp', 'rune_stone', 'ritual_altar', 'uncle_desk', 'ferry_ramp', 'grave', 'shrine',
];

const library = createModelLibrary();

function expectFit(model: Object3D, footprint: Footprint, scale: number): void {
  model.updateMatrixWorld(true);
  const bounds = new Box3().setFromObject(model);
  const sides = [
    [-bounds.min.x * scale, -footprint.minimumX], [bounds.max.x * scale, footprint.maximumX],
    [-bounds.min.z * scale, -footprint.minimumZ], [bounds.max.z * scale, footprint.maximumZ],
  ] as const;
  for (const [modelReach, blockedReach] of sides) {
    expect(modelReach).toBeLessThanOrEqual(blockedReach + ALLOWED_OVERHANG);
    // The first half tile is the object's own; only tiles beyond it need justifying.
    const reachesFurther = blockedReach > 0.5;
    if (reachesFurther) expect(modelReach).toBeGreaterThanOrEqual(blockedReach - 1 + REQUIRED_REACH);
  }
}

describe('solid footprints match the models', () => {
  it.each(SOLID_PROPS)('%s at scale %d', (kind, scale) => {
    for (const variant of solidVariants(kind)) expectFit(library.createProp(kind, variant), propFootprint(kind, scale), scale);
  });

  it.each(SOLID_DEVICES)('%s', (kind) => {
    expectFit(library.createDevice(kind, 0), deviceFootprint(kind), 1);
  });

  it('the player\'s car', () => {
    expectFit(library.createCar(), VEHICLE_FOOTPRINT, 1);
  });
});

describe('footprintTiles', () => {
  it('turns with the object: +Z at rotation 0, +X after a quarter turn', () => {
    const cart = propFootprint('cart');
    const asKeys = (rotation: number): string[] => footprintTiles(cart, 5.5, 5.5, rotation).map(({ x, y }) => `${x},${y}`).sort();
    expect(asKeys(0)).toEqual(['5,5', '5,6']);
    expect(asKeys(Math.PI / 2)).toEqual(['5,5', '6,5']);
    expect(asKeys(Math.PI)).toEqual(['5,4', '5,5']);
    expect(asKeys(-Math.PI / 2)).toEqual(['4,5', '5,5']);
  });

  it('fills three tiles under a car and four under a large boulder', () => {
    expect(footprintTiles(VEHICLE_FOOTPRINT, 5.5, 5.5, 0)).toHaveLength(3);
    expect(footprintTiles(propFootprint('boulder', 1.3), 6, 6, 0)).toHaveLength(4);
  });
});
