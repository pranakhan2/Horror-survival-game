/**
 * Evidence that comes in two halves, each kept at the place of a different chapter. Either half
 * alone makes sense, and the sense it makes is the wrong one; whichever chapter the player comes
 * to second changes what he thinks he learned in the first. Which halves are there follows from
 * the truth dealt to the island. Slots: those of the evidence in truthText.ts.
 */
import type { ChapterId } from '../text/chapterText';
import type { StoryCard } from '../text/storyText';
import type { CurioLook } from '../../world/types';
import type { ExamineStep } from './chapters/variantTypes';
import type { TruthTopic } from './sceneTypes';
import type { FateId, MotiveId, SpoilingId, WantId } from './truthText';

export type SplitTopic = 'spoiling' | 'want' | 'fate' | 'motive';

export interface SplitEvidence {
  halves: Partial<Record<ChapterId, StoryCard>>;
  /** What the player sees when he has both. */
  together: StoryCard;
}

/** The two chapters each fact is divided between. */
export const SPLIT_BETWEEN: Record<SplitTopic, readonly [ChapterId, ChapterId]> = {
  spoiling: ['light', 'chapel'], want: ['chapel', 'marsh'], fate: ['marsh', 'wreck'], motive: ['wreck', 'light'],
};
/** The heading in the page of beliefs that each fact goes under. */
export const SPLIT_BELIEF: Record<SplitTopic, TruthTopic> = { spoiling: 'spoiling', want: 'want', fate: 'fate', motive: 'betrayer' };

/** Remembered when a half has been found. */
export const halfMark = (topic: SplitTopic, chapter: ChapterId): string => `half:${topic}:${chapter}`;
/** The slot that holds the words of a half, for the chapter's texts. */
export const halfSlot = (topic: SplitTopic, chapter: ChapterId, part: 'title' | 'text'): string => `half_${topic}_${chapter}_${part}`;

/** The step at which a telling gives up its half of a fact. The telling says only where it was kept. */
export function halfOfTheTruth(
  topic: SplitTopic, chapter: ChapterId, where: { task: string; looks: readonly CurioLook[]; scene: StoryCard; opens?: true },
): ExamineStep {
  return {
    id: `${chapter}_${topic}`, do: 'examine', ...where,
    done: { title: `{${halfSlot(topic, chapter, 'title')}}`, text: `{${halfSlot(topic, chapter, 'text')}}` },
    effects: [{ does: 'mark', mark: halfMark(topic, chapter) }],
  };
}

