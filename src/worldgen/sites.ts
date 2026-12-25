/**
 * Decides where the island's places are: the dock first, then the story's landmarks,
 * then a seeded handful of optional sites, each in ground that suits it.
 */
import { DIRECTION_VECTORS, GridPoint, Rect, distance } from '../core/grid';
import type { Rng } from '../core/rng';
import { Site, SiteKind, Terrain } from '../world/types';
import { DockPlan, IslandDraft, distanceToRect, forEachTile, rectAround } from './draft';
import { Frame } from './frame';
import { CROSS_STREET_REACH, MAIN_STREET_REACH, chooseTownPlan } from './town';
import { clamp } from './noise';
import { PlaceNamer } from './names';
import { OPTIONAL_SITE_POOL, SiteDraw } from './siteCharacters';
import { OCEAN_MARGIN, TerrainPlan, angleBetween } from './coast';

/** How far the pier reaches out from the shore, in tiles. */
export const PIER_LENGTH = 12;
/** Pier columns, measured from its centre line towards the ferry's side. */
export const PIER_FIRST_COLUMN = -2;
export const PIER_LAST_COLUMN = 2;
/** Open water needed for the ferry, measured from the shore and the pier's centre line. */
const BERTH_FIRST_ROW = 2;
const BERTH_LAST_ROW = 18;
const BERTH_LAST_COLUMN = 10;

/** Approximate reach of each kind of site, in tiles. */
const SITE_RADIUS: Record<SiteKind, number> = {
  ferry_dock: 13, village: 25, family_home: 15, church: 14, cemetery: 12, lighthouse: 13, ritual_site: 13,
  farm: 13, cabin: 7, radio_tower: 10, shipwreck: 14, quarry: 10, fishing_camp: 9, standing_stones: 8,
  campsite: 7, marsh_shrine: 6,
};
/** The inmost shrine has walls about it, and a hut nearby. */
const INNER_SHRINE_RADIUS = 13;

/** Added to the danger that comes from being far from the dock. */
const DANGER_BY_KIND: Record<SiteKind, number> = {
  ferry_dock: -0.2, village: -0.05, family_home: -0.4, church: 0.15, cemetery: 0.22, lighthouse: 0.12, ritual_site: 1,
  farm: 0, cabin: 0.02, radio_tower: 0.1, shipwreck: 0.14, quarry: 0.08, fishing_camp: 0, standing_stones: 0.18,
  campsite: 0.05, marsh_shrine: 0.22,
};
const DANGER_FROM_DISTANCE = 0.5;
const BASE_DANGER = 0.15;
/** Only the ritual site may be more dangerous than this. */
const MAXIMUM_ORDINARY_DANGER = 0.9;

/** Preferred walking distances between landmarks, in tiles. */
/** From the shore to the near end of Main Street. */
const DOCK_TO_TOWN = 32;
/** The streets keep off the landing and its ferry office. */
const DOCK_CLEARANCE = 15;
/** Straight-line distance from the church end of town; the road winds a good deal further. */
const TOWN_TO_HOME = 48;
const MINIMUM_DOCK_TO_HOME = 88;
/** The church and graveyard, in town coordinates (along Main Street, across from it). They lie side by side. */
export const CHURCH_FRONT_ALONG = MAIN_STREET_REACH + 9;
const CHURCH_ALONG = CHURCH_FRONT_ALONG + 12;
export const CHURCH_ACROSS = -12;
const CEMETERY_ALONG = CHURCH_ALONG + 1;
const CEMETERY_ACROSS = CHURCH_ACROSS - 17;

/** The wreck, the marsh shrines and one fishing camp always exist; these come on top. */
const MINIMUM_OPTIONAL_SITES = 10;
const MAXIMUM_OPTIONAL_SITES = 15;
export const MARSH_SHRINE_COUNT = 3;
/** The outer shrines stand this far from the inner one. */
const OUTER_SHRINE_DISTANCE = 26;
const OUTER_SHRINE_MINIMUM_DISTANCE = 18;
/** Sand needed for the wreck and a walk round her, in tiles. */
const BEACHED_SHIP = { length: 26, breadth: 11 };
/** Shores this close to the lake's middle are the lake's own, not the sea's. */
export const LAKE_NEIGHBOURHOOD = 24;
/** Only every so many tiles are weighed up as a site's centre. */
const CANDIDATE_STRIDE = 3;
/** Optional sites are drawn towards empty country, up to this far from their neighbours. */
const LONELY_ENOUGH = 50;
const LONELINESS_WEIGHT = 0.8;

