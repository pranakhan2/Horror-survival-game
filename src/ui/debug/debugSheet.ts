/** The debug panel: shortcuts for testing a long game, one tab for each part of it. */
import { element, fillWith } from '../dom';
import type { UiContext } from '../uiContext';
import { tabRow } from '../widgets/button';
import type { Sheet } from '../widgets/panelHost';
import type { DebugTab } from './debugControls';
import { playerTab } from './playerTab';
import { sessionTab } from './sessionTab';
import { storyTab } from './storyTab';
import { timeTab } from './timeTab';
import { travelTab } from './travelTab';
import { worldTab } from './worldTab';

const TABS = {
  time: { label: 'Time', draw: timeTab }, travel: { label: 'Travel', draw: travelTab }, player: { label: 'Player', draw: playerTab },
  story: { label: 'Story', draw: storyTab }, world: { label: 'World', draw: worldTab }, session: { label: 'Session', draw: sessionTab },
} satisfies Record<string, { label: string; draw: DebugTab }>;
type TabId = keyof typeof TABS;

/** The panel opens where it was last left. */
let openTab: TabId = 'time';

export function createDebugSheet(ui: UiContext): Sheet {
  const toolbar = element('div', { class: 'sheet__toolbar' });
  const body = element('div', { class: 'sheet__body scroll' });
  const draw = (): void => {
    const { scrollTop } = body;
    const tabs = (Object.keys(TABS) as TabId[]).map((id) => ({ id, label: TABS[id].label }));
    fillWith(toolbar, tabRow<TabId>(tabs, openTab, (id) => { openTab = id; draw(); body.scrollTop = 0; }));
    fillWith(body, TABS[openTab].draw(ui, draw));
    body.scrollTop = scrollTop;
  };
  draw();
  return { id: 'debug', title: 'Debug', className: 'sheet--debug', toolbar, body };
}
