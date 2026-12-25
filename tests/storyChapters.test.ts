/** The shape of the long game: the guided first evening, the four chapters, the threads between them, and the first fight. */
import { describe, expect, it } from 'vitest';
import type { DifficultyLevel } from '../src/sim/difficulty';
import { debugCompleteObjective, debugCompleteQuest, debugJumpTo } from '../src/sim/story/index';
import { tellingOf } from '../src/sim/story/chapters/telling';
import { fill } from '../src/sim/story/phrases';
import { sceneSlots } from '../src/sim/story/scenes/sceneSlots';
import { chooseDialogueOption, chooseStoryChoice, currentObjective, getDialogue, pieceBarredReason } from '../src/sim/story/index';
import { chapterLayouts } from '../src/sim/story/chapters/layout';
import { FLAGS, flagFor } from '../src/sim/story/flags';
import { currentStepId } from '../src/sim/story/quests/engine';
import { readNote } from '../src/sim/story/notes';
import { killSurvivor } from '../src/sim/story/effects';
import { PERSONAL_STORIES } from '../src/content/text/personalText';
import { MONSTERS } from '../src/content/monsters';
import type { NoteSpot } from '../src/world/types';
import { PLAYER_WALK_SPEED, QuestState } from '../src/sim/types';
import { generateIsland } from '../src/worldgen/index';
import {
  allWriting, brokenLines, enterHome, FIXTURE_PEOPLE, give, lootContainer, makeStoryIsland, passTime, RUNE_ORDER, settleIn, startStoryGame, startStoryGameOn, StoryGame,
  useDevice, walkTo,
} from './helpers/storyIsland';
import { playToTheSeal, skipFirstFight } from './helpers/storyPlay';

const questOf = (game: StoryGame, templateId: string): QuestState | undefined => game.state.quests.find((q) => q.templateId === templateId);
const leader = (game: StoryGame): QuestState | undefined => game.state.quests.find((q) => q.isMainStory && q.status === 'active');
const leave = (game: StoryGame): void => game.ctx.events.emit('buildingLeft', { buildingId: game.ctx.island.familyHomeBuildingId });

function reachGathering(game: StoryGame): void {
  settleIn(game);
  useDevice(game, 'uncle_desk');
  leave(game);
}

describe('before the house', () => {
  it('says what to do, marks it on the map, and lets nothing worse than a noise happen', () => {
    for (let i = 0; i < 8; i++) {
      const game = startStoryGame(`road-${i}`, 'harrowed');
      const { familyHome } = game.ctx.island.landmarks;
      expect(game.state.discoveredSites).toContain(familyHome);
      expect(leader(game)).toMatchObject({ templateId: 'main:arrival', markerSiteId: familyHome });
      const monsters = game.state.monsters.length;
      passTime(game, 3 * 1440);
      expect(game.state.monsters.length, 'nobody has been loosed').toBe(monsters);
      const told = game.state.storyteller.history.filter((entry) => entry.includes('#')).map((entry) => entry.split('#')[0]);
      for (const id of told) expect(['whispers', 'footprints', 'distant_bell', 'washed_ashore']).toContain(id);
      expect(game.state.survivors).toHaveLength(FIXTURE_PEOPLE);
    }
  });

  it('has everyone point the way to the house, and nobody ask for anything', () => {
    const game = startStoryGame('pointing');
    const uncle = String(game.state.journal[0]!.text.match(/My uncle (.+?) is dead/)![1]);
    for (const survivor of game.state.survivors) {
      survivor.trust = 90;
      const view = getDialogue(game.ctx, survivor.id);
      expect(view.text).toMatch(/the Homestead/i);
      expect(view.text).toContain(uncle);
      const ids = view.options.map((option) => option.id);
      expect(ids).toContain('ask:way');
      for (const early of ['need', 'invite', 'follow']) expect(ids).not.toContain(early);
      expect(chooseDialogueOption(game.ctx, survivor.id, 'ask:way')!.text).toMatch(/road/);
    }
  });
});

