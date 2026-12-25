/**
 * Who the player is sent to ask about a chapter. The parts of the story come first, but nobody is chosen who would
 * take him far out of the round he has to make in any case.
 */
import { farPapersOf, movementsOf } from '../../../content/story/chapters/movements';
import type { VariantStep } from '../../../content/story/chapters/variantTypes';
import { NOBODY_TO_ASK } from '../../../content/text/chapterText';
import type { GridPoint } from '../../../core/grid';
import type { SimContext } from '../../context';
import { findSurvivor } from '../../queries';
import type { SurvivorProfession, SurvivorState } from '../../types';
import { flagNumber } from '../flags';
import { firstName } from '../phrases';
import { holderOf, isAbout } from '../scenes/sceneSlots';
import { livesAtHouse } from '../survivors';
import { curioForStep } from './curioClaims';
import type { Ground, GroundId } from './layout';
import { outOfTheWay } from './rounds';
import { tellingOf } from './telling';

/** Whose trade makes them the one to ask when nobody holds a fitting part, best first. */
const TRADES_TO_ASK: Record<GroundId, readonly SurvivorProfession[]> = {
  light: ['lighthouse_keeper', 'mechanic', 'fisher', 'constable'], chapel: ['ex_cultist', 'priest', 'teacher', 'publican'],
  wreck: ['fisher', 'lighthouse_keeper', 'mechanic', 'drifter'], marsh: ['ex_cultist', 'farmer', 'doctor', 'teacher'],
  radio: ['mechanic', 'constable', 'teacher'],
};

/** How many tiles further the player is sent to ask somebody who has a part in the story, sooner than whoever is nearest. */
const WORTH_GOING_FOR_A_PART = 25;
/** How many tiles further he is sent for a fresh face, sooner than to somebody who has told him something in this chapter already. */
const WORTH_GOING_FOR_A_FRESH_FACE = 20;

type AskStep = Extract<VariantStep, { do: 'ask' }>;

const personFlag = (id: GroundId): string => `chapterPerson:${id}`;

/** The islander who belongs to a chapter: the holder of a fitting part, then a fitting trade, then whoever is least out of the way. Settled once the chapter begins. */
export function personFor(ctx: SimContext, ground: Ground): SurvivorState | undefined {
  const settled = findSurvivor(ctx.state, flagNumber(ctx.state, personFlag(ground.id), -1));
  if (settled) return settled;
  const { sites, landmarks } = ctx.island;
  const wayThere = [sites[landmarks.familyHome]!.centre, ground.place.centre];
  const present = ctx.state.survivors.filter(isAbout);
  const holder = leastOutOfTheWay(ctx, wayThere, tellingOf(ctx, ground.id).asks.map((role) => holderOf(ctx, role)).filter(isAbout));
  if (holder) return holder;
  for (const profession of TRADES_TO_ASK[ground.id]) {
    const match = leastOutOfTheWay(ctx, wayThere, present.filter((survivor) => survivor.profession === profession));
    if (match) return match;
  }
  return leastOutOfTheWay(ctx, wayThere, present);
}

function leastOutOfTheWay(ctx: SimContext, stops: readonly GridPoint[], people: readonly SurvivorState[]): SurvivorState | undefined {
  return [...people].sort((a, b) => outOfTheWay(stops, whereabouts(ctx, a)) - outOfTheWay(stops, whereabouts(ctx, b)))[0];
}

/** Those who live at the house are met there, whatever they are doing at the moment. */
function whereabouts({ island }: SimContext, person: SurvivorState): GridPoint {
  return livesAtHouse(person) ? island.sites[island.landmarks.familyHome]!.centre : person.tile;
}

const askedFlag = (id: GroundId, stepId: string): string => `chapterAsked:${id}:${stepId}`;

/** Fixes who is to be asked at each step, so that nobody's coming or going changes it afterwards. */
export function settlePerson(ctx: SimContext, ground: Ground): void {
  const person = personFor(ctx, ground);
  if (person) ctx.state.flags[personFlag(ground.id)] = person.id;
  for (const step of asksOf(ctx, ground.id)) {
    const other = otherPersonFor(ctx, ground, step);
    if (other) ctx.state.flags[askedFlag(ground.id, step.id)] = other.id;
  }
}

