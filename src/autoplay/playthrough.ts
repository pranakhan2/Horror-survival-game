/**
 * Plays one whole game from the ferry to an ending, and writes down how it went.
 */
import type { ItemId, StructureKind } from '../content/ids';
import { distance } from '../core/grid';
import { Game } from '../game/game';
import type { DifficultyLevel } from '../sim/difficulty';
import { findPlayerPath } from '../sim/gameplay';
import { baseResidents, livingMonsters } from '../sim/queries';
import { debugStoryTruth } from '../sim/story';
import type { GameState } from '../sim/types';
import { variantById } from '../content/story/chapters/index';
import { MovementId, movementsOf } from '../content/story/chapters/movements';
import type { VariantStep } from '../content/story/chapters/variantTypes';
import { STRANDS } from '../content/story/chapters/strands';
import { leadingQuest, takeNextStep } from './decisions';
import { AutoPlayer, PlayerSettings, StopPlaying, StopReason, wait } from './hands';
import type { PuzzleRecord } from './puzzles';
import { DEFAULT_HUMAN_TIME, HumanTimeModel } from './humanTime';
import { PROFILES, ProfileName } from './profiles';
import { Milestone, MilestoneRecord, NightAttackOutcome, PlayRecorder, SegmentId, SegmentTally, addTallies } from './recorder';

/** The largest step the game allows in one update, in seconds. The report compares it with 1/60. */
export const DEFAULT_STEP_SECONDS = 0.1;
export const DEFAULT_MAX_HOURS = 60;

export interface PlaythroughOptions {
  seed: string;
  profile: ProfileName;
  difficulty: DifficultyLevel;
  ending: PlayerSettings['ending'];
  timeModel?: HumanTimeModel;
  stepSeconds?: number;
  maxHours?: number;
  until?: Milestone | null;
  final?: PlayerSettings['final'];
  guardians?: PlayerSettings['guardians'];
  calls?: PlayerSettings['calls'];
}

/** Where a game stood when it had to be given up. */
export interface Impasse {
  quest: string;
  step: string;
  intention: string;
  tile: { x: number; y: number };
  day: number;
  recentRefusals: string[];
  /** Whether the fault looks to be the game's or the player's, and why. */
  suspicion: string;
}

export interface PlaythroughResult {
  seed: string;
  profile: ProfileName;
  difficulty: DifficultyLevel;
  wantedEnding: PlayerSettings['ending'];
  outcome: StopReason | { type: 'crash'; reason: string };
  ending: GameState['ending'];
  /** Only when the game did not end. */
  impasse: Impasse | null;
  segments: Partial<Record<SegmentId, SegmentTally>>;
  total: SegmentTally;
  milestones: Partial<Record<Milestone, MilestoneRecord>>;
  days: number;
  level: number;
  unspentPerkPoints: number;
  structures: StructureKind[];
  residents: number;
  peopleMet: number;
  peopleLost: number;
  favoursDone: number;
  favoursFailed: number;
  nightAttacks: NightAttackOutcome[];
  /** Nights slept only so that the household might bring in what the island had run out of. */
  nightsWaited: number;
  /** Decisions taken while each item was wanting. */
  shortages: Record<string, number>;
  /** What was left of the dearer supplies. */
  leftOver: Partial<Record<ItemId, number>>;
  containersUnopened: number;
  containersInAll: number;
  notesUnread: number;
  sitesUnvisited: string[];
  story: StoryRecord;
  /** Pages of the uncle's diary, which the story needs, that lie well outside the place the quest marks for them. */
  strayPages: number;
  /** Real seconds of computing. Not part of the game's own account, and different every time. */
  wallSeconds: number;
}

