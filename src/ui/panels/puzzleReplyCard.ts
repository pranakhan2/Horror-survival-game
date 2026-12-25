/** What came of a wrong try at a puzzle. It is a clue as often as not, so it stays until it is put away. */
import { element, paragraphs } from '../dom';
import type { PuzzleReply } from '../../sim/story';
import type { UiContext } from '../uiContext';
import { button } from '../widgets/button';
import type { CardFactory } from '../widgets/panelHost';
import { hintBox } from './puzzleHints';

type WrongReply = Extract<PuzzleReply, { isSolved: false }>;

/** `reopen` puts the puzzle back before the player, with or without what he has to go on beside it. */
export function puzzleReplyCard(ui: UiContext, reply: WrongReply, reopen: (areSourcesShown: boolean) => void): CardFactory {
  return (close) => {
    // The puzzle is put to the player from here, and so not a second time by itself.
    ui.decisions.takeOffer(ui.story.availableStoryChoices());
    const goBack = (areSourcesShown: boolean): void => {
      close();
      reopen(areSourcesShown);
    };
    const isStillThere = ui.story.puzzleAtHand() !== null;
    return {
      label: reply.title, className: 'card--paper card--puzzle-reply', isDismissible: true,
      content: element('div', { class: 'card__content' },
        element('h2', { class: 'card__title', text: 'That was not it' }),
        element('div', { class: 'puzzle__reply scroll' },
          element('p', { class: 'puzzle__tried', text: `You tried: ${reply.lastTry.entered}.` }),
          paragraphs(reply.lastTry.response, 'prose puzzle__response'),
          hintBox(reply.newHint, reply.hintsReached),
          element('p', { class: 'puzzle__cost', text: `${costInWords(reply)} This is kept in your journal, under Notes & Lore.` })),
        element('footer', { class: 'actions actions--centred' },
          isStillThere && button({ label: 'Try again', kind: 'primary', onPress: () => goBack(false) }),
          isStillThere && button({ label: 'What I have to go on', onPress: () => goBack(true) }),
          button({ label: isStillThere ? 'Leave it for now' : 'Continue', kind: 'quiet', onPress: close }))),
    };
  };
}

/** What this try really cost, plainly said. */
export function costInWords({ minutesLost, sanityLost }: Pick<WrongReply, 'minutesLost' | 'sanityLost'>): string {
  const costs = [minutesLost > 0 && `${minutesLost} minutes`, sanityLost > 0 && (sanityLost < 1 ? 'a little sanity' : `${Math.round(sanityLost)} sanity`)].filter((cost) => cost !== false);
  return costs.length === 0 ? 'It cost you nothing.' : `It cost you ${costs.join(' and ')}.`;
}
