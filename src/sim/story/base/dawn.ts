/** What each morning brings: work done, food eaten, spirits up or down, and a page in the journal. */
import { MEAL_LINES, MORNING_OPENERS, RESIDENT_LEAVES, STASH_FULL } from '../../../content/text/baseText';
import { DOOR_MENDED } from '../../../content/text/shelterText';
import type { SimContext } from '../../context';
import { countItem, removeItem } from '../../inventory';
import type { SurvivorState } from '../../types';
import { changeHouseholdMorale, changeMorale, isStashOverflowing } from '../effects';
import { FLAGS, flagNumber } from '../flags';
import { writeJournal } from '../journal';
import { fill, personSlots } from '../phrases';
import { failQuestsNeeding } from '../quests/engine';
import { NOWHERE, household, isIll, leaveHousehold } from '../survivors';
import { MORALE } from '../tuning';
import { mendHomeDoor } from './barricade';
import { MEALS, doDaysWork, healHousehold } from './jobs';

/** Runs the household's day and writes the morning report. */
export function beginDay(ctx: SimContext, day: number): void {
  if (!ctx.state.base.established) return;
  const lines = [fill(ctx.rng.pick(MORNING_OPENERS), { day: String(day) })];
  healHousehold(ctx);
  // Whoever is waiting elsewhere or walking with the player does no work at the house.
  for (const resident of household(ctx).filter((s) => s.status === 'resident')) lines.push(doDaysWork(ctx, resident));
  const mended = seeToTheDoor(ctx);
  if (mended) lines.push(mended);
  if (household(ctx).length > 0) lines.push(shareFood(ctx));
  if (isStashOverflowing(ctx)) lines.push(STASH_FULL);
  const attackedLastNight = flagNumber(ctx.state, FLAGS.lastAttackDay) >= day - 1;
  if (!attackedLastNight) changeHouseholdMorale(ctx, MORALE.safeNight);
  writeJournal(ctx, 'event', `Morning, day ${day}`, lines.join(' '));
  for (const line of lines.slice(1)) ctx.events.emit('log', { text: line, tone: 'neutral' });
  letTheDespairingGo(ctx);
}

/** Whoever keeps watch or mends things looks at the bar on the door first. Null when there was nothing to do. */
function seeToTheDoor(ctx: SimContext): string | null {
  const handy = household(ctx).find((s) => s.status === 'resident' && (s.job === 'guard' || s.job === 'tinker') && !isIll(ctx, s));
  return handy && mendHomeDoor(ctx) ? fill(ctx.rng.pick(DOOR_MENDED), personSlots(handy)) : null;
}

/** One meal each from the stash. Going without is remembered. */
function shareFood(ctx: SimContext): string {
  const { stash } = ctx.state.base;
  const people = household(ctx);
  let fed = 0;
  for (const person of people) {
    const meal = MEALS.find((item) => countItem(stash, item) > 0);
    if (meal) { removeItem(stash, meal, 1); fed++; }
    changeMorale(person, meal ? MORALE.fed : MORALE.unfed);
  }
  if (fed === people.length) return MEAL_LINES.fed;
  return fed > 0 ? MEAL_LINES.short : MEAL_LINES.none;
}

/** Someone whose spirits have gone altogether may pack and leave; never more than one in a morning. */
function letTheDespairingGo(ctx: SimContext): void {
  const despairing = household(ctx).filter((s) => s.status === 'resident' && s.morale <= MORALE.low);
  if (despairing.length === 0 || !ctx.rng.chance(MORALE.leaveChance)) return;
  const leaver: SurvivorState = ctx.rng.pick(despairing);
  const slots = personSlots(leaver);
  leaveHousehold(ctx, leaver, RESIDENT_LEAVES.reason);
  leaver.tile = { ...NOWHERE };
  writeJournal(ctx, 'person', fill(RESIDENT_LEAVES.title, slots), fill(RESIDENT_LEAVES.text, slots));
  failQuestsNeeding(ctx, leaver.id);
}
