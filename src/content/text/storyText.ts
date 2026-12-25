/**
 * The main story outside the four chapters: arrival, the house, the study, the uncle's
 * pages, the devices, the side journeys, and the last act. The chapters themselves are
 * in chapterText.ts. Slots are the world slots plus those noted beside each entry.
 *
 * Titles and objectives say exactly what to do. Journal entries may be more literary,
 * but must be understood at one reading.
 */

export interface StoryCard {
  title: string;
  text: string;
}

// ---------------------------------------------------------------------------
// Act I: Homecoming
// ---------------------------------------------------------------------------

export const OPENING: StoryCard = {
  title: "The last ferry",
  text: "It is late October, 1978. Your uncle {uncle} has died, and you have come to {island} for his funeral. The ferry has already turned back. Nobody has come to meet you, and there is fog everywhere. You have the key to your uncle's house. Follow the road to {house}.",
};

export const OPENING_JOURNAL = {
  title: "Why I came",
  text: "My uncle {uncle} is dead. I had a funeral notice in the mail, with a black edge and no signature, asking me to come to {island}. The key to his house came a day later. I do not remember him. My mother took me away from here when I was four, and told me never to go back.\n\nThe ferry used to come once a week. This one left as soon as I had driven off it, and the car has died at the end of the dock. There is nobody about, and more fog than I have ever seen. My uncle's house is called {house}. I shall follow the road there, and get indoors before dark.",
} as const;

/** {houseWhere} */
export const ARRIVAL_QUEST = {
  title: "Follow the road to your uncle's house",
  description: "My uncle's house is {house}. It is {houseWhere}, and I have marked it on my map. The road goes all the way. I should be indoors before it gets dark.",
  objective: "Follow the road to {house}",
  enter: "Go inside your uncle's house",
  done: "I have reached {house}. The key fits. I knew which stair would creak before I had set foot on it.",
} as const;

export const HOMECOMING: StoryCard = {
  title: "{house}",
  text: "The house is cold, but the doors are strong and the roof is sound. This can be your base. Every mirror has been turned to the wall. Over each door someone has scratched the same mark, a stem with five branches. The stairs are painted green. You have dreamed about a green staircase since you were a child.",
};
export const HOMECOMING_JOURNAL = {
  title: "My uncle's house",
  text: "I am in my uncle's house, and I mean to stay here until I understand what has happened. He turned every mirror to face the wall. He seems to have thought a great deal about doors. There is a study at the back, with a desk full of papers. First I want a fire, and something across the front door.",
} as const;

export const SETTLE_QUEST = {
  title: "Make the house safe",
  description: "Before anything else I want a fire in the yard and a barricade on the front door. Scrap wood and nails will do for both, and there should be some in the house and the yard.",
  objectives: ["Build a campfire in the yard", "Barricade the front door of the house"],
  done: "There is a fire in the yard and a bar across the door. For the first time since the ferry, I sat down.",
} as const;

export const STUDY_QUEST = {
  title: "Search your uncle's study",
  description: "My uncle {uncle} studied this island for thirty years, and never threw away a sheet of paper. If anyone knew where the fog came from, he did. The answer will be in his desk.",
  objective: "Search the desk in your uncle's study",
  done: "I have read what he left me. I had thought that not knowing was the bad part.",
} as const;

export const THE_STUDY: StoryCard = {
  title: "What the desk held",
  text: "Your uncle left you a letter. On the nineteenth of October the chapel people, the Third Oath, tried to open a gate at {ritual}. He spoiled their ceremony, and it killed him. The gate is stuck half open, and the fog comes out of it. It can be shut with a stone seal, but the seal is in four pieces. Find all four. 'I am sorry it must be you,' he wrote. 'It only works for one of our family.'",
};