/** Empty tiles wanted between the edges of two sites. */
const GAP_BETWEEN_SITES = 4;
/** Successively looser spacing rules, tried until somewhere fits. */
const SPACING_ATTEMPTS = [1, 0.85, 0.7, 0.55, 0.4, 0.2];
/** Optional sites are dropped rather than squeezed tighter than this, while enough others exist. */
const TIGHTEST_OPTIONAL_SPACING = 0.7;

interface SiteRequest {
  kind: SiteKind;
  minimumCoastDistance: number;
  maximumCoastDistance?: number;
  /** Desirability of a tile, in units of "tiles of distance". */
  score: (tile: GridPoint) => number;
  /** Random bonus range, so equally good islands still differ. */
  jitter?: number;
  /** Hard requirement that is never relaxed. */
  isAllowed?: (tile: GridPoint) => boolean;
  /** Reach of the site in tiles, when it differs from others of its kind. */
  radius?: number;
}

/** Finds the pier's position, or null when the bay has no straight stretch of open water. */
export function chooseDock(draft: IslandDraft, plan: TerrainPlan, rng: Rng): DockPlan | null {
  const outward = DIRECTION_VECTORS[plan.dockDirection];
  const middle = (draft.size - 1) / 2;
  let best: DockPlan | null = null;
  let bestScore = -Infinity;
  for (let y = 0; y < draft.size; y++) {
    for (let x = 0; x < draft.size; x++) {
      if (!draft.isLand(x, y) || draft.isLand(x + outward.x, y + outward.y)) continue;
      for (const side of [1, -1]) {
        const dock: DockPlan = {
          shore: { x, y }, outward, berthward: { x: outward.y * side || 0, y: outward.x * side || 0 },
        };
        if (!hasOpenWaterForDock(draft, dock)) continue;
        const offCentre = Math.abs((x - middle) * outward.y) + Math.abs((y - middle) * outward.x);
        const score = landwardQuality(draft, dock) - offCentre * 0.4 + rng.range(0, 3);
        if (score > bestScore) {
          best = dock;
          bestScore = score;
        }
      }
    }
  }
  return best;
}

/** The tile `row` steps out to sea and `column` steps towards the berth from the pier's root. */
export function dockTile(dock: DockPlan, row: number, column: number): GridPoint {
  return {
    x: dock.shore.x + dock.outward.x * row + dock.berthward.x * column,
    y: dock.shore.y + dock.outward.y * row + dock.berthward.y * column,
  };
}

function hasOpenWaterForDock(draft: IslandDraft, dock: DockPlan): boolean {
  for (let row = 1; row <= BERTH_LAST_ROW; row++) {
    for (let column = PIER_FIRST_COLUMN; column <= BERTH_LAST_COLUMN; column++) {
      const isPier = row <= PIER_LENGTH && column <= PIER_LAST_COLUMN;
      const isBerth = row >= BERTH_FIRST_ROW && column > PIER_LAST_COLUMN;
      if (!isPier && !isBerth) continue;
      const tile = dockTile(dock, row, column);
      if (!draft.contains(tile.x, tile.y)) return false;
      // The first pier row may touch a ragged shoreline.
      if (draft.lakeWater[draft.index(tile.x, tile.y)] === 1) return false;
      if (draft.isLand(tile.x, tile.y) && row > 1) return false;
      const edgeDistance = Math.min(tile.x, tile.y, draft.size - 1 - tile.x, draft.size - 1 - tile.y);
      if (isPier && edgeDistance < OCEAN_MARGIN) return false;
    }
  }
  return true;
}

/** Counts gentle land behind the pier, where the ferry office and road will go. */
function landwardQuality(draft: IslandDraft, dock: DockPlan): number {
  let quality = 0;
  for (let row = -12; row <= 0; row++) {
    for (let column = -6; column <= 6; column++) {
      const tile = dockTile(dock, row, column);
      if (!draft.isLand(tile.x, tile.y)) quality -= 0.5;
      else quality += draft.terrainAt(tile.x, tile.y) === Terrain.Cliff ? -1.5 : 0.2;
    }
  }
  return quality;
}

