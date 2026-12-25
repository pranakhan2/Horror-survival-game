/**
 * Chance encounters: which of those dealt to this game could happen here and now, putting one
 * before the player, and carrying out what he decides. Each happens once at most.
 */
import { ENCOUNTERS, encounterById, namesTheSuspect, partsNamedIn } from '../../content/story/encounters/index';
import type { Encounter } from '../../content/story/sceneTypes';
import { distance, tileIndex } from '../../core/grid';
import { Terrain } from '../../world/types';
import type { SimContext } from '../context';
import { findSurvivor, livingMonsters } from '../queries';
import { showCard } from './cards';
import { chapterLayouts } from './chapters/layout';
import { chapterQuest } from './chapters/progress';
import { dealOf } from './deal';
import { IntentResult, OK, refuse } from './effects';
import { FLAGS, flagNumber, flagSet, flagText } from './flags';
import { writeJournal } from './journal';
import { fill } from './phrases';
import { isAtSite, isInsideHome } from './places';
import { ENCOUNTER_FLAG, isStoryBusy } from './pending';
import { currentStepId } from './quests/engine';
import { StoryChoice, answerChoices, giveAnswer } from './scenes/choosing';
import { allHold, hourOf } from './scenes/conditions';
import { holderOf, isAbout, sceneSlots } from './scenes/sceneSlots';
import { ENCOUNTER_GAP_MINUTES } from './tuning';

const NEXT_FLAG = 'story.nextEncounterAt';
const PLACE_FLAG = 'story.encounterTile';
const SINCE_FLAG = 'story.encounterSince';
const metFlag = (id: string): string => `encounterMet:${id}`;
/** The player has walked away from it once he is this far off, in tiles. */
const WALKED_AWAY_TILES = 7;
/** Nor does it wait for an answer longer than this, in game minutes. */
const PATIENCE_MINUTES = 60;
/** Nothing is met while something dangerous is this near. */
const DANGER_TILES = 14;
const NIGHT = { from: 20, to: 6 };

/** Looks whether anything should be met just now. Called once a game minute. */
export function lookForEncounter(ctx: SimContext): void {
  const { state } = ctx;
  if (letGoOfOldEncounter(ctx) || state.combat || !state.base.established || !flagSet(state, FLAGS.firstFightOver)) return;
  const due = flagNumber(state, NEXT_FLAG);
  if (due === 0) state.flags[NEXT_FLAG] = state.clockMinutes + ENCOUNTER_GAP_MINUTES / 2;
  if (due === 0 || state.clockMinutes < due || isStoryBusy(state) || isDangerNear(ctx) || isGuardianDue(ctx)) return;
  const [next] = dealOf(ctx).encounters.map(encounterById).filter((encounter) => isMeetable(ctx, encounter));
  if (next) meet(ctx, next);
}

/** Forgets an encounter the player has walked off from or let be; it may come again. Returns whether one is still in front of him. */
function letGoOfOldEncounter(ctx: SimContext): boolean {
  const encounter = activeEncounter(ctx);
  if (!encounter) return false;
  const [x, y] = (flagText(ctx.state, PLACE_FLAG) ?? '0,0').split(',').map(Number) as [number, number];
  const hasWaited = ctx.state.clockMinutes - flagNumber(ctx.state, SINCE_FLAG);
  if (distance({ x, y }, ctx.state.player.tile) <= WALKED_AWAY_TILES && hasWaited < PATIENCE_MINUTES) return true;
  delete ctx.state.flags[ENCOUNTER_FLAG];
  ctx.state.flags[NEXT_FLAG] = ctx.state.clockMinutes + ENCOUNTER_GAP_MINUTES;
  return false;
}

function isDangerNear(ctx: SimContext): boolean {
  return livingMonsters(ctx.state).some((monster) => distance(monster.tile, ctx.state.player.tile) < DANGER_TILES);
}

