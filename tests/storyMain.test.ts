/** The main story, its puzzles and side journeys, and each of its endings. */
import { describe, expect, it } from 'vitest';
import type { GameState, QuestState } from '../src/sim/types';
import {
  acceptTheFog, availableStoryChoices, chooseStoryChoice, confirmLeaveIsland, debugCompleteQuest, debugJumpTo, performRitual,
} from '../src/sim/story/index';
import { FLAGS } from '../src/sim/story/flags';
import { noteContent, readNote } from '../src/sim/story/notes';
import type { ItemStack } from '../src/content/defs';
import type { NoteSpot } from '../src/world/types';
import {
  allWriting, brokenLines, enterHome, give, lootContainer, passTime, RUNE_ORDER, SAFE_DIGITS, settleResident, startStoryGame, StoryGame,
  goToSite, useDevice,
} from './helpers/storyIsland';
import { playQuest, skipFirstFight } from './helpers/storyPlay';

const stageOf = (game: StoryGame): GameState['storyteller']['mainStoryStage'] => game.state.storyteller.mainStoryStage;
const questStatus = (game: StoryGame, templateId: string): string | undefined =>
  game.state.quests.find((quest) => quest.templateId === templateId)?.status;

const questNamed = (game: StoryGame, templateId: string): QuestState => game.state.quests.find((quest) => quest.templateId === templateId)!;

function reachGathering(game: StoryGame): void {
  enterHome(game);
  expect(stageOf(game)).toBe('homecoming');
  useDevice(game, 'uncle_desk');
  expect(stageOf(game)).toBe('the_study');
  game.ctx.events.emit('buildingLeft', { buildingId: 0 });
  expect(stageOf(game)).toBe('gathering');
}

/** Everything the seal needs besides the pieces, and the joining of it. */
function joinSeal(game: StoryGame): void {
  gatherFragments(game);
  give(game, { item: 'journal_page', quantity: 3 });
  touchStones(game, RUNE_ORDER);
  give(game, ...RITE_NEEDS);
  useDevice(game, 'uncle_desk');
  expect(chooseStoryChoice(game.ctx, 'prepare_rite').ok).toBe(true);
  expect(chooseStoryChoice(game.ctx, 'assemble_seal').ok).toBe(true);
}

/** Whatever it was that the uncle did, one of these undoes it. */
const RITE_NEEDS: ItemStack[] = [{ item: 'candle', quantity: 2 }, { item: 'wire', quantity: 1 }, { item: 'salt', quantity: 1 }, { item: 'scrap_metal', quantity: 1 }];

function gatherFragments(game: StoryGame): void {
  for (const spot of game.ctx.island.interactables) {
    if (spot.type === 'container' && spot.guaranteed.some((stack) => stack.item === 'ritual_fragment')) lootContainer(game, spot.id);
  }
}

function touchStones(game: StoryGame, order: readonly number[]): void {
  for (const glyph of order) useDevice(game, 'rune_stone', (stone) => stone.glyph === glyph);
}

function powerUp(game: StoryGame, siteId: number): void {
  give(game, { item: 'fuel_can', quantity: 1 }, { item: 'fuse', quantity: 1 });
  useDevice(game, 'generator', (generator) => generator.siteId === siteId);
}

