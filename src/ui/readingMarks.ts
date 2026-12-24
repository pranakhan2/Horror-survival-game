/**
 * Remembers which journal entries have been read, for the unread dots. This is a
 * convenience of the interface, so it lives beside the save rather than in it.
 */
const STORAGE_KEY = 'horror-survival-game/read-entries';

export class ReadingMarks {
  private readonly readKeys: Set<string>;

  /** `gameKey` identifies the playthrough, so a new game starts with nothing read. */
  constructor(private readonly gameKey: string) {
    this.readKeys = new Set(loadKeys(gameKey));
  }

  isUnread(key: string): boolean {
    return !this.readKeys.has(key);
  }

  markRead(key: string): void {
    if (this.readKeys.has(key)) return;
    this.readKeys.add(key);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ gameKey: this.gameKey, keys: [...this.readKeys] }));
    } catch {
      // Without storage the dots simply return next time.
    }
  }

  /** Forgets every mark, as when a new game reuses a seed. */
  static clear(): void {
    window.localStorage.removeItem(STORAGE_KEY);
  }
}

function loadKeys(gameKey: string): string[] {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null') as { gameKey?: string; keys?: string[] } | null;
    return saved?.gameKey === gameKey && Array.isArray(saved.keys) ? saved.keys : [];
  } catch {
    return [];
  }
}