/** What the game was dealt, looked up only when play was over, and how much of it the player came to. */
export interface StoryRecord {
  truth: Record<string, string>;
  /** Chapter to telling, without what was woven into it. */
  tellings: Record<string, string>;
  /** Every step of a chapter he spent time on. */
  steps: ChapterStepTime[];
  roles: { role: string; scenesPlayed: number; outcome: string | null; seconds: number }[];
  /** By encounter: estimated seconds it took. Only those met. */
  encounters: Record<string, number>;
  /** What the journal's page of beliefs came to say, by subject; null where it stayed unsure. */
  beliefs: Record<string, string | null>;
  puzzles: ({ puzzle: string } & PuzzleRecord)[];
  guardians: { ground: string; way: 'words' | 'fight' }[];
  /** Fights with guardians that were fought, and fights at the dock. */
  fightsThatCount: { over: string; outcome: string }[];
  curiosLookedAt: number;
  /** Calls made on people on the chance of something, and those that brought nothing (estimated seconds, the walk included). */
  calls: { made: number; empty: number; emptySeconds: number };
  curiosInAll: number;
  /** Which way the gate was meant to be shut, and which were offered at the altar. */
  finalWanted: string;
  finalWaysOffered: string[];
  finalWaysTaken: string[];
  /** How he had been told to deal with guardians. */
  guardiansWanted: string;
  /** On what grounds he had been told to call on people. */
  callsWanted: string;
}

export interface ChapterStepTime {
  ground: string;
  step: string;
  kind: StepKind;
  /** The strand it belongs to; null for the telling's own. */
  strand: string | null;
  /** Which part of the chapter it belongs to. */
  movement: MovementId;
  /** Estimated. */
  seconds: number;
  /** Of those, the ones spent on the move, and how far that was. */
  walkingSeconds: number;
  tiles: number;
}

/** What a step of a chapter chiefly asks of the player. */
export type StepKind = 'puzzle' | 'decision' | 'look' | 'read' | 'ask' | 'fetch or make' | 'work a machine' | 'go' | 'guardian' | 'piece';

/** Plays a game through. Never throws on account of the game: a crash is one of the outcomes. */
export function playThrough(options: PlaythroughOptions): PlaythroughResult {
  const startedAt = performance.now();
  const game = Game.startNew(options.seed, options.difficulty);
  const player = new AutoPlayer(game, {
    profile: PROFILES[options.profile],
    ending: options.ending,
    timeModel: options.timeModel ?? DEFAULT_HUMAN_TIME,
    stepSeconds: options.stepSeconds ?? DEFAULT_STEP_SECONDS,
    maxHours: options.maxHours ?? DEFAULT_MAX_HOURS,
    until: options.until ?? null,
    final: options.final ?? 'plain',
    guardians: options.guardians ?? 'as_he_is',
    calls: options.calls ?? 'when_shown',
  });
  const outcome = playUntilStopped(player);
  player.recorder.sample();
  return describe(player, options, outcome, (performance.now() - startedAt) / 1000);
}

function playUntilStopped(player: AutoPlayer): PlaythroughResult['outcome'] {
  let blankDecisions = 0;
  const MOST_BLANK_DECISIONS = 20;
  try {
    wait(player, 1);
    for (;;) {
      if (takeNextStep(player)) blankDecisions = 0;
      else if (++blankDecisions > MOST_BLANK_DECISIONS) {
        return { type: 'stuck', kind: 'nothing_left_to_try', reason: `nothing left to try while ${player.intention}` };
      }
      // Whatever was decided, a moment passes: nothing can go round for ever in no time at all.
      player.tick();
    }
  } catch (stop) {
    if (stop instanceof StopPlaying) return stop.why;
    return { type: 'crash', reason: stop instanceof Error ? stop.stack ?? stop.message : String(stop) };
  }
}

const SUPPLIES_WORTH_COUNTING: readonly ItemId[] = [
  'scrap_wood', 'nails', 'scrap_metal', 'cloth', 'salt', 'candle', 'rope', 'wire', 'electronics', 'lamp_oil', 'herbs', 'bandage', 'first_aid_kit', 'canned_food',
  'preserves', 'batteries', 'molotov', 'salt_ward', 'revolver_rounds',
];

