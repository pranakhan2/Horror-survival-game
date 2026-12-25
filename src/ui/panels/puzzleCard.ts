/**
 * The card for a puzzle: something to be set, struck or chosen in the right order. The whole order
 * is laid out first, and can be changed freely; only trying it costs anything. What the player has
 * to go on can be read beside it without putting it away.
 */
import { element, fillWith, paragraphs } from '../dom';
import type { PuzzleAtHand, PuzzleSource } from '../../sim/story';
import { type IconName, icon } from '../icons';
import type { UiContext } from '../uiContext';
import { button } from '../widgets/button';
import type { CardFactory } from '../widgets/panelHost';
import { hintBox } from './puzzleHints';
import { puzzleReplyCard } from './puzzleReplyCard';

const PLACES = ['First', 'Second', 'Third', 'Fourth', 'Fifth'] as const;
/** How each kind of source is labelled, and what stands in its place until the player has come by it. */
const SOURCE_KINDS: Record<PuzzleSource['kind'], { label: string; icon: IconName; notFound: string }> = {
  written: { label: 'Written', icon: 'page', notFound: 'Nothing I have read is about this. There may be a paper somewhere that is.' },
  seen: { label: 'Seen', icon: 'seen', notFound: 'I have seen nothing here that helps.' },
  heard: { label: 'Heard', icon: 'heard', notFound: 'Nobody has told me anything about this yet.' },
};

/** The puzzle under the player's hand; no card if there is none any more. */
export function puzzleCard(ui: UiContext, areSourcesShown = false): CardFactory {
  return (close) => {
    const puzzle = ui.story.puzzleAtHand();
    if (!puzzle) return null;
    // Whoever opens it, it has now been put to the player and need not be again.
    ui.decisions.takeOffer(ui.story.availableStoryChoices());
    return {
      label: puzzle.title, className: 'card--puzzle', isDismissible: true,
      content: puzzleContent(ui, puzzle, areSourcesShown, close),
    };
  };
}

function puzzleContent(ui: UiContext, puzzle: PuzzleAtHand, areSourcesShownFirst: boolean, close: () => void): HTMLElement {
  let areSourcesShown = areSourcesShownFirst;
  /** The options laid out so far, by place; null where there is still room. */
  const placed: (number | null)[] = Array.from({ length: puzzle.length }, (_, place) => puzzle.entered[place] ?? null);

  const reading = element('div', { class: 'puzzle__reading scroll' });
  const slots = element('ol', { class: 'puzzle__slots', variables: { '--places': puzzle.length } });
  const options = element('div', { class: 'puzzle__options' });
  const actions = element('footer', { class: 'actions actions--centred' });

  const place = (option: number): void => {
    const free = placed.indexOf(null);
    if (free < 0) return;
    placed[free] = option;
    drawEntry();
  };
  const takeBack = (at: number): void => {
    placed[at] = null;
    drawEntry();
  };

  const submit = (): void => {
    const answer = placed.filter((option) => option !== null);
    if (answer.length < puzzle.length) return;
    const reply = ui.story.enterAnswer(answer);
    if (!reply.ok) {
      ui.attempt(reply);
      return;
    }
    if (!reply.isSolved) ui.panels.showCardNext(puzzleReplyCard(ui, reply, (shown) => ui.panels.showCardNext(puzzleCard(ui, shown))));
    close();
  };

  const drawReading = (): void => {
    reading.classList.toggle('is-sources', areSourcesShown);
    fillWith(reading, ...(areSourcesShown ? puzzle.sources.map(sourcePage) : [
      // What he has found out by going wrong comes first: he knows the scene by then.
      hintBox(puzzle.hints.at(-1) ?? null, puzzle.hints.length),
      puzzle.lastTry && element('div', { class: 'puzzle__last' },
        element('h3', { text: 'Last time' }), element('p', { class: 'puzzle__tried', text: `You tried: ${puzzle.lastTry.entered}.` }), paragraphs(puzzle.lastTry.response)),
      paragraphs(puzzle.scene),
    ]));
    reading.scrollTop = 0;
  };

  const drawEntry = (): void => {
    const isFull = !placed.includes(null);
    fillWith(slots, ...placed.map((option, at) => element('li', {}, slotButton(at, option === null ? null : puzzle.options[option]!, () => takeBack(at)))));
    fillWith(options, ...puzzle.options.map((label, option) => {
      const isUsed = !puzzle.mayRepeat && placed.includes(option);
      return button({ label, class: 'puzzle__option', disabled: isFull || isUsed, onPress: () => place(option) });
    }));
    fillWith(actions,
      button({ label: 'Try it', kind: 'primary', disabled: !isFull, onPress: submit }),
      button({ label: areSourcesShown ? 'Back to the scene' : 'What I have to go on', onPress: () => { areSourcesShown = !areSourcesShown; drawReading(); drawEntry(); } }),
      button({ label: 'Not now', kind: 'quiet', onPress: close }));
  };

  drawReading();
  drawEntry();
  return element('div', { class: 'card__content' },
    element('h2', { class: 'card__title', text: puzzle.title }),
    element('div', { class: 'puzzle scroll' }, reading,
      element('div', { class: 'puzzle__entry' },
        element('p', { class: 'puzzle__how', text: 'Tap to put them in order. Tap one in the row to take it back.' }), slots, options,
        element('p', { class: 'puzzle__cost', text: `A wrong try costs a little time${puzzle.costsSanity ? ' and sanity' : ''}. Changing your mind first costs nothing.` }))),
    actions);
}

function slotButton(at: number, label: string | null, onTakeBack: () => void): HTMLButtonElement {
  const place = PLACES[at]!;
  const node = element('button', {
    class: `puzzle__slot${label === null ? '' : ' is-filled'}`,
    attributes: { type: 'button', 'aria-label': label === null ? `${place}: empty` : `${place}: ${label}. Take it back` }, onClick: onTakeBack,
  }, element('span', { class: 'puzzle__place', text: place }), element('span', { class: 'puzzle__placed', text: label ?? '' }));
  node.disabled = label === null;
  return node;
}

function sourcePage({ kind, heading, title, text }: PuzzleSource): HTMLElement {
  const { label, icon: picture, notFound } = SOURCE_KINDS[kind];
  return element('section', { class: 'puzzle__source' },
    element('h3', {}, icon(picture), label),
    element('h4', { text: title ?? heading }),
    text === null ? element('p', { class: 'hint', text: notFound }) : paragraphs(text));
}
