/**
 * A small hand-made island for developing the renderer without world generation.
 * It has one of everything the renderer must cope with; it is not meant to be fair,
 * balanced or even entirely sensible to play on.
 */
import { NEIGHBOUR_STEPS, inBounds, rectContains, tileIndex } from '../../../core/grid';
import type { GridPoint, Rect } from '../../../core/grid';
import { Rng, hashString } from '../../../core/rng';
import { Terrain } from '../../../world/types';
import type { Building, BuildingKind, Interactable, IslandData, Prop, PropKind, Site, SiteKind } from '../../../world/types';
import { clamp, fractalNoise, lerp, smoothstep } from '../maths';

/** Smaller than a real island, which the renderer must not mind. */
const FIXTURE_SIZE = 160;
const CENTRE = FIXTURE_SIZE / 2;
const ISLAND_RADIUS = 62;

interface SiteSketch { kind: SiteKind; name: string; x: number; y: number; radius: number }

const SITES: readonly SiteSketch[] = [
  { kind: 'ferry_dock', name: 'The Landing', x: 80, y: 136, radius: 8 },
  { kind: 'village', name: "Harrow's Rest", x: 80, y: 106, radius: 14 },
  { kind: 'family_home', name: 'Greyholm', x: 54, y: 92, radius: 8 },
  { kind: 'church', name: "St. Brannoc's", x: 104, y: 96, radius: 8 },
  { kind: 'cemetery', name: 'The Quiet Acre', x: 116, y: 96, radius: 6 },
  { kind: 'lighthouse', name: 'Wick Light', x: 34, y: 116, radius: 6 },
  { kind: 'ritual_site', name: 'The Hollow', x: 88, y: 46, radius: 9 },
  { kind: 'standing_stones', name: 'The Nine', x: 52, y: 56, radius: 7 },
  { kind: 'radio_tower', name: 'Signal Hill', x: 112, y: 64, radius: 6 },
];

const BUILDINGS: readonly { kind: BuildingKind; site: number; rect: Rect; ruined?: boolean }[] = [
  { kind: 'ferry_office', site: 0, rect: { x: 72, y: 122, w: 5, h: 4 } },
  { kind: 'house', site: 1, rect: { x: 72, y: 100, w: 6, h: 5 } },
  { kind: 'shop', site: 1, rect: { x: 84, y: 99, w: 7, h: 6 } },
  { kind: 'tavern', site: 1, rect: { x: 71, y: 109, w: 7, h: 6 } },
  { kind: 'house', site: 1, rect: { x: 84, y: 110, w: 5, h: 5 } },
  { kind: 'family_home', site: 2, rect: { x: 50, y: 86, w: 8, h: 7 } },
  { kind: 'church', site: 3, rect: { x: 100, y: 88, w: 7, h: 11 } },
  { kind: 'lighthouse', site: 5, rect: { x: 32, y: 113, w: 5, h: 5 } },
  { kind: 'radio_station', site: 8, rect: { x: 109, y: 65, w: 5, h: 4 } },
  { kind: 'ruin', site: 7, rect: { x: 58, y: 60, w: 5, h: 5 }, ruined: true },
];

const ROADS: readonly (readonly GridPoint[])[] = [
  [{ x: 80, y: 132 }, { x: 81, y: 107 }, { x: 80, y: 84 }, { x: 88, y: 58 }],
  [{ x: 80, y: 107 }, { x: 98, y: 102 }, { x: 116, y: 102 }],
  [{ x: 80, y: 95 }, { x: 60, y: 96 }, { x: 40, y: 110 }],
];
/** A straight stretch through the village with pavements on both sides. */
const MAIN_STREET: Rect = { x: 60, y: 106, w: 40, h: 2 };
const LAMPPOST_SPACING = 5;
const PATHS: readonly (readonly GridPoint[])[] = [
  [{ x: 60, y: 96 }, { x: 56, y: 76 }, { x: 53, y: 62 }],
  [{ x: 84, y: 70 }, { x: 100, y: 70 }, { x: 110, y: 71 }],
];