/** Entries written after the desk is read. */
export const STUDY_JOURNALS: readonly StoryCard[] = [
  {
    title: "What my uncle was doing",
    text: "My uncle was not one of the chapel people. He was trying to stop them. In 1928 some families of the Esoteric Order of Dagon escaped from Innsmouth, settled here, and called themselves the Third Oath. Their leader, {hierophant}, wanted to join this island to Y'ha-nthlei, the city under the sea. On October 19th he tried to open a gate at {ritual}. My uncle hid among the congregation. He had done something to the ceremony beforehand, and he does not say here what it was, but the gate jammed half open. He was dead by morning. I find that I am proud of him.",
  },
  {
    title: "The seal",
    text: "The mark over the doors is the Elder Sign. It was cut on a stone tablet, older than people, and the Order broke the tablet in four to smuggle it here. They took the pieces for a key. They are a seal. Joined, and laid on the altar at {ritual} with the right words, they will shut the gate.\n\nThe four families ran with one piece each. My uncle thought he knew where they would go: the lighthouse, the chapel, the wreck on the shore, and the marsh. {pieceSites}",
  },
  {
    title: "Of the blood",
    text: "He has left me a family tree. My mother's name has a small circle after it, and so have a good many others, going back. The note at the bottom says: 'Circle: belongs to the sea.' Hers is crossed out in red pencil, so hard that it tore the paper. After my name there is only a pencil dot, where he had rested the point, and thought, and lifted it again.",
  },
];

/** Where the pieces are believed to be, as one sentence. {sites} */
export const PIECE_SITES_SENTENCE = "On my map, the places to look are {sites}.";

export const FIRST_FAVOUR_QUEST = {
  title: "Meet a neighbour",
  description: "I cannot do this alone. {name} is still alive, at {site}. If I help {him}, {he} may help me. The house has room for others now.",
  objective: "Talk to {name} at {site}",
  done: "I have talked to {name}. I should ask what {he} needs. People who trust me may come to live at the house, or walk with me.",
} as const;

/** The first, easy fight. {neighbour} is one of the Changed, once somebody from the village. */
export const FIRST_FIGHT = {
  arrives: {
    title: "Someone at the gate",
    text: "Someone is standing at the gate. It is {neighbour} from the village, or it was. The fog has changed him, and he is coming toward the house. He is hurt and slow, and there is only one of him. Get your weapon ready.",
  },
  afterwards: {
    title: "The man at the gate",
    text: "His name was {neighbour}. My uncle's address book has him down for eggs, on Fridays. The fog had changed him, and he came at me, and I did what I had to. They are not strong when they are alone. I must try never to meet them when they are not.",
  },
  escaped: {
    title: "The man at the gate",
    text: "His name was {neighbour}. My uncle's address book has him down for eggs, on Fridays. The fog had changed him. He has gone from the gate now, and I do not know where. Next time I shall have a weapon in my hand, and a wall at my back.",
  },
} as const;

// ---------------------------------------------------------------------------
// Threads through Act II
// ---------------------------------------------------------------------------

export const FRAGMENT_FOUND_LINES = [
  "A piece of the seal: green stone, greasy to the touch, with a line cut into it. One of four.",
  "The second piece of the seal. In your pack it clicks against the first. Two of four.",
  "The third piece of the seal. Your head feels clearer with it near you. Three of four.",
  "The fourth piece of the seal. For a moment all the fog around you stops moving. You have them all.",
] as const;

export const RADIO_QUEST = {
  title: "Call the ferry back",
  description: "The mast at {radio} could reach the mainland. It needs a can of fuel and a fuse for the generator, and a radio part for the transmitter. Then I need a radio set at the house to talk through it. The set takes {electronicsNeeded} electronics and some wire. There are some of both at {radio} and in the village shop, and more in sheds and cars. If I can call the ferry, there is a way off this island for all of us.{keyHint}",
  objectives: ["Start the generator at {radio} (fuel can and fuse)", "Repair the transmitter at {radio} (radio part)", "Build a radio set at the house"],
  done: "I have spoken to the mainland. They will send the ferry as soon as she can find a way through the fog. They asked how many of us there were.",
} as const;
/** Appended to a quest whose building is locked and whose key is known to be somewhere. */
export const KEY_HINT = " The door is locked. The key should be at {keySite}.";

