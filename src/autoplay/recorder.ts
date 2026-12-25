/**
 * The observer: listens to a game and keeps the books. Every second, step, wound and
 * word is charged to whichever part of the game the player says he is busy with, so
 * the parts always add up to the whole.
 */
import type { ItemId, StructureKind } from '../content/ids';
import { distance, GridPoint } from '../core/grid';
import type { Game } from '../game/game';
import { FLAGS } from '../sim/story';
import {
  HumanTimeModel, OverheadCategory, OverheadTally, emptyOverhead, extraWalkingSeconds, readingSeconds, totalOverhead,
} from './humanTime';

export const SEGMENT_IDS = [
  'act_one', 'chapter:light', 'chapter:chapel', 'chapter:wreck', 'chapter:marsh', 'between_chapters', 'chapter:radio', 'dock', 'rite', 'act_three',
  'side:stories', 'side:encounters', 'side:evidence', 'side:people', 'side:building', 'side:exploring', 'upkeep',
] as const;
/** The parts of a game that time is charged to. */
export type SegmentId = (typeof SEGMENT_IDS)[number];

export const MILESTONES = [
  'house_reached', 'shelter_made', 'study_read', 'set_out', 'first_fight_done',
  'light_started', 'light_done', 'chapel_started', 'chapel_done', 'wreck_started', 'wreck_done', 'marsh_started', 'marsh_done',
  'mast_started', 'mast_done', 'all_pieces', 'seal_assembled', 'ferry_called', 'ending',
] as const;
/** Moments worth timing. Also what `--until` accepts. */
export type Milestone = (typeof MILESTONES)[number];

export interface SegmentTally {
  simulatedSeconds: number;
  overhead: OverheadTally;
  gameMinutes: number;
  /** Of the simulated seconds, those spent on the move. */
  walkingSeconds: number;
  tilesWalked: number;
  fightsWon: number;
  fightsFled: number;
  fightsLost: number;
  collapses: number;
  damageTaken: number;
  sanityLost: number;
  containersOpened: number;
  notesRead: number;
  itemsUsed: Partial<Record<ItemId, number>>;
  /** Estimated seconds spent looking for something, by what it was. */
  waitingOn: Record<string, number>;
}

export interface MilestoneRecord {
  simulatedSeconds: number;
  estimatedSeconds: number;
  day: number;
  level: number;
}

export type NightAttackOutcome = 'met_at_home' | 'repelled' | 'damaged' | 'robbed' | 'terrible';

const MINUTES_PER_DAY = 1440;
const TILES_THAT_COUNT_AS_NEWS = 250;

export function emptyTally(): SegmentTally {
  return {
    simulatedSeconds: 0, overhead: emptyOverhead(), gameMinutes: 0, walkingSeconds: 0, tilesWalked: 0, fightsWon: 0, fightsFled: 0, fightsLost: 0, collapses: 0,
    damageTaken: 0, sanityLost: 0, containersOpened: 0, notesRead: 0, itemsUsed: {}, waitingOn: {},
  };
}

/** Both clocks together: what the part would take a person. */
export function estimatedSeconds(tally: SegmentTally): number {
  return tally.simulatedSeconds + totalOverhead(tally.overhead);
}

export function addTallies(tallies: Iterable<SegmentTally>): SegmentTally {
  const sum = emptyTally();
  for (const tally of tallies) {
    for (const key of NUMERIC_FIELDS) sum[key] += tally[key];
    for (const category of Object.keys(sum.overhead) as OverheadCategory[]) sum.overhead[category] += tally.overhead[category];
    for (const [item, count] of Object.entries(tally.itemsUsed) as [ItemId, number][]) sum.itemsUsed[item] = (sum.itemsUsed[item] ?? 0) + count;
    for (const [what, seconds] of Object.entries(tally.waitingOn)) sum.waitingOn[what] = (sum.waitingOn[what] ?? 0) + seconds;
  }
  return sum;
}

const NUMERIC_FIELDS = [
  'simulatedSeconds', 'gameMinutes', 'walkingSeconds', 'tilesWalked', 'fightsWon', 'fightsFled', 'fightsLost', 'collapses', 'damageTaken', 'sanityLost',
  'containersOpened', 'notesRead',
] as const satisfies readonly (keyof SegmentTally)[];

