/**
 * The last pages. An epilogue is assembled from an opening for the ending reached,
 * a paragraph for each thing that was or was not done, and a close.
 * Slots: the world slots, and {names} (a written-out list of people) where noted.
 */
export const EPILOGUES = {
  ritual_undone: {
    title: "An ordinary cold morning",
    opening: "You laid them true, stem toward you, and said it. You had expected thunder. There was a sound like a book being closed in the next room by somebody who had finished with it. Then there was a hill, some rocks, and a grey daybreak in the first week of November. You could see for miles. There was nothing whatever to look at, and you looked at it until your eyes ran.",
    residentsSaved: "At {house} they had come out into the yard in blankets. {names}. No one cheered. Somebody asked if anybody else could hear that, and it was gulls.",
    residentsNone: "There was nobody at {house} to tell. You put the kettle on for two, from habit, and drank both.",
    lighthouse: "At {lighthouse} the lamp was still going round in the broad day, and you let it. It had earned the fuel.",
    stones: "You went up to {stones} before you left. The ring measured the same inside as out. You had brought a bit of string.",
    close: "The changed do not change back. On calm evenings they come up as far as the tide line, and those who had husbands or mothers go down to the wall, and there is a kind of visiting. You have turned the mirrors round again. You blink as often as you should; you time it. In the spring you mean to show somebody the tide pools.",
  },
  escaped: {
    title: "The mainland",
    opening: "The ramp came up, and the engines took hold, and {island} went into the fog from the bottom upward, so that for some time there was a piece of hill with nothing under it. No one on deck spoke. The master steered by his watch.",
    residentsSaved: "They stood along the rail together. {names}. In Kingsport there were blankets, and coffee, and two polite men from the Government with a form on which, under 'reason for leaving', somebody had already typed STORM DAMAGE.",
    residentsAbandoned: "You had not gone back to the house. You could have. {names}: they'd have had the kettle on by then, and one of them would have been at the window. You knew exactly which window.",
    residentsNone: "You were the only passenger. There had been nobody to bring. You kept your hand on the empty seat all the same, as if you were saving it.",
    lighthouse: "For an hour the light at {lighthouse} followed you, a plain white stroke, and then a dimmer one. You had left it enough fuel for a month. After that it would be somebody else's affair.",
    stones: "Up at {stones} the ring would go on saying its one word. You hoped that it would be listened to. You rather doubted it.",
    close: "The Coast Guard has moved the buoys twice since. It is a little further out each year, they say, the fog; or further in, it depends where one stands. You live well inland. You have had the bath taken out. That last evening on the ferry, when it grew dark enough for the saloon window to give back your own face, you sat and looked at it, all the way to the lights of Kingsport, and it was a perfectly good face, and it did not blink.",
  },
  joined_the_fog: {
    title: "Down the green stair",
    opening: "We knew all the words. It was only a matter of ceasing to pretend that we did not. We laid our hands on the altar and finished the hymn, all five verses, with the word in its place, and the thing that had stuck for so long swung wide, as easily as a gate in summer. We had been so afraid. We laughed, afterwards, at how afraid we had been.",
    residentsSaved: "They were calling for us from {house}. {names}. Dear people. They held up lamps, and called a name that we had been fond of once. We would have liked to tell them there was no hurry. There is room. There are so many rooms.",
    residentsNone: "There was no one at the house to miss us. That was a kindness. Someone had left a cup on the drainboard, and we dried it, and put it away.",
    lighthouse: "The light at {lighthouse} went over us as we came down the beach, a stiff, small, honest thing. From underneath it is only another star.",
    stones: "The ring at {stones} said its word to us. We bowed to it. It is very old, and does its best.",
    close: "Our mother's mother met us at the slip. She had kept the room. We shall swim out to that brooding reef in the sea, and dive down through black abysses to many-columned Y'ha-nthlei, and in that lair of the deep ones we shall dwell amidst wonder and glory for ever. Someone will write to you about the funeral. Do come. It is at its best in October.",
  },
} as const;

export const EPILOGUE_DEAD = "You remember them in the order that you lost them. {names}.";
export const EPILOGUE_UNCLE = "{uncle} has a plain slate at {cemetery}, with fresh stems on it. STILL HERE, it says. You had gone to his funeral after all.";
export const EPILOGUE_DEEDS = {
  none: "You had not done much for anybody. There had not, you told yourself, been time.",
  few: "There were one or two on the island who had asked you for something, and got it. It is surprising how few that needs to be before one thinks of the whole business differently.",
  many: "You had fetched and carried and sat up and walked beside, for whoever asked, until it was simply what you did there. No one kept count. You had been given a great many cups of tea.",
} as const;

/** The very last line. {playTime} {days} */
export const EPILOGUE_TIME = "({days} on the island. {playTime} of play.)";

/** The journal's last entry when the player dies or breaks. */
export const DEATH_ENTRY = {
  title: "In another hand",
  text: "Found this on the road, and have brought it in out of the wet. He had got as far as day {day}. I have read it through. I don't know if anybody will come, but he wrote it so carefully that it seemed wrong not to put down how it ended, and it ended with someone picking it up.",
} as const;
export const LOST_MIND_ENTRY = {
  title: "Day {day}",
  text: "We are quite well. It is so much clearer without the lamp. The writing is only a habit, and the hand is getting difficult to fold about the pencil, there is so much more of it than there was. We can hear them on the slip. Somebody has aired the bed.",
} as const;
