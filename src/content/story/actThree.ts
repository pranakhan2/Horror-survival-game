/**
 * The last act, as it differs from one island to the next: making ready the rite that the uncle
 * spoiled, who walks up the hill, and the ways of shutting the gate.
 */
import type { ItemStack } from '../defs';
import type { StoryCard } from '../text/storyText';
import type { Condition, Effect, RoleId } from './sceneTypes';
import type { FateId, HopeId, SpoilingId } from './truthText';

export interface Rite {
  /** What has to be brought to the desk, each with its name as it is said. */
  needs: readonly (ItemStack & { words: string })[];
  /** For a player who has already worked out what the uncle did. */
  foreseen: StoryCard;
  /** For one who finds it out only now. */
  discovered: StoryCard;
}

/** What the uncle did to the ceremony clings to everything that belongs to it, and has to be put right. */
export const RITES: Record<SpoilingId, Rite> = {
  sang: {
    needs: [{ item: 'candle', quantity: 2, words: "two candles" }],
    foreseen: { title: "Learning the tune", text: "You had known that it would come to this: he sang against two hundred people, and it's in the stones now, both tunes at once, like two radios. You light the candles, one for each part. You sing his, over and over, until the other one gives up in the wallpaper, and there is only yours. It takes most of the evening. You've a better voice than you had been told." },
    discovered: { title: "Two tunes", text: "The pieces won't lie together. They buzz, like a wasp in a glass. You try the hymn under your breath, and there are two tunes in it, one for two hundred people and one for a single old man who is going flat. So that's what he did. He stood in the middle of them and sang something else. You light the candles, and sing his part until it's the only one left." },
  },
  printed: {
    needs: [{ item: 'wire', quantity: 1, words: "a length of wire" }, { item: 'candle', quantity: 1, words: "a candle" }],
    foreseen: { title: "A misprint", text: "You know where to look. The proof is behind the third bookcase: his own printed sheet, with the wrong word in it, set in good clear type. While there's one copy left, somebody can sing from it. You hold it over the candle with a twist of wire until the word has gone, and then the page. He'd kept the bill, too. $4.60, for two hundred." },
    discovered: { title: "A misprint", text: "Every time you say the line it comes out wrong, at the same word. You think it's you. Then you find the proof sheet under the blotter, printed by a man in Kingsport for $4.60: the hymn, with one word changed. He'd let two hundred people do it for him, in their best clothes, out of their own mouths. You hold it over the candle with a twist of wire. After that the line comes out right." },
  },
  salted: {
    needs: [{ item: 'salt', quantity: 1, words: "a measure of salt" }],
    foreseen: { title: "Salt", text: "The Sign that he laid under the grass is one of his, not one of yours, and it'll be scuffed by four hundred feet. You draw a new one, small, on the study floor, and set the pieces down at the ends of the branches. You step in with your shoes off. It stings, exactly as they said that it would. Good, you think. It knows me, and it's going to let me." },
    discovered: { title: "Salt", text: "There's grit in the seams of his good shoes, and you'd taken it for sand. It's salt. You see him, all at once, on his knees up there, in the dark, the night before, with a kitchen funnel, drawing the Sign under the grass for them all to stand on. You draw one of your own on the study floor. You step in with your shoes off. It stings; and the pieces turn themselves the right way round." },
  },
  plaster: {
    needs: [{ item: 'scrap_metal', quantity: 1, words: "a piece of scrap metal" }, { item: 'salt', quantity: 1, words: "a measure of salt" }],
    foreseen: { title: "The false one", text: "You'd known that one of the four they carried up that hill was plaster. What you had not known is whether it was one of the four that you have carried down. You scratch each of them with the metal, and lay the scratch in salt. One, two, three are stone. You take a long breath. The fourth is stone. He'd written on the back of it, very small: 'The real one. Well done.'" },
    discovered: { title: "The false one", text: "In the bottom drawer there's a mould. It's in two halves, beautifully made, and it is the shape of one of the pieces. You look at the four of them on the desk. You had heard that something broke, up there, that never should have. You scratch each one, and lay the scratch in salt; and you're sick with fright until the fourth. They're stone. The one that broke was his." },
  },
  clock: {
    needs: [{ item: 'scrap_metal', quantity: 1, words: "a piece of scrap metal" }],
    foreseen: { title: "Eleven minutes", text: "Everything of his has been eleven minutes out since that night, and you know why. You take the back off the study clock, and bend a strip of metal for a new stop, and put his eleven minutes back in, one by one. Down at the chapel, though there's nobody to ring it, the bell strikes. It's right. You won't be late, then." },
    discovered: { title: "Eleven minutes", text: "You say the line, and nothing happens. You sit there. Then, eleven minutes afterwards, the pieces give a jump, all together. You look at his clock. You look at your watch. So that was all he did! He went into the chapel, with a screwdriver, and made them late for the tide. You bend a strip of metal for a stop, and set the study clock right, and the next time you say it they jump at once." },
  },
};

