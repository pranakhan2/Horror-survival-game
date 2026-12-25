/**
 * What the four chapters of Act II have in common, whichever way each is told. The tellings
 * themselves, three to a chapter, are in src/content/story/chapters/.
 */
export const CHAPTER_IDS = ['light', 'chapel', 'wreck', 'marsh'] as const;
export type ChapterId = (typeof CHAPTER_IDS)[number];

/** For a paper that only matters because it tells part of the lock's number. {noteSite} */
export const ANOTHER_NUMBER_TASK = "Find another part of the lock's number, on a paper at {noteSite}";

/** What is said at a sealed door before its chapter has opened it. */
export const SEALED_DOOR_LINES: Record<ChapterId, string> = {
  light: "It has been fastened from the other side. Something else in the lighthouse must open it.",
  chapel: "There is no keyhole. The stone is worn at the edge, where it has slid. Something in this place must move it.",
  wreck: "The bulkhead is jammed solid. It will not be forced. Something aboard must free it.",
  marsh: "It is not locked. It simply does not open. There is something here that has to be done first.",
};
export const WAY_IS_OPEN = "Somewhere close by, a door has come open.";

/** The piece of the seal is in reach, but its guardian has not been met. */
export const PIECE_NOT_YET = "You reach for it, and the hair rises on your arms. You are not alone with this. There is something here to be settled first.";

/** Between two choices of a longer order. {soFar} */
export const PUZZLE_SO_FAR = "{soFar}. So far, nothing has objected.";
/** Added to a wrong answer, by how much of it was in its right place. */
export const RIGHT_PLACES = [
  "None of it was in its place.", "One thing was in its place, by the feel of it, and only one.",
  "Two of them were in their places.", "Three of them were in their places, and one was not.",
] as const;
/** For what somebody would have said, who isn't here to say it. {heard} */
export const WORD_LEFT = "There's nobody left to ask, but my uncle had asked before me, and he'd written it on a card. '{heard}'";
/** Between two things that one person has to say at once. */
export const AND_ANOTHER_THING = "And there's another thing, while you're here.";
/** Heads the reply to a wrong try on the page of the journal that is kept about a puzzle. */
export const I_TRIED = 'I tried this: {entered}.';
/** What a puzzle is worked out from. */
export const SOURCE_HEADINGS = { written: 'What is written', seen: 'What I can see here', heard: 'What I was told' } as const;
/** Said by somebody who has a paper to give. */
export const HANDED_OVER = [
  "Here. I have it on me.", "Here it is. You'd better have it.", "I've got it here for you.", "Take it. I would sooner that it was read by somebody.",
] as const;
/** What the player has worked out so far at a puzzle, after failing at it. {title} */
export const NUDGE_TITLE = "{title}: what I make of it";

/** Said when the person a chapter would send the player to has gone for good. */
export const NOBODY_LEFT_TO_ASK = "You had meant to ask somebody about it. They aren't here to be asked. You will have to go on without.";

/** The journal's introduction when there is nobody left alive to ask. */
export const NOBODY_TO_ASK = "an islander";

/** The journal when the piece was taken before the chapter had run its course. */
export const EARLY_PIECE = "I have the piece of the seal from {pieceSite}, and sooner than I had expected. My uncle had supposed that it would be a good deal more trouble. I have not told him otherwise.";

/** What each paper says about the lock on the piece itself. {numbers}: "the first number is 3"; {length} how many the lock has. */
export const PIECE_CODES: Record<ChapterId, string> = {
  light: "At the foot, in red pencil: 'My locker has {length} numbers. Remember, {numbers}.'",
  chapel: "(Below, underlined by my uncle: 'The lock on the chest in the crypt has {length} numbers. From this page, {numbers}.')",
  wreck: "At the foot of the page: 'The safe has {length} numbers. I am writing them on different pages, to be careful. Here, {numbers}.'",
  marsh: "At the foot: 'The box has {length} numbers. On this page, {numbers}.'",
};

/** How a paper gives its share of a lock's number. {which} {digits} */
export const CODE_SHARE = {
  one: "the {which} number is {digits}",
  several: "the {which} numbers are {digits}",
  all: "the numbers are {digits}",
} as const;

/** The journal, once every paper that tells a lock's number has been read. {pieceSite} {digits} */
export const CODE_COMPLETE = {
  title: "The number of the lock at {pieceSite}",
  text: "I have every part of the number now. The lock at {pieceSite} opens with {digits}.",
  log: "You have the whole number of the lock at {pieceSite}: {digits}. It is in your journal.",
} as const;

/** The journal's record of what the person said. {name} {spoken} */
export const PERSON_JOURNAL = "{name} told me: \"{spoken}\"";

/** When the boarding plank is made, and when it is used. */
export const PLANK_LINES = {
  built: "You nail the boards together into a long, solid plank. It should reach the ship.",
  used: "You tie off the rope, push the plank across, and climb aboard.",
} as const;
