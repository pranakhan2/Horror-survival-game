/**
 * The storyteller's cards. Each incident has several tellings; the director uses
 * them up before it repeats one. Two to four clear sentences: what happened, and what
 * it means for the player. Slots: the world slots, and {name} {first} {he}
 * {him} {his} {He} {His} for an islander where one is involved, {site} for a place.
 */
import type { StoryCard } from './storyText';

export const INCIDENT_TEXT = {
  whispers: [
    { title: "Voices in the fog", text: "Somebody in the fog is reading out a list of names. After each one there is a pause, as if waiting for an answer. You realise that you were about to answer. It unsettles you." },
    { title: "A tune you know", text: "People are singing, far off by the shore. You find that you are humming along. You have never heard the tune before. It unsettles you." },
    { title: "Something dragging", text: "Something wet and heavy is being dragged over stone, close by. When you stop, it stops. You wait a long time before you dare to move." },
    { title: "Your mother's voice", text: "Your mother is calling you in for supper. The voice is exactly right. It is coming from the sea, and she has been dead for six years." },
    { title: "At the edge of the light", text: "A thin black shape with horns and folded wings is sitting at the edge of your light. It has no face. When you look straight at it, it is gone." },
    { title: "The other clock", text: "You can hear a clock ticking, though there is no clock here. It keeps time with your heartbeat. Then it begins to slow down, and for a moment so do you." },
  ],
  footprints: [
    { title: "Bare feet", text: "There are fresh footprints on the path. They are bare, and very wide at the toes. They come up from the shore, stop at the place where you last rested, and go back." },
    { title: "Shoes in a row", text: "Nine pairs of shoes stand beside the path, with the socks folded inside them. The toes point to the sea. The owners are not coming back." },
    { title: "A man in your coat", text: "Somebody is walking ahead of you in the fog, wearing a coat like yours. When you stop, he stops. When you raise a hand, he raises his, a little late. Then he is gone." },
    { title: "The scarecrow", text: "Someone has dressed a scarecrow in a green chapel robe. You are sure it was facing the road when you first saw it. Now it is facing you." },
    { title: "A table for two", text: "A table is laid for two, out in the open. The soup is still hot. There is a card with your name on it, in your uncle's handwriting. You do not sit down." },
  ],
  distant_bell: [
    { title: "The bell", text: "A bell is ringing slowly, somewhere out at sea. You count nineteen strokes. No ship could be that close to the reef." },
    { title: "Birds", text: "Hundreds of gulls pass overhead, all flying inland, and none of them makes a sound. Something out at sea has frightened them." },
    { title: "The sea stops", text: "For a whole minute the sea makes no sound at all. No waves, no wind. Then it starts again, as if nothing had happened." },
  ],
  washed_ashore: [
    { title: "Wreckage on the shore", text: "The tide has left crates and planks at {site}. There may be something useful among them. It is worth going to look, in daylight." },
    { title: "Something for the taking", text: "There is wreckage on the shore at {site}. Somebody has set it out in a neat row and gone away. The supplies look perfectly good." },
    { title: "A crate, unbroken", text: "A crate has washed up at {site}. The label says KINGSPORT, and gives next year's date. Whatever is inside is still good." },
  ],
  fog_surge: [
    { title: "The fog thickens", text: "The fog is getting thicker. You will not be able to see far for the next few hours. Keep your lamp lit, or wait indoors until it passes." },
    { title: "Thick weather", text: "The fog has closed in, and sounds seem to come from every side. You will see less until it lifts, and so you may be surprised. It should pass in a few hours." },
  ],
  wanderers: [
    { title: "Something on the road", text: "There are figures moving through the fog, not far away. They have not seen you. Put out your light and go round them, or be ready to fight." },
    { title: "Howling", text: "You hear howling, and then something answers it with a laugh. A group of creatures is hunting nearby. Get indoors, or have a weapon ready." },
    { title: "Sunday clothes", text: "A small group has come up from the shore. They are dressed for chapel, and they breathe as if they were drowning. They are coming more or less this way." },
    { title: "Singing on the wind", text: "You hear singing, and then it stops. Something has come down from the high ground and is searching the lanes. Watch your back for the next hour." },
  ],
  figure_on_road: [
    { title: "A man in the road", text: "Your uncle is standing in the road with his back to you. You know the coat. But your uncle is dead, and you cannot be sure that anything is there at all." },
    { title: "Somebody waving", text: "A figure at the edge of the fog is waving to you. It goes on waving for much too long. You are not sure that it is real." },
    { title: "The faceless one", text: "A black winged thing settles on a wall and turns to look at you. It has no face to look with. You used to dream about these as a child. You may be dreaming now." },
  ],
  stranger_knocks: [
    { title: "A knock at the house", text: "Someone has knocked four times at the door of {house}, which is how people knock now. {name} saw the smoke and came for shelter. Talk to {him}. {He} is willing to work." },
    { title: "Someone at the gate", text: "{name} is sitting at the gate of {house}, cold and worn out. {He} would like to stay. Go and talk to {him}." },
    { title: "A new arrival", text: "{name} has walked out of the fog to {house} after three days lost on an island you can cross in two hours. {He} is warming up in the yard, and would like to talk to you." },
  ],
  quest_offer: [
    { title: "A message from {first}", text: "{name} has left you a note. {He} needs help with something. You can find {him} at {site}." },
    { title: "{first} is asking for you", text: "Word has reached you that {name} wants to see you at {site}. {He} needs a favour, and {he} is ready to pay for it." },
  ],
  resident_missing: [
    { title: "{first} is gone", text: "{name} left the house in the night. The bed is made, and {his} shoes are on the step. The tracks lead towards {site}. Someone needs to go and find {him}." },
    { title: "One short", text: "There was one person missing at breakfast. {name} unbolted the door from the inside and walked out. {He} went in the direction of {site}. If you are quick, you can bring {him} back." },
  ],
  resident_ill: [
    { title: "{first} is ill", text: "{name} has the fever that comes with the fog. {His} throat is peeling, and {he} keeps asking for salt water. Medicine would cure it. Without any, {he} will not be able to work for some time." },
    { title: "A fever in the house", text: "{name} is in bed with a fever, staring at the window and not blinking. If you can find medicine, {he} will recover quickly. Until then {he} cannot work." },
  ],
  quarrel: [
    { title: "An argument at supper", text: "There was an argument at supper about who has been using up the salt. Then people began on each other's families. Everyone's spirits are lower. A decent meal or a quiet night would help." },
    { title: "The mirror", text: "Somebody has turned one of your uncle's mirrors round to face the room. Nobody will admit to it. They have been arguing for hours, and everyone's spirits are lower." },
  ],
  gift_at_door: [
    { title: "A parcel on the step", text: "Somebody has left a parcel on the step of {house}. There are useful things in it, and a card that says FROM A NEIGHBOR. You have put them in the stores. The paper is damp underneath." },
    { title: "What your uncle put by", text: "You find a tin behind a loose board on the green stair. Your uncle hid some supplies in it, with a note to you: 'For when you find this.' You have put them in the stores." },
  ],
  dream: [
    { title: "A dream about a stone", text: "You dream about a piece of green stone lying in the dark. When you wake up, you know exactly where it is. It is at {site}." },
    { title: "Your uncle in the doorway", text: "You dream that your uncle is standing in the doorway. He cannot speak, so he writes on the window with his finger. When you wake up, the words are still there: {site}. A piece of the seal must be there." },
  ],
  fireside_tale: [
    { title: "{first} tells a story", text: "{name} tells everyone about the winter the harbour froze, when {his} brother walked out to the reef for a bet. It ought to be a sad story. {He} does all the voices, and people laugh. You feel better for it." },
    { title: "{first} remembers a dance", text: "{name} talks about the harvest dance in 1955, when chapel people and ordinary people danced together. 'They were my friends,' {he} says. Everyone is quiet for a while, and calmer afterwards." },
    { title: "The tall man", text: "{name} remembers a tall, dark stranger who came off the ferry one year with no luggage, and asked every child what they were afraid of. Everybody over thirty remembers him. Nobody can agree on the year. It is good to have company tonight." },
    { title: "{first} sings", text: "{name} stands up and sings 'Shenandoah' all the way through, rather flat. It is the first song in weeks that was not the hymn. Everyone feels better." },
    { title: "Names for the stars", text: "The sky clears for ten minutes, and there are stars. {name} knows all their names, but tonight they are in the wrong places. So you make up new ones together. One is called Mrs. Paine's Cat." },
  ],
} as const satisfies Record<string, readonly StoryCard[]>;

export type IncidentTextId = keyof typeof INCIDENT_TEXT;

/** What the log says when a thickening of the fog is over. */
export const FOG_LIFTS_LINE = "The fog thins out again. You can see further.";