const SPOILING: Record<SpoilingId, SplitEvidence> = {
  sang: {
    halves: {
      light: { title: "From the light's own log", text: "October 19th. Wind south-west, so I had the benefit of the singing. Two hundred of them, and one who couldn't keep up. He comes in late on the last line and then won't let go of it. They used to be a better choir than that.\n\nSo they were tired, I suppose, or somebody was drunk." },
      chapel: { title: "The seating plan for the choir", text: "Third row, tenors. There are seven names, in ink, and there are eight crosses. Beside the eighth somebody has put: 'Did not like to ask. He had brought his own robe, and he knew where to stand.'\n\nA visitor, then, from one of the other families." },
    },
    together: { title: "The eighth tenor", text: "I had it down that somebody sang badly, and I had it down that a visitor sat in the third row. They are one man. He was not late, and he wasn't drunk. He was singing a different word, by himself, and he held on to it so that they'd all hear. He had brought his own robe. He would have ironed it." },
  },
  printed: {
    halves: {
      light: { title: "From the light's own log", text: "October 11th. A parcel for the old scholar off the Thursday boat, from a printer's at Kingsport. I gave him a hand up the hill with it. Two hundred sheets, by the weight. He told me it was for a surprise party, and winked. I didn't know that he could wink.\n\nHe was sixty-one that month. I hope that somebody came to it." },
      chapel: { title: "Found in the boiler room", text: "'Hymn sheets, two hundred, tied up in kitchen string and put out behind the coke. They are perfectly good. Nobody will own to it. Have been lighting the stove with them since Tuesday.'\n\nSomebody was having a clear-out, by the sound of it." },
    },
    together: { title: "A surprise party", text: "Two hundred sheets went up the hill in a parcel, and two hundred were left behind the coke in kitchen string. Nobody had a clear-out and there was no party. He changed one lot for the other, on a Monday night, with a coal shovel for company, and for the next week they lit the stove with the only true copies in the building." },
  },
  salted: {
    halves: {
      light: { title: "From the light's own log", text: "October 18th, three in the morning. A lantern up by the altar stone, low down, going round and round. It stops, and goes on again. I took a bearing on it for want of anything better to do. For all the world like somebody mowing a lawn.\n\nIt takes some people that way, when a relation dies. But nobody had." },
      chapel: { title: "Complaints, after the rehearsal", text: "'The dew on the hill is something dreadful. Mrs. Waite and both the Eliots have had to put their feet in warm water. Mr. Gilman's dog would not go on the grass at all, and when it was carried on, it sneezed.'\n\nThe verger has recommended thicker socks." },
    },
    together: { title: "Thicker socks", text: "A lantern going round and round up there in the small hours, and the next evening everybody's feet hurt. It was not the dew. He was laying something under the turf, by hand, in a pattern forty feet across, and the dog knew what it was at once. One could have told by licking a boot. It was salt." },
  },
  plaster: {
    halves: {
      light: { title: "From the light's own log", text: "October 6th. Lent the old scholar my bag of plaster, that was for the stairs, and the end of the green paint from the railings. He has never done a day's plastering in his life. He came back for a spoonful of lard.\n\nHe'll have had a damp patch. That house is all damp patches." },
      chapel: { title: "The breakages book", text: "'One velvet cushion, spoiled. It has got white dust worked into the pile, as if a ceiling had come down on it. We have been to look at the ceiling. Lent by the Gilmans, who want it made good.'\n\nIt's only a cushion. Somebody has drawn a line under it all the same, and then another." },
    },
    together: { title: "White dust", text: "The bag of plaster never went on any wall, and the ceiling of the chapel is quite sound. The dust came off what was lying on the cushion. One of the four stones that they carried up that hill, with a procession, had been a bag of plaster and some railing paint a fortnight before. He'd gone back for lard. It must have been for the shine." },
  },
  clock: {
    halves: {
      light: { title: "From the light's own log", text: "October, a list. 'Chapel clock against the time signal. The 3rd, two minutes slow. The 9th, four. The 14th, seven. The 17th, eight. The 18th, eleven. Have written to tell them so. No reply.'\n\nIt's an old clock and a damp steeple. I shouldn't have thought it worth a stamp." },
      chapel: { title: "The clock-winder's card", text: "'Wound every Saturday, as usual, W. Waite. My knee being bad I've had help on the stairs all this month. He is a very kind old gentleman. He always lets me go down first, and stays up a minute by himself to look at the view.'\n\nThere is no window up there." },
    },
    together: { title: "The view from the clock", text: "It was not the damp. There's no window at the clock and there's no view, and each time the kind old gentleman stayed behind for a minute to admire it, the chapel fell another minute or two behind the sea. Mr. Waite never knew. The keeper wrote and told them, bless him, and nobody opened the letter." },
  },
};