export const STONES_QUEST = {
  title: "Wake the stone circle",
  description: "Five of the stones at {stones} have signs on them. My uncle believed the circle was built to protect this island, and that it wakes when the signs are touched in the right order. He wrote down the first. The other four are written down in the chapel, the lighthouse, the wreck and the marsh.",
  objectives: ["Find the five clues to the order of the stones", "Touch the five stones at {stones} in the right order"],
  done: "I touched the stones in their order, and the circle noticed me. The thing in the gate cannot shut me out now.",
} as const;
/** One line of the order. {ordinal} {glyph} {side} */
export const RUNE_CLUE = {
  title: "The stone circle: the {ordinal} sign",
  text: "The {ordinal} stone to touch at {stones} is {glyph}{side}.",
  log: "You know which stone is {ordinal}. Clues found: {found} of {total}.",
} as const;
/** The whole order, once every clue is in. {order} */
export const RUNE_ORDER_COMPLETE = {
  title: "The stone circle: the full order",
  text: "I have all five signs now. At {stones}, touch them in this order. {order}.",
} as const;

export const LINE_QUEST = {
  title: "Find your uncle's three missing pages",
  description: "Shutting the gate takes words as well as stone. My uncle wrote them down, then tore out the three pages and hid them, so that the chapel could not find all of them together.",
  objective: "Find the three loose diary pages",
  /** Shown once it is known where the nearest page is. {site} */
  nextPage: "Find the three loose diary pages. The next one is at {site}",
  done: "I have all three pages, and the words. LET IT BE STILL. It does not look like much.",
} as const;
/** Where the next page is thought to be. {site} */
export const PAGE_LEAD = {
  title: "A diary page at {site}",
  text: "There is a pencilled note in the margin of my uncle's accounts: 'One page left at {site}.' I have marked it on my map.",
} as const;

export const GRAVE_QUEST = {
  title: "Visit your uncle's grave",
  description: "I came for a funeral and have not been to it. {uncle} is buried at {cemetery}. It is the least I can do.",
  objective: "Visit the grave at {cemetery}",
  done: "I have been to my uncle's grave. I was the only mourner, and late, and it was the best hour that I have had here.",
} as const;

export const FERRY_QUEST = {
  title: "Meet the ferry",
  description: "The ferry is on its way to {dock}. She has to feel her way through the fog, so I cannot say exactly when she will be here. I can wait for her, or finish what I came to do.",
  objectives: ["Wait until the ferry is due", "Keep the dock at {dock} for an hour, until she comes in", "Go to the ferry ramp at {dock}"],
  done: "I have stood on the ramp with the boat in.",
} as const;

/** The uncle's loose diary pages, found as `journal_page` items, in the order they are found. Together they give the line. */
export const UNCLE_PAGES: readonly StoryCard[] = [
  {
    title: "Your uncle's pages: the first word",
    text: "'The chapel's hymn has nine lines, and the ninth is wrong. A clerk copied it badly, long ago. I have hidden the true line on three pages, a part on each. The first word is LET.\n\nI sang it aloud in the kitchen, with the tap running. The cat left the house.'",
  },
  {
    title: "Your uncle's pages: the middle",
    text: "'After LET come two short words: IT BE. That is where the clerk went wrong. He wrote that the gate should STAND.\n\nI have asked for the boy to be sent the notice only if I fail. I should so like to have met him. I would have shown him the tide pools. I would have shown him just the tide pools.'",
  },
  {
    title: "Your uncle's pages: the last word",
    text: "'The last word is STILL. Let it be still. Join the four pieces at my desk. Lay the seal on the altar with the stem towards you and the branches pointing away. The chapel lays it the other way round, and that is their whole mistake.\n\nThen say the line. You must want it to be true. That is the only hard part.'",
  },
];
export const EXTRA_PAGE = {
  title: "Your uncle's pages: nothing in particular",
  text: "'Fine today. Walked out as far as the point. I counted eleven seals, and all of them were seals.'",
} as const;