export class PlayRecorder {
  readonly segments = new Map<SegmentId, SegmentTally>();
  readonly milestones = new Map<Milestone, MilestoneRecord>();
  readonly nightAttacks: NightAttackOutcome[] = [];
  /** Structures, in the order they were built. */
  readonly structuresBuilt: StructureKind[] = [];
  readonly buildingsEntered = new Set<number>();
  /** Sites the player has stood in, as against merely heard of. */
  readonly sitesVisited = new Set<number>();
  /** Called whenever something new happens, for the stuck detector. */
  onProgress: (what: string) => void = () => {};

  /** Estimated seconds by a finer division than the segments: a person, an encounter, a step of a chapter. */
  readonly details = new Map<string, number>();
  /** Of that, what went on walking, and how far. */
  readonly detailWalks = new Map<string, { seconds: number; tiles: number }>();
  private focus: SegmentId = 'act_one';
  private detail: string | null = null;
  private waitingFor: string | null = null;
  private lastTile: GridPoint;
  private last: { playSeconds: number; clockMinutes: number; health: number; sanity: number };
  private estimatedSoFar = 0;
  private readonly textsShown = new Set<string>();
  private journalToRead: string[] = [];
  /** Every line of the pages that are written again and again, so that only what is new in them is read. */
  private readonly linesRead = new Set<string>();
  private readonly entriesRead = new Set<number>();
  private tilesSinceNews = 0;
  private exploredAtLastNews = 0;

  constructor(private readonly game: Game, readonly model: HumanTimeModel) {
    const { state } = game;
    this.lastTile = { ...state.player.tile };
    this.last = this.readings();
    this.listen();
    for (const entry of state.journal) this.journalToRead.push(entry.text);
  }

  /** The whole game so far, as a person would have taken it, in seconds. */
  get estimatedSeconds(): number { return this.estimatedSoFar; }
  get currentFocus(): SegmentId { return this.focus; }

  tally(segment: SegmentId = this.focus): SegmentTally {
    let tally = this.segments.get(segment);
    if (!tally) this.segments.set(segment, (tally = emptyTally()));
    return tally;
  }

  /** From now on, time belongs to this part of the game. */
  setFocus(segment: SegmentId, detail: string | null = null): void {
    this.sample();
    this.focus = segment;
    this.detail = detail;
  }

  /** Charges whatever is done in `act` to another part of the game, and then goes back to this one. */
  during<Result>(segment: SegmentId, detail: string | null, act: () => Result): Result {
    const before = { focus: this.focus, detail: this.detail };
    this.setFocus(segment, detail);
    try {
      return act();
    } finally {
      this.setFocus(before.focus, before.detail);
    }
  }

  /** Everything he has been shown, for working things out from. */
  textsRead(): string[] {
    return [...this.textsShown];
  }

  private spend(seconds: number): void {
    this.estimatedSoFar += seconds;
    if (this.detail) this.details.set(this.detail, (this.details.get(this.detail) ?? 0) + seconds);
  }

  private noteWalk(seconds: number, tiles: number): void {
    if (!this.detail) return;
    const walk = this.detailWalks.get(this.detail) ?? { seconds: 0, tiles: 0 };
    this.detailWalks.set(this.detail, { seconds: walk.seconds + seconds, tiles: walk.tiles + tiles });
  }

  /** From now on, time is spent looking for this; null when nothing is wanting. */
  setWaitingFor(what: string | null): void {
    this.sample();
    this.waitingFor = what;
  }

  /** Charges extra human time to the current part. */
  charge(category: OverheadCategory, seconds: number): void {
    const tally = this.tally();
    tally.overhead[category] += seconds;
    this.spend(seconds);
    if (this.waitingFor) tally.waitingOn[this.waitingFor] = (tally.waitingOn[this.waitingFor] ?? 0) + seconds;
  }

  /** The player reads something. A text seen before is recognised and tapped away. */
  read(text: string): void {
    this.charge('reading', this.textsShown.has(text) ? this.model.secondsPerCard : readingSeconds(text, this.model));
    this.textsShown.add(text);
  }

  /** Brings the books up to the present. Call after every update, and after anything that moves the clock. */
  sample(isWalking = false): void {
    const now = this.readings();
    const tally = this.tally();
    const seconds = now.playSeconds - this.last.playSeconds;
    tally.simulatedSeconds += seconds;
    this.spend(seconds);
    if (this.waitingFor) tally.waitingOn[this.waitingFor] = (tally.waitingOn[this.waitingFor] ?? 0) + seconds;
    tally.gameMinutes += now.clockMinutes - this.last.clockMinutes;
    tally.damageTaken += Math.max(0, this.last.health - now.health);
    tally.sanityLost += Math.max(0, this.last.sanity - now.sanity);
    this.last = now;
    if (isWalking) tally.walkingSeconds += seconds;
    if (isWalking) {
      const added = extraWalkingSeconds(seconds, this.model);
      this.charge('walking', added);
      this.noteWalk(seconds + added, 0);
    }
    if (this.journalToRead.length > 0) this.readJournal();
    this.watchForMilestones();
  }