describe('the first evening', () => {
  it('leads from the fire and the bar on the door to the desk, a neighbour, and the first chapter', () => {
    const game = startStoryGame('evening');
    enterHome(game);
    expect(leader(game)!.templateId).toBe('main:settle');
    game.state.base.structures.push({ kind: 'campfire', plotId: 0, condition: 100 });
    game.ctx.events.emit('structureBuilt', { kind: 'campfire', plotId: 0 });
    expect(currentObjective(leader(game)!)!.description).toMatch(/door/);
    game.state.fortifications[0] = { doorStrength: 100, windowsBoarded: false };
    game.ctx.events.emit('barricadeBuilt', { buildingId: 0, part: 'door' });
    expect(leader(game)!.templateId).toBe('main:study');
    useDevice(game, 'uncle_desk');
    expect(leader(game)!.templateId).toBe('main:first_favour');
    leave(game);
    const person = currentObjective(leader(game)!)!.targetId!;
    getDialogue(game.ctx, person);
    expect(leader(game)!.templateId).toBe('chapter:light');
  });

  it.each(['wanderer', 'islander', 'harrowed'] as DifficultyLevel[])('brings one weakened neighbour to the gate, once, on %s', (level) => {
    const game = startStoryGame('gate', level);
    settleIn(game);
    game.state.flags[FLAGS.firstFightOver] = false;
    useDevice(game, 'uncle_desk');
    enterHome(game);
    passTime(game, 20, 1);
    expect(game.state.flags[FLAGS.firstFight], 'a quiet moment first').toBeUndefined();
    passTime(game, 15, 1);
    expect(game.state.flags[FLAGS.firstFight]).toBe(true);
    const nearby = game.state.monsters.filter((m) => m.mood !== 'dead' && Math.hypot(m.tile.x - 50, m.tile.y - 50) < 20);
    expect(nearby).toHaveLength(1);
    expect(nearby[0]).toMatchObject({ kind: 'fogwalker', mood: 'stalking', health: Math.ceil(MONSTERS.fogwalker.maxHealth / 2) });
    expect(game.incidents.at(-1)!.text).toMatch(/^Someone is standing at the gate\. It is Mr\. \w+ from the village, or it was\./);
    const pages = game.state.journal.length;
    nearby[0]!.mood = 'dead';
    game.ctx.events.emit('monsterKilled', { monsterId: nearby[0]!.id, kind: 'fogwalker', tile: nearby[0]!.tile, siteId: nearby[0]!.siteId });
    passTime(game, 2, 1);
    expect(game.state.flags[FLAGS.firstFight]).toBe(false);
    expect(game.state.journal.slice(pages).some((entry) => entry.title === 'The man at the gate')).toBe(true);
    const shown = game.incidents.filter((card) => card.id === 'first_fight').length;
    passTime(game, 1440);
    expect(game.incidents.filter((card) => card.id === 'first_fight')).toHaveLength(shown);
  });

  it('comes at the first dusk if the desk is left alone, but never to a barred door', () => {
    const game = startStoryGame('dusk');
    enterHome(game);
    game.state.fortifications[0] = { doorStrength: 100, windowsBoarded: false };
    game.state.clockMinutes = 19 * 60;
    passTime(game, 120, 1);
    expect(game.state.flags[FLAGS.firstFight]).toBeUndefined();
    walkTo(game, { x: 50, y: 58 });
    passTime(game, 2, 1);
    expect(game.state.flags[FLAGS.firstFight]).toBe(true);
  });
});

