/** Debug: where the story stands, and pushing it along. */
import type { OmenKind } from '../../sim/events';
import type { QuestState, SurvivorState } from '../../sim/types';
import { element } from '../dom';
import { button, slider } from '../widgets/button';
import { PROFESSION_NAMES, STATUS_NAMES } from '../wording';
import { type DebugTab, buttonRow, dropDown, facts, group, toolButtons } from './debugControls';

/** Trust that the per-person buttons set. */
const TRUST_STEPS = [0, 50, 100];

export const storyTab: DebugTab = (ui, redraw) => {
  const { omens, story } = ui.debug.port;
  const { state } = ui.game;
  const tool = toolButtons(ui, redraw);
  const incidents = story.incidents();
  const checkpoints = story.checkpoints();
  const templates = story.questTemplates();
  let incident = incidents[0]?.id ?? '';
  let template = templates[0]?.id ?? '';

  /** An omen is over in a moment, so the panel gets out of its way. */
  const omenButton = (kind: OmenKind, label: string): HTMLElement =>
    button({ label, onPress: () => { if (ui.attempt(omens.trigger(kind))) ui.panels.closeSheet(); } });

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
    group('Omens', facts(omens.status()),
      buttonRow(...omens.kinds().map(({ id, label }) => omenButton(id, label))),
      element('p', { class: 'hint', text: 'Each needs a fitting place: a road ahead, water, a lamp, a house. The panel closes so that it can be seen.' })),
    group('Ask for a favour',
      buttonRow(dropDown('Quest', templates, template, (chosen) => { template = chosen; }), tool('Have it offered', () => story.offerQuest({ templateId: template }))),
      element('p', { class: 'hint', text: 'The offer waits in conversation with whoever can ask for it.' })),
    group('People', element('ul', {}, ...state.survivors.map(personRow))));
};