/** Places every site and gives it a danger value and a name. Returns false when a place the story needs would not fit. */
export function chooseSites(draft: IslandDraft, plan: TerrainPlan, dock: DockPlan, rng: Rng): boolean {
  const dockSite = draft.addSite('ferry_dock', dockTile(dock, -3, 0), SITE_RADIUS.ferry_dock);
  if (!chooseTown(draft, dockSite, rng.fork('town'))) return false;
  if (!chooseLandmarks(draft, plan, dockSite, rng.fork('landmarks'))) return false;
  chooseOptionalSites(draft, dockSite, rng.fork('optional'));
  assignDanger(draft, dockSite);
  const namer = new PlaceNamer(rng.fork('site names'));
  for (const site of draft.sites) site.name = namer.nameSite(site.kind, draft.siteCharacters.get(site.id));
  return true;
}

/** Which part of the town plan to sample for fit, in town coordinates. */
interface TownSurvey {
  fromAlong: number;
  toAlong: number;
  fromAcross: number;
  toAcross: number;
}

const TOWN_SURVEYS: readonly TownSurvey[] = [
  { fromAlong: -MAIN_STREET_REACH - 3, toAlong: MAIN_STREET_REACH + 5, fromAcross: -CROSS_STREET_REACH, toAcross: CROSS_STREET_REACH },
  { fromAlong: CHURCH_FRONT_ALONG - 3, toAlong: CHURCH_FRONT_ALONG + 28, fromAcross: CEMETERY_ACROSS - 9, toAcross: -4 },
];
const SURVEY_STRIDE = 4;
/** Share of the surveyed ground that may be sea or lake, tried in turn. */
const WET_GROUND_ALLOWANCES = [0, 0.03, 0.07];

/** Finds level ground inland of the dock for the town, its church and its graveyard, facing the best way. */
function chooseTown(draft: IslandDraft, dock: Site, rng: Rng): boolean {
  const frame = findTownFrame(draft, dock, rng);
  if (!frame) return false;
  draft.town = chooseTownPlan(frame, rng);
  draft.addSite('village', frame.origin, SITE_RADIUS.village);
  draft.addSite('church', frame.tile(CHURCH_ALONG, CHURCH_ACROSS), SITE_RADIUS.church);
  draft.addSite('cemetery', frame.tile(CEMETERY_ALONG, CEMETERY_ACROSS), SITE_RADIUS.cemetery);
  return true;
}

/** The best-scoring lie for the town, settling for damper ground only when nothing drier will do. */
function findTownFrame(draft: IslandDraft, dock: Site, rng: Rng): Frame | null {
  const farthestUseful = DOCK_TO_TOWN + MAIN_STREET_REACH + 25;
  const frames: Frame[] = [];
  for (let y = OCEAN_MARGIN; y < draft.size - OCEAN_MARGIN; y += CANDIDATE_STRIDE) {
    for (let x = OCEAN_MARGIN; x < draft.size - OCEAN_MARGIN; x += CANDIDATE_STRIDE) {
      if (!draft.isLand(x, y) || distance({ x, y }, dock.centre) > farthestUseful) continue;
      frames.push(...framesAt({ x, y }).filter((frame) => distanceToRect(streetExtent(frame), dock.centre) >= DOCK_CLEARANCE));
    }
  }
  for (const wetAllowance of WET_GROUND_ALLOWANCES) {
    let bestFrame: Frame | null = null;
    let bestScore = -Infinity;
    for (const frame of frames) {
      const walk = Math.abs(distance(frame.tile(-MAIN_STREET_REACH, 0), dock.centre) - DOCK_TO_TOWN) * 1.5;
      const score = surveyTown(draft, frame, wetAllowance) - walk + rng.range(0, 10);
      if (score <= bestScore) continue;
      bestFrame = frame;
      bestScore = score;
    }
    if (bestFrame) return bestFrame;
  }
  return null;
}

/** The ground covered by Main Street and the cross streets. */
function streetExtent(frame: Frame): Rect {
  return frame.rect(-MAIN_STREET_REACH, -CROSS_STREET_REACH, MAIN_STREET_REACH * 2 + 2, CROSS_STREET_REACH * 2 + 2);
}

/** The eight ways a town can lie: four directions for Main Street, with the church on either side. */
function framesAt(origin: GridPoint): Frame[] {
  return Object.values(DIRECTION_VECTORS).flatMap((along) => [1, -1].map((side) =>
    new Frame(origin, along, { x: along.y * side || 0, y: along.x * side || 0 })));
}