describe('the chapters', () => {
  it('can all be played through, on many small islands, with one clear objective throughout', () => {
    for (let i = 0; i < 10; i++) {
      const game = startStoryGame(`play-${i}`);
      skipFirstFight(game);
      const { ledBy, tolls } = playToTheSeal(game);
      expect(game.state.ending).toBe('ritual_undone');
      expect(ledBy.slice(0, 4)).toEqual(['main:arrival', 'main:settle', 'main:study', 'main:first_favour']);
      for (const id of ['light', 'chapel', 'wreck', 'marsh']) {
        expect(tolls.find((toll) => toll.templateId === `chapter:${id}`)!.objectives, id).toBeGreaterThanOrEqual(6);
      }
      expect(game.state.flags[FLAGS.lighthouseLit]).toBe(true);
      expect(brokenLines(allWriting(game))).toEqual([]);
    }
  });

  it('teach the order of the stones one sign at a time', () => {
    const game = startStoryGame('signs');
    reachGathering(game);
    expect(game.state.flags[flagFor.runeClue(0)]).toBe(true);
    expect(game.state.flags[FLAGS.runeOrderKnown]).toBeUndefined();
    for (const { piece } of chapterLayouts(game.ctx.island)) lootContainer(game, piece.id);
    expect(game.state.flags[FLAGS.runeOrderKnown]).toBe(true);
    const order = game.state.journal.find((entry) => entry.title === 'The stone circle: the full order')!.text;
    const positions = ['the Wave', 'the Reed', 'the Branch', 'the Eye', 'the Key'].map((name) => order.indexOf(name));
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it('bring the guardian out only when the player is there to meet it, fewer on gentler levels', () => {
    const crew = (level: DifficultyLevel): number => {
      const game = startStoryGame('crew', level);
      reachGathering(game);
      const wreck = chapterLayouts(game.ctx.island).find((layout) => layout.id === 'wreck')!;
      walkTo(game, wreck.place.centre);
      const quest = questOf(game, 'chapter:wreck')!;
      const guardian = quest.objectives.findIndex((step) => step.kind === 'kill_monsters');
      quest.objectives.forEach((step, index) => { if (index < guardian) Object.assign(step, { hidden: false, done: true }); });
      walkTo(game, { x: 50, y: 58 });
      expect(currentStepId(game.ctx, quest)).toBe('guardian');
      const before = game.state.monsters.length;
      passTime(game, 5);
      expect(game.state.monsters.length).toBe(before);
      expect(quest.status).toBe('active');
      walkTo(game, wreck.place.centre);
      expect(game.incidents.at(-1)!.id).toBe('guardian:wreck');
      expect(game.state.monsters.length, 'nothing happens until he chooses').toBe(before);
      expect(chooseStoryChoice(game.ctx, 'guardian:wreck:fight').ok).toBe(true);
      return game.state.monsters.length - before;
    };
    expect(crew('wanderer')).toBeLessThan(crew('harrowed'));
    expect(crew('wanderer')).toBeGreaterThan(0);
  });

  it('survive the piece being taken early, and teach its sign all the same', () => {
    const game = startStoryGame('early');
    reachGathering(game);
    const [light, , wreck] = chapterLayouts(game.ctx.island);
    walkTo(game, wreck!.place.centre);
    lootContainer(game, wreck!.piece.id);
    expect(questOf(game, 'chapter:wreck')!.status).toBe('completed');
    lootContainer(game, light!.piece.id);
    expect(questOf(game, 'chapter:light')!.status).toBe('completed');
    for (const position of [1, 3]) expect(game.state.flags[flagFor.runeClue(position)]).toBe(true);
  });

  it('go on without the person they would have asked', () => {
    const game = startStoryGame('bereaved');
    reachGathering(game);
    const quest = questOf(game, 'chapter:light')!;
    expect(currentStepId(game.ctx, quest)).toBe('ask');
    for (const survivor of game.state.survivors) killSurvivor(game.ctx, survivor);
    expect(currentStepId(game.ctx, quest)).not.toBe('ask');
    expect(quest.status).toBe('active');
    expect(leader(game)!.templateId).toBe('chapter:light');
  });

  it('hear the person who belongs to the place, and write down what they say', () => {
    const game = startStoryGame('testimony');
    reachGathering(game);
    const quest = questOf(game, 'chapter:light')!;
    const spoken = fill(tellingOf(game.ctx, 'light').spoken, sceneSlots(game.ctx));
    expect(getDialogue(game.ctx, currentObjective(quest)!.targetId!).text).toContain(spoken);
    expect(currentStepId(game.ctx, quest)).not.toBe('ask');
    expect(game.state.journal.some((entry) => entry.text.includes(`told me: "${spoken}`))).toBe(true);
  });

  it('keep every piece out of reach until its place has been earned', () => {
    const game = startStoryGame('barred');
    reachGathering(game);
    const barred = (id: string): string | null => pieceBarredReason(game.ctx, chapterLayouts(game.ctx.island).find((l) => l.id === id)!.piece.id);
    for (const id of ['light', 'chapel', 'wreck', 'marsh']) {
      expect(barred(id), id).toMatch(/\w/);
      debugJumpTo(game.ctx, `${id}_started`);
      const quest = questOf(game, `chapter:${id}`)!;
      while (currentStepId(game.ctx, quest) !== 'piece') debugCompleteObjective(game.ctx, quest.id);
      expect(barred(id), id).toBeNull();
      debugCompleteQuest(game.ctx, quest.id);
    }
  });

  it('are told somewhere else if a piece is not where it belongs', () => {
    const island = makeStoryIsland('moved');
    const piece = chapterLayouts(island).find((layout) => layout.id === 'chapel')!.piece;
    const moved = makeStoryIsland('moved');
    const farm = moved.sites.find((site) => site.kind === 'farm')!;
    Object.assign(moved.interactables[piece.id]!, { siteId: farm.id, tile: { x: farm.centre.x + 3, y: farm.centre.y + 3 } });
    expect(chapterLayouts(moved).map((layout) => layout.id)).toEqual(['light', 'chapel', 'wreck', 'marsh']);
    const game = startStoryGameOn(moved, 'moved');
    skipFirstFight(game);
    playToTheSeal(game);
    expect(game.state.ending).toBe('ritual_undone');
  });
});

describe('personal stories', () => {
  it('run through three favours to the truth, which the sender of the notice tells in full', () => {
    const game = startStoryGame('personal');
    settleIn(game);
    const sender = game.state.survivors.find((s) => s.id === game.state.flags[FLAGS.noticeSender])!;
    const { stages, truth } = PERSONAL_STORIES[sender.profession];
    getDialogue(game.ctx, sender.id);
    for (const stage of stages) {
      delete game.state.flags[flagFor.offerCooldown(sender.id)];
      expect(chooseDialogueOption(game.ctx, sender.id, 'need')!.text.startsWith(stage.leadIn)).toBe(true);
      chooseDialogueOption(game.ctx, sender.id, 'accept');
      const quest = game.state.quests.filter((q) => q.giverSurvivorId === sender.id).at(-1)!;
      quest.objectives.forEach((step, index) => Object.assign(step, { hidden: false, done: index < quest.objectives.length - 1 }));
      const last = quest.objectives.at(-1)!;
      if (last.kind === 'deliver_item') give(game, { item: last.item!, quantity: last.count });
      const thanks = last.kind === 'deliver_item' ? chooseDialogueOption(game.ctx, sender.id, `deliver:${quest.id}`)! : getDialogue(game.ctx, sender.id);
      expect(quest.status).toBe('completed');
      expect(thanks.text.includes(truth)).toBe(stage === stages[2]);
    }
    expect(game.state.flags[FLAGS.noticeConfessed]).toBe(true);
    expect(game.state.journal.some((entry) => entry.title === `${sender.name}'s story`)).toBe(true);
    expect(brokenLines(allWriting(game))).toEqual([]);
  });
});

describe('on generated islands', () => {
  const SEEDS = ['tide', 'ebb', 'fathom'];

  it('every paper that tells a lock is needed, is asked for, and says which numbers it gives', () => {
    const POSITIONS = ['first', 'second', 'third', 'fourth'];
    for (const seed of SEEDS) {
      const game = startStoryGameOn(generateIsland(seed), seed);
      reachGathering(game);
      for (const id of ['chapel', 'wreck']) {
        const layout = chapterLayouts(game.ctx.island).find((candidate) => candidate.id === id)!;
        if (layout.piece.lock?.type !== 'code') throw new Error(`The piece of the ${id} has no code`);
        const { digits } = layout.piece.lock;
        const clues = game.ctx.island.interactables.filter((spot): spot is NoteSpot => spot.type === 'note' && spot.revealsCodeFor === layout.piece.id);
        expect(clues.length).toBeGreaterThanOrEqual(3);
        const told: string[] = [];
        for (const clue of clues) {
          expect(told.filter(Boolean).length, 'the number is not known until the last page').toBeLessThan(digits.length);
          readNote(game.ctx, clue);
          const [, which, numbers] = /the ([a-z, ]+?) numbers? (?:is|are) ([\d, and]+)/.exec(game.notes.at(-1)!.text.split('numbers.').at(-1)!)!;
          const values = numbers!.match(/\d/g)!;
          which!.match(/first|second|third|fourth/g)!.forEach((position, index) => { told[POSITIONS.indexOf(position)] = values[index]!; });
        }
        expect(told.join('')).toBe(digits);
        expect(game.state.journal.filter((entry) => entry.text.includes(`opens with ${digits}`))).toHaveLength(1);
        const asked = questOf(game, `chapter:${id}`)!.objectives.map((step) => step.targetId);
        for (const clue of clues) expect(asked).toContain(clue.id);
      }
    }
  }, 60_000);

  it('the whole main line can be walked, and is long', () => {
    for (const seed of SEEDS) {
      const game = startStoryGameOn(generateIsland(seed), seed);
      skipFirstFight(game);
      const { tolls } = playToTheSeal(game);
      expect(brokenLines(allWriting(game))).toEqual([]);
      const chapters = tolls.filter((toll) => toll.templateId.startsWith('chapter:'));
      expect(chapters).toHaveLength(4);
      for (const { templateId, objectives } of chapters) expect(objectives, templateId).toBeGreaterThanOrEqual(6);
      expect(tolls.reduce((sum, toll) => sum + toll.objectives, 0)).toBeGreaterThanOrEqual(45);
      // Walking alone, never stopping or going astray: a floor under the length of the game, not an estimate of it.
      const minutesWalked = tolls.reduce((sum, toll) => sum + toll.tilesWalked, 0) / PLAYER_WALK_SPEED / 60;
      expect(minutesWalked).toBeGreaterThan(10);
    }
  }, 60_000);
});

it('keeps the ring order of the fixture out of the first clue', () => {
  const game = startStoryGame('one-sign');
  reachGathering(game);
  const clues = game.state.journal.filter((entry) => entry.title.startsWith('The stone circle: the'));
  expect(clues).toHaveLength(1);
  expect(RUNE_ORDER).toHaveLength(5);
});