describe('main story', () => {
  it('opens on the dock with a purpose', () => {
    const game = startStoryGame('opening');
    passTime(game, 5);
    expect(game.incidents[0]!.id).toBe('opening');
    expect(questStatus(game, 'main:arrival')).toBe('active');
    expect(game.state.journal.length).toBeGreaterThan(0);
  });

  it('names the place where the next loose page is, and marks that place', () => {
    const game = startStoryGame('next page');
    reachGathering(game);
    gatherFragments(game);
    const quest = (templateId: string) => game.state.quests.find((candidate) => candidate.templateId === templateId)!;
    const holders = (): number[] => game.ctx.island.interactables.flatMap((spot) =>
      (spot.type === 'container' && spot.guaranteed.some(({ item }) => item === 'journal_page') && !game.state.interactables[spot.id]?.opened ? [spot.id] : []));
    for (let left = holders(); left.length > 0; left = holders()) {
      const { name, id } = game.ctx.island.sites[quest('main:line').markerSiteId!]!;
      expect(quest('main:seal').markerSiteId).toBe(id);
      for (const templateId of ['main:line', 'main:seal']) expect(quest(templateId).objectives[0]!.description).toContain(name.replace(/^The /, 'the '));
      const next = left.find((spotId) => game.ctx.island.interactables[spotId]!.siteId === id);
      expect(next, 'the page is where the mark is').toBeDefined();
      lootContainer(game, next!);
    }
    expect(quest('main:line').status).toBe('completed');
  });

  it('can be driven to the sealing of the gate', () => {
    const game = startStoryGame('seal');
    reachGathering(game);
    expect(questStatus(game, 'main:arrival')).toBe('completed');
    expect(questStatus(game, 'main:settle'), 'the desk may be read before the fire is lit').toBe('active');
    gatherFragments(game);
    expect(stageOf(game)).toBe('the_choice');
    expect(questStatus(game, 'main:seal')).toBe('active');
    useDevice(game, 'uncle_desk');
    expect(availableStoryChoices(game.ctx), 'pieces alone are not enough').toEqual([]);
    give(game, { item: 'journal_page', quantity: 3 });
    touchStones(game, RUNE_ORDER);
    useDevice(game, 'ritual_altar');
    expect(performRitual(game.ctx).ok, 'the pieces must be joined first').toBe(false);
    useDevice(game, 'uncle_desk');
    expect(availableStoryChoices(game.ctx), 'the ceremony is still spoiled').toEqual([]);
    give(game, ...RITE_NEEDS);
    expect(availableStoryChoices(game.ctx).map((c) => c.id)).toEqual(['prepare_rite']);
    chooseStoryChoice(game.ctx, 'prepare_rite');
    expect(availableStoryChoices(game.ctx).map((c) => c.id)).toEqual(['assemble_seal']);
    chooseStoryChoice(game.ctx, 'assemble_seal');
    expect(game.state.player.inventory.some((stack) => stack.item === 'ritual_fragment')).toBe(false);
    useDevice(game, 'ritual_altar');
    expect(game.incidents.some((card) => card.id === 'the_approach')).toBe(true);
    expect(performRitual(game.ctx).ok, 'the Hierophant bars the way').toBe(false);
    expect(availableStoryChoices(game.ctx).map((c) => c.id)).toEqual(['face_hierophant']);
    give(game, { item: 'salt_ward', quantity: 1 });
    expect(availableStoryChoices(game.ctx).map((c) => c.id)).toEqual(['perform_ritual', 'face_hierophant']);
    game.state.playSeconds = 18 * 3600 + 5 * 60;
    const endings: string[] = [];
    game.ctx.events.on('gameEnded', ({ ending }) => endings.push(ending));
    expect(performRitual(game.ctx).ok).toBe(true);
    expect(endings).toEqual(['ritual_undone']);
    expect(game.state.ending).toBe('ritual_undone');
    expect(stageOf(game)).toBe('ended');
    expect(game.state.journal.at(-1)!.text).toContain('18 hours and 5 minutes');
    expect(performRitual(game.ctx).ok, 'only once').toBe(false);
    expect(brokenLines(allWriting(game))).toEqual([]);
  });

  it('lets the Hierophant be put down instead of held by a ward', () => {
    const game = startStoryGame('fight');
    reachGathering(game);
    joinSeal(game);
    useDevice(game, 'ritual_altar');
    expect(chooseStoryChoice(game.ctx, 'face_hierophant').ok).toBe(true);
    const hierophant = game.state.monsters.find((m) => m.kind === 'unraveled')!;
    expect(hierophant.mood).toBe('stalking');
    hierophant.mood = 'dead';
    useDevice(game, 'ritual_altar');
    expect(performRitual(game.ctx).ok).toBe(true);
  });

  it('can be driven to the ferry, with the household aboard', () => {
    const game = startStoryGame('ferry');
    reachGathering(game);
    settleResident(game, game.state.survivors[0]!);
    skipFirstFight(game);
    useDevice(game, 'radio_transmitter');
    powerUp(game, game.ctx.island.landmarks.radioTower);
    give(game, { item: 'radio_part', quantity: 1 });
    useDevice(game, 'radio_transmitter');
    expect(game.logs.at(-1), 'the gate is drowning everything').toContain('dance tune');
    expect(questStatus(game, 'main:radio')).toBeUndefined();
    for (const id of ['light', 'chapel']) debugCompleteQuest(game.ctx, (debugJumpTo(game.ctx, `${id}_started`), questNamed(game, `chapter:${id}`).id));
    expect(questStatus(game, 'main:radio')).toBe('active');
    playQuest(game, questNamed(game, 'main:radio'));
    expect(game.state.flags[FLAGS.ferryRecalled]).toBe(true);
    const due = game.state.flags[FLAGS.ferryArrivesAt] as number;
    expect(due - game.state.clockMinutes).toBeGreaterThan(24 * 60);
    useDevice(game, 'ferry_ramp');
    expect(confirmLeaveIsland(game.ctx).ok).toBe(false);
    enterHome(game);
    game.state.clockMinutes = due;
    passTime(game, 90, 1);
    expect(game.state.flags[FLAGS.ferryArrived], 'she waits for the dock to be kept').toBeUndefined();
    goToSite(game, game.ctx.island.landmarks.ferryDock);
    const before = game.state.monsters.length;
    passTime(game, 40, 1);
    expect(game.state.monsters.length).toBeGreaterThan(before);
    expect(game.state.flags[FLAGS.ferryArrived]).toBeUndefined();
    passTime(game, 25, 1);
    expect(game.state.flags[FLAGS.ferryArrived]).toBe(true);
    useDevice(game, 'ferry_ramp');
    expect(availableStoryChoices(game.ctx).map((c) => c.id)).toEqual(['leave_with_residents', 'leave_alone']);
    expect(confirmLeaveIsland(game.ctx).ok).toBe(true);
    expect(game.state.ending).toBe('escaped');
    expect(game.state.journal.at(-1)!.text).toContain(game.state.survivors[0]!.name);
    expect(brokenLines(allWriting(game))).toEqual([]);
  });

  it('can be driven to the sea, but only by a mind far gone', () => {
    const game = startStoryGame('sea');
    reachGathering(game);
    useDevice(game, 'ritual_altar');
    game.state.player.sanity = 60;
    expect(acceptTheFog(game.ctx).ok).toBe(false);
    game.state.player.sanity = 12;
    expect(acceptTheFog(game.ctx).ok).toBe(true);
    expect(game.state.ending).toBe('joined_the_fog');
    expect(brokenLines(allWriting(game))).toEqual([]);
  });

  it('writes a last page when gameplay ends the game, and never ends it itself for want of health or sanity', () => {
    const game = startStoryGame('death', 'harrowed');
    game.state.player.health = 0;
    game.state.player.sanity = 0;
    passTime(game, 60);
    expect(game.state.ending).toBeNull();
    game.state.ending = 'died';
    const pages = game.state.journal.length;
    game.ctx.events.emit('gameEnded', { ending: 'died' });
    expect(game.state.journal).toHaveLength(pages + 1);
  });
});

