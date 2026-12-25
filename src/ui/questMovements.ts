/**
 * Divides a long quest into its movements, so that the journal can show the part the player is in
 * and fold the rest away. A chapter begins with asking about elsewhere, goes on at the one place
 * it is about, and ends with what comes of it once the piece of the seal is in hand.
 */
import type { QuestObjective, QuestState } from '../sim/types';
import type { IslandData } from '../world/types';

export interface Movement {
  /** Left out where the quest is short enough to be read as one list. */
  heading?: string;
  objectives: readonly QuestObjective[];
}

/** A quest with no more steps than this is shown as it stands. */
const LONGEST_PLAIN_QUEST = 8;

export function isLongQuest({ objectives }: QuestState): boolean {
  return objectives.length > LONGEST_PLAIN_QUEST;
}

/** The movements the player has come to, each with the steps he knows of. Whatever is still to come is left out altogether. */
export function knownMovements(quest: QuestState, island: IslandData): Movement[] {
  return movementsOf(quest, island)
    .map(({ heading, objectives }) => ({ heading, objectives: objectives.filter(({ hidden }) => !hidden) }))
    .filter(({ objectives }) => objectives.length > 0);
}

function movementsOf(quest: QuestState, island: IslandData): Movement[] {
  const { objectives } = quest;
  if (!isLongQuest(quest)) return [{ objectives }];
  const sites = objectives.map((objective) => siteOf(objective, island));
  const place = mostFrequent(sites);
  if (place === null) return [{ objectives }];
  const arrival = sites.indexOf(place);
  const homecoming = firstStepAfterThePiece(objectives);
  return [
    { heading: 'Finding out more', objectives: objectives.slice(0, arrival) },
    { heading: island.sites[place]!.name, objectives: objectives.slice(arrival, homecoming) },
    { heading: 'What came of it', objectives: objectives.slice(homecoming) },
  ];
}

/** Where a step is done, if it is done at some particular thing. */
function siteOf({ kind, targetId }: QuestObjective, island: IslandData): number | null {
  const isAtSomething = kind === 'use_device' || kind === 'search_container';
  return isAtSomething && targetId !== undefined ? island.interactables[targetId]?.siteId ?? null : null;
}

function mostFrequent(sites: readonly (number | null)[]): number | null {
  const counts = new Map<number, number>();
  for (const site of sites) if (site !== null) counts.set(site, (counts.get(site) ?? 0) + 1);
  const [first] = [...counts].sort((a, b) => b[1] - a[1]);
  return first?.[0] ?? null;
}

/** The piece lies behind whatever guards the place, so it is what is searched for next after that. */
function firstStepAfterThePiece(objectives: readonly QuestObjective[]): number {
  const guardian = objectives.map(({ kind }) => kind).lastIndexOf('kill_monsters');
  return guardian >= 0 && objectives[guardian + 1]?.kind === 'search_container' ? guardian + 2 : objectives.length;
}
