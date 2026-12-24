/**
 * Decisions put to the player at certain devices, as plain buttons: what is on
 * offer where he stands, and what comes of it.
 */
import { CHOICE_LABELS, CHOICE_REFUSALS, HIEROPHANT_STANDS, SHRINE_CLEANSED, SHRINE_ROBBED } from '../../content/text/storyText';
import type { ItemStack } from '../../content/defs';
import type { DeviceSpot } from '../../world/types';
import type { SimContext } from '../context';
import { spawnMonster } from '../gameplay/monsters';
import { countItem, hasItems } from '../inventory';
import { livingMonsters } from '../queries';
import { activate, hierophantBars, isActivated } from './devices';
import { IntentResult, OK, changeSanity, giveItems, refuse, takeFromPack } from './effects';
import { endAsEscape, endAsSeal, endAsSea } from './endings';
import { FLAGS, flagFor, flagNumber, flagSet } from './flags';
import { writeJournal } from './journal';
import { showCard } from './mainStory';
import { deviceById, isWithinReach } from './places';
import { household } from './survivors';
import { DEVICE_REACH, FRAGMENTS_NEEDED, JOIN_THE_FOG_SANITY, SANITY } from './tuning';

export interface StoryChoice {
  id: string;
  label: string;
  description: string;
}
type ChoiceId = keyof typeof CHOICE_LABELS;

/** What closes a shrine: a ward ready made, or the makings of one. */
const CLEANSING_KITS: readonly (readonly ItemStack[])[] = [
  [{ item: 'salt_ward', quantity: 1 }], [{ item: 'salt', quantity: 1 }, { item: 'candle', quantity: 1 }],
];

/** The decisions open to the player at the device they last used and are still beside. Empty when there are none. */
export function availableStoryChoices(ctx: SimContext): StoryChoice[] {
  return openChoices(ctx).map((id) => ({ id, ...CHOICE_LABELS[id] }));
}

function openChoices(ctx: SimContext): ChoiceId[] {
  const device = activeDevice(ctx);
  if (!device || ctx.state.combat || ctx.state.ending) return [];
  const possible: Partial<Record<DeviceSpot['kind'], readonly ChoiceId[]>> = {
    ritual_altar: ['perform_ritual', 'face_hierophant', 'accept_fog'],
    ferry_ramp: ['leave_with_residents', 'leave_alone'],
    shrine: ['cleanse_shrine', 'take_offering'],
  };
  return (possible[device.kind] ?? []).filter((id) => refusalFor(ctx, id, device) === null);
}

/** Carries out one of the choices on offer. */
export function chooseStoryChoice(ctx: SimContext, id: string): IntentResult {
  switch (id) {
    case 'perform_ritual': return performRitual(ctx);
    case 'face_hierophant': return faceHierophant(ctx);
    case 'accept_fog': return acceptTheFog(ctx);
    case 'leave_with_residents': return confirmLeaveIsland(ctx, true);
    case 'leave_alone': return confirmLeaveIsland(ctx, false);
    case 'cleanse_shrine': return cleanseShrine(ctx);
    case 'take_offering': return takeOffering(ctx);
    default: return refuse('There is nothing like that to be done here.');
  }
}

/** Lays the four pieces and speaks the line: the seal ending. */
export function performRitual(ctx: SimContext): IntentResult {
  return attempt(ctx, 'perform_ritual', 'ritual_altar', () => {
    takeFromPack(ctx, [{ item: 'ritual_fragment', quantity: FRAGMENTS_NEEDED }]);
    endAsSeal(ctx);
  });
}

/** Draws the Unravelled down out of the gate to be fought, with whatever acolytes still attend him. */
export function faceHierophant(ctx: SimContext): IntentResult {
  return attempt(ctx, 'face_hierophant', 'ritual_altar', (altar) => {
    for (const monster of livingMonsters(ctx.state)) {
      if (monster.kind === 'unraveled' && !monster.isHallucination) monster.mood = 'stalking';
    }
    spawnMonster(ctx, 'thrall', { x: altar.tile.x + 5, y: altar.tile.y + 2 }, { mood: 'stalking', siteId: altar.siteId });
    showCard(ctx, 'hierophant_rises', HIEROPHANT_STANDS);
  });
}

/** Finishes the hymn as the Order wished: the sea ending. Only a mind far gone can want it. */
export function acceptTheFog(ctx: SimContext): IntentResult {
  return attempt(ctx, 'accept_fog', 'ritual_altar', () => endAsSea(ctx));
}

/** Boards the ferry, with the household or without: the escape ending. */
export function confirmLeaveIsland(ctx: SimContext, withResidents = true): IntentResult {
  const wanted: ChoiceId = withResidents && household(ctx).length > 0 ? 'leave_with_residents' : 'leave_alone';
  return attempt(ctx, wanted, 'ferry_ramp', () => endAsEscape(ctx, withResidents));
}

