/** The debug tools: every jump must leave a game that can be played on to an ending. */
import { describe, expect, it } from 'vitest';
import {
  debugBuildAll, debugCompleteObjective, debugCompleteQuest, debugFillStash, debugJumpTo, debugListCheckpoints, debugListIncidents,
  debugListQuestTemplates, debugOfferQuest, debugRecruit, debugSetTension, debugSetTrust, debugStoryStatus, debugTriggerIncident, getDialogue,
} from '../src/sim/story/index';
import { STRUCTURE_KINDS } from '../src/content/ids';
import { DEBUG_USED_FLAG } from '../src/sim/gameplay/debugOptions';
import type { GameState } from '../src/sim/types';
import { fallIll } from '../src/sim/story/illness';
import { hasStandingOffer, acceptOffer } from '../src/sim/story/quests/offers';
import { generateIsland } from '../src/worldgen/index';
import { allWriting, brokenLines, enterHome, passTime, settleIn, startStoryGame, startStoryGameOn, StoryGame } from './helpers/storyIsland';
import { playToTheSeal, skipFirstFight } from './helpers/storyPlay';

const CHECKPOINTS = debugListCheckpoints().map(({ id }) => id);

const isDebugUsed = (state: GameState): boolean => state.flags[DEBUG_USED_FLAG] === true;

/** Everything in a game that must survive being saved. */
const saved = (game: StoryGame): string => JSON.stringify({ ...game.state, explored: null });

function expectPlayable(game: StoryGame, checkpoint: string): void {
  const leaders = game.state.quests.filter((quest) => quest.isMainStory && quest.status === 'active');
  expect(leaders.length, `${checkpoint}: one main objective at most`).toBeLessThanOrEqual(1);
  expect(JSON.parse(saved(game))).toEqual(JSON.parse(saved(game)));
  playToTheSeal(game);
  expect(game.state.ending, checkpoint).toBe('ritual_undone');
}

describe('jumping ahead', () => {
  it.each(CHECKPOINTS)('to %s leads on to an ending', (checkpoint) => {
    for (const seed of ['jump-a', 'jump-b', 'jump-c']) {
      const game = startStoryGame(seed);
      expect(debugJumpTo(game.ctx, checkpoint)).toEqual({ ok: true });
      expect(isDebugUsed(game.state)).toBe(true);
      expect(brokenLines(allWriting(game))).toEqual([]);
      expect(game.incidents, 'no pile of cards to tap through').toEqual([]);
      expectPlayable(game, checkpoint);
    }
  });

  it.each(['study_read', 'marsh_started', 'seal_assembled'])('to %s works on a generated island', (checkpoint) => {
    const game = startStoryGameOn(generateIsland(`debug-${checkpoint}`), checkpoint);
    expect(debugJumpTo(game.ctx, checkpoint)).toEqual({ ok: true });
    skipFirstFight(game);
    expectPlayable(game, checkpoint);
  }, 30_000);

  it('through every checkpoint in turn never goes back', () => {
    const game = startStoryGame('in-turn');
    for (const checkpoint of CHECKPOINTS) expect(debugJumpTo(game.ctx, checkpoint), checkpoint).toEqual({ ok: true });
    const status = debugStoryStatus(game.ctx);
    expect(status.act).toBe('III');
    expect(status.chapters.map((chapter) => chapter.status)).toEqual(['completed', 'completed', 'completed', 'completed']);
    expect(status.threads).toMatchObject({ pieces: 4, runeClues: 5, circleAwake: true, diaryPages: 3, sealAssembled: true, lampLit: true, ferryCalled: true });
    expect(debugJumpTo(game.ctx, 'light_started')).toEqual({ ok: true });
    expect(debugStoryStatus(game.ctx).act).toBe('III');
  });

  it('means what it says', () => {
    const at = (checkpoint: string) => {
      const game = startStoryGame('means');
      debugJumpTo(game.ctx, checkpoint);
      return debugStoryStatus(game.ctx);
    };
    expect(at('house_reached')).toMatchObject({ act: 'I', stage: 'homecoming' });
    expect(at('study_read')).toMatchObject({ act: 'I', stage: 'the_study', threads: { firstFight: 'to come' } });
    expect(at('light_started').chapters.map((c) => c.status)).toEqual(['started', 'untouched', 'untouched', 'untouched']);
    expect(at('wreck_started').chapters.map((c) => c.status)).toEqual(['completed', 'completed', 'started', 'untouched']);
    expect(at('ring_solved').threads).toMatchObject({ circleAwake: true, pieces: 0 });
    expect(at('all_pieces')).toMatchObject({ act: 'III', threads: { pieces: 4, sealAssembled: false } });
    expect(debugJumpTo(startStoryGame('means').ctx, 'the_moon').ok).toBe(false);
  });

  it('gives a status that can be shown and saved as it is', () => {
    const { ctx } = startStoryGame('status');
    const status = debugStoryStatus(ctx);
    expect(JSON.parse(JSON.stringify(status))).toEqual(status);
    expect(status.mainObjective).toBe('Follow the road to the Homestead');
    expect(isDebugUsed(ctx.state), 'looking changes nothing').toBe(false);
  });
});

