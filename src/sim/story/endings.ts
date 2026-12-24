/** The three endings the player can choose, the two he cannot, and the pages that close each. */
import { DEATH_ENTRY, EPILOGUES, EPILOGUE_DEAD, EPILOGUE_DEEDS, EPILOGUE_UNCLE, LOST_MIND_ENTRY } from '../../content/text/epilogueText';
import type { SimContext } from '../context';
import { dayNumber } from '../queries';
import type { SurvivorState } from '../types';
import { announce } from './effects';
import { FLAGS, flagSet } from './flags';
import { writeJournal } from './journal';
import { fill, listInProse, worldSlots } from './phrases';
import { devicesOfKind } from './places';
import { activeQuests, settleQuest } from './quests/engine';
import { household } from './survivors';

type ChosenEnding = keyof typeof EPILOGUES;
/** Favours done before the epilogue stops calling them few. */
const MANY_FAVOURS = 4;

/** The gate is shut. */
export function endAsSeal(ctx: SimContext): void {
  finish(ctx, 'ritual_undone', household(ctx), false);
}

/** The player takes the boat. */
export function endAsEscape(ctx: SimContext, withResidents: boolean): void {
  finish(ctx, 'escaped', household(ctx), !withResidents);
}

/** The player goes down to the sea. */
export function endAsSea(ctx: SimContext): void {
  finish(ctx, 'joined_the_fog', household(ctx), false);
}

function finish(ctx: SimContext, ending: ChosenEnding, residents: SurvivorState[], abandoned: boolean): void {
  const { state } = ctx;
  if (state.ending) return;
  // Someone who takes the boat has not been to the altar, and his journal should not say so.
  const choice = activeQuests(ctx).find((quest) => quest.templateId === 'main:choice');
  if (choice && ending !== 'escaped') settleQuest(ctx, choice);
  const text = writeEpilogue(ctx, ending, residents, abandoned);
  state.ending = ending;
  state.storyteller.mainStoryStage = 'ended';
  writeJournal(ctx, 'event', EPILOGUES[ending].title, text);
  announce(ctx, `ending:${ending}`, EPILOGUES[ending].title, text);
  ctx.events.emit('gameEnded', { ending });
}

/** Assembles the last pages from what this player actually did. */
function writeEpilogue(ctx: SimContext, ending: ChosenEnding, residents: SurvivorState[], abandoned: boolean): string {
  const { state } = ctx;
  const parts = EPILOGUES[ending];
  const slots = { ...worldSlots(ctx), names: listInProse(residents.map((s) => s.name)) };
  const paragraphs: string[] = [parts.opening];
  if (residents.length === 0) paragraphs.push(parts.residentsNone);
  else paragraphs.push(abandoned ? EPILOGUES.escaped.residentsAbandoned : parts.residentsSaved);
  if (flagSet(state, FLAGS.lighthouseLit)) paragraphs.push(parts.lighthouse);
  if (flagSet(state, FLAGS.stonesBoon)) paragraphs.push(parts.stones);
  const written = paragraphs.map((paragraph) => fill(paragraph, slots));
  const dead = state.survivors.filter((s) => s.status === 'dead' && s.toldTopics.includes('greeted'));
  if (dead.length > 0) written.push(fill(EPILOGUE_DEAD, { names: listInProse(dead.map((s) => s.name)) }));
  // Whoever went down to the sea is past keeping accounts.
  if (ending !== 'joined_the_fog') {
    if (devicesOfKind(ctx, 'grave').some((grave) => state.interactables[grave.id]?.activated)) written.push(fill(EPILOGUE_UNCLE, slots));
    written.push(EPILOGUE_DEEDS[deedsDone(ctx)]);
  }
  written.push(fill(parts.close, slots));
  return written.join('\n\n');
}

function deedsDone(ctx: SimContext): keyof typeof EPILOGUE_DEEDS {
  const favours = ctx.state.quests.filter((quest) => !quest.isMainStory && quest.status === 'completed').length;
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
