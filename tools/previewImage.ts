/**
 * Paints a top-down map of an island into a PNG, for judging generated islands by eye.
 * Development aid only; the game never imports it.
 */
import { deflateSync } from 'node:zlib';
import type { Rect } from '../src/core/grid';
import { DeviceSpot, InnerDoor, IslandData, Interactable, PropKind, SiteKind, Terrain } from '../src/world/types';
import { isInnerWall } from '../src/worldgen/rooms';

type Colour = readonly [red: number, green: number, blue: number];

/** Image pixels per map tile in a picture of the whole island. Marker sizes are given at this scale. */
const PIXELS_PER_TILE = 6;

const TERRAIN_COLOURS: Record<Terrain, Colour> = {
  [Terrain.DeepWater]: [28, 48, 62], [Terrain.ShallowWater]: [58, 96, 108], [Terrain.Beach]: [196, 184, 150],
  [Terrain.Grass]: [122, 142, 98], [Terrain.Forest]: [74, 100, 70], [Terrain.Marsh]: [98, 104, 70],
  [Terrain.Rock]: [142, 142, 140], [Terrain.Cliff]: [70, 66, 66], [Terrain.Road]: [214, 200, 170],
  [Terrain.Path]: [172, 146, 108], [Terrain.Farmland]: [150, 120, 70], [Terrain.Planks]: [160, 116, 72],
  [Terrain.Floor]: [232, 214, 190], [Terrain.Pavement]: [150, 156, 176],
};

const SITE_COLOURS: Partial<Record<SiteKind, Colour>> = {
  ferry_dock: [80, 200, 255], village: [255, 230, 90], family_home: [90, 255, 120], church: [255, 255, 255],
  cemetery: [190, 190, 220], lighthouse: [255, 170, 40], ritual_site: [255, 30, 30], standing_stones: [200, 90, 255],
  radio_tower: [255, 120, 200],
};
const OPTIONAL_SITE_COLOUR: Colour = [255, 150, 130];

const TREE_KINDS: ReadonlySet<PropKind> = new Set(['pine', 'oak', 'birch', 'dead_tree']);
const TREE_COLOUR: Colour = [38, 62, 42];
const SMALL_PLANT_COLOUR: Colour = [104, 128, 84];
const OBJECT_COLOUR: Colour = [50, 46, 60];
const LIT_LAMP_COLOUR: Colour = [255, 236, 60];
const DARK_LAMP_COLOUR: Colour = [120, 90, 20];
const VEHICLE_KINDS: ReadonlySet<PropKind> = new Set(['wrecked_car', 'abandoned_truck']);
const VEHICLE_COLOUR: Colour = [40, 60, 110];
const WALL_COLOUR: Colour = [84, 34, 30];
const HULL_COLOUR: Colour = [52, 70, 92];
const INNER_WALL_COLOUR: Colour = [150, 84, 66];
const DOOR_COLOUR: Colour = [250, 160, 60];
const ORDINARY_INNER_DOOR_COLOUR: Colour = [120, 220, 110];
const KEYED_INNER_DOOR_COLOUR: Colour = [255, 220, 40];
const STORY_DOOR_COLOUR: Colour = [255, 40, 40];
const CURIO_COLOUR: Colour = [20, 190, 190];
const FURNITURE_COLOUR: Colour = [150, 130, 110];
const FURNITURE_KINDS: ReadonlySet<PropKind> = new Set(['bed', 'table', 'chair', 'bookshelf', 'stove', 'pew', 'altar_table', 'counter']);
const INTERACTABLE_COLOURS: Record<'container' | 'note' | 'device', Colour> = {
  container: [40, 90, 230], note: [250, 250, 250], device: [240, 40, 220],
};
const MONSTER_COLOUR: Colour = [230, 20, 20];
const SURVIVOR_COLOUR: Colour = [30, 230, 90];
const PLOT_COLOUR: Colour = [140, 220, 150];