describe('puzzles', () => {
  it('forgets the sequence and frightens the player when a stone is touched out of order', () => {
    const game = startStoryGame('runes');
    touchStones(game, RUNE_ORDER.slice(0, 2));
    expect(game.state.runeSequence).toEqual(RUNE_ORDER.slice(0, 2));
    const before = game.state.player.sanity;
    touchStones(game, [RUNE_ORDER[4]!]);
    expect(game.state.runeSequence).toEqual([]);
    expect(game.state.player.sanity).toBeLessThan(before);
    expect(game.state.flags[FLAGS.stonesBoon]).toBeUndefined();
  });

  it('rewards the right order once, and marks every stone', () => {
    const game = startStoryGame('runes-right');
    game.state.player.sanity = 50;
    let activated = 0;
    game.ctx.events.on('deviceActivated', () => activated++);
    touchStones(game, RUNE_ORDER);
    expect(game.state.flags[FLAGS.stonesBoon]).toBe(true);
    expect(game.state.player.sanity).toBeGreaterThan(60);
    expect(questStatus(game, 'main:stones')).toBe('completed');
    touchStones(game, RUNE_ORDER);
    expect(activated).toBe(RUNE_ORDER.length);
  });

  it('starts a generator part by part, and lights the lamp only with power', () => {
    const game = startStoryGame('generator');
    const { lighthouse } = game.ctx.island.landmarks;
    const atLight = (device: { siteId: number }): boolean => device.siteId === lighthouse;
    useDevice(game, 'lighthouse_lamp');
    expect(game.state.flags[FLAGS.lighthouseLit]).toBeUndefined();
    give(game, { item: 'fuse', quantity: 1 });
    const generator = useDevice(game, 'generator', atLight);
    expect(game.state.interactables[generator.id]).toMatchObject({ fitted: ['fuse'] });
    expect(game.state.interactables[generator.id]!.activated).toBeUndefined();
    give(game, { item: 'fuel_can', quantity: 1 });
    useDevice(game, 'generator', atLight);
    expect(game.state.interactables[generator.id]!.activated).toBe(true);
    useDevice(game, 'lighthouse_lamp');
    expect(game.state.flags[FLAGS.lighthouseLit]).toBe(true);
  });

  it('cleanses a shrine with salt and a candle, and charges for robbing one', () => {
    const cleansed = startStoryGame('shrine');
    useDevice(cleansed, 'shrine');
    expect(chooseStoryChoice(cleansed.ctx, 'cleanse_shrine').ok).toBe(false);
    give(cleansed, { item: 'salt', quantity: 1 }, { item: 'candle', quantity: 1 });
    expect(chooseStoryChoice(cleansed.ctx, 'cleanse_shrine').ok).toBe(true);
    const robbed = startStoryGame('shrine');
    useDevice(robbed, 'shrine');
    const before = robbed.state.player.sanity;
    expect(chooseStoryChoice(robbed.ctx, 'take_offering').ok).toBe(true);
    expect(robbed.state.player.sanity).toBeLessThan(before);
    expect(chooseStoryChoice(robbed.ctx, 'take_offering').ok).toBe(false);
  });
});