const WANT: Record<WantId, SplitEvidence> = {
  wife: {
    halves: {
      chapel: { title: "The other register", text: "Among those marked as gone down: 'Tabitha Marsh, wife of {hierophantFirst}. March 9th, 1961. Quarter to six in the morning. In a blue coat.' None of the others has what they were wearing put down.\n\nThe rest of the page is ordinary. I expect that the clerk was new." },
      marsh: { title: "Left among the offerings", text: "A valentine, folded in oilcloth to keep it dry. It's this year's. 'T. It won't be long now. They have promised me that there won't be any stairs.' It isn't signed.\n\nSomebody on the island has a sweetheart, and one of them is lame, perhaps, and wants a bungalow." },
    },
    together: { title: "T.", text: "I had made up a pair of sweethearts and a bungalow. T. is Tabitha, who went down in 1961 in a blue coat, and it is her husband who has been writing to her, every year, and leaving it where he thought that the tide would find it. All of that, the hill and the four stones and the two hundred people, was so that there should be no stairs between them." },
  },
  no_burials: {
    halves: {
      chapel: { title: "The chapel's candle account", text: "'Candles, birthday, small, one box. To Mr. Marsh personally, and not to the chapel.' It comes round every January, on the fourth, for twenty-one years. Some wit has written, 'Whose is the party?'\n\nA godchild's, I suppose. He seems to have been fond of children." },
      marsh: { title: "Left among the offerings", text: "Seven names, in a very neat hand: Ruth, Samuel, little Asa, the two Eliots, Joan, and one that's only 'mine'. Each has a column of numbers next to it, going up by one. At the foot of the last column: 'This would have been 27. I should think he'd have been taller than me.'\n\nI took it for somebody's sums." },
    },
    together: { title: "Whose the party was", text: "It was not a godchild, and they weren't sums. One box of candles every January, and seven children who go on getting older on a sheet of paper because somebody keeps the count for them. One of the seven was his. I had thought that he wanted to bring back the sea. He'd only been told that where the sea comes in, nobody dies." },
  },
  excused: {
    halves: {
      chapel: { title: "The vestry key", text: "A note from the verger, pinned to it: 'This has been left in the OUTSIDE of the door four nights together. Anybody might walk in. If I find out who it is there will be words.'\n\nThere always is somebody who can't be trusted with a key." },
      marsh: { title: "Left among the offerings", text: "A page from an exercise book. 'Je voyage seul. I am travelling alone. Nous regrettons beaucoup. We are very sorry. A quelle heure part le bateau? What time does the boat leave?' The lines are ruled in green ink, with a wide margin on the left, for corrections.\n\nSome child who hadn't done his homework, and fed it to the marsh." },
    },
    together: { title: "Green ink", text: "I've seen that green ink, and that margin. All of the sermons are ruled like it. It wasn't a child who was learning to say that he was travelling alone. And whoever left the key on the outside of the vestry door, four nights together, hadn't forgotten it. He was the one man there who couldn't ask to be stopped, and he'd done everything but put up a sign." },
  },
  thanked: {
    halves: {
      chapel: { title: "The mason's bill", text: "'To cutting four names on the lintel. To leaving room for a fifth: no charge. To being asked on three occasions whether I thought the room was large enough: no charge. To carrying one statue in at the back, wet.'\n\nThe fifth will have been my uncle's, I thought. They meant to put him with the others who had crossed them." },
      marsh: { title: "What the bowl-minder heard", text: "'The reeds have been saying a new thing all this month, in a gentleman's voice. \"Please. Please, do sit down. You're too kind.\" And then a noise like a great many people clapping, but made with water.'\n\nSome actor, I thought. One forgets that they used to have a summer theatre." },
    },
    together: { title: "Room for a fifth", text: "It wasn't an actor, and it wasn't for my uncle that they'd left the space. He'd come out here where nobody could see him, of an evening, and practised. The marsh had clapped, because he'd shown it how. He was going to bring the sea up over all of us, and he was worried about whether the room on the lintel would be large enough." },
  },
};