export function cleanseShrine(ctx: SimContext): IntentResult {
  return attempt(ctx, 'cleanse_shrine', 'shrine', (shrine) => {
    takeFromPack(ctx, cleansingKit(ctx)!);
    ctx.state.flags[flagFor.shrineCleansed(shrine.siteId)] = true;
    changeSanity(ctx, SANITY.shrineCleansed);
    writeJournal(ctx, 'event', SHRINE_CLEANSED.title, SHRINE_CLEANSED.text);
    showCard(ctx, 'shrine_cleansed', SHRINE_CLEANSED);
    activate(ctx, shrine);
  });
}

export function takeOffering(ctx: SimContext): IntentResult {
  return attempt(ctx, 'take_offering', 'shrine', (shrine) => {
    ctx.state.flags[offeringFlag(shrine)] = true;
    const extra = ctx.rng.pick<ItemStack>([{ item: 'laudanum', quantity: 1 }, { item: 'medicine', quantity: 1 }, { item: 'salt_ward', quantity: 1 }]);
    giveItems(ctx, [{ item: 'keepsake', quantity: 1 }, extra]);
    changeSanity(ctx, SANITY.offeringTaken);
    writeJournal(ctx, 'event', SHRINE_ROBBED.title, SHRINE_ROBBED.text);
    showCard(ctx, 'shrine_robbed', SHRINE_ROBBED);
  });
}

// ---------------------------------------------------------------------------

/** Checks that a choice is open at a device within reach, then carries it out. */
function attempt(ctx: SimContext, id: ChoiceId, kind: DeviceSpot['kind'], act: (device: DeviceSpot) => void): IntentResult {
  if (ctx.state.ending) return refuse(CHOICE_REFUSALS.over);
  if (ctx.state.combat) return refuse(CHOICE_REFUSALS.notNow);
  const device = ctx.island.interactables.find((i): i is DeviceSpot =>
    i.type === 'device' && i.kind === kind && isWithinReach(ctx, i.tile, DEVICE_REACH));
  if (!device) return refuse(CHOICE_REFUSALS.notHere);
  const refusal = refusalFor(ctx, id, device);
  if (refusal !== null) return refuse(refusal);
  act(device);
  return OK;
}

/** Why a choice is not open, or null when it is. */
function refusalFor(ctx: SimContext, id: ChoiceId, device: DeviceSpot): string | null {
  const { state } = ctx;
  const hasPieces = countItem(state.player.inventory, 'ritual_fragment') >= FRAGMENTS_NEEDED;
  switch (id) {
    case 'perform_ritual':
      if (!hasPieces) return CHOICE_REFUSALS.fragments;
      if (state.storyteller.mainStoryStage !== 'the_choice' && !flagSet(state, FLAGS.altarKnown)) return CHOICE_REFUSALS.ignorance;
      return hierophantBars(ctx) ? CHOICE_REFUSALS.hierophant : null;
    case 'face_hierophant':
      if (!hasPieces) return CHOICE_REFUSALS.fragments;
      return hierophantBars(ctx) ? null : CHOICE_REFUSALS.alreadyDone;
    case 'accept_fog': return state.player.sanity <= JOIN_THE_FOG_SANITY ? null : CHOICE_REFUSALS.tooSane;
    case 'leave_with_residents':
      if (household(ctx).length === 0) return CHOICE_REFUSALS.notHere;
      return flagSet(state, FLAGS.ferryArrived) ? null : CHOICE_REFUSALS.noFerry;
    case 'leave_alone': return flagSet(state, FLAGS.ferryArrived) ? null : CHOICE_REFUSALS.noFerry;
    case 'cleanse_shrine':
      if (isActivated(ctx, device)) return CHOICE_REFUSALS.alreadyDone;
      return cleansingKit(ctx) ? null : CHOICE_REFUSALS.cleanse;
    case 'take_offering':
      return isActivated(ctx, device) || flagSet(state, offeringFlag(device)) ? CHOICE_REFUSALS.alreadyDone : null;
  }
}

function cleansingKit(ctx: SimContext): readonly ItemStack[] | undefined {
  return CLEANSING_KITS.find((kit) => hasItems(ctx.state.player.inventory, kit));
}

function offeringFlag(shrine: DeviceSpot): string {
  return `offeringTaken:${shrine.id}`;
}

/** The device last used, while the player is still beside it. */
function activeDevice(ctx: SimContext): DeviceSpot | null {
  const device = deviceById(ctx, flagNumber(ctx.state, FLAGS.activeDevice, -1));
  return device && isWithinReach(ctx, device.tile, DEVICE_REACH) ? device : null;
}
