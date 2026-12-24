/**
 * Decisions put to the player at certain devices, as plain buttons: what is on
 * offer where he stands, and what comes of it.
 */
import { CHOICE_LABELS, CHOICE_REFUSALS, DEVICE_LINES, HIEROPHANT_STANDS, SHRINE_CLEANSED, SHRINE_ROBBED } from '../../content/text/storyText';
import type { ItemStack } from '../../content/defs';
import type { DeviceSpot } from '../../world/types';
import type { SimContext } from '../context';
import { spawnMonster } from '../gameplay/monsters';
import { hasItems } from '../inventory';
import { livingMonsters } from '../queries';
import { activate, hierophantBars, isActivated, isHierophantAlive } from './deviceState';
import { IntentResult, OK, changeSanity, giveItems, refuse, takeFromPack } from './effects';
import { endAsEscape, endAsSeal, endAsSea } from './endings';
import { FLAGS, flagFor, flagNumber, flagSet } from './flags';
import { writeJournal } from './journal';
import { showCard } from './cards';
import { fill, siteName } from './phrases';
import { deviceById, isWithinReach, siteById } from './places';
import { assembleSeal, assemblyRefusal } from './seal';
import { household } from './survivors';
import { chapterQuest } from './chapters/index';
import { chapterLayouts } from './chapters/layout';
import { nextShrine } from './chapters/steps';
import { DEVICE_REACH, JOIN_THE_FOG_SANITY, SANITY } from './tuning';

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
    uncle_desk: ['assemble_seal'],
    ritual_altar: ['perform_ritual', 'face_hierophant', 'accept_fog'],
    ferry_ramp: ['leave_with_residents', 'leave_alone'],
    shrine: ['cleanse_shrine', 'take_offering'],
  };
  return (possible[device.kind] ?? []).filter((id) => refusalFor(ctx, id, device) === null);
}

/** Carries out one of the choices on offer. */
export function chooseStoryChoice(ctx: SimContext, id: string): IntentResult {
  switch (id) {
    case 'assemble_seal': return attempt(ctx, 'assemble_seal', 'uncle_desk', () => assembleSeal(ctx));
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

/** Lays the seal and speaks the line: the seal ending. A ward is spent holding off the Unravelled, if he still stands. */
export function performRitual(ctx: SimContext): IntentResult {
  return attempt(ctx, 'perform_ritual', 'ritual_altar', (altar) => {
    if (isHierophantAlive(ctx)) takeFromPack(ctx, [{ item: 'salt_ward', quantity: 1 }]);
    activate(ctx, altar);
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
  const hasSeal = flagSet(state, FLAGS.sealAssembled);
  switch (id) {
    case 'assemble_seal': return assemblyRefusal(ctx);
    case 'perform_ritual':
      if (!hasSeal) return CHOICE_REFUSALS.seal;
      return hierophantBars(ctx) ? CHOICE_REFUSALS.hierophant : null;
    case 'face_hierophant':
      if (!hasSeal) return CHOICE_REFUSALS.seal;
      return isHierophantAlive(ctx) ? null : CHOICE_REFUSALS.alreadyDone;
    case 'accept_fog': return state.player.sanity <= JOIN_THE_FOG_SANITY ? null : CHOICE_REFUSALS.tooSane;
    case 'leave_with_residents':
      if (household(ctx).length === 0) return CHOICE_REFUSALS.noResidents;
      return flagSet(state, FLAGS.ferryArrived) ? null : CHOICE_REFUSALS.noFerry;
    case 'leave_alone': return flagSet(state, FLAGS.ferryArrived) ? null : CHOICE_REFUSALS.noFerry;
    case 'cleanse_shrine':
      if (isActivated(ctx, device)) return CHOICE_REFUSALS.alreadyDone;
      return shrineOutOfOrder(ctx, device) ?? (cleansingKit(ctx) ? null : CHOICE_REFUSALS.cleanse);
    case 'take_offering':
      return isActivated(ctx, device) || flagSet(state, offeringFlag(device)) ? CHOICE_REFUSALS.alreadyDone : null;
  }
}

/** While the marsh chapter is under way, its shrines must be shut down in the order its ledger gives. Returns what to tell the player, or null. */
export function shrineOutOfOrder(ctx: SimContext, shrine: DeviceSpot): string | null {
  const next = nextShrine(ctx);
  const marsh = chapterLayouts(ctx.island).find((layout) => layout.id === 'marsh');
  if (!next || next.id === shrine.id || chapterQuest(ctx, 'marsh')?.status !== 'active' || !marsh?.shrines.includes(shrine)) return null;
  return fill(DEVICE_LINES.shrineWrongOrder, { next: siteName(siteById(ctx, next.siteId)) });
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