const FATE: Record<FateId, SplitEvidence> = {
  gate: {
    halves: {
      marsh: { title: "What the reeds say now", text: "Somebody has been keeping a tally here on a post. 'It has left off talking. It says numbers. It got to three hundred thousand this morning, one after another, very careful. I can't think who's been teaching it.'\n\nIt copies. It must have heard some clerk at his accounts." },
      wreck: { title: "In with the ship's papers", text: "'At anchor, waiting for the light. All hands kept awake by a man up on the hill calling the soundings. 90,112. 90,113. The mate says that there's nothing on this coast so deep. He has a good clear voice, but he sounds as if he would like to stop.'\n\nSome trick of the fog." },
    },
    together: { title: "The same sum", text: "Ninety thousand on the night they sailed, and three hundred thousand by the time it had got to the marsh. It's one count, and nobody has been teaching it. Someone is up there in the light, on the hill, saying a number every second or so, because he has to have something to hold on to. {hierophant} isn't dead. I almost wish that I'd not put the two together." },
  },
  drowned: {
    halves: {
      marsh: { title: "An order, not collected", text: "'One shroud, gentleman's, large. Wanted by Wednesday the 18th without fail. Paid for. Not called for after all, the family having found that they could manage. Will do for someone else.'\n\nThe 18th was the day before the ceremony. Whoever it was must have got better." },
      wreck: { title: "In with the ship's papers", text: "'My dear sister, we are coming away, and I'll tell you why. He gave out the hymn himself, and when he turned his head to do it, I saw that his collar was pinned to him. To him, Hetty. I looked round at the others and not one of them would look at me.'\n\nI've known men who couldn't manage a collar stud." },
    },
    together: { title: "They found that they could manage", text: "Nobody got better. They had ordered him a shroud for the Wednesday, and then somebody had said that the thing couldn't go on without him, and that he need only stand there. So they pinned his collar on. {hierophant} had been dead for a day when he gave out the hymn. I should like to know who it was that opened his mouth." },
  },
  walking: {
    halves: {
      marsh: { title: "The bowl", text: "'Someone's been drinking out of the bowl, and I don't mean It. He wipes the rim afterwards, and sets it back straight. He's been sitting on the step. There is a print of a bare foot, and then a space where there ought to be another.'\n\nA tramp, with one shoe on." },
      wreck: { title: "In with the ship's papers", text: "'An old gentleman came alongside after dark, on foot, which I'll not go into. Most civil. He asked whether this was the chapel. I told him it was a ship. He said he was so sorry, and would we be good enough to say if he came by that he was looking for himself. Left one slipper. H. M. on the sole.'\n\nSleepwalker, somebody's put." },
    },
    together: { title: "Looking for himself", text: "One slipper on the ship and one bare foot in the marsh. I had made two men out of it, a tramp and a sleepwalker, and there's only the one. H. M. {hierophant} got out. He's been going from place to place at dusk ever since, wiping the rim of the cup, asking everybody he meets if this is the chapel. He doesn't know that it's over. I don't think that anybody's had the heart." },
  },
  cellar: {
    halves: {
      marsh: { title: "A track in the reeds", text: "It comes down from the hill, very low and wide. A thing on its belly, I thought, and I held my breath. It goes as far as the cart road. After that there aren't any more marks but wheels, and beside the wheels somebody's sensible shoes.\n\nSo one of the creatures got as far as that, and somebody took it away and buried it." },
      wreck: { title: "In with the ship's papers", text: "'Sold out of the medicine chest, to a person from the shore who'd not give a name: lint, boracic, and all of the eye bandage. They asked how often it ought to be changed. I said it depended on the eye. They said, \"Both.\"'\n\nSomebody has been unlucky with a firework." },
    },
    together: { title: "Sensible shoes", text: "It wasn't a creature that came down through the reeds on its hands and knees, and it was not buried. Somebody met it at the road with a handcart, and then went all the way down to a wreck, at night, to buy bandages for both of its eyes. {hierophant} is in somebody's cellar. I know every pair of shoes on this island by now, and I find that I'd rather not look." },
  },
  sea: {
    halves: {
      marsh: { title: "In the bottom of the bowl", text: "One gold collar stud, one signet ring with an M on it, and a card, printed, with a line added in pencil. 'With compliments. I shall have no further use for these.'\n\nAn offering, then, from one of the family, and rather a cheap one." },
      wreck: { title: "In with the ship's papers", text: "'Quarter past two. The lookout reported a man overboard, and it was nobody of ours. Elderly, stout, no clothes. Swimming strongly OUT. We threw him a line. He lifted his hand as you'd lift a hat, and wished us a very good evening. I have not logged it.'\n\nPeople do strange things in a fright." },
    },
    together: { title: "No further use", text: "He wasn't frightened, and it was not an offering. He'd stood at the edge of the marsh and taken off his collar stud, and his ring, and left a card, as one would on giving up a set of rooms. Then he had gone down to the water. {hierophant} got precisely what he'd asked for. What he left standing in the gate must be whatever it was that he couldn't take with him." },
  },
};

