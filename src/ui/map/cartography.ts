/**
 * Paints the island as an old survey sheet: washes of muted colour, relief shaded
 * from the north-west, contour lines, roads and rooftops. Drawn once per island.
 */
import { tileIndex } from '../../core/grid';
import { type IslandData, Terrain } from '../../world/types';

type Colour = readonly [red: number, green: number, blue: number];

/** Pixels per tile of the painted ground, and of the finished sheet with its line work. */
const GROUND_SCALE = 4;
const SHEET_SCALE = 8;

/** Height between contour lines, in world units. */
const CONTOUR_INTERVAL = 1;
const RELIEF_STRENGTH = 0.2;
/** Depth at which the sea reaches its palest wash. */
const PALE_SEA_DEPTH = 2.5;

const INK = 'rgba(52, 45, 36, 0.85)';
const ROAD_INK = 'rgb(74, 60, 46)';
const SEA_NEAR: Colour = [150, 163, 156];
const SEA_FAR: Colour = [176, 178, 162];
const CONTOUR_INK: Colour = [104, 88, 66];
const COAST_INK: Colour = [58, 56, 50];

const DOORWAY = 'rgb(222, 205, 164)';

const LAND_WASH: Record<Terrain, Colour> = {
  [Terrain.DeepWater]: [196, 186, 154], [Terrain.ShallowWater]: [196, 186, 154],
  [Terrain.Beach]: [214, 201, 164], [Terrain.Grass]: [187, 182, 141], [Terrain.Forest]: [148, 154, 118],
  [Terrain.Marsh]: [152, 158, 138], [Terrain.Rock]: [178, 170, 152], [Terrain.Cliff]: [140, 130, 114],
  [Terrain.Road]: [196, 186, 150], [Terrain.Path]: [190, 182, 146], [Terrain.Farmland]: [201, 180, 130],
  [Terrain.Planks]: [150, 126, 94], [Terrain.Floor]: [190, 178, 146], [Terrain.Pavement]: [216, 206, 176],
};

/** The finished chart, square, with the island filling it edge to edge. */
export function paintChart(island: IslandData): HTMLCanvasElement {
  const chart = createCanvas(island.size * SHEET_SCALE);
  const pen = chart.getContext('2d')!;
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(paintGround(island), 0, 0, chart.width, chart.height);
  pen.scale(SHEET_SCALE, SHEET_SCALE);
  drawWoods(pen, island);
  drawWays(pen, island, Terrain.Path, 0.5, 'rgba(84, 66, 44, 0.75)', [0.5, 0.75]);
  // Roads are two tiles wide, so the strokes of neighbouring tiles run together into one dark band.
  drawWays(pen, island, Terrain.Road, 1.3, ROAD_INK);
  drawBuildings(pen, island);
  drawRooms(pen, island);
  return chart;
}

export function createCanvas(size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

/** Colour, relief, contours and coast, one pixel at a time from smoothly interpolated heights. */
function paintGround(island: IslandData): HTMLCanvasElement {
  const size = island.size * GROUND_SCALE;
  const canvas = createCanvas(size);
  const pen = canvas.getContext('2d')!;
  const image = pen.createImageData(size, size);
  const heights = interpolatedHeights(island, size);
  const heightAt = (x: number, y: number): number => heights[Math.min(y, size - 1) * size + Math.min(x, size - 1)]!;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const terrain: Terrain = island.terrain[tileIndex(island.size, Math.floor(x / GROUND_SCALE), Math.floor(y / GROUND_SCALE))]!;
      const colour = groundColour(terrain, heightAt(x, y), heightAt(x + 1, y), heightAt(x, y + 1));
      image.data.set([...colour, 255], (y * size + x) * 4);
    }
  }
  pen.putImageData(image, 0, 0);
  return canvas;
}

/** One pixel's colour, from its own height and those of its eastern and southern neighbours. */
function groundColour(terrain: Terrain, height: number, east: number, south: number): Colour {
  const isLand = height > 0;
  if (isLand !== east > 0 || isLand !== south > 0) return COAST_INK;
  if (!isLand) return blend(SEA_NEAR, SEA_FAR, Math.min(1, -height / PALE_SEA_DEPTH));
  const wash = LAND_WASH[terrain];
  // Lit from the north-west: ground falling to the south-east lies in shade.
  const slope = (east - height + (south - height)) * GROUND_SCALE;
  const light = 1 + Math.max(-0.3, Math.min(0.22, slope * RELIEF_STRENGTH));
  const shaded: Colour = [wash[0] * light, wash[1] * light, wash[2] * light];
  const band = (value: number): number => Math.floor(value / CONTOUR_INTERVAL);
  const isOnContour = band(height) !== band(east) || band(height) !== band(south);
  return isOnContour ? blend(shaded, CONTOUR_INK, 0.32) : shaded;
}

function interpolatedHeights(island: IslandData, size: number): Float32Array {
  const heights = new Float32Array(size * size);
  const last = island.size - 1;
  const within = (value: number): number => Math.min(last, Math.max(0, value));
  const at = (x: number, y: number): number => island.elevation[tileIndex(island.size, within(x), within(y))]!;
  for (let y = 0; y < size; y++) {
    const tileY = (y + 0.5) / GROUND_SCALE - 0.5;
    const top = Math.floor(tileY);
    const down = tileY - top;
    for (let x = 0; x < size; x++) {
      const tileX = (x + 0.5) / GROUND_SCALE - 0.5;
      const left = Math.floor(tileX);
      const across = tileX - left;
      const upper = at(left, top) * (1 - across) + at(left + 1, top) * across;
      const lower = at(left, top + 1) * (1 - across) + at(left + 1, top + 1) * across;
      heights[y * size + x] = upper * (1 - down) + lower * down;
    }
  }
  return heights;
}