function describe(player: AutoPlayer, options: PlaythroughOptions, outcome: PlaythroughResult['outcome'], wallSeconds: number): PlaythroughResult {
  const { state, island, recorder } = player;
  const containers = island.interactables.filter((thing) => thing.type === 'container');
  const favours = state.quests.filter((quest) => quest.giverSurvivorId !== null);
  return {
    seed: options.seed, profile: options.profile, difficulty: options.difficulty, wantedEnding: options.ending,
    outcome, ending: state.ending,
    impasse: outcome.type === 'ending' || outcome.type === 'checkpoint' ? null : describeImpasse(player),
    segments: Object.fromEntries(recorder.segments), total: addTallies(recorder.segments.values()),
    milestones: Object.fromEntries(recorder.milestones),
    days: Math.floor(state.clockMinutes / 1440) + 1, level: state.player.level, unspentPerkPoints: state.player.unspentPerkPoints,
    structures: [...recorder.structuresBuilt], residents: baseResidents(state).length,
    peopleMet: state.survivors.filter((s) => s.status !== 'stranger' && s.status !== 'missing').length,
    peopleLost: state.survivors.filter((s) => s.status === 'dead').length,
    favoursDone: favours.filter((quest) => quest.status === 'completed').length,
    favoursFailed: favours.filter((quest) => quest.status === 'failed').length,
    nightAttacks: [...recorder.nightAttacks], nightsWaited: player.nightsWaited, shortages: Object.fromEntries(player.shortages),
    leftOver: Object.fromEntries(SUPPLIES_WORTH_COUNTING.map((item) => [item, player.owned(item)])),
    containersUnopened: containers.filter((thing) => !state.interactables[thing.id]?.opened).length, containersInAll: containers.length,
    notesUnread: island.interactables.filter((thing) => thing.type === 'note' && !state.interactables[thing.id]?.read).length,
    sitesUnvisited: island.sites.filter((site) => !recorder.sitesVisited.has(site.id)).map((site) => site.name),
    story: recordStory(player), strayPages: countStrayPages(player), wallSeconds,
  };
}

/** REPORTING ONLY: the one place that asks the game what it dealt, after the last move has been made. */
function recordStory(player: AutoPlayer): StoryRecord {
  const { state, recorder, island } = player;
  const { truth, cast, chapters, encounters, beliefs } = debugStoryTruth(player.ctx);
  const secondsOf = (key: string): number => recorder.details.get(key) ?? 0;
  const idOf = (name: string): number => state.survivors.find((survivor) => survivor.name === name)?.id ?? -1;
  return {
    truth: { ...truth },
    tellings: Object.fromEntries(chapters.map(({ ground, variant }) => [ground, plainName(variant)])),
    steps: chapters.flatMap(({ ground, variant }) => chapterStepTimes(ground, variant, recorder)),
    roles: cast.map(({ role, name, scenesPlayed, outcome }) => ({ role, scenesPlayed, outcome, seconds: secondsOf(`person:${idOf(name)}`) })),
    encounters: Object.fromEntries(encounters.filter(({ met }) => met).map(({ id }) => [id, secondsOf(`encounter:${id}`)])),
    beliefs: { ...beliefs },
    puzzles: [...player.puzzles].map(([puzzle, record]) => ({ puzzle, ...record })),
    guardians: [...player.guardiansMet], fightsThatCount: [...player.fightsThatCount],
    curiosLookedAt: player.curiosLookedAt.size,
    calls: { ...player.calls },
    curiosInAll: island.interactables.filter((thing) => thing.type === 'device' && thing.kind === 'curio').length,
    finalWanted: player.settings.final, finalWaysOffered: player.finalWaysOffered, finalWaysTaken: player.finalWaysTaken, guardiansWanted: player.settings.guardians, callsWanted: player.settings.calls,
  };
}

/** Tellings are named after themselves and then whatever is woven into them. */
function plainName(variant: string): string {
  return variant.split('+')[0]!;
}

