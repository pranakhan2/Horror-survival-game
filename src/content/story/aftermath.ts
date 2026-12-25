/**
 * What the last pages have to say about this island in particular: what became of the people
 * with a part in it, what turned out to be true, and the small things done on the way.
 */
import type { RoleId } from './sceneTypes';
import type { FateId, HopeId } from './truthText';

/** For a player who took the boat: about those who went with him, and those who did not. {first} {he} {him} {his} */
export const ACROSS_THE_WATER: Record<RoleId, { aboard: string; ashore: string }> = {
  betrayer: {
    aboard: "{first} stood by the rail and never once looked back at the island. Half way over {he} began to say something to you, about your uncle, and then the horn went.",
    ashore: "{first} hadn't come down to the dock. The master had a letter for you, handed in that morning. It was four pages long, and it was about the weather.",
  },
  witness: {
    aboard: "{first} counted the lamps along the front at Kingsport, coming in. There were ninety-one. {He} counted them again, and laughed, and let it alone.",
    ashore: "You think of {first} most evenings, at about ten past four. You hope that {he} has somebody to correct {him}.",
  },
  heir: {
    aboard: "{first} was all right until the water got deep. {He} went below then, and lay down with a coat over {his} head, and asked you to talk to {him} about anything at all that was dry.",
    ashore: "{first} came as far as the ramp, and looked at the water between it and the dock, about nine inches of it, and said that perhaps {he} had better not. {He} was smiling. You had never noticed how much {he} looked like your mother.",
  },
  penitent: {
    aboard: "{first} swept the deck. Nobody had asked {him} to. When there was no more deck {he} started on the stairs.",
    ashore: "As the ferry turned you could see somebody on the hill by the cemetery, digging, in good time for whoever was going to need it.",
  },
  keeper: {
    aboard: "{first} brought two cups, in newspaper, in {his} coat pockets. {He} has a room in Kingsport now that looks out on a brick wall. {He} says that it's very restful.",
    ashore: "{first} wouldn't come. 'Who'd do the tea?' {he} said.",
  },
  sea_bound: {
    aboard: "{first} threw a bottle over the side, about a mile out, with the new address in it. You had seen {him} write it. You'd not said anything. You have moved house since.",
    ashore: "{first} waved to you from the slip. {He} was standing on the fourth step, and the tide was on its way up, and {he} had brought a chair.",
  },
  mothers_friend: {
    aboard: "{first} sat beside you in the saloon with a cardboard box on {his} knees, and told you what your mother had been like on this crossing. She was sick the entire way, in a borrowed hat.",
    ashore: "There's a letter from {first}, sometimes, by way of the Coast Guard. It's addressed to you as you were at four years old, care of your mother.",
  },
  sceptic: {
    aboard: "{first} filled in the form for all of you. Under 'reason for leaving' {he} crossed out STORM DAMAGE, and thought, and wrote it in again.",
    ashore: "{first} stayed behind to finish a set of measurements. {He} had two more to do, and then it would all be perfectly clear.",
  },
  order_child: {
    aboard: "{first} stood in the stern with a hand up, not waving it, until there was nothing left there to wave to. There had been two people on the wall. You'd seen them as well.",
    ashore: "{first} stayed. Someone had to be there at eleven o'clock, {he} said, or they'd worry.",
  },
};

/** What the Hierophant's fate came to, for a player who had worked it out. */
export const FATE_AFTERWARDS: Record<FateId, string> = {
  gate: "{hierophant} had held that door for eleven days with nobody to help him. It's no excuse for having opened it. You put up a stone for him all the same, a small one, and had them cut a number on it, since he'd got so far.",
  drowned: "They'd buried {hierophant} on the Wednesday, in the corner, with nothing over him. You wrote his name on a slate. You could not think what else to write, and so you put that he had been a good swimmer, which was true.",
  walking: "On some evenings, about supper time, there's an old man on the road who asks people if he is right for the chapel. They have learned to say that he's just come from there. It seems to set his mind at rest.",
  cellar: "The soup bowl still goes down into the dark at six and comes up empty. Nobody has ever said that they are the one who does it. {hierophant} has begun asking for salt, and it's thought to be a good sign.",
  sea: "Nobody can say that {hierophant} was sorry. He sends up good weather for the lower field, though, as he always promised he would, and the wall there hasn't been under water since.",
};
export const FATE_UNKNOWN = "There was a robe on the hill, green, with grass on it. You never learned what had become of the man. People have stopped using that road after dark, without anybody's having said why.";

