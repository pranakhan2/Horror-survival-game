/**
 * The main story in the player's journal and on its cards: arrival, the study, the
 * uncle's pages, the devices, and the last choice. Slots are the world slots plus
 * {fragmentSite}, {glyph} and {keyHint} where noted.
 */

export interface StoryCard {
  title: string;
  text: string;
}

export const OPENING: StoryCard = {
  title: "The Thursday boat",
  text: "Yours was the only car on the ferry. The mate waved you off the ramp without meeting your eye, and by the time you had thought to ask about the return sailing there was only the sound of the engines, going away rather faster than they had come. It is late October, 1978. You are here to bury your uncle {uncle}, whom you cannot remember. The fog smells of low tide, and it is the wrong time for low tide.",
};

export const OPENING_JOURNAL = {
  title: "Arrival",
  text: "Came over from Kingsport on the Thursday boat to {island}. The notice was black-edged and unsigned: my uncle {uncle}, funeral, please come. The key came a day later, in an envelope of its own, with no letter. My mother brought me away from here when I was four, and in thirty years she told me one thing about it, which was not to go back. The Ford has died at the end of the dock. There is no one to meet me. I can hear a bell, and it is not coming from the direction of any land.",
} as const;

export const ARRIVAL_QUEST = {
  title: "Reach the family home",
  description: "My uncle's house is {house}, {houseWhere}. The road is supposed to go straight there. I shall keep to it, and to the middle of it.",
  objective: "Follow the road to {house}",
  done: "Reached {house}. I knew which stair would creak before I had set foot on it.",
} as const;

/** Appended to a quest whose building is locked and whose key is known to be somewhere. */
export const KEY_HINT = " It is kept locked. The key hangs, or used to, at {keySite}.";

export const HOMECOMING: StoryCard = {
  title: "{house}",
  text: "The house is cold in the way of a house that has been waiting. There is a cup on the drainboard and a coat on the newel post, and every glass in the place has been turned to face the wall. Over each door is scratched the same small mark, an upright and five branches, like a twig in winter. The stair, for some reason, is painted green. You have dreamed about a green stair since you were a child.",
};
export const HOMECOMING_JOURNAL = {
  title: "The house",
  text: "Slept, or at any rate lay down, in my uncle's house. Someone had aired the bed. The mirrors are all turned round, and I have left them so, telling myself it is respect. There is a study at the back with a desk in it, and a lamp which had been trimmed by someone who meant to come back to it. This will have to serve for a base. The doors are good. He seems to have thought a great deal about doors.",
} as const;

export const STUDY_QUEST = {
  title: "The uncle's study",
  description: "{uncle} was a Miskatonic man, and never threw away a sheet of paper in his life. If there is a reason for any of this it is in that desk.",
  objective: "Search the desk in your uncle's study",
  done: "I have read what he left. I had thought that the not knowing was the bad part.",
} as const;

export const THE_STUDY: StoryCard = {
  title: "What the desk held",
  text: "Thirty years of it, in a hand that begins like copperplate and ends like a seismograph. The chapel people were the Third Oath, out of Innsmouth. They meant to open the ring as a gate, and he sang one line of their hymn differently and it cost him his life. It did not shut. It jammed. What comes through the gap is the fog. On the top sheet, dated the day he died, he has written: 'The four pieces are not a key. They are a SEAL. Lay them truly. I am sorry it must be you, but it must be one of the blood.'",
};

