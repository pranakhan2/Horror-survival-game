/**
 * Island generation: turns a seed string into a complete, playable `IslandData`.
 *
 * The steps run in a fixed order (terrain, sites, layouts, roads, dressing, interiors,
 * scenery, secrets, repair, population). Each draws from its own forked random stream,
 * so changing one step disturbs the others as little as possible.
 */
import { Rng } from '../core/rng';
import { IslandData } from '../world/types';
import { dressSites } from './dressing';
import { IslandDraft } from './draft';
import { furnishBuildings } from './interiors';
import { LayoutResult, RUNE_STONE_COUNT, layOutSites } from './layouts';
import { PlaceNamer } from './names';
import { populateIsland } from './population';
import { repairAccess } from './repair';
import { gradeLand } from './grading';
import { layRoads } from './roads';
import { growScenery, thinScenery } from './scenery';
import { hideSecrets } from './secrets';
import { chooseDock, chooseSites, markSiteTerritory } from './sites';
import { sculptTerrain } from './terrain';
import { findIslandProblems } from './validate';

/** Each attempt redraws the whole island, so failures are independent and a run of them is vanishingly rare. */
const MAXIMUM_ATTEMPTS = 40;

/**
 * Builds the island for a seed. The same seed always gives the same island. Attempts that
 * break one of the game's rules are discarded and redrawn; should every attempt have some
 * flaw, the least flawed island is returned.
 */
export function generateIsland(seed: string): IslandData {
  let best: { island: IslandData; problemCount: number } | null = null;
  for (let attempt = 0; attempt < MAXIMUM_ATTEMPTS; attempt++) {
    const island = attemptIsland(seed, new Rng(`${seed}/island/${attempt}`));
    if (!island) continue;
    const problemCount = findIslandProblems(island).length;
    if (problemCount === 0) return island;
    if (!best || problemCount < best.problemCount) best = { island, problemCount };
  }
  if (!best) throw new Error(`No island could be generated for seed "${seed}"`);
  return best.island;
}

/** Draws one island, or returns null when a landmark could not be fitted at all. */
function attemptIsland(seed: string, rng: Rng): IslandData | null {
  const draft = new IslandDraft();
  const terrainPlan = sculptTerrain(draft, rng.fork('terrain'));
  const dock = chooseDock(draft, terrainPlan, rng.fork('dock'));
  if (!dock) return null;
  if (!chooseSites(draft, terrainPlan, dock, rng.fork('sites'))) return null;
  const layout = layOutSites(draft, dock, rng.fork('layouts'));
  if (!layout) return null;
  if (!layRoads(draft, rng.fork('roads'))) return null;
  gradeLand(draft);
  markSiteTerritory(draft);
  furnishBuildings(draft, rng.fork('interiors'));
  dressSites(draft, layout.enclosures, rng.fork('dressing'));
  if (!hideSecrets(draft, rng.fork('secrets'))) return null;
  growScenery(draft, rng.fork('scenery'));
  repairAccess(draft, layout.playerStart);
  thinScenery(draft, rng.fork('thinning'));
  populateIsland(draft, layout.playerStart, draft.buildings[layout.familyHomeBuildingId]!, rng.fork('population'));
  return finishIsland(seed, draft, layout, rng.fork('finish'));
}

function finishIsland(seed: string, draft: IslandDraft, layout: LayoutResult, rng: Rng): IslandData {
  const { size, elevation, terrain, blocked, opaque, siteAt, buildingAt } = draft;
  const { sites, buildings, props, interactables, monsterSpawns, survivorSpawns, buildPlots } = draft;
  return {
    seed, size,
    name: new PlaceNamer(rng).nameIsland(),
    elevation, terrain, blocked, opaque, siteAt, buildingAt,
    sites, buildings, props, interactables, monsterSpawns, survivorSpawns, buildPlots,
    landmarks: {
      ferryDock: draft.landmark('ferry_dock').id,
      village: draft.landmark('village').id,
      familyHome: draft.landmark('family_home').id,
      church: draft.landmark('church').id,
      cemetery: draft.landmark('cemetery').id,
      lighthouse: draft.landmark('lighthouse').id,
      ritualSite: draft.landmark('ritual_site').id,
      standingStones: draft.landmark('standing_stones').id,
      radioTower: draft.landmark('radio_tower').id,
    },
    familyHomeBuildingId: layout.familyHomeBuildingId,
    playerStart: layout.playerStart,
    playerCar: layout.playerCar,
    innerDoors: [],
    ferryBerth: layout.ferryBerth,
    runeOrder: rng.shuffled(Array.from({ length: RUNE_STONE_COUNT }, (_, glyph) => glyph)),
  };
}