/** A chapter's own reckoning is not to be upstaged. */
function isGuardianDue(ctx: SimContext): boolean {
  return chapterLayouts(ctx.island).some(({ id, place, pieceSite }) => {
    const quest = chapterQuest(ctx, id);
    return quest?.status === 'active' && currentStepId(ctx, quest) === 'guardian' && (isAtSite(ctx, place.id) || isAtSite(ctx, pieceSite.id));
  });
}

function isMeetable(ctx: SimContext, encounter: Encounter): boolean {
  if (encounter.follows !== undefined && !flagSet(ctx.state, metFlag(encounter.follows))) return false;
  return !flagSet(ctx.state, metFlag(encounter.id)) && isHere(ctx, encounter.where) && allHold(ctx, encounter.when) && isEverybodyAbout(ctx, encounter);
}

function isHere(ctx: SimContext, where: Encounter['where']): boolean {
  const { player } = ctx.state;
  const hour = hourOf(ctx);
  const isNight = hour >= NIGHT.from || hour < NIGHT.to;
  if (where === 'house') return isInsideHome(ctx, player.tile) && !isNight;
  if (where === 'house_at_night') return isInsideHome(ctx, player.tile) && isNight;
  if (where === 'road') return isOnTheRoad(ctx);
  return ctx.island.sites.some((site) => where.includes(site.kind) && isAtSite(ctx, site.id));
}

/** On a road, and between one place and the next. */
function isOnTheRoad(ctx: SimContext): boolean {
  const index = tileIndex(ctx.island.size, ctx.state.player.tile.x, ctx.state.player.tile.y);
  return ctx.island.terrain[index] === Terrain.Road && ctx.island.buildingAt[index]! < 0 && !isAtSite(ctx, ctx.island.landmarks.familyHome);
}

/** Nobody dead or gone is spoken of as though he were there. */
function isEverybodyAbout(ctx: SimContext, encounter: Encounter): boolean {
  if (namesTheSuspect(encounter) && !isAbout(findSurvivor(ctx.state, dealOf(ctx).truth.suspectId))) return false;
  return partsNamedIn(encounter).every((role) => isAbout(holderOf(ctx, role)));
}

function meet(ctx: SimContext, encounter: Encounter): void {
  const { state } = ctx;
  state.flags[ENCOUNTER_FLAG] = encounter.id;
  state.flags[SINCE_FLAG] = state.clockMinutes;
  state.flags[PLACE_FLAG] = `${state.player.tile.x},${state.player.tile.y}`;
  showCard(ctx, `encounter:${encounter.id}`, encounter, sceneSlots(ctx));
}

function activeEncounter(ctx: SimContext): Encounter | null {
  const id = flagText(ctx.state, ENCOUNTER_FLAG);
  return id === null ? null : encounterById(id);
}

export function encounterChoices(ctx: SimContext): StoryChoice[] {
  const encounter = activeEncounter(ctx);
  return encounter ? answerChoices(ctx, `encounter:${encounter.id}`, encounter.answers) : [];
}

export function chooseAtEncounter(ctx: SimContext, choiceId: string): IntentResult {
  const encounter = activeEncounter(ctx);
  const [, id, answerId] = choiceId.split(':');
  if (!encounter || id !== encounter.id) return refuse('There is nothing like that to be done here.');
  return giveAnswer(ctx, encounter.answers, answerId ?? '', (then) => {
    delete ctx.state.flags[ENCOUNTER_FLAG];
    ctx.state.flags[metFlag(encounter.id)] = true;
    ctx.state.flags[NEXT_FLAG] = ctx.state.clockMinutes + ENCOUNTER_GAP_MINUTES;
    const slots = sceneSlots(ctx);
    showCard(ctx, `encounter_after:${encounter.id}`, { title: encounter.title, text: then }, slots);
    writeJournal(ctx, 'event', fill(encounter.title, slots), fill(then, slots));
  });
}

/** For the debug tools: puts one before the player here and now, dealt or not. */
export function forceEncounter(ctx: SimContext, id: string): IntentResult {
  const encounter = ENCOUNTERS.find((candidate) => candidate.id === id);
  if (!encounter) return refuse('There is no such encounter.');
  meet(ctx, encounter);
  return OK;
}