  private readings(): PlayRecorder['last'] {
    const { playSeconds, clockMinutes, player } = this.game.state;
    return { playSeconds, clockMinutes, health: player.health, sanity: player.sanity };
  }

  /** An entry already read and now written again is the page of what he believes: he looks for what is new in it. */
  private noteEntry(entryId: number): void {
    const { text } = this.game.state.journal[entryId]!;
    if (!this.entriesRead.has(entryId)) {
      this.entriesRead.add(entryId);
      for (const line of text.split('\n')) this.linesRead.add(line);
      this.journalToRead.push(text);
      return;
    }
    const lines = text.split('\n').filter((line) => line !== '' && !this.linesRead.has(line));
    for (const line of lines) this.linesRead.add(line);
    this.during('side:evidence', null, () => this.charge('reading', readingSeconds(lines.join(' '), this.model) * this.model.shareOfJournalRead));
  }

  /** Entries are written just before or just after the card that says the same, so they are looked at a moment later. */
  private readJournal(): void {
    const entries = this.journalToRead;
    this.journalToRead = [];
    for (const text of entries) {
      if (this.wasShown(text)) continue;
      this.charge('reading', readingSeconds(text, this.model) * this.model.shareOfJournalRead);
      this.textsShown.add(text);
    }
  }

  private wasShown(text: string): boolean {
    if (this.textsShown.has(text)) return true;
    // What somebody said is written down with "So-and-so told me" before it.
    const spoken = /: "([\s\S]+)"$/.exec(text)?.[1];
    return spoken !== undefined && [...this.textsShown].some((shown) => shown.includes(spoken));
  }

  /** Remembers the moment something was first reached. */
  mark(milestone: Milestone): void {
    if (this.milestones.has(milestone)) return;
    const { state } = this.game;
    this.milestones.set(milestone, {
      simulatedSeconds: state.playSeconds, estimatedSeconds: this.estimatedSoFar,
      day: Math.floor(state.clockMinutes / MINUTES_PER_DAY) + 1, level: state.player.level,
    });
  }

  private watchForMilestones(): void {
    const { state } = this.game;
    if (!this.milestones.has('set_out') && state.storyteller.mainStoryStage === 'gathering') this.mark('set_out');
    if (!this.milestones.has('all_pieces') && state.storyteller.mainStoryStage === 'the_choice') this.mark('all_pieces');
    if (!this.milestones.has('first_fight_done') && state.flags[FLAGS.firstFightOver] === true) this.mark('first_fight_done');
    if (!this.milestones.has('seal_assembled') && state.flags[FLAGS.sealAssembled] === true) this.mark('seal_assembled');
    if (!this.milestones.has('ferry_called') && state.flags[FLAGS.ferryRecalled] === true) this.mark('ferry_called');
  }

