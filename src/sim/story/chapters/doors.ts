/**
 * The sealed rooms at the chapters' places: each gives way when the step that opens it is
 * done, and whatever the chapter needs next is never left shut in behind one.
 */
import { SEALED_DOOR_LINES, WAY_IS_OPEN } from '../../../content/text/chapterText';
import type { SimContext } from '../../context';
import { openInnerDoor } from '../../gameplay';
import { isInnerDoorOpen } from '../../queries';
import type { QuestState } from '../../types';
import { currentObjective, currentStepId } from '../quests/engine';
import { doorsBefore, storyDoorsAt } from '../rooms';
import { doorsOpenBefore } from './curioClaims';
import { Ground, chapterLayouts } from './layout';
import { tellingOf } from './telling';

/** Opens as many of the place's sealed rooms as the chapter has earned by the step it has reached. */
export function openEarnedDoors(ctx: SimContext, ground: Ground, quest: QuestState): void {
  const { steps } = tellingOf(ctx, ground.id);
  const current = currentStepId(ctx, quest);
  const index = steps.findIndex((step) => step.id === current);
  const doors = storyDoorsAt(ctx.island, [ground.place.id, ground.pieceSite.id]);
  // Nothing shuts the guardian away: by then the whole place is open.
  const earned = index < 0 ? 0 : doorsOpenBefore(ctx.island, ground, steps, index);
  for (const door of doors.slice(0, earned)) openQuietly(ctx, door.id);
  clearTheWay(ctx, quest);
}

/** If the thing the chapter now asks for lies behind a sealed door, the door is found standing open. */
function clearTheWay(ctx: SimContext, quest: QuestState): void {
  const step = currentObjective(quest);
  if (!step || !['use_device', 'search_container'].includes(step.kind) || step.targetId === undefined) return;
  const target = ctx.island.interactables[step.targetId];
  if (target) for (const door of doorsBefore(ctx.island, target)) openQuietly(ctx, door.id);
}

function openQuietly(ctx: SimContext, doorId: number): void {
  if (isInnerDoorOpen(ctx.state, doorId)) return;
  if (openInnerDoor(ctx, doorId)) ctx.events.emit('log', { text: WAY_IS_OPEN, tone: 'eerie' });
}

/** What the player is told at a sealed door of a chapter's; null for any other. */
export function sealedDoorReason(ctx: SimContext, innerDoorId: number): string | null {
  const door = ctx.island.innerDoors[innerDoorId];
  if (!door?.storyLocked) return null;
  const ground = chapterLayouts(ctx.island).find(({ place, pieceSite }) =>
    [place.id, pieceSite.id].includes(ctx.island.buildings[door.buildingId]!.siteId));
  return ground ? SEALED_DOOR_LINES[ground.id] : null;
}
