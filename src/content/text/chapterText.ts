/**
 * The four chapters of Act II, one for each piece of the seal: what the player is told
 * at the start and end, what each step says, what the person who belongs to the place
 * has to say, and the papers left there.
 *
 * Slots: the world slots; {place} where the chapter happens; {pieceSite} where the piece
 * is; {person} {personSite} {he} {him}; {keySite}; {count}; {order} (the shrines, in
 * order); {next} (one shrine); {noteSite}; and for the ring clue {ordinal} {glyph} {side}.
 * The logic is in src/sim/story/chapters/.
 */
import type { StoryCard } from './storyText';

export const CHAPTER_IDS = ['light', 'chapel', 'wreck', 'marsh'] as const;
export type ChapterId = (typeof CHAPTER_IDS)[number];

/** Every kind of step a chapter can have; each chapter uses some of them, and words them its own way. */
export type ChapterStepId =
  | 'person' | 'key' | 'second_key' | 'first_note' | 'second_note' | 'third_note' | 'fourth_note' | 'household' | 'workbench' | 'fuse' | 'fuel' | 'generator' | 'lamp'
  | 'rope' | 'wood' | 'nails' | 'plank' | 'board' | 'wards' | 'shrine' | 'guardian' | 'piece';

export interface ChapterText {
  title: string;
  /** The journal when the chapter begins: the situation, and what to do about it. */
  description: string;
  steps: Partial<Record<ChapterStepId, string>>;
  /** Spoken by the person who belongs to the place. */
  spoken: string;
  /** Papers found there, in order: what the player needs to know, the ring clue, then the rest. */
  notes: readonly StoryCard[];
  /** The guardian arrives. */
  guardian: StoryCard;
  /** The journal when the piece is in hand. */
  done: string;
}

/** What gameplay may tell a player who reaches for the piece before the way is clear. */
export const PIECE_BARRED: Partial<Record<ChapterId, string>> = {
  wreck: "The hold is half under water, and the deck has gone. You need a rope and a boarding plank to get to this.",
  marsh: "Your hands will not close on it. The shrines have to be shut down first.",
};

