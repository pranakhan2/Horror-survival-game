/** The steps of a quest that the player could be getting on with. In a long chapter there may be eight at once, to be done in any order. */
import type { GridPoint } from '../core/grid';
import type { SimContext } from '../sim/context';
import { findSurvivor } from '../sim/queries';
import { questTrack } from '../sim/story/quests/engine';
import type { QuestObjective, QuestState } from '../sim/types';

export interface OpenStep {
  objective: QuestObjective;
  /** Where it is to be done, if that is known. */
  siteId: number | null;
  /** Where to point on the map: at the person, if there is somebody to be spoken to, or else at the place. */
  place: GridPoint | null;
  /** How far off that is, in tiles; without end if it is nowhere in particular. */
  distance: number;
}

/** The nearest first, and those with no place of their own last. */
export function openStepsOf(context: SimContext, quest: QuestState): OpenStep[] {
  if (quest.status !== 'active') return [];
  const track = questTrack(context, quest);
  const { tile } = context.state.player;
  const steps = quest.objectives.flatMap((objective, index): OpenStep[] => {
    if (objective.hidden || objective.done) return [];
    const siteId = track.length > 0 ? track[index]?.siteId ?? null : quest.markerSiteId;
    const place = placeOf(context, objective, siteId);
    return [{ objective, siteId, place, distance: place ? Math.hypot(place.x - tile.x, place.y - tile.y) : Number.MAX_VALUE }];
  });
  return steps.sort((one, other) => one.distance - other.distance);
}

function placeOf({ island, state }: SimContext, { kind, targetId }: QuestObjective, siteId: number | null): GridPoint | null {
  const person = kind === 'talk_to' || kind === 'deliver_item' ? findSurvivor(state, targetId ?? -1) : undefined;
  if (person && person.status !== 'stranger') return person.tile;
  return siteId === null ? null : island.sites[siteId]?.centre ?? null;
}

/** How much nearer another step must be, in tiles, before it is spoken of instead of the last one: the words should not change with every turn of the road. */
const WORTH_CHANGING_FOR = 8;

/** The step to put before the player, given the one he was shown last. */
export function stepToShow(steps: readonly OpenStep[], shownLast: QuestObjective | null): OpenStep | undefined {
  const [nearest] = steps;
  const last = steps.find(({ objective }) => objective === shownLast);
  return last && nearest && last.distance - nearest.distance < WORTH_CHANGING_FOR ? last : nearest;
}

/** "and 3 more", or nothing. */
export function andMore(count: number): string {
  return count > 0 ? `and ${count} more` : '';
}