export const STUDY_JOURNALS: readonly StoryCard[] = [
  {
    title: "What my uncle was doing",
    text: "He was not one of them, and he was trying to stop them. In 1928 a few families of the Esoteric Order of Dagon got out of Innsmouth ahead of the Government and settled here, as a chapel. Their Hierophant, {hierophant}, had four pieces of green stone, some leaves copied from the Necronomicon, and a plan to make this island and the city of Y'ha-nthlei the same place. On October 19th they tried. {uncle} stood in the congregation in a borrowed robe and altered a single word, and the thing that should have opened wide or else not at all stuck partway. He was dead by morning. I find that I am proud of him, and that it is a very uncomfortable thing to be proud of someone for.",
  },
  {
    title: "The seal",
    text: "The mark over the doors is the Elder Sign. It was cut on a soapstone tablet by hands that had, he says, 'more fingers than we should think necessary, or none'. The Order broke the tablet in four to smuggle it out, and took it ever after for a key. Laid true upon the altar at {ritual}, with the right line spoken, it will close the way. The pieces were carried off in the panic. I am to find them.",
  },
  {
    title: "Of the blood",
    text: "He has left me a family tree. Obed Marsh is not on it, but is mentioned in a footnote, as one mentions a neighbour. My mother's name has a small circle after it, and so have a good many others, going back, and the key says: 'Circle: went down.' Hers is crossed out in red pencil, with such force that it tore the paper. After mine there is nothing yet but a pencil dot, where he had rested the point, and thought, and lifted it again.",
  },
];

export const GATHER_QUEST = {
  title: "Gather the four fragments",
  description: "Four pieces of grey-green soapstone, each cut with part of a branching sign. They went with whoever fled from {ritual} that night. My uncle's papers name one likely place. For the rest I shall have to read whatever I find and ask whoever is left.",
  objective: "Recover the four pieces of the seal",
  done: "I have all four on the kitchen table, a hand's breadth apart. They have turned, since supper, so their broken edges face each other.",
} as const;

export const FRAGMENT_LEAD_QUEST = {
  title: "A piece of the seal at {fragmentSite}",
  description: "There is good reason to think that a fragment went to {fragmentSite}, {where}. Whoever took it there would have hidden it somewhere that shuts.",
  objective: "Search {fragmentSite} for the fragment",
  done: "It was at {fragmentSite}. It is heavier than its size, and slightly warm, like a stone that somebody has been holding.",
} as const;

export const FRAGMENT_FOUND_LINES = [
  "Grey-green, greasy, cold for a moment and then not. A line is cut in it that does not end at the broken edge. You feel that you could follow it.",
  "Another piece. In your pack it finds the first, and there is a small click, like a tongue.",
  "Three. The house is easier to think about than it was. The sea is harder not to.",
  "The fourth piece. For the space of a breath the fog all round you stops moving, as a crowd stops when somebody has said a name.",
] as const;

export const LIGHTHOUSE_QUEST = {
  title: "Light the lamp at {lighthouse}",
  description: "The fog is not weather, my uncle writes, and does not care for a straight line. A lighthouse is very nearly nothing but a straight line. The lamp at {lighthouse} has a generator, which wants a can of fuel and a fuse.{keyHint}",
  objectives: ["Get the generator running at {lighthouse}", "Light the lamp"],
  done: "The light is burning at {lighthouse}. I stood under it and watched the fog go back from the beam, not like smoke, but like people making way.",
} as const;
export const RADIO_QUEST = {
  title: "Call the mainland",
  description: "There is a relay mast at {radio}. Given power, and a working part for the transmitter, somebody in Kingsport might be got to answer, and be a person.",
  objectives: ["Get the generator running at {radio}", "Repair the transmitter and call for the ferry"],
  done: "I have spoken to the mainland. They are sending the ferry. They asked how many were left to come off, and I said I would have to let them know.",
} as const;
export const STONES_QUEST = {
  title: "The sentence in the stones",
  description: "Five of the stones at {stones} carry signs, and there is an order to them. It is the order of the pieces, and of the verses in the hymn. My uncle thought the ring was older than the gate and set there to say no to it. Touched rightly, it might say so again on my behalf.",
  objective: "Touch the marked stones in the right order",
  done: "I touched the stones in their order, and the ring, I can only say, noticed. I do not think it likes me. I think it has agreed to count me as one of its own.",
} as const;
export const GRAVE_QUEST = {
  title: "The funeral",
  description: "I came for a funeral and have not been to it. {uncle} is buried at {cemetery}. It seems the least I can do, and the last thing on this island that is anybody's ordinary business.",
  objective: "Visit your uncle's grave",
  done: "Attended my uncle's funeral. I was the only mourner, and eight days late, and it was the best hour that I have had here.",
} as const;
export const CHOICE_QUEST = {
  title: "The altar",
  description: "All four pieces. They must be laid true, on the altar at {ritual}, and my uncle's line spoken over them. {hierophant} is still there, in the way of it, in more senses than one. He must be put down, or else I must have the ring's leave to walk past him.",
  objective: "Carry the four pieces to the altar at {ritual}",
  done: "I have been to the altar.",
} as const;
export const FERRY_QUEST = {
  title: "The ferry is coming",
  description: "Two days, the voice said, and wished me luck, and asked if I was the nephew. I had not told him that there was a nephew.",
  objectives: ["Stay alive until the ferry comes", "Go down to the ramp at {dock}"],
  done: "I have stood on the ramp with the boat in.",
} as const;