/** Scores the ground under a town: level and dry is best. -Infinity when too much of it is water. */
function surveyTown(draft: IslandDraft, frame: Frame, wetAllowance: number): number {
  let sampleCount = 0;
  let wetCount = 0;
  let penalty = 0;
  let lowest = Infinity;
  let highest = -Infinity;
  for (const { fromAlong, toAlong, fromAcross, toAcross } of TOWN_SURVEYS) {
    for (let along = fromAlong; along <= toAlong; along += SURVEY_STRIDE) {
      for (let across = fromAcross; across <= toAcross; across += SURVEY_STRIDE) {
        sampleCount++;
        const tile = frame.tile(along, across);
        if (!draft.isLand(tile.x, tile.y) || draft.coastDistance[draft.index(tile.x, tile.y)]! < 3) {
          wetCount++;
          if (wetAllowance === 0) return -Infinity;
          continue;
        }
        const terrain = draft.terrainAt(tile.x, tile.y);
        if (terrain === Terrain.Cliff) penalty += 2;
        else if (terrain === Terrain.Marsh || terrain === Terrain.ShallowWater) penalty += 1;
        const height = draft.elevation[draft.index(tile.x, tile.y)]!;
        lowest = Math.min(lowest, height);
        highest = Math.max(highest, height);
      }
    }
  }
  if (wetCount > sampleCount * wetAllowance) return -Infinity;
  const reliefWeight = 7;
  return -penalty - wetCount * 6 - (highest - lowest) * reliefWeight;
}

/** Places everything the story needs beyond the town, most demanding first. False when something has no room. */
function chooseLandmarks(draft: IslandDraft, plan: TerrainPlan, dock: Site, rng: Rng): boolean {
  const heightAt = (tile: GridPoint): number => draft.elevation[draft.index(tile.x, tile.y)]!;
  const place = (request: SiteRequest): Site | null => placeSite(draft, rng, request, SPACING_ATTEMPTS);
  const middle = draft.size / 2;
  const church = draft.landmark('church');
  const village = draft.landmark('village');

  const lighthouse = place({
    kind: 'lighthouse', minimumCoastDistance: 5, maximumCoastDistance: 10, jitter: 3,
    // On the headland itself, whatever else has to give way.
    isAllowed: (tile) => Math.abs(angleBetween(Math.atan2(tile.y - middle, tile.x - middle), plan.headlandAngle)) < 0.3
      && distance(tile, draft.lakeCentre) > LAKE_NEIGHBOURHOOD,
    score: (tile) => (tile.x - middle) * Math.cos(plan.headlandAngle) + (tile.y - middle) * Math.sin(plan.headlandAngle),
  });
  const innerShrine = place({
    kind: 'marsh_shrine', minimumCoastDistance: 9, jitter: 2, radius: INNER_SHRINE_RADIUS,
    score: (tile) => -distance(tile, draft.marshCentre) * 2 + terrainShare(draft, tile, SITE_RADIUS.marsh_shrine, Terrain.Marsh) * 12,
  });
  if (!lighthouse || !innerShrine) return false;

  const townEnd = draft.town!.frame.tile(MAIN_STREET_REACH, 0);
  const home = place({
    kind: 'family_home', minimumCoastDistance: 13,
    score: (tile) => -Math.abs(distance(tile, townEnd) - TOWN_TO_HOME)
      - Math.max(0, MINIMUM_DOCK_TO_HOME - distance(tile, dock.centre)) * 1.5 + Math.min(heightAt(tile), 4) * 5,
  });
  if (!home) return false;
  const ritual = place({
    kind: 'ritual_site', minimumCoastDistance: 9,
    score: (tile) => Math.min(
      distance(tile, dock.centre), distance(tile, village.centre) * 1.2,
      distance(tile, home.centre) * 1.6, distance(tile, church.centre) * 1.5) + heightAt(tile) * 7,
  });
  const stones = place({
    kind: 'standing_stones', minimumCoastDistance: 8,
    score: (tile) => heightAt(tile) * 6 + distance(tile, dock.centre) * 0.1,
  });
  for (let shrine = 1; shrine < MARSH_SHRINE_COUNT; shrine++) {
    const outer = place({
      kind: 'marsh_shrine', minimumCoastDistance: 5, jitter: 5,
      isAllowed: (tile) => distance(tile, innerShrine.centre) >= OUTER_SHRINE_MINIMUM_DISTANCE,
      score: (tile) => -Math.abs(distance(tile, innerShrine.centre) - OUTER_SHRINE_DISTANCE)
        + terrainShare(draft, tile, SITE_RADIUS.marsh_shrine, Terrain.Marsh) * 25,
    });
    if (!outer) return false;
  }
  const wreck = place(optionalSiteRequest(draft, dock, 'shipwreck'));
  if (!ritual || !stones || !wreck) return false;
  const campRequest = optionalSiteRequest(draft, dock, 'fishing_camp');
  const camp = place({ ...campRequest, score: (tile) => campRequest.score(tile) - distance(tile, wreck.centre) * 0.6 });
  const radioTower = place({
    kind: 'radio_tower', minimumCoastDistance: 8,
    score: (tile) => heightAt(tile) * 4 + distance(tile, dock.centre) * 0.1 + loneliness(draft, tile) * 0.4,
  });
  return camp !== null && radioTower !== null;
}