/** The time that went on each step of a chapter, with what kind of step it was. */
function chapterStepTimes(ground: string, variant: string, { details, detailWalks }: PlayRecorder): ChapterStepTime[] {
  const telling = variantById(variant);
  const { steps } = telling;
  const movements = movementsOf(telling);
  const woven = STRANDS.filter(({ id, chapter }) => chapter === ground && variant.split('+').includes(id));
  const strandOf = (id: string): string | null => woven.find(({ approach, place, after }) => [...approach, ...place, ...after].some((step) => step.id === id))?.id ?? null;
  const prefix = `step:${ground}:`;
  return [...details].filter(([key]) => key.startsWith(prefix)).map(([key, seconds]) => {
    const step = key.slice(prefix.length);
    // Steps the game adds for itself are more papers, or the key to one more door.
    const written = steps.find(({ id }) => id === step) ?? steps.find(({ id }) => `${id}_room` === step);
    const walk = detailWalks.get(key);
    return {
      ground, step, kind: written ? kindOfStep(written) : 'read', strand: strandOf(step), movement: (written && movements.get(written.id)) ?? 'place',
      seconds, walkingSeconds: walk?.seconds ?? 0, tiles: walk?.tiles ?? 0,
    };
  });
}

function kindOfStep(step: VariantStep): StepKind {
  switch (step.do) {
    case 'examine': return step.puzzle ? 'puzzle' : step.answers ? 'decision' : 'look';
    case 'read': case 'ask': case 'guardian': case 'piece': return step.do;
    case 'key': case 'part': case 'bring': case 'build': case 'company': case 'plank': return 'fetch or make';
    case 'power': case 'lamp': case 'transmitter': case 'shrines': return 'work a machine';
    case 'board': return 'go';
  }
}

/** Tiles beyond the edge of a place within which something there would still be come across. */
const STRAY_MARGIN = 3;

function countStrayPages({ island }: AutoPlayer): number {
  return island.interactables.filter((thing) => {
    if (thing.type !== 'container' || !thing.guaranteed.some((stack) => stack.item === 'journal_page')) return false;
    const site = island.sites[thing.siteId]!;
    return distance(thing.tile, site.centre) > site.radius + STRAY_MARGIN;
  }).length;
}

function describeImpasse(player: AutoPlayer): Impasse {
  const { state } = player;
  const quest = leadingQuest(player);
  const step = quest?.objectives.find((objective) => !objective.hidden && !objective.done);
  return {
    quest: quest ? `${quest.title} (${quest.templateId})` : 'none leads the story', step: step ? `${step.description} (${step.kind}, ${step.progress}/${step.count})` : 'none',
    intention: player.intention, tile: { ...state.player.tile }, day: Math.floor(state.clockMinutes / 1440) + 1,
    recentRefusals: [...player.recentRefusals],
    suspicion: suspect(player),
  };
}

/**
 * An informed guess at who is to blame, made after play has stopped and so free to look at
 * what the player could not see. Something that cannot be walked to is the game's fault;
 * something merely not found may be the player's.
 */
function suspect(player: AutoPlayer): string {
  const { ctx, state, island } = player;
  const canWalkTo = (tile: { x: number; y: number }): boolean =>
    findPlayerPath(ctx, state.player.tile, tile, 1) !== null;
  for (const quest of state.quests.filter((candidate) => candidate.status === 'active')) {
    const step = quest.objectives.find((objective) => !objective.hidden && !objective.done);
    if (step?.kind !== 'kill_monsters') continue;
    const shutIn = livingMonsters(state).find((monster) => monster.siteId === step.targetId && !monster.isHallucination && !canWalkTo(monster.tile));
    if (shutIn) return `THE GAME: "${quest.title}" wants a ${shutIn.kind} dead that stands at (${shutIn.tile.x}, ${shutIn.tile.y}), where nobody can walk`;
  }
  const unopened = island.interactables.filter((thing) => thing.type === 'container' && !state.interactables[thing.id]?.opened).length;
  const FEW = 15;
  if (player.lastShortage && player.intention.includes('looking for') && unopened < FEW) {
    return `THE ECONOMY: all but ${unopened} containers had been opened and there was still not enough ${player.lastShortage}`;
  }
  return 'UNCLEAR: probably the automated player, which is simple; play the seed by hand to be sure';
}