const MOTIVE: Record<MotiveId, SplitEvidence> = {
  fear: {
    halves: {
      wreck: { title: "In with the family's things", text: "'...because they'll leave them on our step next. You know how it's done. If there's anyone they want a word with, they put the children's shoes out, wet. There were three pairs on the shore road last week, all on the one step, and after that they had everything that they wanted to know.'\n\nIt doesn't say whose step." },
      light: { title: "Written in the back of the log", text: "October 4th. The {betrayerTrade} came up to ask if three children could sleep here a week or two, in the lamp room, with the door locked. I said I'd got no beds. I was told that they could stand.\n\nIt was a joke, I dare say. I've been thinking about it, though." },
    },
    together: { title: "Three pairs", text: "Three pairs of wet shoes on one step on the shore road, and the same week somebody climbing up to the light to ask if three children could be locked in. There were no beds. So there was only one other thing left to give the chapel. It was {betrayer}. I keep thinking that if he'd had a mattress or two, my uncle might be alive." },
  },
  faith: {
    halves: {
      wreck: { title: "In with the family's things", text: "'Hymn books, fifty-one. There are only fifty of us. The odd one's new. Somebody has sat on it, and bent the corners, so that it won't be noticed among the rest.'\n\nThey'll have had a spare." },
      light: { title: "Written in the back of the log", text: "Sundays. There's one who stands in the lane by the chapel with a lantern, outside, all through the service. I can see it from up here. I took it for a watchman until it rained. A watchman would've gone in.\n\n(Later:) It is the {betrayerTrade}. The lantern sways a bit, in the hymns." },
    },
    together: { title: "Fifty-one", text: "The book wasn't spare. It belonged to whoever had stood out in the lane all year with a lantern, swaying a bit; and at some time in October somebody opened the door and said, you'd better come in. It was {betrayer}. One doesn't get asked in for nothing. They would have been kind about it, too. They'd have said, is there anything that you'd like to tell us?" },
  },
  money: {
    halves: {
      wreck: { title: "In with the family's things", text: "'The box is five hundred and fifty short, and I know where it went, because I counted it out myself. Paid away for news. The best news that we ever bought, they said. Well, it has bought us this.'\n\nSome tip about a horse, I thought, or about the price of fish." },
      light: { title: "Written in the back of the log", text: "October 7th. The {betrayerTrade} stopped to ask me what it costs to send five hundred and fifty dollars by post, and is it safe. I said I'd never had occasion to find out. We both laughed.\n\nI expect that somebody's aunt has died." },
    },
    together: { title: "Five hundred and fifty", text: "It wasn't a horse, and nobody had lost an aunt. It's the same money. It was counted out of the family's box for news, and the next day it was on its way to the mainland by post, and in between it had been in the pocket of {betrayer}. I looked up the price of the postage. It would have been registered. A dollar forty." },
  },
  love: {
    halves: {
      wreck: { title: "In with the family's things", text: "'I said that it was cruel. You don't tell a person that. They went and said to that poor soul who sits on the slip, when it's done there won't be any up or down, it'll all be one floor, you could just walk through and say good morning. I never saw a face like it.'\n\nIt doesn't say whose." },
      light: { title: "Written in the back of the log", text: "August. There's a flask left on the slip again, and two cups. One's been drunk out of. The other is full to the brim, with sea water. The name of the {betrayerTrade} is on the lid. I'll drop it in when I'm passing.\n\nCourting, at that age! I was glad to see it." },
    },
    together: { title: "Two cups", text: "It was courting, of a kind. One of them drank the tea, and the other one couldn't, any longer, but had the cup filled to be polite. Then somebody from the chapel came along and said that it could all be one floor. It was {betrayer}. I've been angry with whoever did it since I got here. I had the words ready. I'll have to think of some others." },
  },
  blood: {
    halves: {
      wreck: { title: "In with the family's things", text: "'Cousins to be told this winter that their time has come.' There are six names, and five have been ticked. The other has been cut out of the sheet with nail scissors. In the margin: 'Won't have it that they're a cousin. Will want careful handling. Has something that we could use.'\n\nEvery family has one who doesn't answer letters." },
      light: { title: "Written in the back of the log", text: "October 2nd. The lamp went over somebody bathing off the rocks, at two in the morning, in that sea. I knew the walk. It was the {betrayerTrade}. In to the neck, and then all the way in, and I counted to four hundred.\n\nVery fit, that sort of person. Cold baths." },
    },
    together: { title: "The one who had been cut out", text: "One name had been cut out of a list of cousins, and somebody went in off the rocks at two in the morning to see if it was true. Four hundred is nearly seven minutes. So then they knew, and they knew that it'd be this winter. It was {betrayer}. The chapel had only to say that there would be someone to hold the door. I can see how one might give a good deal for that." },
  },
};

export const SPLIT_EVIDENCE: Record<SplitTopic, Readonly<Record<string, SplitEvidence>>> = { spoiling: SPOILING, want: WANT, fate: FATE, motive: MOTIVE };
