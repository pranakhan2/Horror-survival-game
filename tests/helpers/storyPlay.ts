/**
 * An honest, tireless player for the story tests: goes where the journal says and does
 * what it asks, using only what ordinary play allows. It counts the steps it is sent.
 */
import { distance, GridPoint } from '../../src/core/grid';
import type { ItemId, StructureKind } from '../../src/content/ids';
import { STRUCTURES } from '../../src/content/structures';
import { findSurvivor, findWalkingPath } from '../../src/sim/queries';
import {
  buildStructure, chooseDialogueOption, chooseStoryChoice, currentObjective, getDialogue, performRitual, pieceBarredReason, storySystem,
} from '../../src/sim/story/index';
import { flagFor, FLAGS } from '../../src/sim/story/flags';
import type { QuestObjective, QuestState } from '../../src/sim/types';
import type { ContainerSpot } from '../../src/world/types';
import { enterHome, give, lootContainer, passTime, StoryGame, useThing, walkTo } from './storyIsland';

/** What one quest asked of the player. */
export interface QuestToll {
  templateId: string;
  objectives: number;
  tilesWalked: number;
}

export interface PlayReport {
  tolls: QuestToll[];
  /** Quests that led, in order. */
  ledBy: string[];
}

const MOST_TURNS = 300;

/** Plays the main line from wherever it stands to the closing of the gate. */
export function playToTheSeal(game: StoryGame): PlayReport {
  const report: PlayReport = { tolls: [], ledBy: [] };
  for (let turn = 0; turn < MOST_TURNS && !game.state.ending; turn++) {
    const leaders = game.state.quests.filter((quest) => quest.isMainStory && quest.status === 'active');
    if (leaders.length > 1) throw new Error(`Two quests lead at once: ${leaders.map((q) => q.templateId).join(', ')}`);
    const quest = leaders[0];
    if (!quest) throw new Error(`Nothing leads the story at stage ${game.state.storyteller.mainStoryStage}`);
    if (report.ledBy.at(-1) !== quest.templateId) report.ledBy.push(quest.templateId);
    const step = currentObjective(quest)!;
    if (quest.markerSiteId !== game.ctx.island.landmarks.familyHome) goOutdoors(game);
    const before = JSON.stringify(quest.objectives);
    const from = { ...game.state.player.tile };
    doStep(game, quest, step);
    storySystem.update!(game.ctx, 0.1);
    if (quest.status === 'active' && JSON.stringify(quest.objectives) === before) throw new Error(`Stuck on ${quest.templateId}: ${step.description}`);
    const toll = tollFor(report, quest.templateId);
    toll.objectives++;
    toll.tilesWalked += walkingDistance(game, from, game.state.player.tile);
  }
  if (!game.state.ending) throw new Error('The story did not end');
  return report;
}

/** Leaving the house is itself what opens the second act. */
function goOutdoors(game: StoryGame): void {
  game.ctx.events.emit('buildingLeft', { buildingId: game.ctx.island.familyHomeBuildingId });
}

function tollFor(report: PlayReport, templateId: string): QuestToll {
  const known = report.tolls.find((toll) => toll.templateId === templateId);
  if (known) return known;
  const toll = { templateId, objectives: 0, tilesWalked: 0 };
  report.tolls.push(toll);
  return toll;
}

/** Tiles between two places by the ways there are; as the crow flies where a wall is in the way of measuring. */
export function walkingDistance({ ctx }: StoryGame, from: GridPoint, to: GridPoint): number {
  if (distance(from, to) < 2) return 0;
  const NEAR_ENOUGH = 3;
  return findWalkingPath(ctx, from, to, { maxExpansions: ctx.island.size ** 2, stopWithin: NEAR_ENOUGH })?.length ?? distance(from, to);
}

/** Does one step, starting with going there. */
function doStep(game: StoryGame, quest: QuestState, step: QuestObjective): void {
  const { ctx, state } = game;
  const { island } = ctx;
  const target = step.targetId ?? -1;
  switch (step.kind) {
    case 'reach_site':
      if (target === island.landmarks.familyHome) return enterHome(game);
      return walkTo(game, island.sites[target]!.centre);
    case 'talk_to':
      walkTo(game, findSurvivor(state, target)!.tile);
      getDialogue(ctx, target);
      return;
    case 'acquire_item': return findItem(game, step.item!, step.count - step.progress);
    case 'search_container': return target < 0 ? findItem(game, 'journal_page', 1) : search(game, target);
    case 'use_device': return target < 0 ? sitAtDesk(game) : operate(game, target);
    case 'build_structure':
      enterHome(game);
      if (step.structure) return build(game, step.structure);
      state.fortifications[target] = { doorStrength: 100, windowsBoarded: false };
      ctx.events.emit('barricadeBuilt', { buildingId: target, part: 'door' });
      return;
    case 'recruit': return inviteSomeone(game);
    case 'kill_monsters': return fight(game, target);
    case 'survive_until': return passTime(game, target - state.clockMinutes + 5);
    case 'deliver_item': throw new Error(`The main story delivers nothing: ${quest.title}`);
  }
}