// ---------------------------------------------------------------------------
// Act III: The Gate
// ---------------------------------------------------------------------------

export const ALL_PIECES: StoryCard = {
  title: "All four pieces",
  text: "You have all four pieces of the seal. To join them you need the true line, from your uncle's three diary pages, and the protection of the stone circle. And whatever he did to spoil the ceremony has to be undone first, or it will spoil yours. When you have all that, go to his desk. If you would rather leave, the ferry can still be called.",
};
export const SEAL_QUEST = {
  title: "Shut the gate",
  description: "I have the four pieces. To join them I also need the line from my uncle's three pages, and the protection of the stone circle at {stones}. Then the seal goes to {ritual}. {hierophant} is still there, caught in the gate. A ward will hold him back while I work.",
  objectives: [
    "Find your uncle's three diary pages",
    "Wake the stone circle at {stones}",
    "Find {need}, to put right what your uncle did to the ceremony",
    "Undo what your uncle did to the ceremony, at the desk in his study",
    "Join the four pieces at the desk in your uncle's study",
    "Have two Elder Sign wards ready",
    "Go to {ritual}",
    "Carry the seal to the altar",
  ],
  done: "I have been to the altar.",
} as const;
export const SEAL_ASSEMBLED: StoryCard = {
  title: "The seal",
  text: "You set the four pieces on the desk and say the line. They pull together with a small click, and there is no crack left to see. The mark on the tablet is the one over every door in this house. It is ready. Take it to the altar at {ritual}. The things that guard the place know that it is whole, so take wards, and somebody you trust.",
};
export const THE_APPROACH: StoryCard = {
  title: "The way to the gate",
  text: "The grass here lies flat, all pointing the same way. There are Acolytes between you and the altar, and they have stopped singing. They know what you are carrying. If it goes badly, fall back to the house.",
};

/** Written on waking, after the player has blacked out and been brought to safety. {wokeAt} */
export const COLLAPSE_ENTRIES = {
  health: {
    title: "Somebody carried me",
    text: "I was badly hurt and passed out. I woke at {wokeAt}, with my wounds bandaged and my boots set side by side. My coat is wet to the armpits, as if I had been carried by someone up to their chest in water. Nobody will say that it was they. I have decided to be grateful and not curious.",
  },
  sanity: {
    title: "Lost hours",
    text: "I remember a street under the sea, with all its lamps lit. Then I was at {wokeAt}, and hours had gone by. My throat is sore, as if from singing. There were nine white pebbles in my pocket. I need to rest, and to stay by a fire for a while.",
  },
} as const;

// ---------------------------------------------------------------------------
// Devices
// ---------------------------------------------------------------------------

