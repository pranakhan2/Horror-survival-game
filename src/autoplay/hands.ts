/**
 * The automated player's hands and feet: each function does one thing a person could
 * do by tapping, and lets the game run until it is done. Whatever interrupts (a fight,
 * a collapse) is dealt with on the way. Nothing here changes the game except through
 * the intents the interface itself calls.
 */
import type { ItemId } from '../content/ids';
import { answerEncounter } from './choosing';
import { GridPoint, chebyshevDistance, distance } from '../core/grid';
import { Rng } from '../core/rng';
import type { Game } from '../game/game';
import {
  ActionResult, interactWith, inventoryCapacity, isShelterSecure, setPlayerDestination, stopPlayer, submitLockCode, takeAllFromContainer, unbarDoor,
} from '../sim/gameplay';
import { countItem } from '../sim/inventory';
import { buildingAtTile } from '../sim/queries';
import type { ContainerSpot } from '../world/types';
import { fightOn } from './combatPolicy';
import type { HumanTimeModel } from './humanTime';
import { Knowledge } from './knowledge';
import type { Profile } from './profiles';
import type { PuzzleRecord } from './puzzles';
import { Milestone, PlayRecorder } from './recorder';
import { StuckDetector, StuckKind } from './stuckDetector';
import { lookAfterSelf, makeRoomInPack } from './survival';

/** Why a run is over. Thrown to unwind from wherever the player happens to be. */
export type StopReason =
  | { type: 'ending' } | { type: 'checkpoint' } | { type: 'max_hours' } | { type: 'stuck'; kind: StuckKind | 'nothing_left_to_try'; reason: string };

export class StopPlaying extends Error {
  constructor(readonly why: StopReason) {
    super(why.type);
  }
}

export interface PlayerSettings {
  profile: Profile;
  ending: 'ritual_undone' | 'escaped' | 'joined_the_fog';
  timeModel: HumanTimeModel;
  /** At the altar: the plain way, or one of those that have to be earned. Only counts for `ritual_undone`. */
  final: FinalWay;
  /** What he does about guardians: what suits his profile, or always the one or the other, for trying them out. */
  guardians: 'as_he_is' | 'words' | 'fight';
  /** Whether he calls on people when they show that they have something to say, or on the chance of it, as he had to before they showed it. */
  calls: 'when_shown' | 'on_the_chance';
  /** Seconds simulated at a time. The game itself allows no more than 0.1. */
  stepSeconds: number;
  /** Estimated hours after which a run is given up. */
  maxHours: number;
  until: Milestone | null;
}

export const FINAL_WAYS = ['plain', 'name_it', 'two_voices', 'betrayer_holds', 'stay_behind'] as const;
/** How the gate is to be shut. */
export type FinalWay = (typeof FINAL_WAYS)[number];

/** Walks are looked over this often, in seconds, for hunger, darkness and wounds. */
const SELF_CHECK_SECONDS = 4;
/** Attempts at one walk or one tap that get no nearer before it is given up. */
const MOST_FRUITLESS_ATTEMPTS = 4;
/** A single walk is given up after this long, in seconds. */
const LONGEST_WALK_SECONDS = 900;

