/** Faults in the game that the automated player ran into, or that turned up while it was being written, kept from coming back. */
import { describe, expect, it } from 'vitest';
import { STASH_FULL } from '../src/content/text/baseText';
import { Rng } from '../src/core/rng';
import { tileIndex } from '../src/core/grid';
import { moveToStash, putIntoContainer, takeAllFromContainer, takeFromStash } from '../src/sim/gameplay';
import { useContainer } from '../src/sim/gameplay/containers';
import { stashCapacity } from '../src/sim/gameplay/stash';
import { countItem } from '../src/sim/inventory';
import { findSurvivor } from '../src/sim/queries';
import { beginDay } from '../src/sim/story/base/dawn';
import { beginOnGround, chapterQuest, tendChapters } from '../src/sim/story/chapters/index';
import { radioGround } from '../src/sim/story/chapters/layout';
import { addToStash } from '../src/sim/story/effects';
import { FLAGS } from '../src/sim/story/flags';
import { siteName } from '../src/sim/story/phrases';
import { joinHousehold } from '../src/sim/story/survivors';
import { currentObjective } from '../src/sim/story/quests/engine';
import { randomTileAround } from '../src/sim/story/places';
import type { ContainerSpot } from '../src/world/types';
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

describe("the uncle's pages and other containers", () => {
  /** A game with the player standing at an open container that holds a page he has not seen. */
  function besideAPage(): { game: StoryGame; containerId: number } {
    const game = startStoryGame('drawer');
    settleIn(game);
    const spot = game.ctx.island.interactables.find((i): i is ContainerSpot =>
      i.type === 'container' && i.guaranteed.some((stack) => stack.item === 'journal_page'))!;
    game.state.player.tile = { x: spot.tile.x + 1, y: spot.tile.y };
    useContainer(game.ctx, spot);
    return { game, containerId: spot.id };
  }

  it('counts a page once, however often it is put back and taken out again', () => {
    const { game, containerId } = besideAPage();
    takeAllFromContainer(game.ctx, containerId);
    expect(pagesFound(game)).toBe(1);
    for (let i = 0; i < 3; i++) {
      expect(putIntoContainer(game.ctx, containerId, 'journal_page').ok).toBe(true);
      expect(takeAllFromContainer(game.ctx, containerId).ok).toBe(true);
    }
    expect(pagesFound(game)).toBe(1);
  });

  it('counts a page once when it goes from container to stash and back', () => {
    const { game, containerId } = besideAPage();
    takeAllFromContainer(game.ctx, containerId);
    const beside = { ...game.state.player.tile };
    for (let i = 0; i < 2; i++) {
      putIntoContainer(game.ctx, containerId, 'journal_page');
      takeAllFromContainer(game.ctx, containerId);
      settleIn(game);
      moveToStash(game.ctx, 'journal_page');
      takeFromStash(game.ctx, 'journal_page');
      game.state.player.tile = { ...beside };
    }
    expect(pagesFound(game)).toBe(1);
  });

  it('still counts a new page that lay with one put there', () => {
    const { game, containerId } = besideAPage();
    give(game, { item: 'journal_page', quantity: 1 });
    expect(pagesFound(game)).toBe(1);
    putIntoContainer(game.ctx, containerId, 'journal_page');
    takeAllFromContainer(game.ctx, containerId);
    expect(pagesFound(game)).toBe(2);
  });
});

describe('a stash with no room left', () => {
  it('keeps everything that is brought home, and says in the morning that it is full', () => {
    const game = startStoryGame('overflow');
    settleIn(game);
    game.state.base.stash = Array.from({ length: stashCapacity(game.ctx) }, () => ({ item: 'crowbar' as const, quantity: 1 }));
    const morning = (): string => {
      beginDay(game.ctx, 3);
      return game.state.journal.at(-1)!.text;
    };
    expect(morning()).not.toContain(STASH_FULL);
    addToStash(game.ctx, [{ item: 'herbs', quantity: 2 }, { item: 'nails', quantity: 6 }]);
    expect(countItem(game.state.base.stash, 'herbs')).toBe(2);
    expect(countItem(game.state.base.stash, 'nails')).toBe(6);
    expect(morning()).toContain(STASH_FULL);
    expect(takeFromStash(game.ctx, 'nails').ok).toBe(true);
    expect(countItem(game.state.player.inventory, 'nails')).toBeGreaterThanOrEqual(6);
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

describe('somebody a chapter sends the player to ask', () => {
  it('is looked for at the house once they have come to live there', () => {
    const game = startStoryGame('moving house');
    settleIn(game);
    beginOnGround(game.ctx, radioGround(game.ctx.island));
    const quest = chapterQuest(game.ctx, 'radio')!;
    for (const step of quest.objectives) {
      if (step.kind === 'talk_to') break;
      Object.assign(step, { hidden: false, done: true, progress: step.count });
    }
    Object.assign(quest.objectives.find(({ kind }) => kind === 'talk_to')!, { hidden: false });
    const step = currentObjective(quest)!;
    const person = findSurvivor(game.state, step.targetId!)!;
    const { sites, landmarks } = game.ctx.island;
    expect(step.description).toContain(siteName(sites[person.homeSiteId]!));
    joinHousehold(game.ctx, person);
    tendChapters(game.ctx);
    expect(quest.markerSiteId).toBe(landmarks.familyHome);
    expect(step.description).toContain(siteName(sites[landmarks.familyHome]!));
    expect(step.done).toBe(false);
  });
});