/** Fetches a thing from where the island is sure to hold it, or failing that has it come up in the ordinary course of searching. */
function findItem(game: StoryGame, item: ItemId, count: number): void {
  const { island } = game.ctx;
  const holder = island.interactables.find((spot): spot is ContainerSpot => spot.type === 'container' && !game.state.interactables[spot.id]?.opened
    && (spot.guaranteed.some((stack) => stack.item === item) || String(game.state.flags[flagFor.stowed(spot.id)] ?? '').includes(`${item}:`)));
  if (holder) return search(game, holder.id);
  if (item.endsWith('_key') || item === 'journal_page') throw new Error(`There is no ${item} on the island`);
  give(game, { item, quantity: count });
}

function search(game: StoryGame, interactableId: number): void {
  if (game.ctx.island.interactables[interactableId]!.type === 'note') return useThing(game, interactableId);
  const { tile } = game.ctx.island.interactables[interactableId]!;
  walkTo(game, tile);
  const barred = pieceBarredReason(game.ctx, interactableId);
  if (barred) throw new Error(`Sent to a piece that is barred: ${barred}`);
  lootContainer(game, interactableId);
}

function operate(game: StoryGame, interactableId: number): void {
  const { ctx } = game;
  const spot = ctx.island.interactables[interactableId]!;
  if (spot.type !== 'device') throw new Error('Not a device');
  if (spot.kind === 'rune_stone') {
    for (const glyph of ctx.island.runeOrder) useThing(game, ctx.island.interactables.find((i) => i.type === 'device' && i.kind === 'rune_stone' && i.glyph === glyph)!.id);
    return;
  }
  useThing(game, interactableId);
  if (spot.kind === 'shrine') {
    give(game, { item: 'salt_ward', quantity: 1 });
    demand(chooseStoryChoice(ctx, 'cleanse_shrine'));
  }
  if (spot.kind === 'ritual_altar') demand(performRitual(ctx));
}

function sitAtDesk(game: StoryGame): void {
  if (!game.state.base.established) return enterHome(game);
  const desk = game.ctx.island.interactables.find((i) => i.type === 'device' && i.kind === 'uncle_desk')!;
  useThing(game, desk.id);
  demand(chooseStoryChoice(game.ctx, 'assemble_seal'));
}

function build(game: StoryGame, kind: StructureKind): void {
  const { structures } = game.state.base;
  if (kind !== 'campfire' && !structures.some((s) => s.kind === 'campfire')) build(game, 'campfire');
  give(game, ...STRUCTURES[kind].cost.map((stack) => ({ ...stack })));
  const plot = game.ctx.island.buildPlots.find(({ id }) => !structures.some((s) => s.plotId === id))!;
  demand(buildStructure(game.ctx, kind, plot.id));
}

function inviteSomeone(game: StoryGame): void {
  const guest = game.state.survivors.find((s) => s.status !== 'resident' && s.status !== 'dead' && s.status !== 'missing')!;
  walkTo(game, guest.tile);
  getDialogue(game.ctx, guest.id);
  guest.trust = 80;
  chooseDialogueOption(game.ctx, guest.id, 'invite');
}

/** Goes to a place, waits for what lives there to come out, and puts it down. */
function fight(game: StoryGame, siteId: number): void {
  walkTo(game, game.ctx.island.sites[siteId]!.centre);
  storySystem.update!(game.ctx, 0.1);
  for (const monster of game.state.monsters.filter((m) => m.siteId === siteId && m.mood !== 'dead' && !m.isHallucination)) {
    monster.mood = 'dead';
    game.ctx.events.emit('monsterKilled', { monsterId: monster.id, kind: monster.kind, tile: monster.tile, siteId });
  }
}

function demand(result: { ok: true } | { ok: false; reason: string }): void {
  if (!result.ok) throw new Error(`Refused: ${result.reason}`);
}

/** Lets the first fight come and go, so that it does not hang over a test about something else. */
export function skipFirstFight(game: StoryGame): void {
  game.state.flags[FLAGS.firstFightOver] = true;
}
