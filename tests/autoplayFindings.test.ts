/** Faults in the game that the automated player ran into, or that turned up while it was being written, kept from coming back. */
import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { tileIndex } from '../src/core/grid';
import { moveToStash, takeFromStash } from '../src/sim/gameplay';
import { FLAGS } from '../src/sim/story/flags';
import { randomTileAround } from '../src/sim/story/places';
import { give, settleIn, startStoryGame, StoryGame } from './helpers/storyIsland';

const pagesFound = (game: StoryGame): unknown => game.state.flags[FLAGS.pagesFound];

describe("the uncle's pages and the stash", () => {
  it('does not take a page fetched back from the stash for another page', () => {
    const game = startStoryGame('pages');
    settleIn(game);
    give(game, { item: 'journal_page', quantity: 1 });
    expect(pagesFound(game)).toBe(1);
    for (let i = 0; i < 3; i++) {
      expect(moveToStash(game.ctx, 'journal_page').ok).toBe(true);
      expect(takeFromStash(game.ctx, 'journal_page').ok).toBe(true);
    }
    expect(pagesFound(game)).toBe(1);
  });

  it('still counts every new page, whatever has been put away or given up in between', () => {
    const game = startStoryGame('pages');
    settleIn(game);
    give(game, { item: 'journal_page', quantity: 1 });
    moveToStash(game.ctx, 'journal_page');
    give(game, { item: 'journal_page', quantity: 1 });
    expect(pagesFound(game), 'one on the shelf, one in the hand').toBe(2);
    takeFromStash(game.ctx, 'journal_page');
    expect(pagesFound(game)).toBe(2);
    give(game, { item: 'journal_page', quantity: 1 });
    expect(pagesFound(game)).toBe(3);
  });
});

describe('where things are put mid-game', () => {
  it('never chooses a scrap of ground that is walled in, where a guardian could not be fought', () => {
    const game = startStoryGame('pocket');
    const { island, state } = game.ctx;
    const pocket = { x: state.player.tile.x + 4, y: state.player.tile.y };
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) if (dx !== 0 || dy !== 0) island.blocked[tileIndex(island.size, pocket.x + dx, pocket.y + dy)] = 1;
    }
    const rng = new Rng('pocket');
    for (let i = 0; i < 400; i++) {
      const tile = randomTileAround(game.ctx, rng, state.player.tile, { min: 3, max: 5 });
      expect(tile, 'there is plenty of open ground').not.toBeNull();
      expect(tile).not.toEqual(pocket);
    }
  });
});
