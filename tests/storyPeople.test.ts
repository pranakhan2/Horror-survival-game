/** Survivors, conversation, recruiting and the writing that goes with them. */
import { describe, expect, it } from 'vitest';
import { chooseDialogueOption, getDialogue } from '../src/sim/story/index';
import { storySystem } from '../src/sim/story/index';
import { MOST_OPTIONS } from '../src/sim/story/dialogue/options';
import { SurvivorState } from '../src/sim/types';
import { FLAGS } from '../src/sim/story/flags';
import { QUEST_TEXT } from '../src/content/text/questText';
import { allWriting, brokenLines, enterHome, give, passTime, settleIn, startStoryGame, StoryGame } from './helpers/storyIsland';

const SEEDS = Array.from({ length: 25 }, (_, i) => `people-${i}`);

/** Works through everything a person can be asked, returning all they said. */
function talkAtLength(game: StoryGame, survivor: SurvivorState): string[] {
  const said: string[] = [];
  let view = getDialogue(game.ctx, survivor.id);
  said.push(view.text, ...view.options.map((o) => o.label));
  const LEAVE_ALONE = /^(bye|back|follow|wait|home|trade:|gift:)/;
  const used = new Map<string, number>();
  for (let turn = 0; turn < 40; turn++) {
    const option = view.options.find((o) => !o.disabledReason && !LEAVE_ALONE.test(o.id) && (used.get(o.id) ?? 0) < 3)
      ?? view.options.find((o) => o.id === 'back');
    if (!option) break;
    used.set(option.id, (used.get(option.id) ?? 0) + 1);
    const next = chooseDialogueOption(game.ctx, survivor.id, option.id);
    if (!next) break;
    view = next;
    said.push(view.text, ...view.options.map((o) => o.label));
  }
  return said;
}

describe('populate', () => {
  it('makes the same people from the same seed, and different ones from another', () => {
    const describePeople = (seed: string): string => JSON.stringify(startStoryGame(seed).state.survivors);
    expect(describePeople('same')).toBe(describePeople('same'));
    expect(describePeople('same')).not.toBe(describePeople('other'));
  });

  it('fills every spawn with a distinct person, one of whom sent the notice', () => {
    for (const seed of SEEDS) {
      const { state, ctx } = startStoryGame(seed);
      expect(state.survivors).toHaveLength(ctx.island.survivorSpawns.length);
      expect(new Set(state.survivors.map((s) => s.name)).size).toBe(state.survivors.length);
      expect(new Set(state.survivors.map((s) => s.backstory)).size).toBe(state.survivors.length);
      expect(state.survivors.some((s) => s.id === state.flags[FLAGS.noticeSender])).toBe(true);
      for (const s of state.survivors) {
        expect(s.trust).toBeGreaterThanOrEqual(10);
        expect(s.trust).toBeLessThanOrEqual(35);
        expect(s.traits.length).toBeGreaterThanOrEqual(2);
      }
      expect(state.survivors.filter((s) => s.profession === 'ex_cultist').length).toBeLessThanOrEqual(1);
    }
  });

  it('keeps the whole state serialisable', () => {
    const { state } = startStoryGame('json');
    expect(JSON.parse(JSON.stringify(state.quests))).toEqual(state.quests);
    expect(JSON.parse(JSON.stringify(state.survivors))).toEqual(state.survivors);
  });
});

