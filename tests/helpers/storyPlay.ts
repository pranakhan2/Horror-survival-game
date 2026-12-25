/**
 * An honest, tireless player for the story tests: goes where the journal says and does
 * what it asks, using only what ordinary play allows. It counts the steps it is sent.
 */
import { distance, GridPoint, inBounds, NEIGHBOUR_STEPS, tileIndex } from '../../src/core/grid';
import type { ItemId, StructureKind } from '../../src/content/ids';
import { STRUCTURES } from '../../src/content/structures';
import { findSurvivor, findWalkingPath, isInnerDoorOpen } from '../../src/sim/queries';
import type { Condition } from '../../src/content/story/sceneTypes';
import { openLockedRoom } from '../../src/sim/story/cellar';
import { openClaim, solutionOf } from '../../src/sim/story/chapters/examine';
import { currentStepId } from '../../src/sim/story/quests/engine';
import { allHold } from '../../src/sim/story/scenes/conditions';
import {
  availableStoryChoices, buildStructure, chooseDialogueOption, chooseStoryChoice, currentObjective, getDialogue, performRitual, pieceBarredReason, storySystem,
} from '../../src/sim/story/index';
import { openSteps } from '../../src/sim/story/quests/engine';
import { countOwned } from '../../src/sim/story/effects';
import { flagFor, FLAGS } from '../../src/sim/story/flags';
import type { QuestObjective, QuestState } from '../../src/sim/types';
import type { ContainerSpot, DeviceSpot } from '../../src/world/types';
import { enterHome, give, lootContainer, passTime, StoryGame, useDevice, useThing, walkTo } from './storyIsland';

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
    settleEncounter(game);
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

