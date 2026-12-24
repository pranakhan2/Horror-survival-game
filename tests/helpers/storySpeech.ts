/** Measures of whether a spoken line can be followed by someone who has just met the speaker. */

/** Longest sentence anyone should have to follow, in words. */
const LONGEST_SENTENCE_WORDS = 28;

export function sentencesOf(line: string): string[] {
  // "Mr. Marsh" is not the end of a sentence.
  const joined = line.replace(/\b(Mr|Mrs|Dr|St|Rev)\./g, '$1');
  return joined.split(/(?<=[.!?]["']?)\s+/).filter((sentence) => sentence.trim() !== '');
}

/** The sentences that go on too long. */
export function tooLong(line: string): string[] {
  return sentencesOf(line).filter((sentence) => sentence.split(/\s+/).length > LONGEST_SENTENCE_WORDS);
}

/** Whether a line opens by speaking of a person or thing it has not named: "He told me...", "They come at night." */
export function unclearOpenings(line: string): boolean {
  return /^["']?(He|She|They|Him|Her|Them|His|Their|Hers|Theirs|It (?!is |was |has (?:been|got) )[a-z]+s)\b/.test(line);
}
