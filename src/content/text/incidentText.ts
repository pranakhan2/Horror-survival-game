/**
 * The storyteller's cards. Each incident has several tellings; the director uses
 * them up before it repeats one. Slots: the world slots, and {name} {first} {he}
 * {him} {his} {He} {His} for an islander where one is involved, {site} for a place.
 */
import type { StoryCard } from './storyText';

export const INCIDENT_TEXT = {
  whispers: [
    { title: "Someone reading aloud", text: "It is only the fog, going by. But there is a cadence in it tonight, like a list being read out, a name, and a pause for the answer. You find that you have been waiting, with your lips a little parted. You shut them. The list goes on to the next name." },
    { title: "The third verse", text: "They are singing, far off, by the shore. It is not a frightening tune. You have got as far as the third verse, under your breath, before it comes to you that you have never heard it before." },
    { title: "A sound of wet cloth", text: "Something is being dragged across stone, wet, and heavy, and with patience. It stops when you stop. You stand there for some time, each of you, out of a sort of politeness." },
    { title: "Your mother's voice", text: "She is calling you in for supper. It is exactly right, down to the little lift at the end, and she is calling from the wrong side of the tide line. She has been dead for six years. She sounds so well." },
    { title: "At the edge of the light", text: "It is there when you turn your head and gone when you look: a thin, black, horned shape, sitting on its heels, with its wings folded. It has no face. It isn't hiding that. You have the impression that it's keeping count of something." },
    { title: "The other clock", text: "You can hear a clock. There's no clock here. It ticks along for a while at your own pulse's pace, and then, gently, like someone taking a child's hand, it begins to slow down." },
  ],
  footprints: [
    { title: "Bare feet", text: "There are prints across the path, fresh, bare, and quite wide at the toes. They come up from the shore as far as where you slept. They stand there. Then they go back, unhurried, and between the toes, on the way down, the sand is not marked where it ought to be." },
    { title: "Shoes in a row", text: "Nine pairs of shoes stand on the verge, toes to the sea, with the socks folded into them. The smallest has a buckle. They're quite dry. It rained until an hour ago." },
    { title: "Your own coat", text: "Somebody has gone ahead of you through the fog, at your own pace, in your own coat. When you stop, he stops. When you raise a hand he is just that much too slow. After a while there are only the trees." },
    { title: "The scarecrow", text: "Someone has dressed a scarecrow in green, and put a hymnal in its hands, open. You were quite sure it was facing the road. You go on, and look back, and it's of the opinion now that the hill is more interesting." },
    { title: "A set table", text: "In the middle of the open ground is a table, with a cloth, laid for two. The soup is still steaming. On the farther plate is a card, with your name on it, in your uncle's hand. You do not sit down. It takes you a mile to stop thinking about the soup." },
  ],
  distant_bell: [
    { title: "The bell", text: "A bell, slow, some way out to sea. You count the strokes, as one does. It strikes nineteen. Afterwards the light has moved on by more than it should, and there is a taste of pennies in your mouth." },
    { title: "Birds", text: "All at once there are gulls, hundreds, going over very high, without a sound. Every one of them is flying inland. It's some time before the sky is empty again, and when it is, you would rather that it weren't." },
    { title: "The water stands", text: "For perhaps a minute the sea stops. There's no wave on the shingle, not a drip from the leaves. Then it all goes on again from where it had left off, like a man who's lost his place in a sentence and hopes you haven't noticed." },
  ],
  washed_ashore: [
    { title: "Something on the tide", text: "The last tide has been generous. From the high ground you can make out a tangle of stuff on the shingle at {site}: planks, a crate or two, and something pale that turns out, to your relief, to be only a sail. It would be worth going down, by daylight, and not lingering." },
    { title: "Jetsam", text: "There's wreckage in at {site}. It has been laid above the tide line in order of size, smallest to largest, as a cat will bring one things. Whoever did it has gone. The things are perfectly good." },
    { title: "A crate, unbroken", text: "A crate has come ashore at {site}. The stencil on it says KINGSPORT, and gives next year's date. Whatever's in there will be as useful as anything else that has not happened yet." },
  ],
  fog_surge: [
    { title: "The fog comes in", text: "It comes up over the shore wall like milk over the rim of a pan. The far trees go, and the near ones, and your own feet. Distances are not to be trusted in this. Neither is the idea of distance. It'll pass, in some hours; or that is what it did last time." },
    { title: "Thick weather", text: "The air has gone white and close, and sounds arrive from nowhere, or all together. Someone in the lane says, conversationally, 'Not far now.' You stand quite still until you're sure that it was not you." },
    { title: "Breathing", text: "The fog has been coming and going at the window for an hour, a little nearer each time, as regular as sleep. Now it has come, and it isn't going back. Keep the lamp close. Count your steps." },
  ],
  wanderers: [
    { title: "Moving on the road", text: "There is something abroad tonight, not near, and more than one of it. You see lights first, low, and then nothing where the lights had been. They aren't hunting. It would be easier if they were. They seem just to be out for a walk." },
    { title: "The dogs that aren't", text: "Somewhere off in the fog begins a yelping, and it is answered, and you've almost settled your mind that it's dogs when one of them laughs. They're between you and somewhere. You will have to work out where." },
    { title: "Sunday clothes", text: "A little party of them has come up from the shore. You can make out hats. They go along the hedge in single file, holding the gate for one another, with that terrible wet labour of the breath; and they are coming more or less this way." },
    { title: "A procession", text: "There's a thread of singing on the wind, and then there isn't. Something has come down off the high ground and is loose among the lanes. You'd do well to know what is behind you for the next hour or so." },
  ],
  figure_on_road: [
    { title: "A man in the road", text: "He is standing some way ahead with his back to you and his hat on, like someone waiting for a bus. You know him at once from the coat that is hanging on the newel post at home. You had been told that he was a little deaf on the one side." },
    { title: "Somebody waving", text: "On the edge of what you can see there's a figure in old-fashioned dress, yellowed like piano keys, with one arm lifted. It's a friendly sort of wave. It goes on for longer than a wave does." },
    { title: "The faceless one", text: "It has come down out of the fog on folded wings and settled itself upon the wall, quite soundlessly, and turned toward you the place where another creature would keep its face. You dreamed of these as a boy. You were told that everybody did." },
  ],
  stranger_knocks: [
    { title: "A knock at the house", text: "Four knocks. Not three. There is a person on the step of {house} with a wet coat and dry eyes, which then, thank God, fill. {name} is what {he} says. {He} saw the smoke. {He} would like it understood that {he} can work." },
    { title: "Someone at the gate", text: "They found {him} at the gate of {house} when they went to bring in the lamp, sitting with {his} back to the post, and guarding it, {he} said, though {he} couldn't have told you from what. {first} has had some soup. {He} is asking who is in charge, and people keep pointing at you." },
    { title: "{name}", text: "A stranger has come in out of the fog to {house}, having walked, {he} says, for three days across an island you can cross in two hours. {He} counted fence posts. {He} has a number, and is anxious that somebody else should know it. {He} is thawing by the stove." },
  ],
  quest_offer: [
    { title: "Word from {first}", text: "There is a scrap of paper under a stone, where you'd be sure to see it: {name} has something to ask you, and would sooner not write it down. It's signed, and under the signature {he} has put, 'This is really me.'" },
    { title: "{first} has been asking for you", text: "Word gets about, even now. {name} wants to speak to you when you're next by {site}. It isn't urgent, the message says. It says so twice, and the second time the pencil has gone through the paper." },
    { title: "A lamp in the window", text: "It has been arranged that a lamp stood in the left-hand window means 'come when you can.' Tonight there's one lit at {site}. That'll be {name}. The right-hand window would mean 'do not come', and you check that, too." },
  ],
  resident_missing: [
    { title: "{first} is gone", text: "The bed had been made. That is what they keep telling you. {name} got up in the night, made the bed, and went out by the back, leaving {his} shoes side by side on the step. There are tracks for a little way, toward {site}. {He} wasn't running." },
    { title: "One short", text: "They counted at breakfast and were one short, and counted again, as if that would help. {name} is not in the house. The door had been unbolted from inside. Somebody heard {him} on the stair about two o'clock, talking quietly and pleasantly to a person who was not heard to answer. {He} went {site} way." },
  ],
  resident_ill: [
    { title: "{first} is not well", text: "{name} came down this morning with a scarf on, and said it was a chill. By noon {he} had drunk the salt cellar in a glass of water. The skin at {his} throat has started to lift, in rows, very neatly. {He} says that it doesn't hurt. {He} says it's like getting over something." },
    { title: "A fever, of a kind", text: "{name} is in bed, facing the window. {He} is quite cheerful. {He} hasn't blinked since they brought up the tray, and nobody has cared to mention it. There's a medicine that slows it, and all that anyone can tell you is that there used to be some." },
  ],
  quarrel: [
    { title: "Words at supper", text: "It began over the salt, who'd used it, and how much, and why a line had been laid across one particular bedroom door. By the time you had it stopped things had been said about families. Marsh, Waite. They are only names, on paper. People have gone up early, and not said good night." },
    { title: "The mirror", text: "Somebody has turned a mirror round, in the hall, to face outward. No one will own to it. It's a small thing, and they've been at it for three hours, in lowered voices, and in all that time not one of them has walked past the hall." },
  ],
  gift_at_door: [
    { title: "On the step", text: "There is a parcel on the step of {house}, done up in brown paper with proper string. No one saw who left it. Inside there are useful things, thoughtfully chosen, and a card that says only FROM A NEIGHBOR. The paper is damp, on the under side." },
    { title: "What the uncle put by", text: "Behind a loose board on the green stair is a biscuit tin, and in it a few stores, and a note in the hand that you know now: 'For when you've found this. It's the ninth tread. It was always the ninth tread, you used to jump it.' You were four. You go back and stand on it for some time." },
  ],
  dream: [
    { title: "A dream with an address", text: "You dreamed of a stone, grey-green, in the dark, under a lid. It wasn't calling. It was only aware of you, as one's aware of a step on the stair. And you woke knowing the place, as you'd know the way to the kitchen: {site}." },
    { title: "The uncle in the doorway", text: "He was standing in the door of the room with the lamp behind him, ink on his cuffs, and looked so vexed at not being able to speak. In the end he breathed on the window glass and wrote there with a finger. You're awake now, and the glass is dry, and the word's still on it: {site}." },
  ],
  fireside_tale: [
    { title: "{first} tells about the ice", text: "{name} told them about the winter the harbour froze, when you could walk to the reef, and on a bet {his} brother did. He came back by dark, very quiet, and all he would ever say was that it was just as clear as a window, and somebody'd waved. It ought to have been a horrible story. {He} did all the voices, and people laughed till they coughed." },
    { title: "{first} remembers a dance", text: "By the fire {name} got to talking of the harvest dance in '55, chapel and plain folk on one floor, and how the chapel girls danced as if the air was thicker for them, and how lovely it was. No one spoke for a bit. 'They were my friends, you know,' {he} said, 'I should like that written down.' So I have." },
    { title: "The tall man", text: "{name} told us about a tall, dark gentleman who came off the ferry one year, with beautiful manners and no luggage, and showed the children a little machine with a spark in it. He asked each of them what they were afraid of, and thanked them. Everyone here over thirty has begun to remember him. No one can agree about the year." },
    { title: "{first} sings", text: "Someone said that they'd forgotten what a song was like that wasn't that song, and {name}, of all people, stood up and gave us 'Shenandoah', all the way through, rather flat. When {he} got to the end there was a silence. It was the good kind. I had thought we'd lost the knack of it." },
    { title: "Names for the stars", text: "It cleared for ten minutes, enough for stars. {name} knows them all, {he} said, and began to point, and slowed down, and stopped. They were very bright. 'Well,' {he} said, 'we'll give them new names, then.' And we did, till the fog came back. There's one called Mrs. Paine's Cat." },
  ],
} as const satisfies Record<string, readonly StoryCard[]>;

export type IncidentTextId = keyof typeof INCIDENT_TEXT;

/** What the journal keeps of an incident that is not simply its card. */
export const FOG_LIFTS_LINE = "The fog loosens its hold a little. You had not known how you were standing until you stopped.";