describe('notes', () => {
  const notesOf = (game: StoryGame): NoteSpot[] => game.ctx.island.interactables.filter((i): i is NoteSpot => i.type === 'note');

  it('give away the safe, the stones, the pieces, and the need for boards', () => {
    for (let i = 0; i < 30; i++) {
      const game = startStoryGame(`notes-${i}`);
      const contents = notesOf(game).map((note) => ({ note, ...noteContent(game.ctx, note) }));
      expect(brokenLines(contents.flatMap((c) => [c.title, c.text]))).toEqual([]);
      const code = contents.find((c) => c.note.revealsCodeFor !== null)!;
      expect(code.text).toContain(SAFE_DIGITS);
      const roles = contents.map((c) => c.role);
      expect(roles.filter((role) => role === 'chapter').length).toBeGreaterThanOrEqual(8);
      expect(roles).toContain('fragment');
      expect(roles.filter((role) => role === 'boarding')).toHaveLength(1);
    }
  });

  it('are announced as read, and journalled, exactly once', () => {
    const game = startStoryGame('reading');
    const note = notesOf(game)[0]!;
    const before = game.state.journal.length;
    readNote(game.ctx, note);
    readNote(game.ctx, note);
    expect(game.notes).toHaveLength(1);
    expect(game.state.journal).toHaveLength(before + 1);
    expect(game.incidents.at(-1)!.text, 'a second reading still shows the words').toBe(game.notes[0]!.text);
  });

  it('open a chapter by telling where its piece went', () => {
    const game = startStoryGame('leads');
    reachGathering(game);
    const leads = notesOf(game).filter((note) => noteContent(game.ctx, note).role === 'fragment');
    const chapters = (): number => game.state.quests.filter((quest) => quest.templateId.startsWith('chapter:')).length;
    expect(chapters()).toBe(1);
    for (const lead of leads) readNote(game.ctx, lead);
    expect(chapters()).toBeGreaterThanOrEqual(leads.length);
    expect(leads.length).toBeGreaterThan(1);
  });
});