/** What came of telling the thing in the gate his name, for a player who did so. It follows what became of the man himself. */
export const NAMED_AFTERWARDS: Record<FateId, string> = {
  gate: "Nobody fought anybody on the hill that night. You'd gone up there with a sentence ready, and it was about the other end of a weight. People ask you what you said to it. You tell them that it wasn't the words. It was that he'd got to four hundred thousand, and nobody had ever come.",
  drowned: "You kept the robe that it had folded for you. It's folded all wrong, sleeves outward, and you have never put it right. It was the first kind thing that it had ever tried to do, as far as you know, and it had only a dead man to learn from.",
  walking: "You had told a shadow where to find its owner. There's a thing the children do now in that lane, on a bright evening: they look to see if the old man has got his with him. He always has. It goes a little ahead of him, whichever way the sun is, as though it knew the road.",
  cellar: "They took him up some paper, in the end, and he told them what it was that his eyes had seen, all the while they were up there without him. It came to a page and a half. The last line is about you. It says that somebody walked up the hill with nothing in their hands, and spoke civilly.",
  sea: "You think sometimes about the half that he left. It had been frightened, and it had held the door regardless, for eleven days, for a man who had gone swimming. You'd told it to go home. In the wet spring there was a light in his old room at the chapel. You let it be known that nobody was to knock.",
};

/** What the uncle had hoped for, for a player who had worked it out. */
export const HOPE_AFTERWARDS: Record<HopeId, string> = {
  finish: "He'd have wanted to know how it went. You told him, up at the cemetery, out loud, leaving out nothing: which stone, which way up, and that you'd worn the gloves.",
  stay_away: "You did the one thing that he had asked you, in twenty-four letters he never sent, not to do. You've read them all now. You think that he would have been furious, for about a minute.",
  choose: "He had packed for you both ways, and would have thought no less of you whichever you took. It's not a thing that many people are given. You kept the clean shirt.",
  remain: "The bed's a little short for you. You've painted the shelf. When the wind is in the east you can hear the tide pools from there, as he must have known that you would, and you have gone back, once or twice, to look at the crab.",
};
export const HOPE_ESCAPED: Record<HopeId, string> = {
  finish: "He had drawn you a plan of how to finish it. It's in a drawer. You take it out about once a year, and look at the place in the margin where he's written about the gloves.",
  stay_away: "He'd never wanted you to come at all. He had written it down twenty-four times. You had seen the island, and you'd left it, and you thought that on the whole he'd have called that a draw.",
  choose: "You'd taken the suitcase with the timetable in it. The shirt fitted. There had been another case beside it, and you had left that where it was; and he'd said that this one would be quite all right.",
  remain: "There's a room there, with a bed in it that's a little too short, and four brushes stiff in a jar. You left the lamp where he'd put it. You couldn't have said to him that you weren't going to stay.",
};

/** Shutting it from the inside leaves nobody to come down the hill. */
export const NOBODY_CAME_DOWN = {
  waiting: "They waited at {house} until noon, and then they went up together with a flask. There were some rocks, and wet grass, and a pair of boots, side by side. {names}. They still lay a place.",
  waitingNone: "Nobody went up to look for you. There was a kettle on the stove at {house}, and it boiled, and boiled dry.",
  close: "It isn't dark. You'd like somebody to know that. It's more like the inside of an eyelid, on a sunny day. You've got your back against it, and it holds. There's a man here who has been counting, and you have offered to do the evens. Now and then, from the other side, you can hear gulls.",
} as const;

