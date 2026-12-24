/** Incidents about people: arrivals, requests, sickness, absences and quarrels. */
import { MISSING_RESIDENT_TEXT } from '../../../content/text/questText';
import type { SimContext } from '../../context';
import { difficultyOf } from '../../difficulty';
import { nearestFreeTile } from '../../queries';
import type { SurvivorState } from '../../types';
import { daysAtHouse } from '../base/settled';
import { changeHouseholdMorale, changeTrust } from '../effects';
import { fallIll } from '../illness';
import { fill, personSlots, siteName, worldSlots } from '../phrases';
import { isPlayerAtBase, siteById, standingTileAt, whereabouts } from '../places';
import { activeQuests, objective, startQuest } from '../quests/engine';
import { hasStandingOffer, makeOffer, mayOfferQuest } from '../quests/offers';
import { describeDeadline } from '../quests/templates';
import { createSurvivor, hasRoomForAnother, household, isIll, livesAtHouse } from '../survivors';
import { doorstep, placeAt } from '../survivorMovement';
import { MISSING_DEADLINE_MINUTES, MORALE, STRANGER_AT_DOOR_TRUST } from '../tuning';
import { Incident, tell } from './types';

/** People the player has met who are well, present, and have nothing already to ask. */
function possibleAskers(ctx: SimContext): SurvivorState[] {
  return ctx.state.survivors.filter((s) => (s.status === 'met' || s.status === 'resident')
    && !isIll(ctx, s) && !hasStandingOffer(ctx, s) && mayOfferQuest(ctx, s));
}

/** Residents at the house who could come to some harm; never the only one. */
function vulnerableResidents(ctx: SimContext): SurvivorState[] {
  const residents = household(ctx).filter((s) => s.status === 'resident' && !isIll(ctx, s));
  return residents.length >= 2 ? residents : [];
}

/** One such worry at a time is enough. */
function isTroubleAlready(ctx: SimContext): boolean {
  return activeQuests(ctx).some((q) => q.templateId === 'missing_resident' || q.templateId === 'fetch_medicine');
}

/** Weight of harm coming to the household, softened on gentler difficulties. */
function troubleWeight(ctx: SimContext, weight: number, afterDays: number): number {
  if (vulnerableResidents(ctx).length === 0 || isTroubleAlready(ctx) || daysAtHouse(ctx) < afterDays) return 0;
  return weight * difficultyOf(ctx.state).threatPressure;
}

export const PEOPLE_INCIDENTS: readonly Incident[] = [
  {
    id: 'stranger_knocks', mood: 'people',
    weight: (ctx) => (daysAtHouse(ctx) >= 1 && hasRoomForAnother(ctx) ? 3 : 0),
    run(ctx) {
      const tile = nearestFreeTile(ctx, doorstep(ctx), 6);
      if (!tile) return false;
      const stranger = createSurvivor(ctx, ctx.rng, { tile, siteId: ctx.island.landmarks.familyHome });
      // Someone who has walked three days to a lit window is already half persuaded.
      changeTrust(stranger, STRANGER_AT_DOOR_TRUST);
      tell(ctx, 'stranger_knocks', personSlots(stranger), 'person');
      return true;
    },
  },
  {
    id: 'quest_offer', mood: 'people',
    weight: (ctx) => (possibleAskers(ctx).length > 0 ? 5 : 0),
    run(ctx) {
      const asker = ctx.rng.shuffled(possibleAskers(ctx)).find((s) => makeOffer(ctx, s) !== null);
      if (!asker) return false;
      const siteId = livesAtHouse(asker) ? ctx.island.landmarks.familyHome : asker.homeSiteId;
      tell(ctx, 'quest_offer', { ...personSlots(asker), site: siteName(siteById(ctx, siteId)) }, 'person');
      return true;
    },
  },
  {
    id: 'resident_missing', mood: 'people',
    weight: (ctx) => troubleWeight(ctx, 2, 3),
    run: loseSomeone,
  },
  {
    id: 'resident_ill', mood: 'people',
    weight: (ctx) => troubleWeight(ctx, 3, 2),
    run(ctx) {
      const candidates = vulnerableResidents(ctx);
      if (candidates.length === 0) return false;
      const patient = ctx.rng.pick(candidates);
      if (!fallIll(ctx, patient)) return false;
      tell(ctx, 'resident_ill', personSlots(patient), 'person');
      return true;
    },
  },
  {
    id: 'quarrel', mood: 'people',
    weight: (ctx) => (vulnerableResidents(ctx).length > 0 && isPlayerAtBase(ctx) ? 2 : 0),
    run(ctx) {
      if (vulnerableResidents(ctx).length === 0) return false;
      changeHouseholdMorale(ctx, MORALE.quarrel);
      tell(ctx, 'quarrel', {}, 'event');
      return true;
    },
  },
];

/** A resident gets up in the night, makes the bed, and goes. The search begins at once. */
function loseSomeone(ctx: SimContext): boolean {
  const { island, rng, state } = ctx;
  const { ritualSite, familyHome } = island.landmarks;
  const candidates = vulnerableResidents(ctx);
  if (candidates.length === 0) return false;
  const person = rng.pick(candidates);
  const site = rng.shuffled(island.sites).find((s) => s.id !== ritualSite && s.id !== familyHome && standingTileAt(ctx, s.id) !== null);
  const whereTheyAre = site && standingTileAt(ctx, site.id);
  if (!site || !whereTheyAre) return false;
  person.status = 'missing';
  person.job = 'idle';
  placeAt(person, whereTheyAre);
  const deadlineMinute = Math.floor(state.clockMinutes) + Math.round(MISSING_DEADLINE_MINUTES * difficultyOf(state).deadlineLength);
  const slots = {
    ...worldSlots(ctx), ...personSlots(person), site: siteName(site), where: whereabouts(siteById(ctx, familyHome).centre, site.centre),
    deadline: describeDeadline(ctx, deadlineMinute),
  };
  tell(ctx, 'resident_missing', slots, 'person');
  const { title, description, objective: step, done, failed } = MISSING_RESIDENT_TEXT;
  startQuest(ctx, {
    templateId: 'missing_resident', title: fill(title, slots), description: fill(description, slots),
    objectives: [objective('talk_to', fill(step, slots), { targetId: person.id })],
    reward: { items: [], trust: 0, sanity: 6 },
    deadlineMinute,
    markerSiteId: site.id, isMainStory: false, giverSurvivorId: null,
    lines: { remind: '', thanks: '', done: fill(done, slots), failed: fill(failed, slots) },
  });
  return true;
}
