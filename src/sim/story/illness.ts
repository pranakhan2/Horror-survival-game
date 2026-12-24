/**
 * The change, coming on early. A sick resident can be given medicine or nursed
 * through it. Without either they recover the slow way: unable to work until the
 * medicine deadline has passed, then weak for days. Only on the harshest difficulty
 * (where loss is final) does an untreated resident go down to the sea.
 */
import { ILLNESS_PASSES, ILLNESS_TAKES } from '../../content/text/baseText';
import type { SimContext } from '../context';
import { difficultyOf } from '../difficulty';
import type { SurvivorState } from '../types';
import { changeHouseholdMorale } from './effects';
import { flagFor } from './flags';
import { writeJournal } from './journal';
import { fill, personSlots } from './phrases';
import { draftMedicineQuest } from './quests/templates';
import { activeQuests, failQuestsNeeding, settleQuest, startQuest } from './quests/engine';
import { NOWHERE, isIll, leaveHousehold } from './survivors';
import { MORALE } from './tuning';

/** Someone sickens, and the household asks the player to find medicine. Returns false if none could be found on this island. */
export function fallIll(ctx: SimContext, survivor: SurvivorState): boolean {
  ctx.state.flags[flagFor.ill(survivor.id)] = true;
  const quest = draftMedicineQuest(ctx, survivor, ctx.rng);
  if (!quest) {
    delete ctx.state.flags[flagFor.ill(survivor.id)];
    return false;
  }
  survivor.job = 'idle';
  // The household asks, not the patient, who would rather be left alone.
  startQuest(ctx, { ...quest, giverSurvivorId: null });
  return true;
}

export function cureIllness(ctx: SimContext, survivor: SurvivorState): void {
  if (!isIll(ctx, survivor)) return;
  delete ctx.state.flags[flagFor.ill(survivor.id)];
  survivor.health = survivor.maxHealth;
  for (const quest of activeQuests(ctx)) {
    if (quest.templateId === 'fetch_medicine' && patientOf(quest) === survivor.id) settleQuest(ctx, quest);
  }
}

/** The person a medicine quest is for. */
export function patientOf(quest: { objectives: { kind: string; targetId?: number }[] }): number {
  return quest.objectives.find((step) => step.kind === 'deliver_item')?.targetId ?? -1;
}

/** What becomes of a patient whose medicine never came: slow recovery, or loss where loss is final. */
export function settleUntreatedIllness(ctx: SimContext, survivor: SurvivorState): void {
  if (difficultyOf(ctx.state).collapse === 'final') succumbToIllness(ctx, survivor);
  else recoverWithoutMedicine(ctx, survivor);
}

/** The illness passes by itself. They stay in the household, weak, and mend at the ordinary daily rate. */
export function recoverWithoutMedicine(ctx: SimContext, survivor: SurvivorState): void {
  if (!isIll(ctx, survivor)) return;
  delete ctx.state.flags[flagFor.ill(survivor.id)];
  const slots = personSlots(survivor);
  writeJournal(ctx, 'person', fill(ILLNESS_PASSES.title, slots), fill(ILLNESS_PASSES.text, slots));
  ctx.events.emit('log', { text: fill(ILLNESS_PASSES.title, slots) + '.', tone: 'good' });
}

/** Medicine did not come in time: they walk into the water, and are not dead, and are not coming back. */
export function succumbToIllness(ctx: SimContext, survivor: SurvivorState): void {
  if (!isIll(ctx, survivor)) return;
  delete ctx.state.flags[flagFor.ill(survivor.id)];
  const slots = personSlots(survivor);
  leaveHousehold(ctx, survivor, 'went down to the sea');
  survivor.tile = { ...NOWHERE };
  writeJournal(ctx, 'person', fill(ILLNESS_TAKES.title, slots), fill(ILLNESS_TAKES.text, slots));
  changeHouseholdMorale(ctx, MORALE.death);
  failQuestsNeeding(ctx, survivor.id);
}
