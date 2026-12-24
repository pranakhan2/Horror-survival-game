/** Two-word names for islands not yet seen. The same name always gives the same island. */
const FIRST_WORDS = [
  'grey', 'drowned', 'quiet', 'salt', 'low', 'hollow', 'lantern', 'black', 'cold', 'pale', 'late', 'old', 'blind', 'long', 'iron', 'winter',
] as const;
const SECOND_WORDS = [
  'harbor', 'bell', 'tide', 'chapel', 'reef', 'kelp', 'gull', 'stair', 'shoal', 'wake', 'rope', 'marsh', 'lamp', 'psalm', 'anchor', 'fathom',
] as const;

const SEED_LENGTH_LIMIT = 40;

/** A new name, different from the one given. `random` returns 0..1. */
export function suggestSeed(previous = '', random: () => number = Math.random): string {
  const pick = (words: readonly string[]): string => words[Math.floor(random() * words.length)]!;
  for (let attempt = 0; attempt < 8; attempt++) {
    const seed = `${pick(FIRST_WORDS)}-${pick(SECOND_WORDS)}`;
    if (seed !== previous) return seed;
  }
  return `${previous}-again`;
}

/** What the player typed, made fit to be a seed: lower case, single hyphens for spaces. Empty stays empty. */
export function tidySeed(typed: string): string {
  return typed.trim().toLowerCase().replace(/\s+/g, '-').slice(0, SEED_LENGTH_LIMIT);
}
