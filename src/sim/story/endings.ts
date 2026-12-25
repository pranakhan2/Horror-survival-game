/** The three endings the player can choose, the two he cannot, and the pages that close each. */
import { DEATH_ENTRY, EPILOGUES, EPILOGUE_TIME, EPILOGUE_DEAD, EPILOGUE_DEEDS, EPILOGUE_UNCLE, LOST_MIND_ENTRY } from '../../content/text/epilogueText';
import type { GateChoice } from '../../content/story/actThree';
import {
  ACROSS_THE_WATER, FATE_AFTERWARDS, FATE_UNKNOWN, HOPE_AFTERWARDS, HOPE_ESCAPED, MOST_REMEMBERED, NAMED_AFTERWARDS, NOBODY_CAME_DOWN, REMEMBERED,
} from '../../content/story/aftermath';
import { ROLE_IDS, RoleId } from '../../content/story/sceneTypes';
import type { SimContext } from '../context';
import { dayNumber } from '../queries';
import type { SurvivorState } from '../types';
import { longAfterwards } from './chapters/afterwards';
import { dealOf } from './deal';
import { announce } from './effects';
import { FLAGS, flagSet } from './flags';
import { writeJournal } from './journal';
import { fill, listInProse, worldSlots } from './phrases';
import { devicesOfKind } from './places';
import { activeQuests, settleQuest } from './quests/engine';
import { hasMark, outcomeOf } from './scenes/marks';
import { endingOf } from './scenes/roleScenes';
import { holderOf, isAbout, sceneSlots } from './scenes/sceneSlots';
import { household, livesAtHouse } from './survivors';
import { isBelieved } from './truth/beliefs';

type ChosenEnding = keyof typeof EPILOGUES;
/** Favours done before the epilogue stops calling them few. */
const MANY_FAVOURS = 4;

/** The gate is shut, by the player alone or in one of the other ways. */
export function endAsSeal(ctx: SimContext, gate?: GateChoice): void {
  finish(ctx, 'ritual_undone', household(ctx), false, gate);
}

/** The player takes the boat. */
export function endAsEscape(ctx: SimContext, withResidents: boolean): void {
  finish(ctx, 'escaped', household(ctx), !withResidents);
}

/** The player goes down to the sea. */
export function endAsSea(ctx: SimContext): void {
  finish(ctx, 'joined_the_fog', household(ctx), false);
}

function finish(ctx: SimContext, ending: ChosenEnding, residents: SurvivorState[], abandoned: boolean, gate?: GateChoice): void {
  const { state } = ctx;
  if (state.ending) return;
  // Someone who takes the boat has not been to the altar, and his journal should not say so.
  const choice = activeQuests(ctx).find((quest) => quest.templateId === 'main:seal');
  if (choice && ending !== 'escaped') settleQuest(ctx, choice);
  const text = writeEpilogue(ctx, ending, residents, abandoned, gate);
  state.ending = ending;
  state.storyteller.mainStoryStage = 'ended';
  writeJournal(ctx, 'event', EPILOGUES[ending].title, text);
  announce(ctx, `ending:${ending}`, EPILOGUES[ending].title, text);
  ctx.events.emit('gameEnded', { ending });
}

/** Assembles the last pages from what this player actually did. */
function writeEpilogue(ctx: SimContext, ending: ChosenEnding, residents: SurvivorState[], abandoned: boolean, gate?: GateChoice): string {
  const { state } = ctx;
  const parts = EPILOGUES[ending];
  const slots = { ...worldSlots(ctx), names: listInProse(residents.map((s) => s.name)) };
  const time = fill(EPILOGUE_TIME, { days: counted(dayNumber(state), 'day'), playTime: playTime(state.playSeconds) });
  const opening = fill(gate?.opening ?? parts.opening, { ...sceneSlots(ctx), ...slots });
  if (gate && hasMark(ctx, STAYED_BEHIND)) {
    const { waiting, waitingNone, close } = NOBODY_CAME_DOWN;
    return [opening, fill(residents.length > 0 ? waiting : waitingNone, slots), close, time].join('\n\n');
  }
  const paragraphs: string[] = [];
  if (residents.length === 0) paragraphs.push(parts.residentsNone);
  else paragraphs.push(abandoned ? EPILOGUES.escaped.residentsAbandoned : parts.residentsSaved);
  if (flagSet(state, FLAGS.lighthouseLit)) paragraphs.push(parts.lighthouse);
  if (flagSet(state, FLAGS.stonesBoon)) paragraphs.push(parts.stones);
  const written = [opening, ...paragraphs.map((paragraph) => fill(paragraph, slots))];
  const dead = state.survivors.filter((s) => s.status === 'dead' && s.toldTopics.includes('greeted'));
  if (dead.length > 0) written.push(fill(EPILOGUE_DEAD, { names: listInProse(dead.map((s) => s.name)) }));
  // Whoever went down to the sea is past keeping accounts.
  if (ending !== 'joined_the_fog') {
    written.push(...(ending === 'escaped' ? thoseLastSeen(ctx, abandoned) : howTheyEnded(ctx)), ...whatWasTrue(ctx, ending), ...whatComesBack(ctx), ...longAfterwards(ctx));
    if (devicesOfKind(ctx, 'grave').some((grave) => state.interactables[grave.id]?.activated)) written.push(fill(EPILOGUE_UNCLE, slots));
    written.push(EPILOGUE_DEEDS[deedsDone(ctx)]);
  }
  written.push(fill(parts.close, slots), time);
  return written.join('\n\n');
}