export const DEVICE_LINES = {
  generatorNeedsBoth: "The generator works, but it is empty and the fuse is missing. It needs a can of fuel and a fuse.",
  generatorNeedsFuel: "The fuse is in. The generator still needs a can of fuel.",
  generatorNeedsFuse: "The tank is full. The generator still needs a fuse.",
  generatorFuel: "You empty the can into the tank.",
  generatorFuse: "You push the fuse into place. It fits.",
  generatorStarts: "The generator coughs, then catches. There is power here now.",
  generatorRunning: "The generator is running well.",
  noPower: "There is no power. Start the generator first.",
  lampLitAlready: "The lamp is turning. It is good to have it behind you.",
  radioOnlyMusic: "The needle moves, but on every channel there is the same slow dance tune, and somebody breathing. The gate is drowning everything else. With two pieces of the seal in your hands, a voice might get through.",
  radioNeedsPart: "There is power, but one component is burned out. It needs a radio part.",
  radioNeedsSet: "The transmitter is working, but there is nothing here to speak into. You need a radio set at the house to talk through it.",
  radioAgain: "The channel is open. You can hear somebody breathing, or it is the sea.",
  stoneAsleep: "This stone has already answered. It is warm under your hand.",
  stoneTouched: "You put your hand on {glyph}. The stone hums. That was right.",
  graveAgain: "The grave is undisturbed.",
  shrineQuiet: "The shrine is shut down. The marsh is quiet here.",
  ferryGone: "The ferry has gone, and nobody will send it back unless they are called. The radio mast could reach the mainland.",
  ferryComing: "The ferry is on its way, but it is not here yet.",
  ferryStandsOff: "She is lying off in the fog, sounding her horn. She will not come in until the dock has been kept clear for an hour. Stay here.",
  deskAgain: "You have read all your uncle's papers. The four pieces of the seal can be joined here.",
  altarDormant: "A slab of bare rock. You do not know enough to do anything here yet.",
  shrineWrongOrder: "The bowl fills up again by itself. The shrines have to be shut down in the right order. {next} comes next.",
} as const;

export const LAMP_LIT: StoryCard = {
  title: "The light",
  text: "The lamp comes on and begins to turn. All over the island the fog draws back. You will see further from now on, and fewer creatures will come near the house at night. Out beyond the reef, one after another, other lights answer it.",
};
export const TRANSMITTER_WORKS: StoryCard = {
  title: "The mast is working",
  text: "The needle jumps. The transmitter works, but the microphone has been cut away. A radio set at your uncle's house could talk through this mast. Build one there, and you can call the mainland.",
};
export const RADIO_CONTACT: StoryCard = {
  title: "A voice from Kingsport",
  text: "A man answers. He says that nobody should be on this channel. You tell him where you are. He goes away, and comes back, and says the ferry will come as soon as she can find a way through. The island is not where it ought to be on the chart. After he has gone, you remember that he wished you luck by name. You had not told him your name.",
};
/** The ferry is within hail, and her master wants to see who is on the dock before he brings her in. */
export const FERRY_STANDS_OFF: StoryCard = {
  title: "She will not come in",
  text: "A horn, a long way out. The ferry is lying off {dock} with her engines turning over. She came in once before, on the twentieth, for a crowd who waved from the dock, and her master had got the ramp half down before he saw their hands. He'll bring her in to a dock that has been kept, and kept clear, for an hour. Go down there and stay.",
};
export const DOCK_WATCH_BEGINS: StoryCard = {
  title: "Keeping the dock",
  text: "You stand on the ramp and show a light. Out in the fog the horn answers once. Then you hear the others, coming along the shingle and up the weedy steps. They have heard it too. They have brought their suitcases.",
};
export const FERRY_ARRIVES: StoryCard = {
  title: "The ferry is here",
  text: "Three long blasts on a horn. The ferry has come in at {dock}. She will wait for you there. When you are ready to leave the island, go to the ramp. If people live with you at the house, you can take them.",
};
export const STONES_RIGHT: StoryCard = {
  title: "The circle wakes",
  text: "The fifth stone goes cold under your hand, and the whole circle falls quiet. A bird flies across it, which you have never seen here before. The circle protects you now. The thing in the gate at {ritual} can be held back, and the seal can be joined.",
};
export const STONES_WRONG: StoryCard = {
  title: "The wrong stone",
  text: "That was the wrong stone. For a moment something enormous looks at you, the way you might look at one ant. When you can stand again, the signs have gone dull. You will have to start again from the first stone.",
};
export const GRAVE_BEAT: StoryCard = {
  title: "Your uncle's grave",
  text: "It is a plain stone, a little apart from the others. {uncle}, two dates, and the words STILL HERE. You tell him about the crossing, and about your mother. Nobody answers. It is a comfort to find one dead man on this island who is staying dead.",
};
export const GRAVE_JOURNAL = {
  title: "My uncle, at last",
  text: "My uncle chose a plot with nobody near it. The stone says STILL HERE. I took it for piety, then for a joke, and have come to think that it is a report. I stayed until the light went. For a whole hour nothing happened, and it was beautiful.",
} as const;
export const SHRINE_CARD: StoryCard = {
  title: "A chapel shrine",
  text: "A small stone altar with a full bowl on it. Something in the reeds says 'Is that you?' in your own voice. You could shut the shrine down with an Elder Sign ward, or with salt and a candle. Or you could take what is in the bowl, which was left for the thing in the reeds.",
};
export const SHRINE_CLEANSED: StoryCard = {
  title: "The shrine is shut down",
  text: "You lay the salt and light the candle, and turn the bowl over. Something large moves away through the reeds. Creatures will not gather here any more.",
};
export const SHRINE_ROBBED: StoryCard = {
  title: "The offering",
  text: "You take a piece of pale gold jewellery from the bowl, and it fits your hand perfectly. Your mother's voice speaks from the reeds. 'There,' it says. 'That wasn't hard, was it?' You feel sick for some time afterwards.",
};
export const ALTAR_CARD: StoryCard = {
  title: "The altar at {ritual}",
  text: "This is where the chapel people tried to open the gate. There is a crack in the air above the altar, full of shining globes that crowd up to it like faces at a window. The fog is pouring out of it.",
};
export const HIEROPHANT_STANDS: StoryCard = {
  title: "The Unravelled",
  text: "{hierophant} is still standing in the gate, and the gate has grown through him. Part of him is a robe. The rest goes on opening. An Elder Sign ward will hold him back while you lay the seal. Without one, you will have to fight him.",
};

