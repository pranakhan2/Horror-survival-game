/** The writing that goes with barred doors and boarded windows, at the house and in the field. */
import type { StoryCard } from './storyText';

/** Something comes to the door of a shelter while the player sleeps there. Slot: {place}. */
export const DOOR_TRIED: readonly StoryCard[] = [
  { title: "Something tries the door", text: "It begins with the handle, politely. Then a weight is leaned on the door of {place}, and taken off, and leaned again, by something that has seen a door used and is working out the principle. The bar holds. After an hour it goes round to look for another way in, and you listen to it be disappointed by each window." },
  { title: "A caller", text: "Three knocks on the door of {place}. Then three more. You sit with your back to the boards and feel each one between your shoulders. A voice that is very nearly a neighbor's says it has only come about the tide. You don't answer. It thanks you, and wipes its feet, and starts on the hinges." },
  { title: "Low down", text: "You wake at {place} because the scratching has stopped. It had been going on, you now realise, for some time, near the bottom of the door, at about the height of a child. In the dark a board gives, a quarter of an inch, and is pushed carefully back into place from the outside." },
];

/** Added when the bar did not hold. */
export const DOOR_GIVES = "Then the bar goes, all at once, with a noise like a dropped tray.";

export const SHELTER_REST_LINES = {
  quiet: "You sleep in your boots with your back to the barred door. Nothing comes. Toward morning you find that you had been waiting for it, a little, as for a late guest.",
  tried: "You sleep in pieces, between one sound and the next.",
} as const;

/** Appended to the first conversation the player ever has, whoever it is with. */
export const FIRST_ADVICE = [
  "And listen. Wherever you are when the light goes, get indoors. Bar the door and board the windows before dark, and don't show a lamp. They can't mind what they can't see.",
  "One thing, and then I'll let you go. Board the windows before dark. Any house will do. A plank across the door and a plank across the glass, and you'll see morning. It's the ones who only drew the curtains that we lost.",
] as const;

/** "How do you get through the nights?" */
export const NIGHT_ADVICE = [
  "Boards. Six nails to a window, and don't be neat about it. The first week I left a gap to see out by, and on the second night I found that I was sharing it.",
  "You bar the door from inside, and you don't unbar it for a voice. Not even a good one. If it's somebody, they'll still be there when it's light, and they'll understand.",
  "They'll beat on a door as long as it's worth it to them. So don't let it be worth it. No lamp, no talk, windows covered. They get bored, or something does it for them.",
  "Wood swells in this damp, and a bar works loose. Look at it every evening. Somebody ought to be told off for the job, if you've people. It does them good, too, to have a thing they can hit.",
  "I had a chest of drawers against mine. It held. In the morning it was the right way round and the drawers were all open an inch. So now I use planks.",
] as const;

/** What one note, close to where the player lands, adds at its foot. */
export const BOARDING_CLOSINGS = [
  "Pencilled across the bottom, by someone in a hurry: 'BOARD THE WINDOWS BEFORE DARK. Bar the door from INSIDE. Any house. Then keep quiet.'",
  "On the back, in capitals: 'IF YOU'VE JUST COME: WOOD ON THE WINDOWS, BAR ON THE DOOR, NO LAMP SHOWING. DO IT WHILE YOU CAN STILL SEE THE NAILS.'",
] as const;

/** The morning report, when a resident has seen to the door at the family home. */
export const DOOR_MENDED = [
  "{first} went over the bar on the door and put fresh wood where it had been chewed.",
  "The front door is sound again. {first} did it before breakfast, and says that the marks on the outer side are at three different heights.",
] as const;

/** Added to the account of a night attack that came to a barred door first. */
export const DOOR_AFTERMATH = {
  held: "They were a long time at the front door. It held.",
  broken: "The bar on the front door is in two pieces.",
} as const;
