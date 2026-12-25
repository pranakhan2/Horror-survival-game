/**
 * Decisions put to the player at certain devices, as plain buttons: what is on
 * offer where he stands, and what comes of it.
 */
import { CHOICE_LABELS, CHOICE_REFUSALS, DEVICE_LINES, HIEROPHANT_STANDS, SHRINE_CLEANSED, SHRINE_ROBBED } from '../../content/text/storyText';
import { GATE_CHOICES, NAMED, NAMED_TITLE, NAME_IT_DESCRIPTION, NAME_IT_LABEL } from '../../content/story/actThree';
import type { ItemStack } from '../../content/defs';
import type { DeviceSpot } from '../../world/types';
import type { SimContext } from '../context';
import { spawnMonster, vanishQuietly } from '../gameplay/monsters';
import { hasItems } from '../inventory';
import { livingMonsters } from '../queries';
import { dealOf } from './deal';
import { activate, hierophantBars, isActivated, isHierophantAlive } from './deviceState';
import { IntentResult, OK, changeSanity, giveItems, refuse, takeFromPack } from './effects';
import { chooseAtEncounter, encounterChoices } from './encounters';
import { NAMED_THE_HIEROPHANT, endAsEscape, endAsSeal, endAsSea } from './endings';
import { FLAGS, flagFor, flagNumber, flagSet } from './flags';
import { writeJournal } from './journal';
import { showCard } from './cards';
import { fill, siteName } from './phrases';
import { deviceById, isWithinReach, siteById } from './places';
import { assembleSeal, assemblyRefusal, prepareRite, riteRefusal } from './seal';
import type { StoryChoice } from './scenes/choosing';
import { allHold } from './scenes/conditions';
import { carryOut } from './scenes/effects';
import { setMark } from './scenes/marks';
import { sceneSlots } from './scenes/sceneSlots';
import { isBelieved } from './truth/beliefs';
import { household } from './survivors';
import { chooseAtCurio, examineChoices } from './chapters/examine';
import { chooseAtGuardian, guardianChoices } from './chapters/guardians';
import { chapterQuest } from './chapters/progress';
import { chapterLayouts } from './chapters/layout';
import { nextShrine } from './chapters/steps';
import { DEVICE_REACH, JOIN_THE_FOG_SANITY, SANITY } from './tuning';

export type { StoryChoice };
type ChoiceId = keyof typeof CHOICE_LABELS;

/** What closes a shrine: a ward ready made, or the makings of one. */
const CLEANSING_KITS: readonly (readonly ItemStack[])[] = [
  [{ item: 'salt_ward', quantity: 1 }], [{ item: 'salt', quantity: 1 }, { item: 'candle', quantity: 1 }],
];

/** The decisions open to the player at the device they last used and are still beside. Empty when there are none. */
export function availableStoryChoices(ctx: SimContext): StoryChoice[] {
  if (ctx.state.combat || ctx.state.ending) return [];
  // What stands before the player comes first; then whoever he has met; then the thing under his hand.
  for (const pressing of [guardianChoices(ctx), encounterChoices(ctx)]) if (pressing.length > 0) return pressing;
  const device = activeDevice(ctx);
  if (!device) return [];
  if (device.kind === 'curio') return examineChoices(ctx, device);
  return [...openChoices(ctx, device).map((id) => ({ id, ...CHOICE_LABELS[id] })), ...(device.kind === 'ritual_altar' ? gateChoices(ctx) : [])];
}

function openChoices(ctx: SimContext, device: DeviceSpot): ChoiceId[] {
  const possible: Partial<Record<DeviceSpot['kind'], readonly ChoiceId[]>> = {
    uncle_desk: ['prepare_rite', 'assemble_seal'],
    ritual_altar: ['perform_ritual', 'face_hierophant', 'accept_fog'],
    ferry_ramp: ['leave_with_residents', 'leave_alone'],
    shrine: ['cleanse_shrine', 'take_offering'],
  };
  return (possible[device.kind] ?? []).filter((id) => refusalFor(ctx, id, device) === null);
}

/** Carries out one of the choices on offer. */
export function chooseStoryChoice(ctx: SimContext, id: string): IntentResult {
  if (id.startsWith('guardian:')) return chooseAtGuardian(ctx, id);
  if (id.startsWith('encounter:')) return chooseAtEncounter(ctx, id);
  if (id.startsWith('puzzle:') || id.startsWith('examine:')) {
    const curio = activeDevice(ctx);
    return curio?.kind === 'curio' ? chooseAtCurio(ctx, curio, id) : refuse(CHOICE_REFUSALS.notHere);
  }
  if (id.startsWith(GATE_PREFIX)) return shutTheGate(ctx, id.slice(GATE_PREFIX.length));
  switch (id) {
    case NAME_IT: return nameIt(ctx);
    case 'prepare_rite': return attempt(ctx, 'prepare_rite', 'uncle_desk', () => prepareRite(ctx));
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

const GATE_PREFIX = 'gate:';
const NAME_IT = 'name_it';

/** The ways of shutting the gate that this island, and what the player has made of it, have opened. */
function gateChoices(ctx: SimContext): StoryChoice[] {
  if (!flagSet(ctx.state, FLAGS.sealAssembled)) return [];
  const slots = sceneSlots(ctx);
  if (isHierophantAlive(ctx) && isBelieved(ctx, 'fate')) return [{ id: NAME_IT, label: fill(NAME_IT_LABEL, slots), description: NAME_IT_DESCRIPTION }];
  if (hierophantBars(ctx)) return [];
  return GATE_CHOICES.filter(({ when }) => allHold(ctx, when))
    .map(({ id, label, description }) => ({ id: `${GATE_PREFIX}${id}`, label: fill(label, slots), description: fill(description, slots) }));
}

/** Shuts the gate in one of those ways. */
function shutTheGate(ctx: SimContext, id: string): IntentResult {
  const choice = GATE_CHOICES.find((candidate) => candidate.id === id);
  if (!choice || !gateChoices(ctx).some((open) => open.id === `${GATE_PREFIX}${id}`)) return refuse(CHOICE_REFUSALS.notHere);
  return attempt(ctx, 'perform_ritual', 'ritual_altar', (altar) => {
    if (isHierophantAlive(ctx)) takeFromPack(ctx, [{ item: 'salt_ward', quantity: 1 }]);
    carryOut(ctx, choice.effects);
    activate(ctx, altar);
    endAsSeal(ctx, choice);
  });
}

/** Tells what is in the gate what became of the man whose robe it wears; it goes, and nobody need be hurt. */
function nameIt(ctx: SimContext): IntentResult {
  if (!isBelieved(ctx, 'fate')) return refuse(CHOICE_REFUSALS.notHere);
  return attempt(ctx, 'face_hierophant', 'ritual_altar', () => {
    showCard(ctx, 'named', { title: NAMED_TITLE, text: NAMED[dealOf(ctx).truth.fate] }, sceneSlots(ctx));
    setMark(ctx, NAMED_THE_HIEROPHANT);
    for (const monster of livingMonsters(ctx.state)) {
      if (monster.kind === 'unraveled' && !monster.isHallucination) vanishQuietly(ctx, monster);
    }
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
    case 'prepare_rite': return riteRefusal(ctx);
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