/** Renders the island, or one part of it at a larger scale, as PNG file bytes. */
export function renderIslandPng(
  island: IslandData, region: Rect = { x: 0, y: 0, w: island.size, h: island.size }, pixelsPerTile = PIXELS_PER_TILE,
): Uint8Array {
  const width = region.w * pixelsPerTile;
  const height = region.h * pixelsPerTile;
  const magnification = pixelsPerTile / PIXELS_PER_TILE;
  const pixels = new Uint8Array(width * height * 3);
  const paint = (left: number, top: number, size: number, colour: Colour): void => {
    for (let y = Math.round(top); y < Math.round(top + size); y++) {
      for (let x = Math.round(left); x < Math.round(left + size); x++) {
        if (x >= 0 && y >= 0 && x < width && y < height) pixels.set(colour, (y * width + x) * 3);
      }
    }
  };
  const paintAt = (x: number, y: number, size: number, colour: Colour): void =>
    paint(
      (x - region.x) * pixelsPerTile - (size * magnification) / 2, (y - region.y) * pixelsPerTile - (size * magnification) / 2,
      size * magnification, colour,
    );

  const paintVehicle = ({ x, y, rotation }: { x: number; y: number; rotation: number }): void => {
    for (const step of [-1, 0, 1]) paintAt(x + Math.sin(rotation) * step, y + Math.cos(rotation) * step, 5, VEHICLE_COLOUR);
  };

  for (let y = region.y; y < region.y + region.h; y++) {
    for (let x = region.x; x < region.x + region.w; x++) {
      if (x < 0 || y < 0 || x >= island.size || y >= island.size) continue;
      paint((x - region.x) * pixelsPerTile, (y - region.y) * pixelsPerTile, pixelsPerTile, shadedTerrain(island, x, y));
    }
  }
  for (const plot of island.buildPlots) paintAt(plot.tile.x + 1, plot.tile.y + 1, PIXELS_PER_TILE * 2 - 2, PLOT_COLOUR);
  for (const prop of island.props) {
    if (TREE_KINDS.has(prop.kind)) paintAt(prop.x, prop.y, 4, TREE_COLOUR);
    else if (['tall_grass', 'reeds', 'bush', 'mushrooms'].includes(prop.kind)) paintAt(prop.x, prop.y, 2, SMALL_PLANT_COLOUR);
    else if (prop.kind === 'lamppost') paintAt(prop.x, prop.y, 5, prop.emitsLight ? LIT_LAMP_COLOUR : DARK_LAMP_COLOUR);
    else if (VEHICLE_KINDS.has(prop.kind)) paintVehicle(prop);
    else if (FURNITURE_KINDS.has(prop.kind)) paintAt(prop.x, prop.y, 5, FURNITURE_COLOUR);
    else paintAt(prop.x, prop.y, 3, prop.emitsLight ? LIT_LAMP_COLOUR : OBJECT_COLOUR);
  }
  for (const building of island.buildings) paintAt(building.door.x + 0.5, building.door.y + 0.5, 6, DOOR_COLOUR);
  for (const door of island.innerDoors) paintAt(door.tile.x + 0.5, door.tile.y + 0.5, 5, innerDoorColour(door));
  for (const spot of island.interactables) paintAt(spot.tile.x + 0.5, spot.tile.y + 0.5, 4, interactableColour(spot));
  for (const spawn of island.monsterSpawns) paintAt(spawn.tile.x + 0.5, spawn.tile.y + 0.5, 5, MONSTER_COLOUR);
  for (const spawn of island.survivorSpawns) paintAt(spawn.tile.x + 0.5, spawn.tile.y + 0.5, 5, SURVIVOR_COLOUR);
  const isWholeIsland = magnification === 1;
  if (isWholeIsland) for (const site of island.sites) paintAt(site.centre.x + 0.5, site.centre.y + 0.5, 11, SITE_COLOURS[site.kind] ?? OPTIONAL_SITE_COLOUR);
  paintVehicle(island.playerCar);
  paintAt(island.playerStart.x + 0.5, island.playerStart.y + 0.5, 6, [255, 255, 0]);
  return encodePng(pixels, width, height);
}

function innerDoorColour({ keyItem, storyLocked }: InnerDoor): Colour {
  if (storyLocked) return STORY_DOOR_COLOUR;
  return keyItem === null ? ORDINARY_INNER_DOOR_COLOUR : KEYED_INNER_DOOR_COLOUR;
}

function interactableColour(spot: Interactable): Colour {
  const isCurio = spot.type === 'device' && (spot as DeviceSpot).kind === 'curio';
  return isCurio ? CURIO_COLOUR : INTERACTABLE_COLOURS[spot.type];
}

/** Terrain colour lit from the north-west, so hills read as relief. */
function shadedTerrain(island: IslandData, x: number, y: number): Colour {
  const tile = y * island.size + x;
  const terrain: Terrain = island.terrain[tile]!;
  if (island.buildingAt[tile] !== -1 && terrain !== Terrain.Floor) {
    return island.buildings[island.buildingAt[tile]!]!.kind === 'ship_hull' ? HULL_COLOUR : WALL_COLOUR;
  }
  if (isInnerWall(island, tile)) return INNER_WALL_COLOUR;
  const height = island.elevation[tile]!;
  const uphillNeighbour = island.elevation[Math.max(0, y - 1) * island.size + Math.max(0, x - 1)]!;
  const light = Math.min(1.35, Math.max(0.6, 0.88 + height * 0.025 + (height - uphillNeighbour) * 0.35));
  const colour = TERRAIN_COLOURS[terrain];
  return [Math.min(255, colour[0] * light), Math.min(255, colour[1] * light), Math.min(255, colour[2] * light)];
}

function encodePng(pixels: Uint8Array, width: number, height: number): Uint8Array {
  const rowLength = width * 3;
  const scanlines = new Uint8Array(height * (rowLength + 1));
  for (let y = 0; y < height; y++) {
    scanlines.set(pixels.subarray(y * rowLength, (y + 1) * rowLength), y * (rowLength + 1) + 1);
  }
  const header = new Uint8Array(13);
  const headerView = new DataView(header.buffer);
  headerView.setUint32(0, width);
  headerView.setUint32(4, height);
  header.set([8, 2, 0, 0, 0], 8); // 8 bits per channel, RGB, default compression, no interlacing
  const signature = Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10);
  return Uint8Array.from([
    ...signature, ...pngChunk('IHDR', header), ...pngChunk('IDAT', deflateSync(scanlines)), ...pngChunk('IEND', new Uint8Array()),
  ]);
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(data.length + 12);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length);
  chunk.set(new TextEncoder().encode(type), 4);
  chunk.set(data, 8);
  view.setUint32(data.length + 8, crc32(chunk.subarray(4, data.length + 8)));
  return chunk;
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
