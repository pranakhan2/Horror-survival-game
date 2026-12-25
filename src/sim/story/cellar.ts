/** The room at the house that the uncle kept locked: the search for its key, and what he had in there. */
import { CELLAR_FOUND, CELLAR_QUEST } from '../../content/story/actThree';
import type { InnerDoor } from '../../world/types';
import type { SimContext } from '../context';
import { openInnerDoor } from '../gameplay';
import { isInnerDoorOpen } from '../queries';
import { showCard } from './cards';
import { siteHolding } from './chapters/steps';
import { dealOf } from './deal';
import { writeJournal } from './journal';
import { fill, siteName, worldSlots } from './phrases';
import { siteById } from './places';
import { findQuest, objective, setStepProgress, startQuest } from './quests/engine';
import { storyQuest } from './quests/storyQuest';
import { setMark } from './scenes/marks';
import { learnNext } from './truth/evidence';

function lockedRoom(ctx: SimContext): InnerDoor | undefined {
  return ctx.island.innerDoors.find((door) => door.buildingId === ctx.island.familyHomeBuildingId && door.keyItem !== null);
}

/** Opens the room as the key would, for the debug tools. */
export function openLockedRoom(ctx: SimContext): void {
  const door = lockedRoom(ctx);
  if (door) openInnerDoor(ctx, door.id);
}

/** Begins once the player has something behind him and may be glad of a reason to go home. */
export function startCellarQuest(ctx: SimContext): void {
  const door = lockedRoom(ctx);
  const keySiteId = door?.keyItem ? siteHolding(ctx, door.keyItem) : null;
  if (!door?.keyItem || keySiteId === null || isInnerDoorOpen(ctx.state, door.id) || findQuest(ctx, 'main:cellar')) return;
  const slots = { ...worldSlots(ctx), keySite: siteName(siteById(ctx, keySiteId)) };
  startQuest(ctx, storyQuest('main:cellar', {
    title: CELLAR_QUEST.title, description: fill(CELLAR_QUEST.description, slots), done: CELLAR_QUEST.done,
    steps: [
      { id: 'key', siteId: keySiteId, objective: objective('acquire_item', fill(CELLAR_QUEST.key, slots), { item: door.keyItem }) },
      { id: 'open', siteId: ctx.island.landmarks.familyHome, objective: objective('use_device', fill(CELLAR_QUEST.open, slots)) },
    ],
  }));
}

/** A room door has been opened somewhere: if it was that one, the player sees what his uncle had hoped for. */
export function onInnerDoorOpened(ctx: SimContext, innerDoorId: number): void {
  if (lockedRoom(ctx)?.id !== innerDoorId) return;
  const card = CELLAR_FOUND[dealOf(ctx).truth.hope];
  setMark(ctx, 'cellar_opened');
  showCard(ctx, 'cellar', card);
  writeJournal(ctx, 'event', card.title, card.text);
  learnNext(ctx, 'hope');
  const quest = findQuest(ctx, 'main:cellar');
  if (!quest) return;
  setStepProgress(ctx, quest, 'key', 1);
  setStepProgress(ctx, quest, 'open', 1);
}
