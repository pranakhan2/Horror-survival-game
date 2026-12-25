/** The steps of a quest that the player could be getting on with, and where. In a chapter these are all of one movement, and may be done in any order. */
import type { GridPoint } from '../../../core/grid';
import type { SimContext } from '../../context';
import { findSurvivor } from '../../queries';
import type { QuestObjective, QuestState } from '../../types';
import { questTrack } from './engine';

export interface OpenStep {
  objective: QuestObjective;
  /** Where it is to be done, if that is known. */
  siteId: number | null;
  /** Where to point on the map: at the person, if there is somebody to be spoken to, or else at the place. */
  place: GridPoint | null;
  /** How far off that is, in tiles; `Number.MAX_VALUE` if it is nowhere in particular. */
  distance: number;
}

/** The nearest first, and those with no place of their own last. Changes nothing. */
export function openStepsOf(ctx: SimContext, quest: QuestState): OpenStep[] {
  if (quest.status !== 'active') return [];
  const track = questTrack(ctx, quest);
  const { tile } = ctx.state.player;
  const steps = quest.objectives.flatMap((objective, index): OpenStep[] => {
    if (objective.hidden || objective.done) return [];
    const siteId = track.length > 0 ? track[index]?.siteId ?? null : quest.markerSiteId;
    const place = placeOf(ctx, objective, siteId);
    return [{ objective, siteId, place, distance: place ? Math.hypot(place.x - tile.x, place.y - tile.y) : Number.MAX_VALUE }];
  });
  return steps.sort((one, other) => one.distance - other.distance);
}

function placeOf({ island, state }: SimContext, { kind, targetId }: QuestObjective, siteId: number | null): GridPoint | null {
  const person = kind === 'talk_to' || kind === 'deliver_item' ? findSurvivor(state, targetId ?? -1) : undefined;
  if (person && person.status !== 'stranger') return person.tile;
  return siteId === null ? null : island.sites[siteId]?.centre ?? null;
}
