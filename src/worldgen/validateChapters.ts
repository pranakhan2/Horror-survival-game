/**
 * Checks that the four pieces of the seal lie where docs/PACING.md puts them, each with
 * its chain of keys and clues in the right places.
 */
import { distance } from '../core/grid';
import type { ItemId } from '../content/ids';
import { hasReachableNeighbour } from './repair';
import { findTilesBeforeStory } from './validateRooms';
import { Building, ContainerSpot, IslandData, NoteSpot, Site } from '../world/types';

export const CHAPTER_COUNT = 4;
const MINIMUM_CHAPEL_CLUES = 3;
const MINIMUM_WRECK_CLUES = 3;

/** Lists everything wrong with the four chapters. */
export function checkChapters(island: IslandData): string[] {
  const holders = holdersOf(island, 'ritual_fragment');
  const holderAt = (siteId: number): ContainerSpot | undefined => holders.find((spot) => spot.siteId === siteId);
  const problems: string[] = [];
  const expect = (isRight: boolean, problem: string): void => { if (!isRight) problems.push(problem); };

  const { church, cemetery, lighthouse, village } = island.landmarks;
  const crypt = holderAt(church) ?? holderAt(cemetery);
  expect(crypt?.lock?.type === 'code', 'the vault chest must hold a fragment under a code lock');
  if (crypt) {
    const clues = cluesFor(island, crypt);
    expect(clues.length >= MINIMUM_CHAPEL_CLUES, 'too few verses for the crypt chest');
    expect(clues.every((clue) => clue.siteId === church || clue.siteId === cemetery), 'a verse is far from the chapel');
  }
  expect(holdersOf(island, 'church_key').every((spot) => spot.siteId === village), 'the church key is not in the village');
  expect(holdersOf(island, 'cellar_key').every((spot) => buildingOf(island, spot)?.kind === 'church'), 'the crypt key is not in the church');

  expect(isSealed(island, crypt), 'the crypt vault is not behind a door of the story\'s');

  const lamp = holderAt(lighthouse);
  expect(lamp !== undefined && buildingOf(island, lamp)?.kind === 'lighthouse', 'no fragment inside the lighthouse');
  expect(holdersOf(island, 'lighthouse_key').every((spot) => buildingOf(island, spot)?.kind !== 'lighthouse'),
    'the lighthouse key is locked in the lighthouse');

  const wreck = island.sites.find((site) => site.kind === 'shipwreck');
  const camp = island.sites.some((site) => site.kind === 'fishing_camp');
  const wreckSafe = wreck && holderAt(wreck.id);
  expect(camp, 'no fishing camp');
  expect(wreckSafe?.kind === 'safe' && wreckSafe.lock?.type === 'code', 'no locked safe with a fragment at the wreck');
  if (wreckSafe) expect(cluesFor(island, wreckSafe).length >= MINIMUM_WRECK_CLUES, 'too few log pages for the wreck');

  expect(isSealed(island, wreckSafe), 'the captain\'s cabin is not behind a jammed bulkhead');

  const shrine = holders.map((spot) => island.sites[spot.siteId]!).find((site) => site.kind === 'marsh_shrine');
  expect(shrine !== undefined && holderAt(shrine.id)?.kind === 'offering_bowl', 'no offering bowl with a fragment in the marsh');
  expect(isSealed(island, shrine && holderAt(shrine.id)), 'the inmost shrine has no gate');
  return [...problems, ...checkGuards(island, wreck, shrine)];
}

/** Each chapter has its own kind of creature about. */
function checkGuards(island: IslandData, wreck: Site | undefined, shrine: Site | undefined): string[] {
  const countNear = (kind: IslandData['monsterSpawns'][number]['kind'], site: Site | undefined, reach: number): number =>
    (site ? island.monsterSpawns.filter((spawn) => spawn.kind === kind && distance(spawn.tile, site.centre) <= reach).length : 0);
  const problems: string[] = [];
  if (countNear('gaunt_hound', island.sites[island.landmarks.cemetery], 14) < 2) problems.push('too few ghouls at the cemetery');
  if (countNear('fogwalker', wreck, 18) < 3) problems.push('too few of the Changed at the wreck');
  if (countNear('mire_lurker', shrine, 34) < 3) problems.push('too few lurkers in the marsh');
  if (countNear('whisperer', shrine, 17) < 1) problems.push('no whisperer near the inner shrine');
  if (countNear('tide_horror', island.sites[island.landmarks.lighthouse], 24) < 1) problems.push('no Deep One below the lighthouse');
  return problems;
}

/** True for something that can be reached, but not until the story has opened a door. */
function isSealed(island: IslandData, spot: ContainerSpot | undefined): boolean {
  if (!spot) return false;
  return !hasReachableNeighbour(findTilesBeforeStory(island), island.size, spot.tile);
}

function holdersOf(island: IslandData, item: ItemId): ContainerSpot[] {
  return island.interactables.filter((spot): spot is ContainerSpot =>
    spot.type === 'container' && spot.guaranteed.some((entry) => entry.item === item));
}

function cluesFor(island: IslandData, container: ContainerSpot): NoteSpot[] {
  return island.interactables.filter((spot): spot is NoteSpot => spot.type === 'note' && spot.revealsCodeFor === container.id);
}

function buildingOf(island: IslandData, spot: ContainerSpot): Building | undefined {
  return spot.buildingId === null ? undefined : island.buildings[spot.buildingId];
}