/** Everything that plays: the game, the books, and what the player knows and has lately tried. */
export class AutoPlayer {
  readonly recorder: PlayRecorder;
  readonly knowledge: Knowledge;
  readonly stuck: StuckDetector;
  /** The player's own whims, apart from the game's dice. */
  readonly rng: Rng;
  /** What he is trying to do, for the report should he get stuck. */
  intention = 'arriving';
  /** Topics already raised, as "person:topic". */
  readonly topicsRaised = new Set<string>();
  /** The chapter he has set himself to, by quest id; once begun it is seen through. */
  chapterInHand: number | null = null;
  /** What he last went looking for. */
  lastShortage: ItemId | null = null;
  /** Nights spent waiting for others to bring in what the island no longer had lying about. */
  nightsWaited = 0;
  /** By quest, the step he has begun and will finish before he turns to another. */
  readonly stepsBegun = new Map<number, string>();
  /** Favours that could not be carried further. */
  readonly favoursGivenUp = new Set<number>();
  /** Estimated seconds spent looking for what each favour wants, by quest. */
  readonly favourSearches = new Map<number, number>();
  /** Game minute before which someone is not asked again what they want, by person. */
  readonly askAgainAt = new Map<number, number>();
  /** Chapters turned to for want of anything else, that could not go on either. */
  readonly chaptersSetAside = new Set<number>();
  /** Chapters finished, as last looked. */
  chaptersDone = 0;
  /** Curios he has laid a hand on. */
  readonly curiosLookedAt = new Set<number>();
  /** Calls on people, made on the chance of a favour or a story: how many, and how many gave him nothing new; for the report. */
  readonly calls = { made: 0, empty: 0, emptySeconds: 0 };
  /** Curios that wanted something he had not got, or another hour. */
  readonly curiosPutOff = new Set<number>();
  /** Every puzzle he has met, by the name of its step. */
  readonly puzzles = new Map<string, PuzzleRecord>();
  readonly guardiansMet: { ground: string; way: 'words' | 'fight' }[] = [];
  /** What he is fighting for just now, when it is something the report asks after. */
  fightingFor: string | null = null;
  readonly fightsThatCount: { over: string; outcome: string }[] = [];
  /** Visits to a person, one after another, that brought nothing new of their own story. */
  readonly emptyVisits = new Map<number, number>();
  /** When each person was last asked to part with something, and how often they had none, by "person:item". */
  readonly askedForGoods = new Map<string, { day: number; inVain: number }>();
  /** Which of the endings at the altar was on offer when he stood there. */
  finalWaysOffered: string[] = [];
  /** Which of them he took, in order. */
  readonly finalWaysTaken: string[] = [];
  /** Whether he means his lamp to burn, whatever the hour; null when it is as usual. */
  lightWish: boolean | null = null;
  private isEncounterWaiting = false;
  /** Game minute before which sleep is not worth trying again. */
  restPostponedUntil = 0;
  /** Everything the player was ever short of, and how often. */
  readonly shortages = new Map<string, number>();
  private secondsSinceSelfCheck = 0;
  private lastUsedId: number | null = null;
  private lastPromptId: number | null = null;
  fightsSoFar = 0;
  readonly recentRefusals: string[] = [];

  constructor(readonly game: Game, readonly settings: PlayerSettings) {
    this.recorder = new PlayRecorder(game, settings.timeModel);
    this.knowledge = new Knowledge(game, this.recorder);
    this.stuck = new StuckDetector(game.state);
    this.rng = new Rng(`${game.state.seed}/autoplay`);
    this.recorder.onProgress = (what) => this.stuck.noteProgress(what, game.state);
    game.events.on('interactableUsed', ({ interactableId }) => { this.lastUsedId = interactableId; });
    game.events.on('codeLockPrompt', ({ interactableId }) => { this.lastPromptId = interactableId; });
    game.events.on('combatStarted', () => { this.fightsSoFar++; });
    game.events.on('combatEnded', ({ outcome }) => { if (this.fightingFor) this.fightsThatCount.push({ over: this.fightingFor, outcome }); });
    game.events.on('incident', ({ id }) => { if (id.startsWith('encounter:')) this.isEncounterWaiting = true; });
    game.events.on('innerDoorOpened', () => this.knowledge.reconsider());
    game.events.on('levelGained', () => this.knowledge.reconsider());
    game.events.on('itemAcquired', ({ item }) => {
      if (item.endsWith('_key') || item === 'lockpick_set' || item === 'crowbar') this.knowledge.reconsider();
    });
  }

  get ctx() { return this.game.context; }
  get state() { return this.game.state; }
  get island() { return this.game.island; }
  get profile() { return this.settings.profile; }
  get time() { return this.settings.timeModel; }

  inPack(item: ItemId): number { return countItem(this.state.player.inventory, item); }
  inStash(item: ItemId): number { return countItem(this.state.base.stash, item); }
  owned(item: ItemId): number { return this.inPack(item) + this.inStash(item); }
  get freeSlots(): number { return inventoryCapacity(this.state) - this.state.player.inventory.length; }
  distanceTo(tile: GridPoint): number { return distance(this.state.player.tile, tile); }

  /** One moment of play, and any fight it brings. */
  tick(): void {
    this.advance();
    if (this.state.combat) fightOn(this);
    if (this.isEncounterWaiting && !this.state.combat) {
      this.isEncounterWaiting = false;
      answerEncounter(this);
    }
    this.secondsSinceSelfCheck += this.settings.stepSeconds;
    if (this.secondsSinceSelfCheck < SELF_CHECK_SECONDS) return;
    this.secondsSinceSelfCheck = 0;
    lookAfterSelf(this);
  }

  /** One moment of play and nothing else. For fights, which look after themselves. */
  advance(): void {
    const isWalking = this.state.player.path.length > 0 && !this.state.combat;
    this.game.update(this.settings.stepSeconds);
    this.recorder.sample(isWalking);
    this.stopIfDone();
  }

