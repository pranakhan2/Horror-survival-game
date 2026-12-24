/**
 * Life at the house: night attacks, the morning report, comings and goings.
 * Slots: the world slots, a person as {name} {first} {he}..., {names}, {structure},
 * {items}, {day}.
 */
export const NIGHT_ATTACK_TEXT = {
  repelled: [
    { title: "They circled, and left", text: "Something was round the house from midnight till past three. It tried the gate as you'd try a gate, and it tried the shutters, and then it stood in the yard and breathed. Whatever we had put in its way was enough. In the morning the grass was flat in a ring, all but one step from the wall." },
    { title: "Three knocks", text: "They came up from the shore with hymn books, and knocked, three times, at every door and window in turn. No one stirred. After an hour a voice said, quite kindly, 'Another night, then,' and they went back down in single file, and shut the gate." },
  ],
  damaged: [
    { title: "A bad night at the house", text: "They got into the yard. There was a noise like wet sacks being thrown at a fence, for a very long time, and then the noise of the fence. Nobody was hurt. We'll be mending for a day or two, and finding scales in the grass." },
  ],
  robbed: [
    { title: "Into the stores", text: "They came over the weak side, and got as far as the stores. It isn't the taking that people mind, it's how it was done. The shelves had been gone through carefully, and what they did not want was put back, a little wet, with the labels facing out." },
  ],
  terrible: [
    { title: "The door gave", text: "The door gave a little after two. What came through it was somebody's neighbour, and somebody's aunt, and they didn't want to hurt anyone; they kept trying to take us by the hand. It was light before we'd got them all outside. I don't think that anyone will talk about it. We have put the door back up." },
  ],
  playerHome: [
    { title: "They are in the yard", text: "The dog that isn't there stops barking. Then you hear the gate, lifted properly on its hinge, so as not to scrape. They have come up from the shore to {house}, and they've come while you are in it, and there are figures at the edge of the yard, taking off their hats." },
    { title: "Lights at the wall", text: "There are shapes by the yard wall, and they aren't troubling to be quiet. One of them says your name, and gets it nearly right. Get up. Get the lamp. They are at {house}." },
  ],
} as const;

export const ATTACK_AFTERMATH = {
  structure: "The {structure} took the worst of it.",
  stolen: "Gone from the stores: {items}.",
  wounded: "{names} hurt, and making light of it.",
  killed: "We lost {names}.",
} as const;

export const MORNING_OPENERS = [
  "Day {day}. Grey, and not getting any lighter, but it is morning, and I have written it down.",
  "Day {day}. All the clocks disagreed, so we took the average.",
  "Day {day}. Frost on the inside of the panes, in ferns. I looked them over for branches with five twigs, and found one, and felt better.",
  "Day {day}. Coffee, or something that was in the coffee tin.",
  "Day {day}. The tide was in. It has been in since the nineteenth of October.",
  "Day {day}. Counted heads before I had properly opened my eyes.",
  "Day {day}. Someone had swept the step. I did not ask who, and nobody said, and we are all being careful now not to have noticed.",
] as const;

export const JOB_REPORTS = {
  scavengeFound: ["{first} came in from the empty houses with {items}.", "{first} had been out before light, and brought back {items}. {He} wiped {his} feet at every door, {he} says."],
  scavengeNothing: ["{first} went a long way for nothing, and is being cheerful about it.", "{first} found one house still warm, and very sensibly came home."],
  scavengeHurt: ["{first} was hurt out there, not badly. {He} says that it was a fall. {He} fell, evidently, onto something with a great many small teeth."],
  garden: ["{first} has got {items} out of the garden, against all reason.", "From {first}'s beds, {items}. We washed them twice."],
  gardenNoPlot: ["{first} would garden if there were a garden. {He} has been watering a windowsill."],
  tinkerRepaired: ["{first} has been at the {structure} with a hammer, and it is the better for it."],
  tinkerMade: ["{first} turned a heap of rubbish into {items}, and will not be thanked."],
  tinkerIdle: ["{first} took a clock to pieces, and put it together, and it runs. It runs backward, but evenly."],
  nurse: ["{first} sat up with whoever wanted sitting with, and there is more colour in people."],
  guard: ["{first} kept the watch, and reports nothing, at some length.", "{first} had the porch all night. {He} says that the things by the wall change over at four, like anybody else."],
  idle: ["{first} slept. I looked in to be sure."],
} as const;

export const MEAL_LINES = {
  fed: "Everyone ate.",
  short: "There was not enough food to go round. People were extremely polite about it, and that is a bad sign.",
  none: "There is nothing in the larder. Somebody laid the table regardless.",
} as const;

export const NURSED_WELL = "{first}'s throat is healing. {He} blinked at me, on purpose, twice, and grinned.";
export const ILLNESS_WORSE = "{first} is worse, and says {he} is better.";
export const ILLNESS_TAKES = {
  title: "{name} went down",
  text: "In the night {first} walked out of the house, in {his} nightclothes, and down the beach, and into the water, without hurrying. Two of them ran after. They say {he} looked round once, and was happy. I should like it to be known {he} was a person, who liked {his} coffee sweet, and that we were not quick enough.",
} as const;

export const ILLNESS_PASSES = {
  title: "{name} is mending",
  text: "No medicine came. {first} has come through it regardless, the slow way, and is thinner for it, and sits by the window with a blanket and watches the fog as if it owed {him} something. {He} will be weak a good while. Nobody has said aloud what it was that passed {him} by.",
} as const;

export const RESIDENT_LEAVES = {
  title: "{name} has gone",
  text: "{first} has left us. {He} packed what was {his}, and nothing that was not, and left a note that said only that {he} could not hear {himself} think for listening. Four knocks, it said, if {he} should ever come back. I watched as far as the bend.",
  reason: "could not bear the house any longer",
} as const;

export const RESIDENT_JOINS = {
  title: "{name} comes to the house",
  text: "{name} has come to live at {house}. {He} chose the bed furthest from the sea without being told, and put {his} shoes under it with the toes pointing out, for luck.",
} as const;

export const SURVIVOR_MET = "Met {name}, {profession}, at {site}. {He} seems {traits}. {backstory}";
export const DEATH_NOTICE = {
  title: "{name}",
  text: "{name} is dead. {backstory} I have put that down here because I do not know where else it will be kept. We did it before dark, and used salt.",
} as const;

export const BUILD_LINES = {
  title: "Built: {structure}",
  texts: [
    "Put up the {structure} today. My hands know how to do more than I had supposed. I looked at them for a while afterwards.",
    "We have a {structure}. It is not straight, and I am told that nothing on this island is, if you measure it, and to stop measuring.",
    "Finished the {structure} by lamplight. Something out in the fog had been keeping time with the hammer, and went on for one stroke after I had stopped.",
  ],
} as const;

export const REST_LINES = {
  slept: "You sleep. There are streets in it, but you do not go down them.",
  sleptWell: "You sleep by the warmth, and do not dream, and wake up astonished.",
  sleptBadly: "You sleep, in a way. In the morning your feet are wet.",
  broken: "You are awake, and on your feet, and do not at first know why.",
} as const;

export const RADIO_SET_CARD = {
  title: "Voices under water",
  text: "The set at the house warms up, and gives you an hour of surf. Then, underneath, a man's voice reads out a string of Coast Guard positions, wearily, and at the end of the list gives the name of {island}, and says 'no fix'. So there is somebody listening for us. The big mast at {radio} could make him hear.",
} as const;