/** The steps of a telling that send the player to somebody besides the chapter's own person. */
export function asksOf(ctx: SimContext, id: GroundId): AskStep[] {
  return tellingOf(ctx, id).steps.filter((step): step is AskStep => step.do === 'ask' && step.of !== undefined);
}

/**
 * Who is asked at a step that wants somebody else: the holder of a fitting part, or whoever is least out of the way, unless
 * either is a long way off. Somebody who has had something to say already will do again sooner than a long walk.
 */
export function otherPersonFor(ctx: SimContext, ground: Ground, step: AskStep): SurvivorState | undefined {
  const settled = askedAt(ctx, ground, step);
  if (settled) return settled;
  const stops = roundWithout(ctx, ground, step);
  const alreadyAsked = [personFor(ctx, ground), ...asksOf(ctx, ground.id).map((other) => askedAt(ctx, ground, other))];
  const isFresh = (survivor: SurvivorState): boolean => !alreadyAsked.includes(survivor);
  const hasThePart = (survivor: SurvivorState): boolean => (step.of ?? []).some((role) => holderOf(ctx, role) === survivor);
  const present = ctx.state.survivors.filter((survivor) => isAbout(survivor) && alreadyAsked.filter((asked) => asked === survivor).length < MOST_ASKED_OF_ONE);
  const trouble = (survivor: SurvivorState): number => outOfTheWay(stops, whereabouts(ctx, survivor))
    + (isFresh(survivor) ? 0 : WORTH_GOING_FOR_A_FRESH_FACE) + (hasThePart(survivor) ? 0 : WORTH_GOING_FOR_A_PART);
  return [...present].sort((a, b) => trouble(a) - trouble(b))[0];
}

/** Nobody is asked about more than this many things in one chapter. */
const MOST_ASKED_OF_ONE = 2;

function askedAt(ctx: SimContext, ground: Ground, step: AskStep): SurvivorState | undefined {
  return findSurvivor(ctx.state, flagNumber(ctx.state, askedFlag(ground.id, step.id), -1));
}

/** Where the player has to go before he comes to the place: the house and the place itself first. */
export function stopsBeforehand(ctx: SimContext, ground: Ground): GridPoint[] {
  return stopsOf(ctx, ground, true);
}

/** Where the player has to go in any case in the same part of the chapter as a step: the house and the place first, then its papers and things and whoever has been settled on. */
function roundWithout(ctx: SimContext, ground: Ground, step: AskStep): GridPoint[] {
  return stopsOf(ctx, ground, movementsOf(tellingOf(ctx, ground.id)).get(step.id) !== 'aftermath', step);
}

function stopsOf(ctx: SimContext, ground: Ground, isBeforehand: boolean, except?: AskStep): GridPoint[] {
  const { sites, landmarks } = ctx.island;
  const telling = tellingOf(ctx, ground.id);
  const movements = movementsOf(telling);
  const person = personFor(ctx, ground);
  const house = sites[landmarks.familyHome]!.centre;
  // Somebody who is only to be asked once the player is home again had better live near it, not near the place.
  const isFromHome = except !== undefined && !isBeforehand && telling.steps.slice(0, telling.steps.indexOf(except))
    .some((other) => movements.get(other.id) === 'aftermath' && other.thread === except.thread && other.do === 'examine' && other.at === 'house');
  const stops = [house, isFromHome ? house : ground.place.centre];
  if (isBeforehand) stops.push(...ground.farNotes.slice(0, farPapersOf(telling).length).map(({ tile }) => tile), ...(person ? [whereabouts(ctx, person)] : []));
  for (const other of telling.steps) {
    if ((movements.get(other.id) !== 'aftermath') !== isBeforehand || other === except) continue;
    const spot = other.do === 'examine' ? curioForStep(ctx, ground.id, other.id)?.tile : undefined;
    const asked = other.do === 'ask' && other.of ? askedAt(ctx, ground, other) : undefined;
    if (spot) stops.push(spot);
    if (asked) stops.push(whereabouts(ctx, asked));
  }
  return stops;
}

export function nameToAsk(ctx: SimContext, ground: Ground): string {
  const person = personFor(ctx, ground);
  return person ? firstName(person) : NOBODY_TO_ASK;
}