/** Those who have said that they will come, and what is said of them on the hill. Each keeps one of the guards busy. */
export const HILL_COMPANY: readonly { role: RoleId; mark: string; text: string }[] = [
  { role: 'heir', mark: 'heir_at_the_ring', text: "{heir} has come, in a scarf, and is saying the line over under the breath like someone about to go on stage." },
  { role: 'betrayer', mark: 'betrayer_at_the_ring', text: "{betrayer} was here before you. {betrayer} has been here since it got dark, standing just where your uncle stood." },
  { role: 'sceptic', mark: 'sceptic_at_the_ring', text: "{sceptic} has brought the tape measure and a box of flares, and has asked you to be so good as to speak up." },
];

/** A way of shutting the gate besides doing it alone. All of them end the game with the gate shut. */
export interface GateChoice {
  id: string;
  label: string;
  description: string;
  when: readonly Condition[];
  /** In place of the first paragraph of the epilogue. */
  opening: string;
  effects?: readonly Effect[];
}
export const GATE_CHOICES: readonly GateChoice[] = [
  {
    id: 'two_voices', label: "Say the line together with {heir}", description: "Ends the game. Two of the blood, instead of one. Nobody has ever tried it.",
    when: [{ is: 'marked', mark: 'heir_at_the_ring' }, { is: 'cast', role: 'heir' }],
    opening: "You took one end of it and {heir} took the other, as people do with a tablecloth. Half way through the line {heir} began to go off into the other tune, and you trod, hard, on {heir}'s foot. 'Ow,' said {heir}; and that's in it for good now, wherever it is that such things are written: LET IT BE, ow, STILL. There was a sound like somebody trying not to laugh in church. Then there was a hill, and some rocks, and the first morning in November, and two people standing on it who'd both expected to be dead.",
  },
  {
    id: 'betrayer_holds', label: "Let {betrayer} stand in the gap", description: "Ends the game. Somebody has to keep it from closing on your hands. {betrayer} wants it to be so.",
    when: [{ is: 'marked', mark: 'betrayer_at_the_ring' }, { is: 'cast', role: 'betrayer' }],
    opening: "It would not close on the seal while you were holding the seal. That was the thing your uncle had found out, in his last minute, with nobody to help. {betrayer} saw it before you did. 'Go on,' said {betrayer}, and put both hands flat against the light, and leaned, as you'd lean on a door in a gale. 'I've got it. Go on. I've got it.' You laid down the seal, and said the line. When you could see again {betrayer} was sitting on the grass, quite white from head to foot, hair and eyebrows and all, and looking at two empty hands. 'I didn't run,' said {betrayer}. 'Did you see? I didn't run.'",
  },
  {
    id: 'stay_behind', label: "Shut it from the other side", description: "Ends the game. It would never open again. You know what your uncle hoped for, and this was not it.",
    when: [{ is: 'believes', topic: 'hope' }],
    opening: "A door that's shut from this side can be opened from that one. You had understood it for some days. So you took the seal in under your arm, like a man bringing in the milk, and turned round on the other side, and set it down there with the stem towards you, and said the line to all the people who weren't there. It was very quiet. The last you saw of the island was a strip of wet grass as wide as your hand, with the sun coming up on it; then as wide as a finger; and you held on to the edge for as long as it let you.",
    effects: [{ does: 'mark', mark: 'stayed_in_the_gate' }],
  },
];

