/** What a game is dealt: the truth of the island, the parts, the evidence, and how much of it can be found out. */
import { describe, expect, it } from 'vitest';
import { VARIANTS } from '../src/content/story/chapters/index';
import { PLAIN_TELLINGS } from '../src/content/story/chapters/index';
import { ENCOUNTERS } from '../src/content/story/encounters/index';
import { TRUTH_TOPICS } from '../src/content/story/sceneTypes';
import { EVIDENCE, FATE_IDS, HERRING_IDS, HOPE_IDS, MOTIVE_IDS, SPOILING_IDS, WANT_IDS } from '../src/content/story/truthText';
import { chooseDialogueOption, getDialogue } from '../src/sim/story/index';
import { isClaimed } from '../src/sim/story/chapters/curioClaims';
import { dealOf } from '../src/sim/story/deal';
import { isStoryReachable } from '../src/sim/story/rooms';
import { hasMark } from '../src/sim/story/scenes/marks';
import { beliefOn, isBelieved } from '../src/sim/story/truth/beliefs';
import { evidenceById, noteEvidence, unresolvedEvidence } from '../src/sim/story/truth/evidence';
import { generateIsland } from '../src/worldgen/index';
import { allWriting, brokenLines, settleIn, startStoryGame, startStoryGameOn, StoryGame, useThing } from './helpers/storyIsland';

/** Finds every piece there is, as a player would: by reading, looking and asking. */
function findEverything(game: StoryGame): void {
  settleIn(game);
  for (const survivor of game.state.survivors) survivor.trust = 90;
  for (const { by, at } of dealOf(game.ctx).evidence) {
    if (by !== 'person') useThing(game, at);
    else {
      getDialogue(game.ctx, at);
      chooseDialogueOption(game.ctx, at, 'ask:testimony');
    }
  }
}

function expectSoundDeal(game: StoryGame): void {
  const { truth, cast, encounters, evidence } = dealOf(game.ctx);
  const people = Object.values(cast);
  expect(new Set(people).size, 'nobody plays two parts').toBe(people.length);
  expect([truth.heirId, truth.suspectId]).not.toContain(truth.betrayerId);
  expect(new Set(encounters).size).toBe(encounters.length);
  expect(encounters.length).toBeGreaterThanOrEqual(12);
  expect(new Set(evidence.map(({ id }) => id)).size).toBe(evidence.length);
  const things = evidence.filter(({ by }) => by !== 'person').map(({ at }) => at);
  expect(new Set(things).size, 'one piece to a place').toBe(things.length);
  for (const at of things) {
    expect(isStoryReachable(game.ctx.island, game.ctx.island.interactables[at]!)).toBe(true);
    expect(isClaimed(game.ctx, at), 'a chapter wants that for itself').toBe(false);
  }
}

