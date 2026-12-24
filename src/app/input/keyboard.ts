/** Keyboard control for those who have one: panels, steering and the camera. */
import type { Steering } from '../explorer';

export type KeyCommand = 'pack' | 'map' | 'journal' | 'base' | 'character' | 'endTurn' | 'close' | 'turnLeft' | 'turnRight' | 'debug';

const COMMAND_KEYS: Readonly<Record<string, KeyCommand>> = {
  KeyI: 'pack', KeyM: 'map', KeyJ: 'journal', KeyB: 'base', KeyC: 'character', Space: 'endTurn', Escape: 'close', KeyQ: 'turnLeft', KeyE: 'turnRight',
  Backquote: 'debug', F2: 'debug',
};
const STEERING_KEYS: Readonly<Record<string, Steering>> = {
  KeyW: { x: 0, y: -1 }, KeyA: { x: -1, y: 0 }, KeyS: { x: 0, y: 1 }, KeyD: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 }, ArrowLeft: { x: -1, y: 0 }, ArrowDown: { x: 0, y: 1 }, ArrowRight: { x: 1, y: 0 },
};

function isTyping(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement;
}

export class Keyboard {
  private readonly held = new Set<string>();
  private readonly listening = new AbortController();

  constructor(onCommand: (command: KeyCommand) => void) {
    const { signal } = this.listening;
    window.addEventListener('keydown', (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
      const command = COMMAND_KEYS[event.code];
      if (event.code in STEERING_KEYS) this.held.add(event.code);
      // A focused button keeps the space bar for itself.
      if (!command || event.repeat || (command === 'endTurn' && event.target instanceof HTMLButtonElement)) return;
      event.preventDefault();
      onCommand(command);
    }, { signal });
    window.addEventListener('keyup', (event) => this.held.delete(event.code), { signal });
    window.addEventListener('blur', () => this.held.clear(), { signal });
  }

  /** The direction held down now, or null. */
  get steering(): Steering | null {
    const sum = { x: 0, y: 0 };
    for (const code of this.held) {
      sum.x += STEERING_KEYS[code]!.x;
      sum.y += STEERING_KEYS[code]!.y;
    }
    return sum.x === 0 && sum.y === 0 ? null : sum;
  }

  dispose(): void {
    this.listening.abort();
  }
}