/** Things done on the way that come back at the end, the most telling first. Only a few are used, and none that a later mark (`unless`) has overtaken. */
export const REMEMBERED: readonly { mark: string; unless?: string; text: string }[] = [
  { mark: 'told_his_mother', text: "Your mother never wrote about a telephone call. You looked, afterwards, through everything she'd left. There was only the back of a receipt, with the date of the boat on it, and in pencil: 'Nice man on the line. Says he'll be all right.'" },
  { mark: 'deserter_came_back', text: "The boy in the scarf did the lifting. In the spring he went round to five houses, with his cap off, one house a week, and at the last of them they asked him in. He's learning to play the organ. It isn't going well." },
  { mark: 'minded_the_baby', text: "There's a yellow knitted hat on the gatepost, most Fridays. It means that he's been brought to see you, and that you were out. It's a bigger size every time." },
  { mark: 'spoken_for', text: "You have never found out who it was that had spoken for you. You think it may have been she who kept a room. On your birthday there is always a wet footprint on the step, just one, a left." },
  { mark: 'answered_farrow', text: "The Navy wrote. A signal had been logged at Kingsport, in a format that had not been used since the war. They'd be obliged to know who had told Lieutenant Farrow that they were people. You wrote back that you had." },
  { mark: 'sheltered_the_changed', text: "The one that you'd let in out of the rain comes back when there's a storm. It never knocks. It stands under the porch with its hat in its hands, and in the morning it has swept the path." },
  { mark: 'gave_up_hierophant', text: "Someone leaves an empty soup bowl in the middle of the road on the first of every month. It's always clean. People walk round it." },
  { mark: 'has_goldfish', text: "The goldfish is on the kitchen window sill. It's grown. It watches the sea with a good deal of interest, but it has never asked to be put back." },
  { mark: 'knows_pratt', text: "Pratt came over in the spring, on his boat, to see who he'd been talking to. The bilge pump had gone again. He'd brought a cake. He called out the island's number on the way in, from habit, and you called back." },
  { mark: 'mother_rang', unless: 'told_his_mother', text: "They took the telephone wires down that winter. You kept the receiver. It's never made a sound, but you wouldn't care to say that there was nobody on it." },
  { mark: 'organ_went_on', text: "The organ at the chapel has been heard to get past the seventh bar. The people who live near say it's a very ordinary tune, once you know how it ends." },
  { mark: 'danced_with_bride', text: "One of your collars has a mark on it, white, like the ring that a wet glass leaves. It doesn't wash out. You wear it to weddings." },
  { mark: 'rested_the_dog', text: "The dog turned up on the third day and lay down across the door. It has twelve sheep now, real ones, and counts them every night, and then it comes and counts you." },
  { mark: 'let_deserter_go', unless: 'scarf_returned', text: "A scarf came back, in the post, from Ohio. There was no letter in with it. It had been washed and ironed, and someone had mended the end." },
  { mark: 'saved_the_cow', text: "The cow had a calf in April. It has perfectly ordinary eyes. People walked for miles to see it." },
  { mark: 'peach_thief', text: "You leave a tin out, on the last Friday of the month. Peaches. The shells go along the pantry shelf, in order of size, and there are getting to be a great many." },
  { mark: 'answered_the_child', text: "There was no barley sugar left at the grave after that. In the summer there was a drawing, under a stone, of three people holding hands, and one was quite small, and none of them was cold." },
  { mark: 'counted_with_marsh', text: "They've drained part of the marsh. The man with the pump said that it was the damnedest thing: whenever the engine stopped, somebody out there would give him the next number." },
  { mark: 'stones_grow', text: "A card comes every year from a man with a tape measure. It has a single figure on it. It's always half an inch more than the last." },
];

/** How many of these one epilogue will hold. */
export const MOST_REMEMBERED = 4;