describe('the deal', () => {
  it('has a big enough deck, with nothing in it twice', () => {
    expect(ENCOUNTERS.length).toBeGreaterThanOrEqual(40);
    for (const deck of [ENCOUNTERS, EVIDENCE, VARIANTS]) expect(new Set(deck.map(({ id }) => id)).size).toBe(deck.length);
    for (const ground of ['light', 'chapel', 'wreck', 'marsh', 'radio']) {
      expect(PLAIN_TELLINGS.filter(({ chapter }) => chapter === ground)).toHaveLength(3);
      // Every telling but those of the mast comes with two of three further threads.
      expect(VARIANTS.filter(({ chapter }) => chapter === ground)).toHaveLength(ground === 'radio' ? 3 : 9);
    }
  });

  it('is sound on every seed, the same for the same seed, and turns up every fact in the end', () => {
    const met = new Set<string>();
    for (let i = 0; i < 80; i++) {
      const game = startStoryGame(`deal-${i}`);
      expectSoundDeal(game);
      const { truth, chapters } = dealOf(game.ctx);
      for (const fact of [truth.motive, truth.spoiling, truth.want, truth.fate, truth.hope, truth.herring, ...Object.values(chapters)]) met.add(fact);
      if (i < 5) expect(dealOf(startStoryGame(`deal-${i}`).ctx)).toEqual(dealOf(game.ctx));
    }
    for (const fact of [...MOTIVE_IDS, ...SPOILING_IDS, ...WANT_IDS, ...FATE_IDS, ...HOPE_IDS, ...HERRING_IDS, ...VARIANTS.map(({ id }) => id)]) expect(met, fact).toContain(fact);
  });

  it('can be worked out from what lies about, whatever the truth is', () => {
    for (let i = 0; i < 60; i++) {
      const game = startStoryGame(`work-out-${i}`);
      findEverything(game);
      expect(unresolvedEvidence(game.ctx).map(({ id }) => id)).toEqual([]);
      for (const topic of TRUTH_TOPICS) expect(isBelieved(game.ctx, topic), `${topic} on work-out-${i}`).toBe(true);
      expect(brokenLines(allWriting(game))).toEqual([]);
    }
  });

  it('is sound and can be worked out on generated islands', () => {
    for (const seed of ['deal-a', 'deal-b', 'deal-c', 'deal-d']) {
      const game = startStoryGameOn(generateIsland(seed), seed);
      expectSoundDeal(game);
      findEverything(game);
      for (const topic of TRUTH_TOPICS) expect(isBelieved(game.ctx, topic), `${topic} on ${seed}`).toBe(true);
    }
  }, 60_000);

  it('keeps one page of what is believed, with what it rests on', () => {
    const game = startStoryGame('beliefs');
    findEverything(game);
    const pages = game.state.journal.filter(({ title }) => title === 'What I believe');
    expect(pages).toHaveLength(1);
    expect(pages[0]!.text.match(/^- /gm)!.length).toBe(dealOf(game.ctx).evidence.length);
  });
});

describe('accusing somebody', () => {
  /** Finds what points at one of the two, and nothing else. */
  function suspect(game: StoryGame, who: 'betrayer' | 'suspect'): void {
    settleIn(game);
    const { truth } = dealOf(game.ctx);
    for (const piece of EVIDENCE.filter(({ topic }) => topic === 'betrayer')) {
      if (who === 'suspect' ? piece.isFalse && (piece.value === truth.herring || piece.value === 'lie') : piece.value === truth.motive) noteEvidence(game.ctx, evidenceById(piece.id));
    }
  }

  it('brings out the truth when it is the right one, and leaves the player to judge', () => {
    for (const verdict of ['forgive', 'expose', 'exile', 'redeem']) {
      const game = startStoryGame(`accuse-${verdict}`);
      suspect(game, 'betrayer');
      const { betrayerId } = dealOf(game.ctx).truth;
      expect(beliefOn(game.ctx, 'betrayer')).toBe('betrayer');
      const said = chooseDialogueOption(game.ctx, betrayerId, 'accuse')!;
      expect(said.options.map(({ id }) => id)).toContain(`judge:${verdict}`);
      expect(getDialogue(game.ctx, betrayerId).options[0]!.id, 'it can be come back to').toBe('accuse');
      chooseDialogueOption(game.ctx, betrayerId, `judge:${verdict}`);
      expect(Object.keys(game.state.flags)).toContain('outcome:betrayer');
      expect(getDialogue(game.ctx, betrayerId).options.map(({ id }) => id)).not.toContain('accuse');
      expect(brokenLines(allWriting(game))).toEqual([]);
    }
  });

  it('costs trust when it is the wrong one, and clears them', () => {
    let accused = 0;
    for (let i = 0; i < 12; i++) {
      const game = startStoryGame(`wronged-${i}`);
      suspect(game, 'suspect');
      if (beliefOn(game.ctx, 'betrayer') !== 'suspect') continue;
      accused++;
      const person = game.state.survivors.find(({ id }) => id === dealOf(game.ctx).truth.suspectId)!;
      person.trust = 60;
      expect(chooseDialogueOption(game.ctx, person.id, 'accuse')!.options.length).toBeGreaterThan(0);
      expect(person.trust).toBeLessThan(60);
      expect(hasMark(game.ctx, 'accused_wrongly')).toBe(true);
      expect(beliefOn(game.ctx, 'betrayer')).not.toBe('suspect');
      expect(brokenLines(allWriting(game))).toEqual([]);
    }
    expect(accused).toBeGreaterThan(0);
  });
});