function chooseOptionalSites(draft: IslandDraft, dock: Site, rng: Rng): void {
  const wantedCount = rng.int(MINIMUM_OPTIONAL_SITES, MAXIMUM_OPTIONAL_SITES);
  let placedCount = 0;
  const place = ({ kind, character }: SiteDraw, spacings: readonly number[]): boolean => {
    const request = optionalSiteRequest(draft, dock, kind);
    const site = placeSite(draft, rng, {
      ...request, score: (tile) => request.score(tile) + loneliness(draft, tile) * LONELINESS_WEIGHT,
    }, spacings);
    if (!site) return false;
    if (character) draft.siteCharacters.set(site.id, character);
    placedCount++;
    return true;
  };
  const roomySpacing = SPACING_ATTEMPTS.filter((spacing) => spacing >= TIGHTEST_OPTIONAL_SPACING);
  const skipped: SiteDraw[] = [];
  for (const draw of rng.shuffled(OPTIONAL_SITE_POOL)) {
    if (placedCount >= wantedCount) return;
    if (!place(draw, roomySpacing)) skipped.push(draw);
  }
  for (const draw of skipped) {
    if (placedCount >= MINIMUM_OPTIONAL_SITES) return;
    place(draw, SPACING_ATTEMPTS);
  }
}

/** Distance to the nearest existing site, up to the point where further makes no difference. */
function loneliness(draft: IslandDraft, tile: GridPoint): number {
  return draft.sites.reduce((nearest, site) => Math.min(nearest, distance(site.centre, tile)), LONELY_ENOUGH);
}

/** What ground each optional kind of site looks for. */
function optionalSiteRequest(draft: IslandDraft, dock: Site, kind: SiteKind): SiteRequest {
  const share = (tile: GridPoint, terrain: Terrain): number => terrainShare(draft, tile, SITE_RADIUS[kind], terrain);
  const fromDock = (tile: GridPoint): number => distance(tile, dock.centre);
  switch (kind) {
    case 'farm':
      return { kind, minimumCoastDistance: 9, jitter: 12, score: (tile) => share(tile, Terrain.Grass) * 40 };
    case 'shipwreck':
      return {
        // Far enough up the beach that there is always sand to walk on all the way round the hull.
        kind, minimumCoastDistance: 5, maximumCoastDistance: 9, jitter: 15,
        isAllowed: (tile) => distance(tile, draft.lakeCentre) > LAKE_NEIGHBOURHOOD && fromDock(tile) > 45 && hasRoomToBeach(draft, tile),
        score: (tile) => share(tile, Terrain.Beach) * 80 - share(tile, Terrain.Cliff) * 80 + fromDock(tile) * 0.3,
      };
    case 'fishing_camp':
      return {
        kind, minimumCoastDistance: 5, maximumCoastDistance: 7, jitter: 15,
        score: (tile) => share(tile, Terrain.Beach) * 60 - share(tile, Terrain.Cliff) * 80,
      };
    case 'quarry':
      return { kind, minimumCoastDistance: 9, jitter: 8, score: (tile) => (share(tile, Terrain.Rock) + share(tile, Terrain.Cliff)) * 60 };
    case 'marsh_shrine':
      return { kind, minimumCoastDistance: 6, jitter: 8, score: (tile) => share(tile, Terrain.Marsh) * 60 + fromDock(tile) * 0.1 };
    default:
      return { kind, minimumCoastDistance: 7, jitter: 14, score: (tile) => share(tile, Terrain.Forest) * 40 };
  }
}

/** True where a whole ship could lie one way or the other without her ends in the sea. */
function hasRoomToBeach(draft: IslandDraft, tile: GridPoint): boolean {
  const { length, breadth } = BEACHED_SHIP;
  return [rectAround(tile, length, breadth), rectAround(tile, breadth, length)].some((ground) => {
    let isDry = true;
    forEachTile(ground, (x, y) => {
      if (!draft.isLand(x, y) || draft.coastDistance[draft.index(x, y)]! < 2) isDry = false;
    });
    return isDry;
  });
}