describe('dialogue', () => {
  it('never says anything empty or unfinished, at any level of trust', () => {
    for (const seed of SEEDS) {
      const game = startStoryGame(seed);
      enterHome(game);
      for (const survivor of game.state.survivors.slice()) {
        survivor.trust = seed.length % 2 === 0 ? 80 : 45;
        expect(brokenLines(talkAtLength(game, survivor))).toEqual([]);
      }
      expect(brokenLines(allWriting(game))).toEqual([]);
    }
  });

  it('gives ten islanders ten different voices', () => {
    const greetings = SEEDS.slice(0, 2).flatMap((seed) => {
      const game = startStoryGame(seed);
      return game.state.survivors.map((s) => getDialogue(game.ctx, s.id).text);
    });
    expect(new Set(greetings).size).toBeGreaterThanOrEqual(9);
  });

  it('meets a stranger once, writes them down, and does not offer a topic twice', () => {
    const game = startStoryGame('meeting');
    const survivor = game.state.survivors[0]!;
    let met = 0;
    game.ctx.events.on('survivorMet', () => met++);
    getDialogue(game.ctx, survivor.id);
    getDialogue(game.ctx, survivor.id);
    expect(met).toBe(1);
    expect(survivor.status).toBe('met');
    expect(game.state.journal.some((entry) => entry.kind === 'person' && entry.title === survivor.name)).toBe(true);
    const after = chooseDialogueOption(game.ctx, survivor.id, 'ask:self')!;
    expect(after.options.some((o) => o.id === 'ask:self')).toBe(false);
  });

  it('reveals a nearby place when asked about the island', () => {
    const game = startStoryGame('places');
    const before = game.state.discoveredSites.length;
    chooseDialogueOption(game.ctx, game.state.survivors[0]!.id, 'ask:island');
    expect(game.state.discoveredSites).toHaveLength(before + 1);
  });

  it('tells the story of the Oath in order, and holds the rest back from the untrusted', () => {
    const game = startStoryGame('lore');
    const survivor = game.state.survivors[0]!;
    survivor.trust = 10;
    chooseDialogueOption(game.ctx, survivor.id, 'ask:cult');
    chooseDialogueOption(game.ctx, survivor.id, 'ask:cult');
    expect(game.state.flags[FLAGS.loreTold]).toBe(1);
    survivor.trust = 100;
    for (let i = 0; i < 5; i++) chooseDialogueOption(game.ctx, survivor.id, 'ask:cult');
    expect(game.state.flags[FLAGS.loreTold]).toBe(6);
    expect(game.state.journal.some((entry) => entry.title === 'Why you')).toBe(true);
  });

  it('lets only a trusting sender confess to the funeral notice', () => {
    const game = startStoryGame('notice');
    const sender = game.state.survivors.find((s) => s.id === game.state.flags[FLAGS.noticeSender])!;
    sender.trust = 10;
    chooseDialogueOption(game.ctx, sender.id, 'ask:notice');
    expect(game.state.flags[FLAGS.noticeConfessed]).toBeUndefined();
    sender.trust = 60;
    chooseDialogueOption(game.ctx, sender.id, 'ask:notice');
    expect(game.state.flags[FLAGS.noticeConfessed]).toBe(true);
    expect(game.state.journal.some((entry) => entry.title === 'Who sent for me' && entry.text.includes(sender.name))).toBe(true);
  });

  it('says where the signs of the hymn are written, without giving the order away', () => {
    const game = startStoryGame('hymn');
    const singer = game.state.survivors[0]!;
    singer.profession = 'ex_cultist';
    singer.trust = 60;
    expect(chooseDialogueOption(game.ctx, singer.id, 'ask:hymn')!.text).toMatch(/lighthouse.*wreck.*marsh/);
    expect(game.state.flags[FLAGS.runeOrderKnown]).toBeUndefined();
  });

  it('takes gifts and swaps', () => {
    const game = startStoryGame('gifts');
    const survivor = game.state.survivors[0]!;
    survivor.profession = 'publican';
    const trust = survivor.trust;
    give(game, { item: 'whiskey', quantity: 1 }, { item: 'candle', quantity: 8 }, { item: 'salt', quantity: 10 }, { item: 'herbs', quantity: 10 }, { item: 'scrap_metal', quantity: 15 });
    chooseDialogueOption(game.ctx, survivor.id, 'gift:whiskey');
    expect(survivor.trust).toBeGreaterThan(trust + 10);
    expect(game.state.player.inventory.some((stack) => stack.item === 'whiskey')).toBe(false);
    const offers = chooseDialogueOption(game.ctx, survivor.id, 'trades')!.options.filter((o) => o.id.startsWith('trade:'));
    expect(offers.length).toBeGreaterThan(0);
    chooseDialogueOption(game.ctx, survivor.id, offers[0]!.id);
    const wanted = offers[0]!.id.slice('trade:'.length);
    expect(game.state.player.inventory.some((stack) => stack.item === wanted)).toBe(true);
  });
});

