/**
 * The card that puts a decision to the player: what has happened, and what he may do about it.
 * The same card serves a puzzle, which is entered one choice at a time.
 */
import { NUDGE_TITLE } from '../../content/text/chapterText';
import type { StoryChoice } from '../../sim/story';
import { element, paragraphs } from '../dom';
import { divider } from '../ornament/ornaments';
import { pendingScene } from '../pendingScene';
import { type DecisionScene, belongsTo, isFinalChoice, isPuzzle } from '../storyDecisions';
import type { UiContext } from '../uiContext';
import { button } from '../widgets/button';
import type { CardFactory } from '../widgets/panelHost';
import { confirmCard } from './storyCards';

/** Whatever the story has to be decided just now; no card if there is nothing. */
export function decisionCard(ui: UiContext): CardFactory {
  return (close) => {
    const choices = ui.story.availableStoryChoices();
    if (choices.length === 0) return null;
    const scene = ui.decisions.sceneFor(choices) ?? untoldScene(ui, choices);
    const title = scene?.title ?? 'What will you do?';
    const hint = scene && isPuzzle(choices) ? hintFromJournal(ui, scene) : null;
    const shared = sharedDescription(choices);
    return {
      label: title, className: 'card--choice', isDismissible: true,
      content: element('div', { class: 'card__content' },
        element('h2', { class: 'card__title', text: title }),
        element('div', { class: 'decision scroll' },
          scene && paragraphs(scene.text),
          hint !== null && element('div', { class: 'decision__hint' }, element('h3', { text: 'From your journal' }), paragraphs(hint)),
          scene && divider(),
          shared !== null && element('p', { class: 'decision__step', text: `Choose the ${shared.charAt(0).toLowerCase()}${shared.slice(1)}` }),
          element('div', { class: 'choices' }, ...choices.map((choice) => choiceButton(choice, shared === null, chooser(ui, close))))),
        element('footer', { class: 'actions actions--centred' },
          isPuzzle(choices) && isPartEntered(scene) && button({ label: 'Start again', onPress: () => { close(); ui.attempt(ui.story.examineAgain()); } }),
          button({ label: 'Not now', kind: 'quiet', onPress: close }))),
    };
  };
}

/** The scene these choices answer, when this session has not shown it: the game was saved in the middle of it. */
function untoldScene(ui: UiContext, choices: readonly StoryChoice[]): DecisionScene | null {
  const scene = pendingScene(ui.game.context);
  return scene && belongsTo(scene.id, choices) ? scene : null;
}

function choiceButton(choice: StoryChoice, isDescribed: boolean, choose: (choice: StoryChoice) => void): HTMLButtonElement {
  return element('button', { class: 'choice', attributes: { type: 'button' }, onClick: () => choose(choice) },
    element('span', { class: 'choice__label', text: choice.label }),
    isDescribed && choice.description !== '' && element('span', { class: 'choice__description', text: choice.description }));
}

/** Acts on a choice. One that is refused leaves the card up, so that another can be made; one that ends the game is asked about first. */
function chooser(ui: UiContext, close: () => void): (choice: StoryChoice) => void {
  let isDecided = false;
  return (choice) => {
    if (isDecided) return;
    if (isFinalChoice(choice.id)) {
      close();
      ui.panels.showCardNext(confirmCard(choice.label, `${choice.description} You cannot go back from this.`, 'Yes, do it',
        () => ui.attempt(ui.story.chooseStoryChoice(choice.id)), () => ui.panels.showCardNext(decisionCard(ui))));
      return;
    }
    const isDone = ui.attempt(ui.story.chooseStoryChoice(choice.id));
    const isStillOpen = !isDone && ui.story.availableStoryChoices().some(({ id }) => id === choice.id);
    if (isStillOpen) return;
    isDecided = true;
    close();
  };
}

function isPartEntered(scene: DecisionScene | null): boolean {
  return scene?.id === 'puzzle_step';
}

/** Every choice of a puzzle carries the same words ("Second of four."), which are then better said once. */
function sharedDescription(choices: readonly StoryChoice[]): string | null {
  const [first] = choices;
  return isPuzzle(choices) && first!.description !== '' && choices.every(({ description }) => description === first!.description) ? first!.description : null;
}

/** What the player worked out after failing at this puzzle, unless the scene has only just said it. */
function hintFromJournal(ui: UiContext, scene: DecisionScene): string | null {
  const title = NUDGE_TITLE.replace('{title}', scene.title);
  const text = ui.game.state.journal.find((entry) => entry.title === title)?.text;
  if (text === undefined) return null;
  const [hint] = text.split('\n\n');
  return scene.text.includes(hint!) ? null : hint!;
}