export const THE_CHOICE: StoryCard = {
  title: "Four pieces",
  text: "You lay them out on the boards to be certain. There is no being certain. They want to join, and there are two ways that they want to do it. One makes a kind of doorway. The other makes a small bare branch, the mark over every door in your uncle's house. Laid true at {ritual}, with his line, that is the end of it. You could also still leave. And there is a third thing. You keep noticing it, as one notices the sea.",
};

/** The uncle's loose diary pages, found as `journal_page` items, in the order they are found. */
export const UNCLE_PAGES: readonly { title: string; text: string; reveals: 'fragment' | 'altar' }[] = [
  {
    title: "A page of the diary: the four families",
    reveals: 'fragment',
    text: "'I've worked out who carries what. Marsh, Waite, Gilman, Eliot: a Key to each family. I've stood them all drinks for thirty years and I know where each of them would run. If the worst happens, and one can't do a thing like this without its happening, one piece at least will go to {fragmentSite}. They have a horror of the open, these people, when they're frightened. It's the single most human thing about them. They'll put it in something with a lid.'",
  },
  {
    title: "A page of the diary: rehearsal",
    reveals: 'fragment',
    text: "'Sang my line aloud in the kitchen, with the tap running. The cat left. I've written to ask for the boy to be sent the notice AFTER, and only if I fail, and I have gone and looked at that sentence several times, because it seems that I do expect to. If I do, let him try {fragmentSite}, for another of the pieces. I should so like to have met him with a clean collar on. I'd have shown him the tide pools. I would have shown him just the tide pools.'",
  },
  {
    title: "A page of the diary: how it is done",
    reveals: 'altar',
    text: "'For whoever has this. Lay them on the altar with the stem toward you. The branches go away from you, two and three. The Order lays them the other way about, stem to the ring, and that's the whole of their mistake, they had it upside down. Then say, not sing: LET IT BE STILL. You must want it to be. That's the only hard part. By then you will have heard what is on the other side, and it will have been so kind. Your hands may not look like your hands. Use them anyway.'",
  },
];
export const EXTRA_PAGE = {
  title: "A page of the diary: nothing in particular",
  text: "'Fine today. Walked out as far as the point. Seals. I counted eleven of them, and all of them were seals.'",
} as const;

/** Written on waking, after the player has blacked out and been brought to safety. */
export const COLLAPSE_ENTRIES = {
  health: {
    title: "Carried",
    text: "I went down, and the last I saw was the fog coming in over me at the height of a counterpane. Woke at {wokeAt}, on my back, with my boots set side by side and my things about me, nothing missing. Somebody had closed the cuts with small, neat, unfamiliar knots. My coat is wet to the armpits, as if I had been carried by someone up to their chest in water. No one here will say that it was they. I have decided to be grateful and not curious.",
  },
  sanity: {
    title: "Hours I have not got",
    text: "There was a street, and it was lit, and we were late. Then I was at {wokeAt}, sitting up very straight, with my hands folded, and hours gone. My throat is sore, as from singing. In my pocket were nine white pebbles in order of size. I have put them back on the beach, all but one. It is very quiet today. I believe that something is letting me get my breath.",
  },
} as const;