describe('doing a quest for the player', () => {
  it('one objective at a time carries the whole story to its last step', () => {
    const game = startStoryGame('step-by-step');
    skipFirstFight(game);
    for (let turn = 0; turn < 200; turn++) {
      const leader = game.state.quests.find((quest) => quest.isMainStory && quest.status === 'active');
      if (!leader) { game.ctx.events.emit('buildingLeft', { buildingId: 0 }); continue; }
      if (debugStoryStatus(game.ctx).threads.sealAssembled) break;
      expect(debugCompleteObjective(game.ctx, leader.id)).toEqual({ ok: true });
    }
    expect(debugStoryStatus(game.ctx).threads.sealAssembled).toBe(true);
    expectPlayable(game, 'step by step');
  });

  it.each(debugListQuestTemplates().map(({ id }) => id))('%s can be offered, accepted and finished', (id) => {
    let offered = 0;
    for (let i = 0; i < 6; i++) {
      const game = startStoryGame(`offer-${id}-${i}`);
      settleIn(game);
      if (id === 'raise_structure' || id === 'fetch_medicine') debugRecruit(game.ctx, game.state.survivors[0]!.id);
      if (id === 'fetch_medicine') fallIll(game.ctx, game.state.survivors[0]!);
      if (!debugOfferQuest(game.ctx, id).ok) continue;
      offered++;
      const asker = game.state.survivors.find((s) => hasStandingOffer(game.ctx, s))!;
      getDialogue(game.ctx, asker.id);
      const before = game.state.quests.length;
      asker.trust = 50;
      expect(acceptOffer(game.ctx, asker)).not.toBeNull();
      expect(game.state.quests.length).toBe(before + 1);
      const quest = game.state.quests.at(-1)!;
      expect(debugCompleteQuest(game.ctx, quest.id)).toEqual({ ok: true });
      expect(quest.status).toBe('completed');
    }
    expect(offered).toBeGreaterThan(0);
  });
});

describe('calling things up', () => {
  it('works for every incident somewhere, and refuses politely elsewhere', () => {
    for (const { id } of debugListIncidents()) {
      let happened = 0;
      for (let i = 0; i < 8; i++) {
        const game = startStoryGame(`call-${id}-${i}`);
        settleIn(game);
        if (i % 2) for (const survivor of game.state.survivors.slice(0, 3)) debugRecruit(game.ctx, survivor.id);
        const result = debugTriggerIncident(game.ctx, id);
        if (result.ok) happened++;
        else expect(result.reason.length).toBeGreaterThan(10);
        passTime(game, 60);
        expect(brokenLines(allWriting(game))).toEqual([]);
      }
      expect(happened, id).toBeGreaterThan(0);
    }
  });

  it('sets the house up', () => {
    const game = startStoryGame('house');
    expect(debugBuildAll(game.ctx).ok, 'there is no house yet').toBe(false);
    enterHome(game);
    const [guest] = game.state.survivors;
    expect(debugRecruit(game.ctx, guest!.id)).toEqual({ ok: true });
    expect(guest!.status).toBe('resident');
    expect(debugRecruit(game.ctx, guest!.id).ok).toBe(false);
    debugFillStash(game.ctx);
    expect(game.state.base.stash.some((stack) => stack.item === 'canned_food')).toBe(true);
    debugBuildAll(game.ctx);
    expect(game.state.base.structures.map((s) => s.kind).sort()).toEqual([...STRUCTURE_KINDS].sort());
    debugSetTrust(game.ctx, guest!.id, 400);
    debugSetTension(game.ctx, -5);
    expect(guest!.trust).toBe(100);
    expect(game.state.storyteller.tension).toBe(0);
  });
});
