/** Choices the player made long ago come back to him in his journal, on some later morning. He is told so in a line, and nothing is put in his way. */
import { AFTERWORDS } from '../content/story/chapters/afterwards';
import type { MessageLog } from './hud/messageLog';
import type { UiContext } from './uiContext';

const TITLES = new Set(Object.values(AFTERWORDS).map(({ title }) => title));
/** How often to look whether the player has woken. */
const WAKING_CHECK_MILLISECONDS = 300;

/** Returns a function that stops. */
export function listenForOldChoices(ui: Pick<UiContext, 'game' | 'curtain' | 'notify'>, log: Pick<MessageLog, 'add'>): () => void {
  const { events, state } = ui.game;
  let titles: string[] = [];
  let timer = 0;

  const tellOnceAwake = (): void => {
    if (ui.curtain.isActive) {
      timer = window.setTimeout(tellOnceAwake, WAKING_CHECK_MILLISECONDS);
      return;
    }
    const line = morningLine(titles);
    titles = [];
    ui.notify(line);
    log.add(line, 'note');
  };

  const unsubscribe = events.on('journalWritten', ({ entryId }) => {
    const title = state.journal[entryId]?.title;
    if (title === undefined || !TITLES.has(title)) return;
    titles.push(title);
    window.clearTimeout(timer);
    timer = window.setTimeout(tellOnceAwake);
  });
  return () => {
    unsubscribe();
    window.clearTimeout(timer);
  };
}

/** What the player is told on waking. */
export function morningLine(titles: readonly string[]): string {
  const [first, second] = titles.map((title) => `"${title}"`);
  return `Something you did earlier has come back to you. It is in your journal, under ${second === undefined ? first! : `${first!} and ${second}`}.`;
}