/** Set where the player told the thing in the gate what became of the man whose robe it wears. */
export const NAMED_THE_HIEROPHANT = 'named_the_hierophant';
const STAYED_BEHIND = 'stayed_in_the_gate';

/** People with a part in things whom the player came to know. */
function acquaintances(ctx: SimContext): { role: RoleId; person: SurvivorState }[] {
  return ROLE_IDS.flatMap((role) => {
    const person = holderOf(ctx, role);
    return person?.toldTopics.includes('greeted') ? [{ role, person }] : [];
  });
}

/** What became of each. A story that was never finished is told only of the living. */
function howTheyEnded(ctx: SimContext): string[] {
  return acquaintances(ctx).filter(({ role, person }) => outcomeOf(ctx, role) !== null || isAbout(person))
    .map(({ role, person }) => fill(endingOf(ctx, role), sceneSlots(ctx, person)));
}

/** How those with a part were last seen, by one who went away over the water. */
function thoseLastSeen(ctx: SimContext, abandoned: boolean): string[] {
  return acquaintances(ctx).filter(({ person }) => isAbout(person)).map(({ role, person }) =>
    fill(ACROSS_THE_WATER[role][livesAtHouse(person) && !abandoned ? 'aboard' : 'ashore'], sceneSlots(ctx, person)));
}

/** The last word on what the player had worked out, and on what he had not. */
function whatWasTrue(ctx: SimContext, ending: ChosenEnding): string[] {
  const { fate, hope } = dealOf(ctx).truth;
  const slots = sceneSlots(ctx);
  const paragraphs = [isBelieved(ctx, 'fate') ? FATE_AFTERWARDS[fate] : FATE_UNKNOWN];
  if (ending !== 'escaped' && hasMark(ctx, NAMED_THE_HIEROPHANT)) paragraphs.push(NAMED_AFTERWARDS[fate]);
  if (isBelieved(ctx, 'hope')) paragraphs.push((ending === 'escaped' ? HOPE_ESCAPED : HOPE_AFTERWARDS)[hope]);
  return paragraphs.map((paragraph) => fill(paragraph, slots));
}

/** A few of the small things done on the way. */
function whatComesBack(ctx: SimContext): string[] {
  return REMEMBERED.filter(({ mark, unless }) => hasMark(ctx, mark) && !(unless && hasMark(ctx, unless))).slice(0, MOST_REMEMBERED).map(({ text }) => fill(text, sceneSlots(ctx)));
}

/** "14 hours and 5 minutes" of real play. */
function playTime(seconds: number): string {
  const minutes = Math.max(1, Math.round(seconds / 60));
  const hours = Math.floor(minutes / 60);
  const rest = counted(minutes % 60, 'minute');
  return hours === 0 ? rest : `${counted(hours, 'hour')} and ${rest}`;
}

function counted(count: number, unit: string): string {
  return `${count} ${unit}${count === 1 ? '' : 's'}`;
}

function deedsDone(ctx: SimContext): keyof typeof EPILOGUE_DEEDS {
  const favours = ctx.state.quests.filter((quest) => quest.giverSurvivorId !== null && quest.status === 'completed').length;
  if (favours === 0) return 'none';
  return favours < MANY_FAVOURS ? 'few' : 'many';
}

/**
 * On the harshest difficulty gameplay may end the game when body or mind gives out;
 * the journal still needs its last page. (On gentler ones see `onPlayerCollapsed`.)
 */
export function onGameEnded(ctx: SimContext): void {
  const { state } = ctx;
  if (state.storyteller.mainStoryStage === 'ended') return;
  state.storyteller.mainStoryStage = 'ended';
  const entry = state.ending === 'lost_mind' ? LOST_MIND_ENTRY : DEATH_ENTRY;
  const slots = { day: String(dayNumber(state)) };
  writeJournal(ctx, 'event', fill(entry.title, slots), fill(entry.text, slots));
}