/** What the player is told when a choice cannot be made yet. */
export const CHOICE_REFUSALS = {
  notHere: "You are not close enough.",
  notNow: "Not during a fight.",
  over: "It is finished.",
  fragments: "You need all four pieces of the seal.",
  line: "You need the words from your uncle's three diary pages.",
  boon: "You need the protection of the stone circle.",
  seal: "The seal must be joined first, at your uncle's desk.",
  hierophant: "The Unravelled stands in the way. Bring an Elder Sign ward, or fight him.",
  tooSane: "You still know better.",
  noFerry: "There is no ferry here.",
  rite: "The pieces will not lie together. What your uncle did to the ceremony has to be undone first, here at his desk. For that you need {riteNeeds}.",
  noResidents: "Nobody lives at the house.",
  cleanse: "You need an Elder Sign ward, or salt and a candle.",
  alreadyDone: "That has been done.",
} as const;

export const CHOICE_LABELS = {
  assemble_seal: { label: "Join the four pieces", description: "Uses the four pieces and makes the whole seal, ready for the altar. Creatures will gather to guard the gate." },
  prepare_rite: { label: "Undo what your uncle did", description: "Uses up what you have brought for it. Then the pieces can be joined." },
  perform_ritual: { label: "Lay the seal and shut the gate", description: "Ends the game. The gate closes and the fog goes. People who have already changed stay changed." },
  face_hierophant: { label: "Fight the Unravelled", description: "Starts a hard fight. When he is dead, you can lay the seal without a ward." },
  accept_fog: { label: "Finish the hymn", description: "Ends the game. The gate opens all the way, and you go down to the sea. We are so glad." },
  leave_with_residents: { label: "Leave, and take everyone", description: "Ends the game. You and everyone at the house leave on the ferry. The gate stays open behind you." },
  leave_alone: { label: "Leave by yourself", description: "Ends the game. You leave on the ferry now. Anyone at the house stays behind, and the gate stays open." },
  cleanse_shrine: { label: "Shut down the shrine", description: "Uses an Elder Sign ward, or salt and a candle. Fewer creatures will come to this part of the island." },
  take_offering: { label: "Take what is in the bowl", description: "You get chapel gold and one useful item, and lose some sanity." },
} as const;
