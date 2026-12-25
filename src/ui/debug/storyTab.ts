/** Debug: where the story stands, and pushing it along. */
import type { OmenKind } from '../../sim/events';
import type { ActionResult } from '../../sim/gameplay';
import type { QuestState, SurvivorState } from '../../sim/types';
import { element } from '../dom';
import { button, slider } from '../widgets/button';
import { PROFESSION_NAMES, STATUS_NAMES } from '../wording';
import type { ChapterTellings } from '../../app/storyDebugPort';
import { storySecrets } from './storySecrets';
import { type DebugTab, buttonRow, dropDown, facts, group, toolButtons } from './debugControls';

/** Trust that the per-person buttons set. */
const TRUST_STEPS = [0, 50, 100];

export const storyTab: DebugTab = (ui, redraw) => {
  const { omens, story } = ui.debug.port;
  const { state } = ui.game;
  const tool = toolButtons(ui, redraw);
  const incidents = story.incidents();
  const encounters = story.encounters();
  const checkpoints = story.checkpoints();
  const templates = story.questTemplates();
  let incident = incidents[0]?.id ?? '';
  let encounter = encounters[0]?.id ?? '';
  let template = templates[0]?.id ?? '';

  /** For what is to be seen in the game itself: the panel gets out of its way. */
  const closingButton = (label: string, run: () => ActionResult): HTMLElement =>
    button({ label, onPress: () => { if (ui.attempt(run())) ui.panels.closeSheet(); } });
  const omenButton = (kind: OmenKind, label: string): HTMLElement => closingButton(label, () => omens.trigger(kind));

  const chapterRow = ({ label, tellings, current, hasBegun }: ChapterTellings): HTMLElement => {
    const list = dropDown(label, tellings, current, (chosen) => { ui.attempt(story.setTelling(chosen)); redraw(); });
    list.disabled = hasBegun;
    return element('li', { class: 'debug__entry' }, element('h4', { text: label }), list,
      // The whole of it, since a list shows only as much as fits on one line.
      element('p', { class: 'debug__telling', text: tellings.find(({ id }) => id === current)?.label ?? current }),
      hasBegun && element('p', { class: 'hint', text: 'Already begun, so it can no longer be changed.' }));
  };

  const questRow = (quest: QuestState): HTMLElement => element('li', { class: 'debug__entry' },
    element('h4', { text: quest.title }),
    element('p', { class: 'hint', text: ui.story.currentObjective(quest)?.description ?? 'Nothing left to do' }),
    buttonRow(tool('Do this step', () => story.completeObjective(quest.id)), tool('Finish it all', () => story.completeQuest(quest.id))));

  const personRow = (survivor: SurvivorState): HTMLElement => element('li', { class: 'debug__entry' },
    element('h4', { text: survivor.name }),
    element('p', { class: 'hint', text: `${PROFESSION_NAMES[survivor.profession]}. ${STATUS_NAMES[survivor.status]}. Trust ${Math.round(survivor.trust)}.` }),
    buttonRow(tool('Recruit', () => story.recruit(survivor.id)), tool('Offer a quest', () => story.offerQuest({ survivorId: survivor.id })),
      ...TRUST_STEPS.map((trust) => tool(`Trust ${trust}`, () => story.setTrust(survivor.id, trust)))));

  return element('div', { class: 'stack debug__tab' },
    group('Where it stands', facts(story.status()),
      slider('Tension', state.storyteller.tension / 100, (share) => { ui.attempt(story.setTension(Math.round(share * 100))); })),
    group('Jump to',
      element('p', { class: 'hint', text: 'Jumping to a chapter finishes every chapter before it.' }),
      checkpoints.length > 0
        ? buttonRow(...checkpoints.map(({ id, label }) => tool(label, () => story.jumpTo(id))))
        : element('p', { class: 'hint', text: 'No checkpoints.' })),
    group('Quests under way', element('ul', {}, ...state.quests.filter((quest) => quest.status === 'active').map(questRow))),
    incidents.length > 0 && group('Incidents',
      buttonRow(dropDown('Incident', incidents, incident, (chosen) => { incident = chosen; }), tool('Make it happen', () => story.triggerIncident(incident)))),
    group('Encounters',
      buttonRow(dropDown('Encounter', encounters, encounter, (chosen) => { encounter = chosen; }), closingButton('Meet it here', () => story.triggerEncounter(encounter)))),
    group('How each chapter is told', element('ul', {}, ...story.chapters().map(chapterRow))),
    storySecrets(story),
    group('Omens', facts(omens.status()),
      buttonRow(...omens.kinds().map(({ id, label }) => omenButton(id, label))),
      element('p', { class: 'hint', text: 'Each needs a fitting place: a road ahead, water, a lamp, a house. The panel closes so that it can be seen.' })),
    group('Ask for a favour',
      buttonRow(dropDown('Quest', templates, template, (chosen) => { template = chosen; }), tool('Have it offered', () => story.offerQuest({ templateId: template }))),
      element('p', { class: 'hint', text: 'The offer waits in conversation with whoever can ask for it.' })),
    group('People', element('ul', {}, ...state.survivors.map(personRow))));
};