export const DEVICE_LINES = {
  generatorNeedsBoth: "The generator is sound but dry, and there is an empty clip where the fuse should be. It wants a can of fuel and a fuse.",
  generatorNeedsFuel: "The new fuse sits snug. The tank is still dry. It wants a can of fuel.",
  generatorNeedsFuse: "The tank is full. The fuse clip is still empty, and somebody has put a hymn-book ribbon through it.",
  generatorFuel: "You empty the can into the tank. It takes a long time, for a small can.",
  generatorFuse: "You press the fuse home. It is the first thing on this island that has fitted.",
  generatorStarts: "The generator coughs, considers, and catches. The noise is enormous and stupid and human, and you could kiss it.",
  generatorRunning: "It is running evenly. You find you have been standing with a hand on the casing.",
  noPower: "Dead. Whatever feeds this wants its generator running first.",
  lampLitAlready: "The lamp is turning. You do not look straight at it, but are glad to have it behind you.",
  radioNeedsPart: "Power, a hiss, a needle that lifts and drops back. One component is burned out as neatly as a tooth. It wants a radio part.",
  radioAgain: "The channel is open. Somebody is breathing on it, or it is the sea. You decide it is the sea.",
  stoneAsleep: "The ring is awake, and quiet. The stone is warm on the side toward you.",
  stoneTouched: "You lay your palm on {glyph}. Something that was not a sound stops.",
  graveAgain: "Still flat. Still his. You straighten a stem that did not need it.",
  shrineQuiet: "The bowl is upside down where you left it. The marsh says nothing, in nobody's voice.",
  ferryGone: "The ferry is gone. The timetable says Thursdays. Someone has been through it with a pencil and crossed out every Thursday until spring, and then crossed out spring.",
  ferryComing: "Nothing at the ramp yet but the water, going up and down like somebody waiting on their toes. The ferry is on its way.",
  deskAgain: "You have read it all. You turn the pages anyway, for the company of the handwriting.",
  altarDormant: "A slab of the island's own rock, polished by nothing that has a name. You do not know enough yet to do anything here, and you know too much to stay.",
} as const;

