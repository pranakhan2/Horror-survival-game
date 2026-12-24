/**
 * Life at the house: night attacks, the morning report, comings and goings.
 * Slots: the world slots, a person as {name} {first} {he}..., {names}, {structure},
 * {items}, {day}.
 */
export const NIGHT_ATTACK_TEXT = {
  repelled: [
    { title: "The house held", text: "Something came to the house in the night. It tried the gate and the shutters, and could not get in. Your defences were strong enough." },
    { title: "Three knocks", text: "They came up from the shore and knocked three times at every door and window. Nobody answered. After an hour they went away. Your defences were strong enough." },
  ],
  damaged: [
    { title: "A bad night at the house", text: "Creatures got into the yard last night and broke things. Nobody was hurt. The damage needs repairing, and stronger defences would help." },
  ],
  robbed: [
    { title: "They got into the stores", text: "Creatures got past the defences last night and into the stores. They took what they wanted and put the rest back, wet. The house needs stronger defences." },
  ],
  terrible: [
    { title: "They broke in", text: "They broke the door down at two in the morning. They used to be our neighbours, and they kept trying to take us by the hand. It took until daylight to get them out. The house needs much stronger defences." },
  ],
  playerHome: [
    { title: "They are in the yard", text: "The gate opens. Creatures have come up from the shore to {house}, and you are at home. Get your weapon and your lamp, or bar the door and keep quiet." },
    { title: "The house is under attack", text: "There are shapes in the yard at {house}, and they are not trying to be quiet. One of them says your name. Get ready to fight, or bar the door." },
  ],
} as const;

export const ATTACK_AFTERMATH = {
  structure: "Damaged: the {structure}.",
  stolen: "Stolen from the stores: {items}.",
  wounded: "Hurt, but not badly: {names}.",
  killed: "We lost {names}.",
} as const;

export const MORNING_OPENERS = [
  "Day {day}. Grey again, but it is morning, and we are still here.",
  "Day {day}. None of the clocks agree, so we took the average.",
  "Day {day}. There was frost on the inside of the windows.",
  "Day {day}. There was coffee, or something out of the coffee tin.",
  "Day {day}. The tide is still in. It has not gone out since the nineteenth of October.",
  "Day {day}. I counted everyone before I had properly opened my eyes.",
  "Day {day}. Somebody had swept the front step in the night. Nobody here did it.",
] as const;

export const JOB_REPORTS = {
  scavengeFound: ["{first} searched the empty houses and brought back {items}.", "{first} was out before it was light, and came home with {items}."],
  scavengeNothing: ["{first} went out searching and found nothing.", "{first} found one house still warm, and very sensibly came home."],
  scavengeHurt: ["{first} was hurt while out searching. {He} will need a few days to heal."],
  garden: ["{first} picked {items} from the garden.", "From the garden, thanks to {first}: {items}. We washed them twice."],
  gardenNoPlot: ["{first} has no garden to work in."],
  tinkerRepaired: ["{first} repaired the {structure}."],
  tinkerMade: ["{first} made {items} out of scrap."],
  tinkerIdle: ["{first} had nothing to repair, and mended a clock. It runs backwards, but evenly."],
  nurse: ["{first} looked after everyone who was hurt or sick."],
  guard: ["{first} kept watch all night and saw nothing come close.", "{first} kept watch. {He} saw figures by the wall, but they moved on."],
  idle: ["{first} rested."],
} as const;

export const MEAL_LINES = {
  fed: "Everyone ate.",
  short: "There was not enough food for everyone. We need more.",
  none: "There is no food left. We need some today.",
} as const;

/** Added to the morning report while there is more at the house than the stash is meant to hold. */
export const STASH_FULL = "The stash is full. What would not fit is piled on the floor beside it. I should take some of it, or build storage.";

export const NURSED_WELL = "{first} is over the fever. Good nursing did it.";
export const ILLNESS_WORSE = "{first} is still ill, and a little weaker.";
export const ILLNESS_TAKES = {
  title: "We lost {name}",
  text: "In the night {first} got up, walked down the beach, and went into the sea. No medicine had come in time. I should like it to be known that {he} was a person, who liked {his} coffee sweet, and that we were not quick enough.",
} as const;

export const ILLNESS_PASSES = {
  title: "{name} is recovering",
  text: "We found no medicine, but {first} has come through the fever without it. It took longer, and {he} is thin and tired. {He} will be weak for some days, and then as good as new.",
} as const;

export const RESIDENT_LEAVES = {
  title: "{name} has gone",
  text: "{first} has left the house for good. {He} had been hungry and frightened for too long. {He} left a note to say {he} was sorry.",
  reason: "could not bear the house any longer",
} as const;

export const RESIDENT_JOINS = {
  title: "{name} comes to the house",
  text: "{name} has come to live at {house}. {He} chose the bed furthest from the sea without being told. {He} can be given a job to do.",
} as const;

export const SURVIVOR_MET = "I met {name}, {profession}, at {site}. {He} seems {traits}. {backstory}";
export const DEATH_NOTICE = {
  title: "{name}",
  text: "{name} is dead. {backstory} I have written that down so that somebody will know it.",
} as const;

export const BUILD_LINES = {
  title: "Built: {structure}",
  texts: [
    "I finished the {structure} today. My hands know how to do more than I had supposed.",
    "The {structure} is built. It is not quite straight, but it is ours.",
    "I finished the {structure} by lamplight. Something out in the fog was keeping time with my hammer, and went on for one stroke after I had stopped.",
  ],
} as const;

export const REST_LINES = {
  slept: "You sleep. You dream about streets under the sea.",
  sleptWell: "You sleep soundly in the warm, and do not dream.",
  sleptBadly: "You sleep badly. In the morning your feet are wet.",
  broken: "Something wakes you.",
} as const;

export const RADIO_SET_CARD = {
  title: "The radio set works",
  text: "The radio at the house warms up. Under the hiss, a man on the mainland is reading out Coast Guard positions. He cannot hear you. The set is too weak by itself. If the big mast at {radio} were working, he would.",
} as const;
