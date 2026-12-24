/** The storyteller: variety, pacing, difficulty, and the quiet it leaves after a collapse. */
import { describe, expect, it } from 'vitest';
import type { DifficultyLevel } from '../src/sim/difficulty';
import { changeSanity } from '../src/sim/story/effects';
import { FLAGS } from '../src/sim/story/flags';
import { partySize } from '../src/sim/story/incidents/pressure';
import { allWriting, brokenLines, enterHome, passTime, settleIn, settleResident, startStoryGame, StoryGame } from './helpers/storyIsland';

const DAYS = 5;

/** Five days with the house lived in, the player mostly at home. */
function liveFiveDays(seed: string, difficulty: DifficultyLevel = 'islander'): StoryGame {
  const game = startStoryGame(seed, difficulty);
  enterHome(game);
  settleResident(game, game.state.survivors[0]!);
  settleResident(game, game.state.survivors[1]!);
  game.state.base.stash.push({ item: 'canned_food', quantity: 40 });
  passTime(game, DAYS * 1440, 5);
  return game;
}

/** Told incidents only, without the one-off beats. */
const told = (game: StoryGame): string[] => game.state.storyteller.history.filter((entry) => entry.includes('#')).map((entry) => entry.split('#')[0]!);

describe('storyteller', () => {
  it('keeps a varied and unhurried pace over five days', () => {
    for (let i = 0; i < 12; i++) {
      const game = liveFiveDays(`five-days-${i}`);
      const incidents = told(game);
      expect(incidents.length / DAYS).toBeGreaterThan(2.5);
      expect(incidents.length / DAYS).toBeLessThan(5.5);
      expect(new Set(incidents).size).toBeGreaterThanOrEqual(6);
      incidents.forEach((id, index) => { if (index > 0) expect(id).not.toBe(incidents[index - 1]); });
      expect(brokenLines(allWriting(game))).toEqual([]);
      expect(game.state.ending).toBeNull();
    }
  });

  it('tells a different story for every seed, and the same one for the same', () => {
    const history = (seed: string): string => JSON.stringify(liveFiveDays(seed).state.storyteller.history);
    expect(history('a')).toBe(history('a'));
    expect(new Set(['a', 'b', 'c', 'd'].map(history)).size).toBe(4);
  });

  it('looses fewer and smaller parties of wanderers on gentler difficulties', () => {
    const wanderers = (level: DifficultyLevel): number =>
      Array.from({ length: 25 }, (_, i) => liveFiveDays(`wanderers-${i}`, level).state.monsters.filter((m) => m.siteId === null && !m.isHallucination).length)
        .reduce((sum, count) => sum + count, 0);
    expect(wanderers('wanderer')).toBeLessThan(wanderers('harrowed'));
    expect(partySize(3, 3, 0.5)).toBeLessThan(partySize(3, 3, 1.4));
    expect(partySize(1, 1, 0.5)).toBe(1);
  });

  it('takes sanity in proportion to the difficulty, once, and never the last of it', () => {
    const lost = (level: DifficultyLevel): number => {
      const { ctx, state } = startStoryGame('sanity', level);
      const before = state.player.sanity;
      changeSanity(ctx, -10);
      return before - state.player.sanity;
    };
    expect(lost('wanderer')).toBeCloseTo(6);
    expect(lost('islander')).toBeCloseTo(10);
    expect(lost('harrowed')).toBeCloseTo(13);
    const { ctx, state } = startStoryGame('floor');
    state.player.sanity = 5;
    changeSanity(ctx, -50);
    expect(state.player.sanity).toBe(1);
  });

  it('leaves the player in peace after a collapse, and writes it down', () => {
    for (const cause of ['health', 'sanity'] as const) {
      const game = startStoryGame(`collapse-${cause}`, 'wanderer');
      settleIn(game);
      passTime(game, 300);
      game.state.storyteller.tension = 90;
      game.state.flags[FLAGS.homeBreached] = true;
      const pages = game.state.journal.length;
      game.ctx.events.emit('playerCollapsed', { cause, wokeAt: { x: 50, y: 50 } });
      expect(game.state.storyteller.tension).toBe(0);
      expect(game.state.flags[FLAGS.homeBreached]).toBeUndefined();
      expect(game.state.journal).toHaveLength(pages + 1);
      const incidents = told(game).length;
      passTime(game, 200);
      expect(told(game)).toHaveLength(incidents);
      expect(game.state.ending).toBeNull();
      expect(brokenLines(allWriting(game))).toEqual([]);
    }
  });
});
