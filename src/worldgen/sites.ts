/**
 * Decides where the island's places are: the dock first, then the story's landmarks,
 * then a seeded handful of optional sites, each in ground that suits it.
 */
import { DIRECTION_VECTORS, GridPoint, chebyshevDistance, distance } from '../core/grid';
import type { Rng } from '../core/rng';
import { Site, SiteKind, Terrain } from '../world/types';
import { DockPlan, IslandDraft } from './draft';
import { clamp } from './noise';
import { PlaceNamer } from './names';
import { OCEAN_MARGIN, TerrainPlan } from './terrain';

/** How far the pier reaches out from the shore, in tiles. */
export const PIER_LENGTH = 12;
/** Pier columns, measured from its centre line towards the ferry's side. */
export const PIER_FIRST_COLUMN = -1;
export const PIER_LAST_COLUMN = 2;
/** Open water needed for the ferry, measured from the shore and the pier's centre line. */
const BERTH_FIRST_ROW = 2;
const BERTH_LAST_ROW = 18;
const BERTH_LAST_COLUMN = 9;

/** Approximate reach of each kind of site, in tiles. */
const SITE_RADIUS: Record<SiteKind, number> = {
  ferry_dock: 13, village: 19, family_home: 15, church: 9, cemetery: 8, lighthouse: 7, ritual_site: 10,
  farm: 13, cabin: 7, radio_tower: 8, shipwreck: 8, quarry: 10, fishing_camp: 8, standing_stones: 8,
  campsite: 7, marsh_shrine: 6,
};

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
const DOCK_TO_VILLAGE = 34;
const VILLAGE_TO_CHURCH = 29;
const CHURCH_TO_CEMETERY = 16;
/** A cemetery centre this far (king-moves) from the church's cannot overlap the building. */
const CEMETERY_CLEARANCE = 14;

const OPTIONAL_SITE_POOL: readonly SiteKind[] = [
  'farm', 'farm', 'cabin', 'cabin', 'shipwreck', 'quarry', 'fishing_camp', 'campsite', 'marsh_shrine',
];
const MINIMUM_OPTIONAL_SITES = 5;
const MAXIMUM_OPTIONAL_SITES = 8;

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
  /** A site this one may sit right beside. */
  adjoins?: Site;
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

/** Places every site and gives it a danger value and a name. */
export function chooseSites(draft: IslandDraft, plan: TerrainPlan, dock: DockPlan, rng: Rng): void {
  const dockSite = draft.addSite('ferry_dock', dockTile(dock, -3, 0), SITE_RADIUS.ferry_dock);
  chooseLandmarks(draft, plan, dockSite, rng.fork('landmarks'));
  chooseOptionalSites(draft, dockSite, rng.fork('optional'));
  assignDanger(draft, dockSite);
  const namer = new PlaceNamer(rng.fork('site names'));
  for (const site of draft.sites) site.name = namer.nameSite(site.kind);
}

function chooseLandmarks(draft: IslandDraft, plan: TerrainPlan, dock: Site, rng: Rng): void {
  const heightAt = (tile: GridPoint): number => draft.elevation[draft.index(tile.x, tile.y)]!;
  const place = (request: SiteRequest): Site => placeSite(draft, rng, request, SPACING_ATTEMPTS)
    ?? draft.addSite(request.kind, { x: draft.size / 2, y: draft.size / 2 }, SITE_RADIUS[request.kind]);

  const village = place({
    kind: 'village', minimumCoastDistance: 12,
    score: (tile) => -Math.abs(distance(tile, dock.centre) - DOCK_TO_VILLAGE) * 1.5,
  });
  const home = place({
    kind: 'family_home', minimumCoastDistance: 13,
    score: (tile) => distance(tile, dock.centre) + Math.min(heightAt(tile), 4) * 4,
  });
  const church = place({
    kind: 'church', minimumCoastDistance: 10,
    score: (tile) => -Math.abs(distance(tile, village.centre) - VILLAGE_TO_CHURCH) - distance(tile, home.centre) * 0.3,
  });
  place({
    kind: 'cemetery', minimumCoastDistance: 9, adjoins: church, jitter: 4,
    isAllowed: (tile) => chebyshevDistance(tile, church.centre) >= CEMETERY_CLEARANCE,
    score: (tile) => -Math.abs(distance(tile, church.centre) - CHURCH_TO_CEMETERY) * 4,
  });
  const middle = draft.size / 2;
  place({
    kind: 'lighthouse', minimumCoastDistance: 5, maximumCoastDistance: 9, jitter: 3,
    score: (tile) => (tile.x - middle) * Math.cos(plan.headlandAngle) + (tile.y - middle) * Math.sin(plan.headlandAngle),
  });
  place({
    kind: 'ritual_site', minimumCoastDistance: 9,
    score: (tile) => Math.min(distance(tile, dock.centre), distance(tile, village.centre) * 1.3, distance(tile, home.centre) * 1.6)
      + heightAt(tile) * 7,
  });
  place({
    kind: 'standing_stones', minimumCoastDistance: 8,
    score: (tile) => heightAt(tile) * 5 + distance(tile, dock.centre) * 0.1,
  });
  place({
    kind: 'radio_tower', minimumCoastDistance: 8,
    score: (tile) => heightAt(tile) * 4 + distance(tile, dock.centre) * 0.1,
  });
}

function chooseOptionalSites(draft: IslandDraft, dock: Site, rng: Rng): void {
  const wantedCount = rng.int(MINIMUM_OPTIONAL_SITES, MAXIMUM_OPTIONAL_SITES);
  let placedCount = 0;
  const skipped: SiteKind[] = [];
  const roomySpacing = SPACING_ATTEMPTS.filter((spacing) => spacing >= TIGHTEST_OPTIONAL_SPACING);
  for (const kind of rng.shuffled(OPTIONAL_SITE_POOL)) {
    if (placedCount >= wantedCount) return;
    if (placeSite(draft, rng, optionalSiteRequest(draft, dock, kind), roomySpacing)) placedCount++;
    else skipped.push(kind);
  }
  for (const kind of skipped) {
    if (placedCount >= MINIMUM_OPTIONAL_SITES) return;
    if (placeSite(draft, rng, optionalSiteRequest(draft, dock, kind), SPACING_ATTEMPTS)) placedCount++;
  }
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
        kind, minimumCoastDistance: 2, maximumCoastDistance: 3, jitter: 15,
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

/** Puts a site on the best-scoring tile that respects the spacing rules, loosening them if needed. */
function placeSite(draft: IslandDraft, rng: Rng, request: SiteRequest, spacings: readonly number[]): Site | null {
  const jitter = request.jitter ?? 6;
  for (const spacing of spacings) {
    let best: GridPoint | null = null;
    let bestScore = -Infinity;
    for (let y = OCEAN_MARGIN; y < draft.size - OCEAN_MARGIN; y += 2) {
      for (let x = OCEAN_MARGIN; x < draft.size - OCEAN_MARGIN; x += 2) {
        const tile = { x, y };
        if (!isSiteCandidate(draft, request, tile, spacing)) continue;
        const roughGround = terrainShare(draft, tile, SITE_RADIUS[request.kind], Terrain.Cliff) * 25;
        const score = request.score(tile) - roughGround + rng.range(0, jitter);
        if (score > bestScore) {
          best = tile;
          bestScore = score;
        }
      }
    }
    if (best) return draft.addSite(request.kind, best, SITE_RADIUS[request.kind]);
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
    if (site === request.adjoins) return true;
    const comfortable = site.radius + SITE_RADIUS[request.kind] + GAP_BETWEEN_SITES;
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