export const CHAPTER_TEXT: Record<ChapterId, ChapterText> = {
  light: {
    title: "The Light: light the lamp at {place}",
    description: "The first piece of the seal I mean to look for is at {pieceSite}. My uncle also writes that the fog cannot stand the lighthouse lamp. If I light it, the fog will thin over the whole island, and everything after that will be easier. The lamp runs from a generator, which needs a can of fuel and a fuse. I should ask {person} about it first.",
    steps: {
      person: "Ask {person} about the lighthouse ({personSite})",
      key: "Find the lighthouse key. It should be at {keySite}",
      first_note: "Read the keeper's log at {noteSite}",
      second_note: "Find the next page of the keeper's log at {noteSite}",
      fuse: "Find a fuse, or make one at a workbench",
      fuel: "Find a can of fuel",
      household: "Have someone living at the house, to watch for the light",
      generator: "Start the generator at {place}",
      lamp: "Light the lamp at {place}",
      guardian: "Kill the Deep One on the shore below {place}",
      piece: "Search {pieceSite} for the piece of the seal",
    },
    spoken: "The lighthouse can thin the fog. I've seen it. On the last night the fog kept away from the beam until the lamp went out. The generator needs a can of fuel and a fuse. Read the keeper's log when you get there. And be careful once it's lit. Something lives in the water below, and it hates that light.",
    notes: [
      { title: "Keeper's log: how to start her", text: "For whoever has the light after me.\n\nThe generator takes ONE can of fuel and ONE fuse. She will not start with only one of them. When she is running, go up to the lamp and light it by hand. The machine that was meant to do it never has.\n\nIf you have no fuse, one can be made at a workbench from electronics, wire and scrap metal." },
      { title: "Keeper's log: visitors", text: "October 3rd. The old scholar was here again, to look at the marks scratched on the lamp room wall. They are older than the lighthouse. The builders used stone from the circle.\n\nHe copied one out and was very pleased. '{Glyph},' he said. 'That is the {ordinal} stone{side}.' He asked me to write it down in case he forgot. He did not look to me like a man who forgets." },
      { title: "Keeper's log: OTHER", text: "October 11th. A big one was on the rocks below the light at two in the morning. Taller than the door. It did not try to come in. It stood and looked up at the lamp until dawn.\n\nI think that it is waiting for the light to go out. If it were to go out, and somebody lit it again, I would not like to be standing on that shore." },
    ],
    guardian: { title: "Something comes up out of the water", text: "The light has brought it. A Deep One is climbing the rocks below {place}, taller than a door, and it does not look afraid of you. Use the high ground, use fire if you have it, and do not fight it in the water." },
    done: "The lamp is burning, and I have the piece of the seal. The keeper had put it in his own locker, wrapped in a flag, and written OTHER on the label. The fog has drawn back from the whole island. I can see the hills. I had not known there were hills.",
  },
  chapel: {
    title: "The Chapel: open the crypt",
    description: "The Third Oath kept a piece of the seal close to their dead. My uncle marks {pieceSite} on his map. The chapel is locked, and so is the crypt. {person} knows how those people think, and I should start there. Then I need two keys, and every page of their hymnal, because the number of the lock is shared out among the pages.",
    steps: {
      person: "Ask {person} about the chapel ({personSite})",
      key: "Find the chapel key. It should be at {keySite}",
      first_note: "Read the hymnal page at {noteSite}",
      second_note: "Find another page of the hymnal at {noteSite}",
      third_note: "Find a third page of the hymnal at {noteSite}",
      fourth_note: "Find the last page of the hymnal at {noteSite}",
      household: "Have two people living at the house, so that it is guarded while you are underground",
      wards: "Make or find an Elder Sign ward for the crypt",
      second_key: "Find the crypt key. It should be at {keySite}",
      guardian: "Kill the Ghouls that come out of the tunnels at {pieceSite}",
      piece: "Search {pieceSite} for the piece of the seal",
    },
    spoken: "The chapel kept its treasures in the crypt. You need two keys. One opens the chapel. The other opens the crypt, and they hid that inside the chapel itself. The chest down there has a number lock. Each page of the old hymnal gives one part of the number, so find every page. Take a light. There are tunnels under the graves, and Ghouls use them.",
    notes: [
      { title: "Hymnal of the Third Oath: the first page", text: "TO THE CHILDREN. Learn this by heart, and tell nobody outside.\n\nThe way down is behind the graves. The key to it hangs in the house of song. What our fathers brought from Innsmouth lies below, in the dark, and is not to be touched until the night of the rite.\n\n(In pencil, in my uncle's hand: 'The house of song is the chapel. They do love a riddle.')" },
      { title: "Hymnal of the Third Oath: the picture verse", text: "Verse the {ordinal}. The children will point to the sign upon the wall as they sing.\n\nThe sign is {glyph}.\n\n(In pencil, in my uncle's hand: 'The {ordinal} stone in the circle{side}. They have been teaching infants how to stop them, every Sunday for fifty years, and not one of them has noticed.')" },
      { title: "Hymnal of the Third Oath: a verse for burials", text: "Below the thunders of the shore,\nBelow the reef, below the light,\nOur fathers keep an open door\nAnd call us softly in the night.\n\n(In pencil, in my uncle's hand: 'Something else calls under this churchyard. The Ghouls have tunnels right up to the crypt wall. They dislike a light, and they will come if the crypt is opened.')" },
      { title: "Hymnal of the Third Oath: the verse for the changed", text: "Weep not for those who leave the pew\nAnd walk by night along the sand.\nThe tide that calls them calls us too.\nWe only sing till it's at hand.\n\n(In pencil, in my uncle's hand: 'I knew eleven of the people this was sung for. One of them taught me to swim.')" },
    ],
    guardian: { title: "Under the graves", text: "The ground is moving. Ghouls are coming up out of their tunnels at {pieceSite}, and there are several of them. They are quick, and they hunt together. Get your back to a wall so that they cannot surround you." },
    done: "I have the chapel's piece of the seal. It was lying on a velvet cushion, with fresh flowers round it. Nobody living had been down there. The Ghouls had been keeping it nice, I think. One of them had held the gate open.",
  },
  wreck: {
    title: "The Wreck: get aboard {place}",
    description: "One of the four families tried to leave by sea, with their piece of the seal, and got no further than {pieceSite}. The ship lies half under water. I cannot board her without a rope and a boarding plank, and for the plank I need a workbench. {person} knows boats. I should ask there first.",
    steps: {
      person: "Ask {person} about the wreck ({personSite})",
      workbench: "Build a workbench at the house",
      rope: "Find or braid a rope",
      wood: "Gather eight pieces of scrap wood for a boarding plank",
      nails: "Gather eight nails for the boarding plank",
      plank: "Put the boarding plank together at the house",
      board: "Go to {place} with the rope and get aboard",
      first_note: "Read the ship's log at {noteSite}",
      second_note: "Find another page of the ship's log at {noteSite}",
      third_note: "Find the last page of the ship's log at {noteSite}",
      fourth_note: "Find a loose page of the ship's log at {noteSite}",
      guardian: "Kill the Changed who crewed the ship at {place}",
      piece: "Search {pieceSite} for the piece of the seal",
    },
    spoken: "That ship came for one of the chapel families, the night after the ceremony. She ran onto the rocks in the fog. You can't climb aboard without help. Take a good rope and build a plank to walk across. The captain's safe has a number lock. He split the number between the pages of his log, so find them all. And the crew are still there. They've changed, but they haven't left.",
    notes: [
      { title: "Ship's log: the passengers", text: "October 20th. Took on a family of five at the island, at night, for three times the usual fare. They will not go below. The father has a stone wrapped in his coat, and will not put it down.\n\nI have persuaded him to let me lock it up. It was warm. I do not like having it aboard." },
      { title: "Ship's log: the stone", text: "October 21st. No sight of land, though we have steered for it all day. The compass goes round like a clock.\n\nThe father drew signs on the chart table, over and over, until I stopped him. He said they were the stones on the hill and that he was only trying to remember. '{Glyph} is the {ordinal},' he kept on saying{sideAside}. I have written it here so that he will let the matter rest." },
      { title: "Ship's log: the last page", text: "October 22nd, or it should be. We are aground. We can see the same landing we left from.\n\nThe crew will not come up on deck any more. They say that they are comfortable where they are, and the water in the hold is up to their necks. I can hear them singing. When it stops I shall know they have remembered that I am here." },
    ],
    guardian: { title: "All hands", text: "The singing in the hold has stopped. The crew of {place} are coming up to see who is aboard. They are slow, but there are several of them, and they were strong men. Do not let them get between you and the plank." },
    done: "I have the piece from the wreck. The captain was still in his cabin, with his cap on, and his hand flat on the lid. I said that I was relieving him. I do not know whether that is the right form of words, but the hand came away quite easily.",
  },
  marsh: {
    title: "The Marsh: shut down the shrines",
    description: "The last of the four families went into the marsh, to the shrine at {pieceSite}, where the chapel fed the thing that lives in the reeds. I need Elder Sign wards to go near it. They are made from salt and candles. The shrines must be shut down in the right order, and the chapel will have kept a record of that. {person} may know more.",
    steps: {
      person: "Ask {person} about the marsh ({personSite})",
      workbench: "Build a workbench at the house",
      household: "Have two people living at the house, to help lay the wards",
      first_note: "Read the ledger of offerings at {noteSite}",
      second_note: "Find another page of the ledger at {noteSite}",
      wards: "Make Elder Sign wards from salt and candles",
      shrine: "Shut down the shrine at {next}",
      guardian: "Kill what comes out of the water at {pieceSite}",
      piece: "Search {pieceSite} for the piece of the seal",
    },
    spoken: "The chapel fed something in the marsh. They called it a servant. The books call it a Shoggoth, and what we have here is only a small part of one. Each shrine keeps it strong. Shut them down with Elder Sign wards, but do it in the right order, or they fill up again. The order is in the ledger of offerings. If it speaks to you, don't answer. It only copies.",
    notes: [
      { title: "Ledger of offerings: the round", text: "The bowls are to be filled at the new moon, and always in the same order, so that It will know the way home.\n\n{order}\n\nIf ever they are to be closed, which God forbid, they must be closed in that order too." },
      { title: "Ledger of offerings: the mark", text: "Paid to the mason, for cutting a sign on the back of the bowl, copied from the hill: two dollars.\n\nThe sign is {glyph}. The old people say that it is the {ordinal} stone{side}, and that It cannot look at it. We have turned the bowl to face the wall, out of kindness." },
      { title: "Ledger of offerings: the last entries", text: "One lamb. One lamb. One dog (ours). Nothing, because of the weather.\n\nIt said 'Is that you?' in my wife's voice, and I answered. I should not have answered. It has been saying my own name since then, and it is getting better at it.\n\nThere is also a light over the water, of no color I can name. Nobody is feeding that. It has just come." },
    ],
    guardian: { title: "Over the water", text: "The reeds go flat at {pieceSite}. Black shapes are rising out of the bog, and there is a light above them, of a colour you have no name for. The shapes will grab whoever comes close. The light will go for your mind. Deal with the light quickly if you can." },
    done: "I have the piece from the marsh. When the last bowl was turned over, my own voice came out of the reeds and said 'Is that me?' It sounded as though it really wished to know. I did not answer. I have been thinking since about what I might have said.",
  },
};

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