export function createFixtureIsland(seed = 'fixture'): IslandData {
  const noiseSeed = hashString(seed);
  const rng = new Rng(seed);
  const size = FIXTURE_SIZE;
  const tileCount = size * size;
  const elevation = new Float32Array(tileCount);
  const terrain = new Uint8Array(tileCount);
  const blocked = new Uint8Array(tileCount);
  const opaque = new Uint8Array(tileCount);
  const siteAt = new Int16Array(tileCount).fill(-1);
  const buildingAt = new Int16Array(tileCount).fill(-1);
  const at = (x: number, y: number): number => tileIndex(size, x, y);

  shapeLand();
  classifyTerrain();
  carveRoutes(ROADS, 1, Terrain.Road);
  carveRoutes(PATHS, 0, Terrain.Path);
  paveMainStreet();
  const buildings = BUILDINGS.map(raiseBuilding);
  buildPier();
  markWater();

  const interactables = placeInteractables();
  const props = placeProps();
  const sites: Site[] = SITES.map(({ kind, name, x, y, radius }, id) => ({ id, kind, name, radius, centre: { x, y }, danger: 0.5 }));

  return {
    seed, size, name: 'Fixture Isle', elevation, terrain, blocked, opaque, siteAt, buildingAt,
    sites, buildings, props, interactables, monsterSpawns: [], survivorSpawns: [],
    buildPlots: [
      { id: 0, tile: { x: 60, y: 86 } }, { id: 1, tile: { x: 60, y: 90 } },
      { id: 2, tile: { x: 46, y: 88 } }, { id: 3, tile: { x: 50, y: 95 } },
    ],
    landmarks: {
      ferryDock: 0, village: 1, familyHome: 2, church: 3, cemetery: 4, lighthouse: 5,
      ritualSite: 6, standingStones: 7, radioTower: 8,
    },
    familyHomeBuildingId: 5,
    playerStart: { x: 80, y: 141 },
    ferryBerth: { x: 86, y: 152, rotation: Math.PI },
    innerDoors: [],
    playerCar: { x: 80.5, y: 147.5, rotation: 0 },
    runeOrder: [0, 1, 2, 3],
  };

  function shapeLand(): void {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const fromCentre = Math.hypot(x - CENTRE, y - CENTRE);
        const coast = ISLAND_RADIUS * (0.72 + 0.5 * fractalNoise(x * 0.035, y * 0.035, noiseSeed, 4));
        const inland = (coast - fromCentre) / 14;
        const hills = fractalNoise(x * 0.045, y * 0.045, noiseSeed + 50, 4);
        const ridge = smoothstep(0.55, 0.62, fractalNoise(x * 0.03, y * 0.03, noiseSeed + 90, 3)) * 2.4;
        const land = smoothstep(-0.1, 1.6, inland) * (0.6 + hills * hills * 7 + ridge) + 0.12;
        elevation[at(x, y)] = inland > 0 ? land : Math.max(-3.2, inland * 1.7);
      }
    }
  }

  function classifyTerrain(): void {
    for (let y = 1; y < size - 1; y++) {
      for (let x = 1; x < size - 1; x++) {
        const height = elevation[at(x, y)]!;
        const steepness = Math.max(...NEIGHBOUR_STEPS.map((step) => Math.abs(height - elevation[at(x + step.x, y + step.y)]!)));
        const woodland = fractalNoise(x * 0.06, y * 0.06, noiseSeed + 120, 3);
        const damp = fractalNoise(x * 0.05, y * 0.05, noiseSeed + 160, 3);
        let kind = Terrain.Grass;
        if (height < -0.9) kind = Terrain.DeepWater;
        else if (height < 0) kind = Terrain.ShallowWater;
        else if (steepness > 1.05) kind = Terrain.Cliff;
        else if (height < 0.42) kind = Terrain.Beach;
        else if (steepness > 0.7) kind = Terrain.Rock;
        else if (damp > 0.63 && height < 1.8) kind = Terrain.Marsh;
        else if (woodland > 0.52) kind = Terrain.Forest;
        else if (rectContains({ x: 92, y: 108, w: 12, h: 9 }, x, y)) kind = Terrain.Farmland;
        terrain[at(x, y)] = kind;
        blocked[at(x, y)] = kind === Terrain.Cliff ? 1 : 0;
      }
    }
  }

  function carveRoutes(routes: readonly (readonly GridPoint[])[], halfWidth: number, kind: Terrain): void {
    for (const route of routes) {
      for (let leg = 0; leg + 1 < route.length; leg++) {
        const from = route[leg]!;
        const to = route[leg + 1]!;
        const steps = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) * 2);
        for (let step = 0; step <= steps; step++) {
          const along = step / steps;
          const wobble = Math.sin(along * Math.PI * 3) * 1.5;
          const x = Math.round(lerp(from.x, to.x, along) + wobble);
          const y = Math.round(lerp(from.y, to.y, along));
          for (let offsetY = -halfWidth + (halfWidth > 0 ? 1 : 0); offsetY <= halfWidth; offsetY++) {
            for (let offsetX = -halfWidth + (halfWidth > 0 ? 1 : 0); offsetX <= halfWidth; offsetX++) {
              const index = at(x + offsetX, y + offsetY);
              if (elevation[index]! < 0.1) continue;
              terrain[index] = kind;
              blocked[index] = 0;
            }
          }
        }
      }
    }
  }

  function paveMainStreet(): void {
    const { x: west, y: north, w, h } = MAIN_STREET;
    for (let y = north - 1; y <= north + h; y++) {
      for (let x = west; x < west + w; x++) {
        const isStreet = y >= north && y < north + h;
        if (!isStreet && terrain[at(x, y)] === Terrain.Road) continue;
        terrain[at(x, y)] = isStreet ? Terrain.Road : Terrain.Pavement;
        blocked[at(x, y)] = 0;
      }
    }
  }

  function raiseBuilding(sketch: (typeof BUILDINGS)[number], id: number): Building {
    const { rect } = sketch;
    const floor = Math.max(0.5, elevation[at(rect.x + (rect.w >> 1), rect.y + (rect.h >> 1))]!);
    const margin = 3;
    for (let y = rect.y - margin; y < rect.y + rect.h + margin; y++) {
      for (let x = rect.x - margin; x < rect.x + rect.w + margin; x++) {
        const outside = Math.max(rect.x - x, x - rect.x - rect.w + 1, rect.y - y, y - rect.y - rect.h + 1, 0);
        const index = at(x, y);
        elevation[index] = lerp(floor, elevation[index]!, clamp((outside - 1) / margin, 0, 1));
        if (outside > 0) {
          if (terrain[index] === Terrain.Cliff) terrain[index] = Terrain.Grass;
          continue;
        }
        const isWall = x === rect.x || y === rect.y || x === rect.x + rect.w - 1 || y === rect.y + rect.h - 1;
        terrain[index] = Terrain.Floor;
        buildingAt[index] = id;
        siteAt[index] = sketch.site;
        blocked[index] = isWall ? 1 : 0;
        opaque[index] = isWall ? 1 : 0;
      }
    }
    const door = { x: rect.x + (rect.w >> 1), y: rect.y + rect.h - 1 };
    blocked[at(door.x, door.y)] = 0;
    return {
      id, siteId: sketch.site, kind: sketch.kind, footprint: rect, door, doorFacing: 'south', keyItem: null,
      styleSeed: rng.int(0, 1e6), ruined: sketch.ruined ?? false,
    };
  }

  function buildPier(): void {
    for (let y = 131; y < 146; y++) {
      for (let x = 79; x < 83; x++) {
        const index = at(x, y);
        if (elevation[index]! > 0.55) continue;
        terrain[index] = Terrain.Planks;
        elevation[index] = 0.55;
        blocked[index] = 0;
      }
    }
  }

  function markWater(): void {
    for (let index = 0; index < tileCount; index++) {
      if (terrain[index] === Terrain.DeepWater || terrain[index] === Terrain.ShallowWater) blocked[index] = 1;
    }
  }

  function placeInteractables(): Interactable[] {
    const list: Interactable[] = [];
    const base = (x: number, y: number, site: number, rotation = 0) => {
      blocked[at(x, y)] = 1;
      const building = buildingAt[at(x, y)]!;
      return { id: list.length, tile: { x, y }, siteId: site, buildingId: building >= 0 ? building : null, rotation };
    };
    const container = (kind: 'crate' | 'chest' | 'barrel' | 'cupboard' | 'car_trunk' | 'desk', x: number, y: number, site: number, rotation = 0): void => {
      list.push({ ...base(x, y, site, rotation), type: 'container', kind, lootTable: 'junk', richness: 0.5, lock: null, guaranteed: [] });
    };
    container('crate', 82, 109, 1);
    container('chest', 79, 103, 1, Math.PI / 2);
    container('barrel', 74, 127, 0);
    container('cupboard', 73, 101, 1);
    container('desk', 87, 101, 1);
    container('chest', 52, 88, 2);
    list.push({ ...base(80, 99, 1), type: 'note', theme: 'villager', revealsCodeFor: null });
    list.push({ ...base(55, 88, 2), type: 'device', kind: 'uncle_desk' });
    list.push({ ...base(79, 112, 1, Math.PI / 2), type: 'device', kind: 'generator' });
    list.push({ ...base(88, 46, 6), type: 'device', kind: 'ritual_altar' });
    for (let glyph = 0; glyph < 6; glyph++) {
      const angle = (glyph / 6) * Math.PI * 2;
      const x = Math.round(52 + Math.cos(angle) * 4);
      const y = Math.round(56 + Math.sin(angle) * 4);
      list.push({ ...base(x, y, 7, -angle), type: 'device', kind: 'rune_stone', glyph });
    }
    return list;
  }

  function placeProps(): Prop[] {
    const list: Prop[] = [];
    const add = (kind: PropKind, x: number, y: number, options: Partial<Prop> = {}): void => {
      list.push({ kind, x, y, rotation: rng.range(0, Math.PI * 2), scale: rng.range(0.8, 1.25), variant: rng.int(0, 7), ...options });
    };
    const isNearSite = (x: number, y: number): boolean => SITES.some((site) => Math.hypot(site.x - x, site.y - y) < site.radius * 0.8);
    for (let y = 2; y < size - 2; y++) {
      for (let x = 2; x < size - 2; x++) {
        const index = at(x, y);
        if (buildingAt[index]! >= 0 || blocked[index]) continue;
        const px = x + rng.range(0.2, 0.8);
        const py = y + rng.range(0.2, 0.8);
        switch (terrain[index] as Terrain) {
          case Terrain.Forest:
            if (rng.chance(0.42) && !isNearSite(x, y)) add(rng.pickWeighted(['pine', 'oak', 'birch', 'dead_tree'] as const, (kind) => ({ pine: 6, oak: 2, birch: 1, dead_tree: 1 })[kind]), px, py);
            else if (rng.chance(0.12)) add(rng.pick(['bush', 'stump', 'fallen_log', 'mushrooms']), px, py);
            break;
          case Terrain.Grass:
            if (rng.chance(0.05)) add(rng.pick(['bush', 'tall_grass', 'tall_grass', 'rock', 'dead_tree']), px, py);
            break;
          case Terrain.Marsh:
            if (rng.chance(0.28)) add(rng.pick(['reeds', 'reeds', 'tall_grass', 'dead_tree']), px, py);
            break;
          case Terrain.Beach:
          case Terrain.Rock:
            if (rng.chance(0.06)) add(rng.pick(['rock', 'boulder']), px, py);
            break;
          default:
        }
      }
    }
    for (let x = MAIN_STREET.x + 2; x < MAIN_STREET.x + MAIN_STREET.w; x += LAMPPOST_SPACING) {
      const isNorthSide = (x - MAIN_STREET.x) % (LAMPPOST_SPACING * 2) < LAMPPOST_SPACING;
      add('lamppost', x + 0.5, isNorthSide ? MAIN_STREET.y - 0.3 : MAIN_STREET.y + MAIN_STREET.h + 0.3, {
        emitsLight: true, scale: 1, rotation: isNorthSide ? 0 : Math.PI,
      });
    }
    for (const y of [98, 116, 126]) add('lamppost', 83.4, y, { emitsLight: true, rotation: -Math.PI / 2, scale: 1 });
    add('lamppost', 78.4, 134.5, { emitsLight: true, scale: 1, rotation: Math.PI / 2 });
    for (let i = 0; i < 18; i++) add(i % 3 ? 'gravestone' : 'cross_grave', 112.5 + (i % 6) * 1.6, 92.5 + Math.floor(i / 6) * 2.4, { rotation: 0, scale: 1 });
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      add('ritual_pillar', 88.5 + Math.cos(angle) * 6, 46.5 + Math.sin(angle) * 6, { rotation: -angle, scale: 1 });
      add('candles', 88.5 + Math.cos(angle + 0.4) * 3, 46.5 + Math.sin(angle + 0.4) * 3, { emitsLight: true, scale: 1 });
      add('strange_growth', 88.5 + Math.cos(angle * 2.3) * 8, 46.5 + Math.sin(angle * 2.3) * 8);
    }
    add('effigy', 84.5, 52.5, { rotation: 0 });
    add('signpost', 82.8, 94.5, { rotation: 0, scale: 1 });
    add('well', 80.5, 116.5, { scale: 1 });
    add('table', 75.5, 102.5, { scale: 1, rotation: 0 });
    add('chair', 75.5, 103.3, { scale: 1, rotation: Math.PI });
    add('bed', 53, 90, { scale: 1, rotation: 0 });
    add('table', 86.5, 102.5, { scale: 1, rotation: 0 });
    add('antenna_mast', 112.5, 62.5, { scale: 1 });
    add('wrecked_car', 82.6, 120.5, { rotation: 0.4, scale: 1 });
    for (let x = 91; x < 105; x++) add('fence', x + 0.5, 117.5, { rotation: 0, scale: 1 });
    return list.filter((prop) => inBounds(size, Math.floor(prop.x), Math.floor(prop.y)));
  }
}
