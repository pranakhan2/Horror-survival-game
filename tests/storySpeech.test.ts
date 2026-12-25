/** Holds what people say to a standard a first-time player can follow. */
import { describe, expect, it } from 'vitest';
import type { DialogueView, SurvivorProfession } from '../src/sim/types';
import { TRAITS } from '../src/content/text/peopleText';
import * as topics from '../src/content/text/dialogueTopics';
import * as voices from '../src/content/text/dialogueVoice';
import { ACCUSE_OPENING, CONFESSIONS, DENIALS, JUDGEMENTS, WRONGED_ANSWERS } from '../src/content/story/confrontation';
import { VARIANTS } from '../src/content/story/chapters/index';
import { ROLE_ARCS } from '../src/content/story/roles/index';
import { EVIDENCE } from '../src/content/story/truthText';
import { PERSONAL_STORIES } from '../src/content/text/personalText';
import { chooseDialogueOption, debugOfferQuest, debugListQuestTemplates, getDialogue } from '../src/sim/story/index';
import { passTime, settleIn, startStoryGame, StoryGame } from './helpers/storyIsland';
import { tooLong, unclearOpenings } from './helpers/storySpeech';

const PROFESSIONS: Record<SurvivorProfession, true> = {
  fisher: true, doctor: true, mechanic: true, priest: true, farmer: true, shopkeeper: true, teacher: true,
  constable: true, lighthouse_keeper: true, publican: true, drifter: true, ex_cultist: true,
};
const EVERY_PROFESSION = Object.keys(PROFESSIONS) as SurvivorProfession[];
const SEEDS = ['clear-1', 'clear-2', 'clear-3'];
/** Options that end the talk, or change who is where, and so are left for last or left out. */
const LEFT_ALONE = ['bye', 'back', 'invite', 'follow'];

/** Everything a person says when every question is put to them. */
function hearOut(game: StoryGame, survivorId: number): string[] {
  const first = getDialogue(game.ctx, survivorId);
  const heard = [first.text];
  const put = new Set<string>(LEFT_ALONE);
  const waiting = first.options.map((option) => option.id);
  // Some answers and headings bring up further questions.
  for (let id = waiting.shift(); id !== undefined; id = waiting.shift()) {
    if (put.has(id)) continue;
    put.add(id);
    const answer: DialogueView | null = chooseDialogueOption(game.ctx, survivorId, id);
    if (!answer) continue;
    heard.push(answer.text);
    waiting.push(...answer.options.map((option) => option.id));
  }
  return heard;
}

function everythingSaid(): string[] {
  const heard: string[] = [];
  for (const seed of SEEDS) {
    for (const stage of ['road', 'house', 'later'] as const) {
      const game = startStoryGame(seed);
      if (stage !== 'road') settleIn(game);
      if (stage === 'later') { game.state.storyteller.mainStoryStage = 'gathering'; passTime(game, 2 * 1440); }
      for (const [index, survivor] of game.state.survivors.entries()) {
        const position = index + SEEDS.indexOf(seed) * game.state.survivors.length;
        survivor.profession = EVERY_PROFESSION[position % EVERY_PROFESSION.length]!;
        survivor.traits = [TRAITS[position % TRAITS.length]!];
        survivor.trust = stage === 'later' ? 80 : 30;
        heard.push(...hearOut(game, survivor.id));
      }
    }
    const asking = startStoryGame(seed);
    settleIn(asking);
    for (const { id } of debugListQuestTemplates()) {
      const [asker] = asking.state.survivors;
      if (debugOfferQuest(asking.ctx, id, asker!.id).ok) heard.push(chooseDialogueOption(asking.ctx, asker!.id, 'need')!.text);
    }
  }
  return [...new Set(heard)];
}

/** Every string in a bank of text, however deeply it is filed. */
function stringsIn(bank: unknown): string[] {
  if (typeof bank === 'string') return [bank];
  return bank !== null && typeof bank === 'object' ? Object.values(bank).flatMap(stringsIn) : [];
}

describe('what people say', () => {
  const said = everythingSaid();

  it('keeps to short sentences', () => {
    expect(said.length).toBeGreaterThan(200);
    expect(said.flatMap(tooLong)).toEqual([]);
  });

  it('keeps to them in the lines these few people did not happen to say', () => {
    const spoken = VARIANTS.flatMap((variant) => [variant.spoken, ...variant.steps.flatMap((step) => (step.do === 'ask' && step.spoken ? [step.spoken] : []))]);
    expect(spoken.filter(unclearOpenings)).toEqual([]);
    const testimony = EVIDENCE.filter((piece) => piece.by === 'person').map((piece) => piece.text);
    const scenes = Object.values(ROLE_ARCS).flatMap(({ scenes: played }) => played.flatMap(({ says, answers }) => [says, ...answers.map(({ then }) => then)]));
    const accusing = [Object.values(CONFESSIONS), Object.values(DENIALS), [...JUDGEMENTS, ...WRONGED_ANSWERS].map(({ then }) => then)];
    expect(stringsIn([topics, voices, spoken, testimony, scenes, accusing, PERSONAL_STORIES]).flatMap(tooLong)).toEqual([]);
  });

  it('puts every answer in a scene on a button that will hold it', () => {
    const answers = [...Object.values(ROLE_ARCS).flatMap(({ scenes }) => scenes.flatMap((scene) => scene.answers)), ...JUDGEMENTS, ...WRONGED_ANSWERS];
    const openings = Object.values(ROLE_ARCS).flatMap(({ scenes }) => scenes.map(({ opening }) => opening));
    expect([...answers.map(({ label }) => label), ...openings, ACCUSE_OPENING].filter((label) => label.length > 48)).toEqual([]);
  });

  it('never opens with someone or something not yet named', () => {
    expect(said.filter(unclearOpenings)).toEqual([]);
  });

  it('is labelled with plain questions and actions', () => {
    const game = startStoryGame('labels');
    settleIn(game);
    for (const survivor of game.state.survivors) {
      for (const { label } of getDialogue(game.ctx, survivor.id).options) expect(label.length, label).toBeLessThanOrEqual(48);
    }
  });
});
