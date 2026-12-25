/** Debug: what this game was dealt, kept out of sight until it is asked for. */
import type { StoryDebugPort } from '../../app/storyDebugPort';
import { element, fillWith } from '../dom';
import { button } from '../widgets/button';
import { facts, group } from './debugControls';

/** The truth, the cast, and the evidence still to be found, behind a button that says what it will do. */
export function storySecrets(story: StoryDebugPort): HTMLElement {
  const body = element('div', { class: 'stack' });
  const hide = (): void => fillWith(body,
    element('p', { class: 'hint', text: 'Who told the chapel, who plays which part, and where the evidence is.' }),
    button({ label: 'Show spoilers', onPress: show }));
  const show = (): void => {
    const { truth, cast, encounters, beliefs, unresolved } = story.truth();
    fillWith(body,
      button({ label: 'Hide spoilers', onPress: hide }),
      facts(Object.entries(truth).map(([name, value]) => ({ label: plain(name), value: plain(value) }))),
      element('h4', { text: 'The cast' }),
      facts(cast.map(({ role, name, scenesPlayed, outcome }) => ({
        label: name, value: `${plain(role)}. Scenes played: ${scenesPlayed}. ${outcome === null ? 'Not settled.' : `Ended: ${plain(outcome)}.`}`,
      }))),
      element('h4', { text: 'What the player believes' }),
      facts(Object.entries(beliefs).map(([topic, belief]) => ({ label: plain(topic), value: belief === null ? 'nothing yet' : plain(belief) }))),
      element('h4', { text: 'Encounters dealt' }),
      facts(encounters.map(({ id, met }) => ({ label: plain(id), value: met ? 'met' : 'still to come' }))),
      element('h4', { text: 'Evidence not yet found' }),
      facts(unresolved.map(({ id, topic, where }) => ({ label: plain(id), value: `${plain(topic)}: ${where}` }))));
  };
  hide();
  return group('This game\'s secrets', body);
}

/** "no_burials" and "noBurials" become "No burials". */
function plain(name: string): string {
  const spaced = name.replaceAll('_', ' ').replace(/([a-z])([A-Z])/g, (_, before: string, after: string) => `${before} ${after.toLowerCase()}`);
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