function blend(from: Colour, to: Colour, amount: number): Colour {
  return [from[0] + (to[0] - from[0]) * amount, from[1] + (to[1] - from[1]) * amount, from[2] + (to[2] - from[2]) * amount];
}

/** Small tufted marks scattered through the forest. */
function drawWoods(pen: CanvasRenderingContext2D, island: IslandData): void {
  pen.strokeStyle = 'rgba(62, 72, 48, 0.55)';
  pen.lineWidth = 0.14;
  pen.beginPath();
  for (let y = 0; y < island.size; y++) {
    for (let x = 0; x < island.size; x++) {
      if (island.terrain[tileIndex(island.size, x, y)] !== Terrain.Forest || (x * 7 + y * 13) % 5 !== 0) continue;
      const left = x + ((x * 31 + y * 17) % 10) / 16;
      pen.moveTo(left - 0.45, y + 0.85);
      pen.lineTo(left, y - 0.05);
      pen.lineTo(left + 0.45, y + 0.85);
    }
  }
  pen.stroke();
}

/** Joins neighbouring tiles of one kind of way into continuous lines. */
function drawWays(
  pen: CanvasRenderingContext2D, island: IslandData, kind: Terrain, width: number, colour: string, dashes: number[] = [],
): void {
  const joins = (x: number, y: number): boolean => {
    const terrain = island.terrain[tileIndex(island.size, x, y)];
    return terrain === kind || (kind === Terrain.Path && terrain === Terrain.Road) || (kind === Terrain.Road && terrain === Terrain.Planks);
  };
  pen.strokeStyle = colour;
  pen.lineWidth = width;
  pen.lineCap = dashes.length > 0 ? 'butt' : 'round';
  pen.setLineDash(dashes);
  pen.beginPath();
  for (let y = 0; y < island.size - 1; y++) {
    for (let x = 1; x < island.size - 1; x++) {
      if (island.terrain[tileIndex(island.size, x, y)] !== kind) continue;
      const lineTo = (toX: number, toY: number): void => { pen.moveTo(x + 0.5, y + 0.5); pen.lineTo(toX + 0.5, toY + 0.5); };
      if (joins(x + 1, y)) lineTo(x + 1, y);
      if (joins(x, y + 1)) lineTo(x, y + 1);
      if (joins(x + 1, y + 1) && !joins(x + 1, y) && !joins(x, y + 1)) lineTo(x + 1, y + 1);
      if (joins(x - 1, y + 1) && !joins(x - 1, y) && !joins(x, y + 1)) lineTo(x - 1, y + 1);
    }
  }
  pen.stroke();
  pen.setLineDash([]);
}

function drawBuildings(pen: CanvasRenderingContext2D, island: IslandData): void {
  pen.lineWidth = 0.3;
  pen.strokeStyle = INK;
  for (const { footprint: { x, y, w, h }, ruined } of island.buildings) {
    pen.fillStyle = ruined ? 'rgba(120, 104, 84, 0.35)' : 'rgb(112, 78, 62)';
    pen.setLineDash(ruined ? [0.6, 0.4] : []);
    pen.fillRect(x, y, w, h);
    pen.strokeRect(x, y, w, h);
  }
  pen.setLineDash([]);
}

/** The walls between rooms, too fine to notice until the map is brought close, and gaps where the doors are. */
function drawRooms(pen: CanvasRenderingContext2D, island: IslandData): void {
  const doorTiles = new Set(island.innerDoors.map(({ tile }) => tileIndex(island.size, tile.x, tile.y)));
  pen.strokeStyle = INK;
  pen.lineWidth = 0.22;
  pen.lineCap = 'butt';
  pen.beginPath();
  for (const { footprint } of island.buildings) {
    const isInnerWall = (x: number, y: number): boolean => {
      const index = tileIndex(island.size, x, y);
      return island.terrain[index] === Terrain.Floor && (island.opaque[index] === 1 || doorTiles.has(index));
    };
    const [right, bottom] = [footprint.x + footprint.w - 1, footprint.y + footprint.h - 1];
    /** How far a wall runs from the middle of its tile towards a neighbour: on to the outer wall's line, half way to another inner wall, or not at all. */
    const reach = (x: number, y: number): number => {
      if (x === footprint.x || y === footprint.y || x === right || y === bottom) return 1.5;
      return isInnerWall(x, y) ? 0.5 : 0;
    };
    for (let y = footprint.y + 1; y < bottom; y++) {
      for (let x = footprint.x + 1; x < right; x++) {
        if (!isInnerWall(x, y)) continue;
        for (const [stepX, stepY] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const length = reach(x + stepX, y + stepY);
          pen.moveTo(x + 0.5, y + 0.5);
          pen.lineTo(x + 0.5 + stepX * length, y + 0.5 + stepY * length);
        }
      }
    }
  }
  pen.stroke();
  pen.fillStyle = DOORWAY;
  for (const { tile } of island.innerDoors) pen.fillRect(tile.x + 0.2, tile.y + 0.2, 0.6, 0.6);
}