describe('recruiting', () => {
  const inviteOption = (game: StoryGame, id: number) => getDialogue(game.ctx, id).options.find((o) => o.id === 'invite');

  it('needs a house, trust, and a free bed', () => {
    const game = startStoryGame('recruit');
    const [a, b, c] = game.state.survivors as [SurvivorState, SurvivorState, SurvivorState];
    a.trust = b.trust = c.trust = 90;
    expect(inviteOption(game, a.id), 'nobody leaves before there is a house').toBeUndefined();
    enterHome(game);
    a.trust = 20;
    expect(inviteOption(game, a.id)!.disabledReason).toMatch(/trust/);
    a.trust = 90;
    chooseDialogueOption(game.ctx, a.id, 'invite');
    chooseDialogueOption(game.ctx, b.id, 'invite');
    expect([a.status, b.status]).toEqual(['resident', 'resident']);
    expect(inviteOption(game, c.id)!.disabledReason).toMatch(/bed/);
    chooseDialogueOption(game.ctx, c.id, 'invite');
    expect(c.status).toBe('met');
    game.state.base.structures.push({ kind: 'bunks', plotId: 0, condition: 100 });
    expect(inviteOption(game, c.id)!.disabledReason).toBeUndefined();
  });

  it('lets one person follow, keep up, and wait', () => {
    const game = startStoryGame('follow');
    const [a, b] = game.state.survivors as [SurvivorState, SurvivorState];
    a.trust = b.trust = 90;
    const followOption = () => getDialogue(game.ctx, a.id).options.find((o) => o.id === 'follow');
    chooseDialogueOption(game.ctx, a.id, 'follow');
    expect(game.state.player.followerId, 'not before there is a house').toBeNull();
    expect(followOption()).toBeUndefined();
    enterHome(game);
    expect(followOption()!.disabledReason).toMatch(/campfire/);
    settleIn(game);
    a.trust = 20;
    expect(followOption()!.disabledReason).toMatch(/trust/);
    a.trust = 90;
    chooseDialogueOption(game.ctx, a.id, 'follow');
    expect(game.state.player.followerId).toBe(a.id);
    expect(getDialogue(game.ctx, b.id).options.find((o) => o.id === 'follow')!.disabledReason).toBeDefined();
    game.state.player.tile = { x: 60, y: 70 };
    storySystem.update!(game.ctx, 0.1);
    const gap = (): number => Math.hypot(a.tile.x - 60, a.tile.y - 70);
    expect(gap()).toBeLessThan(5);
    a.tile = { x: 60, y: 60 };
    for (let i = 0; i < 80; i++) storySystem.update!(game.ctx, 0.1);
    expect(gap()).toBeLessThanOrEqual(2.5);
    chooseDialogueOption(game.ctx, a.id, 'wait');
    expect(game.state.player.followerId).toBeNull();
  });

  it('sees a new resident to the house once out of sight', () => {
    const game = startStoryGame('walk-home');
    enterHome(game);
    const survivor = game.state.survivors[2]!;
    survivor.trust = 90;
    chooseDialogueOption(game.ctx, survivor.id, 'invite');
    passTime(game, 5, 1);
    expect(Math.hypot(survivor.tile.x - 50, survivor.tile.y - 50)).toBeLessThan(14);
  });
});

it('leaves no part of any quest text unwritten', () => {
  for (const text of Object.values(QUEST_TEXT)) {
    const lines = Object.values(text).flat() as string[];
    expect(lines.filter((line) => line.trim() === '')).toEqual([]);
  }
});

describe('how much is offered at once', () => {
  it('never shows a long list, and leaves nothing out of reach', () => {
    for (const seed of SEEDS.slice(0, 6)) {
      const game = startStoryGame(seed);
      const reached = new Set<string>();
      const look = (survivor: SurvivorState): void => {
        const start = getDialogue(game.ctx, survivor.id);
        const waiting = [start.options];
        const opened = new Set<string>();
        for (let options = waiting.shift(); options; options = waiting.shift()) {
          expect(options.length, options.map((option) => option.id).join(' ')).toBeLessThanOrEqual(MOST_OPTIONS);
          expect(new Set(options.map((option) => option.id)).size).toBe(options.length);
          for (const { id } of options) {
            reached.add(id);
            const isHeading = /^(ask:any|topics|goods|company|gifts|jobs|trades)/.test(id);
            if (!isHeading || opened.has(id)) continue;
            opened.add(id);
            waiting.push(chooseDialogueOption(game.ctx, survivor.id, id)!.options);
          }
        }
      };
      for (const survivor of game.state.survivors) look(survivor);
      settleIn(game);
      game.state.storyteller.mainStoryStage = 'gathering';
      give(game, ...(['candle', 'salt', 'herbs', 'cloth', 'wire', 'rope', 'nails'] as const).map((item) => ({ item, quantity: 1 })));
      for (const survivor of game.state.survivors) look(survivor);
      const [resident] = game.state.survivors as [SurvivorState];
      resident.trust = 90;
      chooseDialogueOption(game.ctx, resident.id, 'invite');
      look(resident);
      for (const id of ['self', 'night', 'boards', 'island', 'uncle', 'cult', 'notice', 'fragments', 'mood', 'way']) expect(reached).toContain(`ask:${id}`);
      for (const id of ['need', 'invite', 'follow', 'jobs', 'job:guard', 'gift:candle', 'gift:rope', 'trades']) expect(reached).toContain(id);
    }
  });
});