  /** Ends the run when there is nothing more to play for. */
  stopIfDone(): void {
    const { until, maxHours } = this.settings;
    if (until && this.recorder.milestones.has(until)) throw new StopPlaying({ type: 'checkpoint' });
    if (this.game.isOver) throw new StopPlaying({ type: 'ending' });
    if (this.recorder.estimatedSeconds > maxHours * 3600) throw new StopPlaying({ type: 'max_hours' });
    const verdict = this.stuck.verdict(this.state);
    if (verdict) throw new StopPlaying({ type: 'stuck', ...verdict });
  }

  /** Remembers a refusal. Returns whether the thing was done. */
  attempt(intent: string, result: ActionResult): boolean {
    this.recorder.sample();
    if (result.ok) return true;
    this.stuck.noteRefusal(intent, result.reason);
    this.recentRefusals.push(`${intent}: ${result.reason}`);
    if (this.recentRefusals.length > 5) this.recentRefusals.shift();
    this.stopIfDone();
    return false;
  }

  chargeMenu(seconds: number): void { this.recorder.charge('menus', seconds); }

  tapUsedOn(interactableId: number): boolean { return this.lastUsedId === interactableId; }
  isAskedForCode(interactableId: number): boolean { return this.lastPromptId === interactableId; }
  forgetTaps(): void { this.lastUsedId = null; this.lastPromptId = null; }
}

/** Lets time pass standing still. */
export function wait(player: AutoPlayer, seconds: number): void {
  for (let waited = 0; waited < seconds; waited += player.settings.stepSeconds) player.tick();
}

/** Walks to within some tiles of a place. Returns whether he got there. */
export function walkTo(player: AutoPlayer, tile: GridPoint, within = 0): boolean {
  return pursue(player, tile, () => setPlayerDestination(player.ctx, tile), () => chebyshevDistance(player.state.player.tile, tile) <= within);
}

/** Goes to a thing and uses it. Returns whether his hand was laid on it. */
export function use(player: AutoPlayer, interactableId: number): boolean {
  const { tile } = player.island.interactables[interactableId]!;
  player.forgetTaps();
  return pursue(player, tile, () => interactWith(player.ctx, interactableId), () => player.tapUsedOn(interactableId));
}

/** Taps, waits for the walk to end, and taps again after an interruption, until arrived or plainly getting nowhere. */
function pursue(player: AutoPlayer, goal: GridPoint, tap: () => ActionResult, hasArrived: () => boolean): boolean {
  let fruitless = 0;
  let nearest = Infinity;
  const giveUpAt = player.state.playSeconds + LONGEST_WALK_SECONDS;
  while (!hasArrived()) {
    if (fruitless >= MOST_FRUITLESS_ATTEMPTS || player.state.playSeconds > giveUpAt) {
      stopPlayer(player.ctx);
      return false;
    }
    unbarIfLeaving(player, goal);
    if (!player.attempt('walk', tap())) return false;
    const fights = player.fightsSoFar;
    while (player.state.player.path.length > 0 && !hasArrived() && player.fightsSoFar === fights) player.tick();
    if (hasArrived()) break;
    const gap = player.distanceTo(goal);
    fruitless = gap < nearest - 1 || player.fightsSoFar !== fights ? 0 : fruitless + 1;
    nearest = Math.min(nearest, gap);
    player.tick();
  }
  return true;
}

/** A door he has barred has to be unbarred before he can go out by it. */
function unbarIfLeaving(player: AutoPlayer, goal: GridPoint): void {
  if (!isShelterSecure(player.ctx)) return;
  if (buildingAtTile(player.island, goal) === buildingAtTile(player.island, player.state.player.tile)) return;
  if (player.attempt('unbar the door', unbarDoor(player.ctx))) player.chargeMenu(player.time.secondsPerFortification);
}

/** Opens a container and takes what is in it. Returns whether it was opened. */
export function openContainer(player: AutoPlayer, container: ContainerSpot): boolean {
  if (!use(player, container.id)) return false;
  const code = player.knowledge.lockCode(container);
  if (player.isAskedForCode(container.id) && code) {
    player.chargeMenu(player.time.secondsPerLockCode);
    player.attempt('dial the lock', submitLockCode(player.ctx, container.id, code));
  }
  if (!player.state.interactables[container.id]?.opened) return false;
  takeEverything(player, container.id);
  return true;
}

function takeEverything(player: AutoPlayer, containerId: number): void {
  const MOST_TRIES = 6;
  for (let tries = 0; tries < MOST_TRIES; tries++) {
    if (player.state.combat || takeAllFromContainer(player.ctx, containerId).ok) return;
    if (!makeRoomInPack(player, player.state.interactables[containerId]?.contents ?? [])) return;
  }
}
