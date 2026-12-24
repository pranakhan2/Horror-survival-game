/** The writing that goes with barred doors and boarded windows, at the house and in the field. */
import type { StoryCard } from './storyText';

/** Something comes to the door of a shelter while the player sleeps there. Slot: {place}. */
export const DOOR_TRIED: readonly StoryCard[] = [
  { title: "Something tries the door", text: "You wake at {place}. Something is turning the door handle. Then it leans its weight on the door, again and again. The barricade takes the strain. After an hour it goes away, but the wood is damaged." },
  { title: "Three knocks", text: "Three knocks on the door of {place}, then three more. People on this island knock four times. You keep still. It pushes at the door for a long time before it gives up. The barricade is weaker now." },
  { title: "Low down", text: "Scratching wakes you at {place}. It is near the bottom of the door, at about the height of a child. A board cracks. You sit against the door until it stops. The barricade will need mending." },
];

/** Added when the bar did not hold. */
export const DOOR_GIVES = "Then the barricade breaks. The door is open.";

export const SHELTER_REST_LINES = {
  quiet: "You sleep in your boots with your back to the barred door. Nothing comes.",
  tried: "You sleep badly, waking at every sound.",
} as const;

/** Added to the first conversation the player ever has, whoever it is with. */
export const FIRST_ADVICE = [
  "One more thing. Be indoors before dark. Bar the door and board up the windows. They can't get in if they don't know you're there.",
  "Listen, this matters. Board the windows before dark, and bar the door from inside. Any house will do. That's how the rest of us are still alive.",
] as const;

/** "Ask how to stay safe at night." */
export const NIGHT_ADVICE = [
  "Board up the windows and bar the door from inside. You need wood and nails for that. Then keep your lamp off, and don't make a sound.",
  "Don't open the door for a voice, even one you know. If it's a real person, they'll still be there in the morning.",
  "The changed people only break down a door if they know someone is inside. Cover the windows and put out your light. Most nights they'll walk past.",
  "A barricade wears out. Check it every evening and mend it. If people live with you, give one of them that job.",
] as const;

/** What one note, close to where the player lands, adds at its foot. */
export const BOARDING_CLOSINGS = [
  "Pencilled across the bottom, by someone in a hurry: 'BOARD THE WINDOWS BEFORE DARK. Bar the door from INSIDE. Any house. Then keep quiet.'",
  "On the back, in capitals: 'IF YOU'VE JUST COME: WOOD ON THE WINDOWS, BAR ON THE DOOR, NO LAMP SHOWING. DO IT WHILE YOU CAN STILL SEE THE NAILS.'",
] as const;

/** The morning report, when a resident has seen to the door at the family home. */
export const DOOR_MENDED = [
  "{first} repaired the barricade on the front door.",
  "{first} put fresh wood on the front door before breakfast. There were scratches on the outside.",
] as const;

/** Added to the account of a night attack that came to a barred door first. */
export const DOOR_AFTERMATH = {
  held: "The barricade on the front door held.",
  broken: "The barricade on the front door is broken and must be rebuilt.",
} as const;