export const LAMP_LIT: StoryCard = {
  title: "The light",
  text: "The lamp takes, and the great lens begins to turn, and a bar of plain white light goes out over the island and does not bend. The fog draws back from it. Out beyond the reef, one after another, unhurried, there are lights that answer. You watch them for a time. Then you go and find the keeper's log and write it down, under OTHER.",
};
export const RADIO_CONTACT: StoryCard = {
  title: "A voice from Kingsport",
  text: "'...ay again, who's that? There's nobody on that station. That station's been down since...' You tell him. He goes away, and comes back. He says that the company will send the boat: two days, if she can find you. He says the island hasn't been where it ought to be. He is quite ordinary. He has a cold. It is only after the carrier drops that you remember he wished you well by name.",
};
export const FERRY_ARRIVES: StoryCard = {
  title: "A horn, out in the fog",
  text: "Three long blasts, and then the engines, slowing. The ferry is standing in to {dock}. The master will not shut down and will not come ashore, and he will not say how long he can wait. He's looking at his compass when he says it, and you can see from the ramp that it is going round.",
};
export const STONES_RIGHT: StoryCard = {
  title: "The ring",
  text: "The last of the five goes cold under your hand, and all at once the hill is only a hill. A bird crosses the ring, from one side to the other, and takes exactly as long as it ought to. What stood here before the gate, and was set here against it, has looked you over. It is not a friendly look. But whatever is standing in the gateway at {ritual} cannot touch you now, any more than a picture can.",
};
export const STONES_WRONG: StoryCard = {
  title: "The wrong word",
  text: "The stone is suddenly not stone, or your hand is not a hand. The ring has been said wrongly, and for a moment it says something else, and you are seen. Not hated. Seen, as you might see one particular ant. When you can stand again, the marks are dull, and it is all to do from the beginning.",
};
export const GRAVE_BEAT: StoryCard = {
  title: "The uncle's funeral",
  text: "A plain slate, a little apart. {uncle}, and two dates, and under them, at his own instruction, STILL HERE. You had not brought anything to say. You tell him about the crossing, and your mother's hands, and that you got his things in out of the damp. No one answers. You had not known, until no one did, how badly you needed there to be one grave on this island with a dead man in it.",
};
export const GRAVE_JOURNAL = {
  title: "My uncle, at last",
  text: "He chose a plot with nobody near it and his feet to the hill, not the sea. STILL HERE, it says. I took it for piety and then for a joke, and have come to think that it is a report. I stayed until the light went. For a whole hour nothing happened, and I should like to set down here how beautiful that was.",
} as const;
export const SHRINE_CARD: StoryCard = {
  title: "The bowl",
  text: "A knee-high altar, set where the ground gives up being ground. The bowl on it is full. Out among the reeds a voice says, 'Is that you?' and it is a fair copy of your own. Salt and a flame would close this place. Or you could take what is in the bowl. It seems to have been left, now that you look, for someone very like you.",
};
export const SHRINE_CLEANSED: StoryCard = {
  title: "Closed",
  text: "The salt goes down in a line and the flame leans away from the marsh, and then stands straight. You turn the bowl over. Something large, some way off, lets go of the shape that it had been keeping. The reeds move, and it is wind.",
};
export const SHRINE_ROBBED: StoryCard = {
  title: "The offering",
  text: "It comes up out of the brine heavier than it looked, a thing of whitish gold, worked all over with a design your eye keeps sliding off. It is beautiful. It fits your hand. From the reeds, in your mother's voice this time, and with real warmth: 'There. That wasn't hard, was it?'",
};
export const ALTAR_CARD: StoryCard = {
  title: "The altar at {ritual}",
  text: "The grass lies flat, all pointing in. Above the slab the air has a seam in it, and light comes through the seam in globes, crowding, like the faces of people at a window. It is hard to say how far away they are. It is hard to be certain that 'away' is the word.",
};
export const HIEROPHANT_STANDS: StoryCard = {
  title: "The Unravelled",
  text: "{hierophant} is still standing where he stood, and is also a good deal further off, and rather larger. Some of him is a robe. The rest goes on opening. He turns to you what would be a face, and with great courtesy, like a man making room in a pew, he begins to come towards you from several sides.",
};

/** What the player is told when a choice cannot be made yet. */
export const CHOICE_REFUSALS = {
  notHere: "You would have to be standing there to do it.",
  notNow: "Not in the middle of this.",
  over: "It is finished.",
  fragments: "You have not got all four pieces with you.",
  hierophant: "The Unravelled stands in the way.",
  ignorance: "You do not know which way they go, or what to say over them. Your uncle would have written it down.",
  tooSane: "You still know better. It is nearly a pity.",
  noFerry: "There is no boat.",
  cleanse: "You need a salt ward, or salt and a candle.",
  alreadyDone: "That has been done.",
  packFull: "Your pack is full.",
} as const;

export const CHOICE_LABELS = {
  perform_ritual: { label: "Lay the seal", description: "Set the four pieces true upon the altar, stem toward you, and say your uncle's line. The way shuts. What the fog has changed stays changed." },
  face_hierophant: { label: "Call him out", description: "He will not let the pieces be laid while he stands there. Bring him down out of the gate, and fight." },
  accept_fog: { label: "Finish the hymn", description: "You know all the words. You have known them since before you could talk. We are so glad." },
  leave_with_residents: { label: "Take everyone off the island", description: "Bring the household down to the ramp, and go. The gate stays as it is, behind you." },
  leave_alone: { label: "Leave by yourself", description: "Walk up the ramp now, without going back to the house. The gate stays as it is, and so do they." },
  cleanse_shrine: { label: "Close the shrine", description: "Uses a salt ward, or salt and a candle. The marsh round about will be quieter." },
  take_offering: { label: "Take what is in the bowl", description: "It is gold, of a kind. It will cost you something to have wanted it." },
} as const;