/** Plays one quest from wherever it stands to its end, or until the caller has seen enough. Of several steps that are open it takes the first or the last. */
export function playQuest(
  game: StoryGame, quest: QuestState, beforeStep: (step: QuestObjective) => void = () => {}, isFarEnough: () => boolean = () => false,
  takes: 'first' | 'last' = 'first',
): void {
  for (let turn = 0; turn < MOST_TURNS && quest.status === 'active' && !game.state.ending; turn++) {
    if (isFarEnough()) return;
    settleEncounter(game);
    const step = (takes === 'last' ? openSteps(game.ctx, quest).at(-1)?.step : undefined) ?? currentObjective(quest)!;
    beforeStep(step);
    const before = JSON.stringify(quest.objectives);
    doStep(game, quest, step);
    storySystem.update!(game.ctx, 0.1);
    if (quest.status === 'active' && JSON.stringify(quest.objectives) === before) throw new Error(`Stuck on ${quest.templateId}: ${step.description}`);
  }
  if (quest.status !== 'completed') throw new Error(`${quest.templateId} came out ${quest.status}`);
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
    case 'use_device': return target < 0 ? doUncounted(game, quest) : operate(game, target);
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

/**
 * Whether a person on foot could get from the landing to beside a thing just now. Room doors can be
 * opened; locked ones, of houses and of rooms, only with the key (he has that of his uncle's
 * house from the first); the story's only once the story has.
 */
export function canWalkTo(game: StoryGame, target: GridPoint): boolean {
  const { state, ctx: { island } } = game;
  const owns = (key: ItemId | null): boolean => key === null || key === 'family_home_key' || [...state.player.inventory, ...state.base.stash].some(({ item }) => item === key);
  const at = ({ x, y }: GridPoint): number => tileIndex(island.size, x, y);
  const shut = new Set([
    ...island.innerDoors.filter((door) => !isInnerDoorOpen(state, door.id) && (door.storyLocked || !owns(door.keyItem))).map(({ tile }) => at(tile)),
    ...island.buildings.filter((building) => !state.unlockedBuildings.includes(building.id) && !owns(building.keyItem)).map(({ door }) => at(door)),
  ]);
  const seen = new Set<number>([at(island.playerStart)]);
  const queue = [island.playerStart];
  for (const tile of queue) {
    for (const step of NEIGHBOUR_STEPS.slice(0, 4)) {
      const beside = { x: tile.x + step.x, y: tile.y + step.y };
      if (!inBounds(island.size, beside.x, beside.y) || seen.has(at(beside)) || island.blocked[at(beside)] === 1 || shut.has(at(beside))) continue;
      seen.add(at(beside));
      queue.push(beside);
    }
  }
  return seen.has(at(target)) || NEIGHBOUR_STEPS.some((step) => seen.has(at({ x: target.x + step.x, y: target.y + step.y })));
}

/** Where a step of a quest is to be done, if it is any one spot. */
export function spotOf(game: StoryGame, step: QuestObjective): GridPoint | null {
  const { island } = game.ctx;
  const target = step.targetId ?? -1;
  switch (step.kind) {
    case 'talk_to': return findSurvivor(game.state, target)!.tile;
    case 'use_device': case 'search_container': return island.interactables[target]?.tile ?? null;
    case 'acquire_item': return step.item?.endsWith('_key') && !game.state.player.inventory.some(({ item }) => item === step.item) ? holderOf(game, step.item)?.tile ?? null : null;
    default: return null;
  }
}

function holderOf(game: StoryGame, item: ItemId): ContainerSpot | undefined {
  return game.ctx.island.interactables.find((spot): spot is ContainerSpot => spot.type === 'container' && !game.state.interactables[spot.id]?.opened
    && (spot.guaranteed.some((stack) => stack.item === item) || String(game.state.flags[flagFor.stowed(spot.id)] ?? '').includes(`${item}:`)));
}

/** Fetches a thing from where the island is sure to hold it, or failing that has it come up in the ordinary course of searching. */
function findItem(game: StoryGame, item: ItemId, count: number): void {
  const holder = holderOf(game, item);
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
  if (spot.kind === 'curio') return examine(game, spot);
  useThing(game, interactableId);
  if (spot.kind === 'shrine') {
    give(game, { item: 'salt_ward', quantity: 1 });
    demand(chooseStoryChoice(ctx, 'cleanse_shrine'));
  }
  if (spot.kind === 'ritual_altar') demand(performRitual(ctx));
}

/** Gets whatever a step at a curio wants, looks at it, and works the puzzle out or gives the first answer there is. */
export function examine(game: StoryGame, curio: DeviceSpot): void {
  const { ctx } = game;
  const claim = openClaim(ctx, curio);
  if (!claim) throw new Error(`Sent to a curio that nothing waits for: ${curio.look}`);
  const chosen = claim.step.answers?.find((answer) => answer.lacking === undefined || arrange(game, answer.when)) ?? claim.step.answers?.[0];
  arrange(game, claim.step.when);
  arrange(game, chosen?.when);
  useThing(game, curio.id);
  for (const option of solutionOf(ctx, claim)) {
    const choice = availableStoryChoices(ctx).find(({ id }) => id.startsWith('puzzle:') && id.endsWith(`:${option}`));
    if (!choice) throw new Error(`No way to enter option ${option} at ${claim.step.id}`);
    demand(chooseStoryChoice(ctx, choice.id));
  }
  if (chosen) demand(chooseStoryChoice(ctx, availableStoryChoices(ctx).find(({ id }) => id.endsWith(`:${chosen.id}`))!.id));
}

/** Brings about what a scene waits for, as a player could: things to carry, the hour, the lamp, company. */
export function arrange(game: StoryGame, conditions: readonly Condition[] | undefined): boolean {
  const { state } = game;
  for (const condition of conditions ?? []) {
    switch (condition.is) {
      case 'carrying': give(game, { item: condition.item, quantity: condition.count ?? 1 }); break;
      case 'hour': state.clockMinutes = Math.floor(state.clockMinutes / 1440) * 1440 + ((condition.from + 0.5) % 24) * 60; break;
      case 'lightOut': state.player.lightOn = false; break;
      case 'lightLit': Object.assign(state.player, { lightOn: true, equippedLight: 'flashlight' }); break;
      case 'accompanied': state.player.followerId ??= state.survivors.find((s) => s.status !== 'dead' && s.status !== 'missing')!.id; break;
      case 'anyOf': arrange(game, condition.of.slice(0, 1)); break;
      default: return allHold(game.ctx, [condition]);
    }
  }
  return allHold(game.ctx, conditions);
}

/** Answers anybody met by chance, so that the way is clear. */
function settleEncounter(game: StoryGame): void {
  const open = availableStoryChoices(game.ctx).filter(({ id }) => id.startsWith('encounter:'));
  for (const { id } of open) if (chooseStoryChoice(game.ctx, id).ok) return;
}

function sitAtDesk(game: StoryGame): void {
  const desk = game.ctx.island.interactables.find((i) => i.type === 'device' && i.kind === 'uncle_desk')!;
  useThing(game, desk.id);
  const [next] = availableStoryChoices(game.ctx);
  if (!next) throw new Error('There is nothing to be done at the desk');
  demand(chooseStoryChoice(game.ctx, next.id));
}

/** Steps that the story counts for itself. */
function doUncounted(game: StoryGame, quest: QuestState): void {
  switch (currentStepId(game.ctx, quest)) {
    case 'enter': return enterHome(game);
    case 'hold':
      walkTo(game, game.ctx.island.sites[game.ctx.island.landmarks.ferryDock]!.centre);
      return passTime(game, 70, 1);
    case 'open': return openLockedRoom(game.ctx);
    case 'desk_papers':
      // The first time is for reading what he left; the second for looking behind it.
      for (let time = 0; time < 2; time++) useDevice(game, 'uncle_desk');
      return;
    default: return sitAtDesk(game);
  }
}

function build(game: StoryGame, kind: StructureKind): void {
  const { structures } = game.state.base;
  if (structures.some((s) => s.kind === kind)) return;
  for (const first of STRUCTURES[kind].requires) build(game, first);
  const cost = (): { item: ItemId; quantity: number }[] => STRUCTURES[kind].cost.map((stack) => ({ ...stack }));
  give(game, ...cost());
  // A chapter that was waiting for wood for its plank takes it as soon as there's enough in the house.
  give(game, ...cost().filter(({ item, quantity }) => countOwned(game.ctx, item) < quantity));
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
  const ways = availableStoryChoices(game.ctx).filter(({ id }) => id.startsWith('guardian:'));
  // Each way past a guardian is as good as another; those that lack something fall through to the fight.
  const chosen = game.guardianWay === 'spare' ? ways.find(({ id }) => chooseStoryChoice(game.ctx, id).ok) : undefined;
  if (!chosen && ways.length > 0) demand(chooseStoryChoice(game.ctx, ways.at(-1)!.id));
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