/** Speaking to what is in the gate, once the player knows what it is. It leaves the way to the altar clear. */
export const NAME_IT_LABEL = "Tell it what became of {hierophant}";
export const NAME_IT_DESCRIPTION = "You have worked it out, and it may not know. It could save you a fight, or a ward.";
export const NAMED_TITLE = "Its own name";
export const NAMED: Record<FateId, string> = {
  gate: "'{hierophant},' you say. 'It's all right. You can stop holding it now. I've got the other end.' The light draws itself together, bit by bit, till it's the size of a man. He looks at his hands. He says a number, in the four hundred thousands, and then, 'Is that somebody?' You tell him that it is. He sits down in the wet grass like a child who has been told that he needn't walk any further. And he's gone, and the way to the altar's clear.",
  drowned: "'{hierophant}'s dead,' you say to it. 'He was buried on the Wednesday. You've got his robe on.' It stops. It looks down at the sleeves, and turns them over. You'd thought it would be angry. It takes off the robe, over whatever it has instead of a head, and folds it, badly, as something would that had only ever seen it done. It lays it down at your feet. Then there's nothing there to be angry, and the way is clear.",
  walking: "'He isn't here,' you say. 'He's down in the lane, in his bare feet, asking everybody the way.' It goes quite still. It's what he left behind him, then, his shadow, or his place in the queue. It leans out past you, and seems to listen; and somewhere below, in the fog, an old man's voice says 'Oh! There you are.' It goes by you down the hill like the shadow of a bird. The way to the altar is clear.",
  cellar: "'He's in a cellar,' you say. 'He's blind, and he's very sorry, and they're bringing him soup.' It turns all of its lights upon you. 'It's just his eyes that you've got,' you tell it. 'That's all there is of him in there. It's only what he saw.' One after another, slowly, all over it, they shut. After a while you walk through the place where it was. It's cold, and it smells of soup.",
  sea: "'He's gone for a swim,' you say. 'He's well. He's asking about the wall in the lower field.' You had thought that a thing like that could not look hurt. It's the half that was afraid, and he went off and left it holding the door. 'He isn't coming back for you,' you say, as kindly as you can. 'You can go home.' It gives one sob, just like an old man's, and lets go.",
};

/** The locked room at the house, and what the uncle hoped for, in his own words. */
export const CELLAR_QUEST = {
  title: "Not this week",
  description: "There is a room at the house that my uncle kept locked, even from himself, going by the label on the door: 'NOT THIS WEEK.' The key is not on his ring. One old key does for this room and for the chapel crypt, he notes, since the same locksmith fitted both and was too mean to cut two; and the chapel has had the loan of it since June. It should be at {keySite}.",
  key: "Find the old key that fits the locked room. It should be at {keySite}",
  open: "Open the locked room at {house}",
  done: "I have been into the room that he kept locked.",
} as const;
export const CELLAR_FOUND: Record<HopeId, StoryCard> = {
  finish: { title: "Not this week", text: "It's a workbench, a chair, and a school atlas. He has drawn you a plan of the whole thing, as you'd draw one for somebody who's to hang a door: which stone, which way up, where to put your feet. In the margin he has written, 'He'll have cold hands. Tell him about gloves.' There's a pair on the hook. They fit." },
  stay_away: { title: "Not this week", text: "It's empty, but for a trunk, and in the trunk there are twenty-four envelopes. Each has your address on it, a different one each time you moved, and inside each is the same sheet of paper. 'Whatever they send you, whoever they say has died, do not come.' He'd never posted one. On top there's a card: 'If I tell him not to, he'll wonder why. Better he should think that nobody's here.'" },
  choose: { title: "Not this week", text: "There are two suitcases standing side by side. One's packed for the hill: rope, a lamp, wool socks, a flask. The other has got a railway timetable in it, and four hundred dollars, and a clean shirt in your size. He's put a label on each of them. They both say, 'This one would be quite all right.'" },
  remain: { title: "Not this week", text: "He'd been doing it up. There's new plaster, and a bed, and a shelf put up at the wrong height and then moved. There's a reading lamp. There's a jam jar with four paint brushes stiff in it, and a tide pool in a baby's bath, with one very old crab. The label on the door handle says, on its other side, 'The boy's room.'" },
};