/** Puts a site on the best-scoring tile that respects the spacing rules, loosening them if needed. */
function placeSite(draft: IslandDraft, rng: Rng, request: SiteRequest, spacings: readonly number[]): Site | null {
  const jitter = request.jitter ?? 6;
  for (const spacing of spacings) {
    let best: GridPoint | null = null;
    let bestScore = -Infinity;
    for (let y = OCEAN_MARGIN; y < draft.size - OCEAN_MARGIN; y += CANDIDATE_STRIDE) {
      for (let x = OCEAN_MARGIN; x < draft.size - OCEAN_MARGIN; x += CANDIDATE_STRIDE) {
        const tile = { x, y };
        if (!isSiteCandidate(draft, request, tile, spacing)) continue;
        const roughGround = terrainShare(draft, tile, SITE_RADIUS[request.kind], Terrain.Cliff) * 25
          + (request.kind === 'marsh_shrine' ? 0 : terrainShare(draft, tile, SITE_RADIUS[request.kind], Terrain.Marsh) * 20);
        const score = request.score(tile) - roughGround + rng.range(0, jitter);
        if (score > bestScore) {
          best = tile;
          bestScore = score;
        }
      }
    }
    if (best) return draft.addSite(request.kind, best, request.radius ?? SITE_RADIUS[request.kind]);
  }
  return null;
}

function isSiteCandidate(draft: IslandDraft, request: SiteRequest, tile: GridPoint, spacing: number): boolean {
  if (!draft.isLand(tile.x, tile.y)) return false;
  const fromCoast = draft.coastDistance[draft.index(tile.x, tile.y)]!;
  if (fromCoast < request.minimumCoastDistance * Math.max(spacing, 0.6)) return false;
  if (fromCoast > (request.maximumCoastDistance ?? Infinity)) return false;
  if (request.isAllowed && !request.isAllowed(tile)) return false;
  return draft.sites.every((site) => {
    const comfortable = site.radius + (request.radius ?? SITE_RADIUS[request.kind]) + GAP_BETWEEN_SITES;
    return distance(site.centre, tile) >= comfortable * spacing;
  });
}

/** Rough fraction (0..1) of the ground around a tile that is a given terrain, from a few samples. */
function terrainShare(draft: IslandDraft, centre: GridPoint, radius: number, terrain: Terrain): number {
  const spokes = 8;
  let matches = draft.terrainAt(centre.x, centre.y) === terrain ? 1 : 0;
  for (let spoke = 0; spoke < spokes; spoke++) {
    const angle = (spoke / spokes) * Math.PI * 2;
    for (const reach of [0.4, 0.8]) {
      const x = Math.round(centre.x + Math.cos(angle) * radius * reach);
      const y = Math.round(centre.y + Math.sin(angle) * radius * reach);
      if (draft.terrainAt(x, y) === terrain) matches++;
    }
  }
  return matches / (spokes * 2 + 1);
}

function assignDanger(draft: IslandDraft, dock: Site): void {
  const furthest = Math.max(...draft.sites.map((site) => distance(site.centre, dock.centre)));
  for (const site of draft.sites) {
    const remoteness = distance(site.centre, dock.centre) / furthest;
    const danger = BASE_DANGER + remoteness * DANGER_FROM_DISTANCE + DANGER_BY_KIND[site.kind];
    site.danger = site.kind === 'ritual_site' ? 1 : clamp(danger, 0, MAXIMUM_ORDINARY_DANGER);
  }
}

/** Marks which site each tile belongs to: the one whose centre is nearest relative to its size. */
export function markSiteTerritory(draft: IslandDraft): void {
  for (let y = 0; y < draft.size; y++) {
    for (let x = 0; x < draft.size; x++) {
      if (!draft.isLand(x, y) && draft.terrainAt(x, y) !== Terrain.Planks) continue;
      let closest = 1;
      for (const site of draft.sites) {
        const relativeDistance = distance(site.centre, { x, y }) / site.radius;
        if (relativeDistance > closest) continue;
        closest = relativeDistance;
        draft.siteAt[draft.index(x, y)] = site.id;
      }
    }
  }
  for (const building of draft.buildings) {
    const { x, y, w, h } = building.footprint;
    for (let row = y; row < y + h; row++) {
      for (let column = x; column < x + w; column++) draft.siteAt[draft.index(column, row)] = building.siteId;
    }
  }
}