  private listen(): void {
    const { events, state, island } = this.game;
    const news = (what: string): void => this.onProgress(what);
    const { model } = this;

    events.on('incident', ({ id, text }) => {
      const [kind] = id.split(':');
      const aside: SegmentId | undefined = kind === 'encounter' || kind === 'encounter_after' ? 'side:encounters' : kind === 'evidence' ? 'side:evidence' : undefined;
      if (aside) this.during(aside, kind === 'evidence' ? null : id.replace('_after', ''), () => this.read(text));
      else this.read(text);
      if (id === 'night_attack') this.noteNightAttack();
    });
    events.on('noteRead', ({ text }) => { this.read(text); this.tally().notesRead++; news('reading a note'); });
    events.on('journalWritten', ({ entryId }) => this.noteEntry(entryId));
    events.on('questStarted', ({ questId }) => this.readObjective(questId));
    events.on('questAdvanced', ({ questId }) => { this.readObjective(questId); news(`advancing "${this.questTitle(questId)}"`); });
    events.on('questStarted', ({ questId }) => this.markChapter(questId, 'started'));
    events.on('questCompleted', ({ questId }) => {
      this.markChapter(questId, 'done');
      news(`finishing "${this.questTitle(questId)}"`);
    });
    events.on('baseEstablished', () => { this.mark('house_reached'); news('reaching the house'); });
    events.on('gameEnded', () => this.mark('ending'));

    events.on('playerArrived', ({ tile }) => this.noteStep(tile));
    events.on('siteDiscovered', () => news('finding a place'));
    events.on('buildingEntered', ({ buildingId }) => {
      if (this.buildingsEntered.has(buildingId)) return;
      this.buildingsEntered.add(buildingId);
      this.charge('looking', model.secondsPerNewBuilding);
      news('going into a building');
    });
    events.on('containerOpened', ({ interactableId }) => {
      this.charge('menus', model.secondsPerContainer);
      if (this.openedBefore.has(interactableId)) return;
      this.openedBefore.add(interactableId);
      this.tally().containersOpened++;
      news('opening a container');
    });
    events.on('itemUsed', ({ item }) => {
      const { itemsUsed } = this.tally();
      itemsUsed[item] = (itemsUsed[item] ?? 0) + 1;
    });
    events.on('itemCrafted', () => this.charge('menus', model.secondsPerCraft));
    events.on('structureBuilt', ({ kind }) => {
      this.structuresBuilt.push(kind);
      this.charge('menus', model.secondsPerBuild);
      news(`building the ${kind}`);
    });
    events.on('survivorMet', () => news('meeting someone'));
    events.on('survivorJoined', () => news('someone moving in'));
    events.on('levelGained', () => news('gaining a level'));
    events.on('deviceActivated', () => news('working a device'));
    events.on('monsterKilled', () => news('killing something'));

    events.on('combatStarted', () => this.charge('fighting', model.secondsPerFight));
    events.on('turnStarted', ({ combatant }) => { if (combatant.type === 'player') this.charge('fighting', model.secondsPerCombatTurn); });
    events.on('combatEnded', ({ outcome }) => {
      const tally = this.tally();
      if (outcome === 'victory') tally.fightsWon++;
      else if (outcome === 'fled') tally.fightsFled++;
      else tally.fightsLost++;
    });
    events.on('playerCollapsed', () => {
      this.tally().collapses++;
      // He was carried home: the next step is measured from there.
      this.lastTile = { ...state.player.tile };
    });
    for (const site of island.sites) if (distance(state.player.tile, site.centre) <= site.radius) this.sitesVisited.add(site.id);
  }

  private readonly openedBefore = new Set<number>();

  private questTitle(questId: number): string {
    return this.game.state.quests.find((quest) => quest.id === questId)?.title ?? `quest ${questId}`;
  }

  private readObjective(questId: number): void {
    const quest = this.game.state.quests.find((candidate) => candidate.id === questId);
    // The journal lists everything that could be done now, not only the first of it.
    const lines = quest?.objectives.filter((step) => !step.hidden && !step.done).map(({ description }) => description) ?? [];
    for (const line of lines) if (!this.textsShown.has(line)) this.read(line);
  }

  private markChapter(questId: number, moment: 'started' | 'done'): void {
    const templateId = this.game.state.quests.find((quest) => quest.id === questId)?.templateId;
    if (templateId === 'main:settle' && moment === 'done') this.mark('shelter_made');
    if (templateId === 'main:study' && moment === 'done') this.mark('study_read');
    if (templateId === 'main:radio') this.mark(`mast_${moment}`);
    const chapter = (['light', 'chapel', 'wreck', 'marsh'] as const).find((id) => templateId === `chapter:${id}`);
    if (chapter) this.mark(`${chapter}_${moment}`);
  }

  private noteNightAttack(): void {
    const last = this.game.state.storyteller.history.filter((entry) => entry.startsWith('night_attack:')).at(-1)?.split(':')[1];
    this.nightAttacks.push(last === 'repelled' || last === 'damaged' || last === 'robbed' || last === 'terrible' ? last : 'met_at_home');
  }

  private noteStep(tile: GridPoint): void {
    const { island, state } = this.game;
    this.tally().tilesWalked += distance(this.lastTile, tile);
    this.noteWalk(0, distance(this.lastTile, tile));
    this.lastTile = { ...tile };
    for (const site of island.sites) {
      if (this.sitesVisited.has(site.id) || distance(tile, site.centre) > site.radius) continue;
      this.sitesVisited.add(site.id);
      this.charge('looking', this.model.secondsPerNewSite);
      this.onProgress(`coming to ${site.name}`);
    }
    // New ground counts as getting somewhere, but only in good measure.
    if (++this.tilesSinceNews < 20) return;
    this.tilesSinceNews = 0;
    const explored = state.explored.reduce((sum, seen) => sum + seen, 0);
    if (explored - this.exploredAtLastNews < TILES_THAT_COUNT_AS_NEWS) return;
    this.exploredAtLastNews = explored;
    this.onProgress('seeing new ground');
  }
}
