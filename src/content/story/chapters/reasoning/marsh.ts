/** How each puzzle of the marsh is to be reasoned out. See light.ts, and PuzzleVersion in ../variantTypes.ts for the slots. */
import type { PuzzleVersion } from '../variantTypes';

export const MARSH_REASONING = {
  speakers: [
    {
      flaw: 'swapped', at: 2,
      written: "The four oldest came in this order, as far as the families can tell me. First it had {said1}. After that it had {said2}. Then, in the winter, it had {said3}. {Said4} came last. Two of the families are at law, and each of them says that theirs was the sooner.",
      seen: "He'd put the year in the corner of each card, and then the damp got in. Two can still be read. The card for {true2} says 1938. The card for {true3} says 1941.",
      trap: "You pin them up as his note has them. The first is right, you think, and so is the last. In the middle it has learned to answer before it had learned to ask. There's a draught, and somebody at the window says 'Mind the step,' and there's nobody at the window.",
      hints: ["Two of the families didn't agree, and my uncle wrote down what he was told. The cards may be less inclined to argue.", "Two of the cards have a year on them, and his note has those two the other way about. The other two nobody disputes."],
    },
    {
      flaw: 'backwards',
      written: "I have been to see the families of the four oldest. It took me the whole of a Sunday. First it was {said1}, and then {said2}. After dinner I went on to {said3}, and so home by {said4}. I mean, of course, to the people that they left.",
      seen: "There's a rule that he had made himself, written up over the cards. 'Go first where it's freshest. The old griefs have learned to wait. Start with the last that it took, and work back.'",
      trap: "You pin them up in the order that he went. Put like that it gets stupider every year, and it isn't stupid. There's a draught, and somebody at the window says 'Mind the step,' and there's nobody at the window.",
      hints: ["The note tells me the order that my uncle went visiting in. It needn't be the order that they died in. He'd have had a reason for it.", "He called first on the newest loss, and last on the oldest. So the marsh learned from them the other way about."],
    },
  ],
  sleep: [
    {
      flaw: 'scattered', names: [3, 4, 2, 1], rules: { written: [[2, 3], [3, 4]], other: [[1, 2]] },
      written: "Sit down, for a start. There's {said1}, and there's {said2}, and {said3}, and there's {said4}. It won't take any notice of {true3} until it has had {true2}. And {true4}, that's the very last, when it's going off, and then you come away on tiptoe.",
      heard: { from: 'nurse', text: "You'd always know when Miss Peaslee was there, for she always began the same way. {true1}, that was how it started. It would go quiet right across the marsh, to listen." },
      trap: "It joins in. It does it in nine voices, all together, and louder, with its best sentences, to show you what it can do. You'd gone through them as she lists them, and she was only counting on her fingers.",
      hints: ["Miss Peaslee says what there is to do, and some of what must wait for what. {nurse} used to listen to her from across the marsh.", "{nurse} knows how it began. The letter says what comes after what, and which is the very last. That's enough for all four."],
    },
    {
      flaw: 'swapped', at: 2,
      written: "Sit down, for a start. Then it's {said1}. Then {said2}. After that you do {said3}, and by then it'll be going off. And {said4} is the very last, and come away on tiptoe. I've changed two of them round this winter, as it's growing up. You'll find it on the stool.",
      seen: "There's a paper gummed to the underside of the stool, in the same hand as the letter. The damp has had most of it. '...and NOT the old way any more. It must have {true2} before {true3}, or it frets...'",
      trap: "It listens, for a while. Then it begins to fidget, about halfway through, and the whole marsh slops from side to side. 'Not the old way,' it says, in a woman's voice, very kindly. It's what she must have said to it herself.",
      hints: ["She says that she changed two of them round, and she says where to look.", "The paper on the stool has two of the four, the other way about from the letter. It's the ones in the middle that she'd changed."],
    },
  ],
  sorting: [
    {
      flaw: 'backwards',
      written: "This is how you pack the bag, and I'll not tell you twice. {Said1} goes in, right to the bottom. On that you put what there is for {said2}. Then it's {said3}. And {said4} goes in on top of the lot, and you do up the strap.",
      seen: "The old postman's bag is here too, hung on a nail. It's as deep and as narrow as a boot. You couldn't get at anything in it but what was on the top. He'd have had to pack it with some thought.",
      trap: "You sort them in the order that they're packed. That would have had him up to the armpit in that bag at his first gate, in the rain, with the geese coming. You can feel the disapproval coming up out of the sack.",
      hints: ["The old man tells the relief how to pack the bag. He doesn't say in so many words where one goes first.", "What goes in last is on the top, and it comes out first. So the last house in the letter is the first on the round."],
    },
    {
      flaw: 'stranger', at: 3,
      written: "You come in by the hard. First is {said1}, and he'll talk. Then you go on to {said2}. Then it's {said3}, and you'll want to have peppermints on you. Last there's {said4}, and that's you done.\n\n(Altered 1930. They've moved one of the boxes. I have told the office, and the office has told me that it's been noted.)",
      seen: "The four that are newer than the rest have been written by people who had reason to know. You hold them up to the light, one by one, and spell out what is left of the ink. {used}. Nothing in all the sack is as late as that for {odd}.",
      trap: "You sort them as the round is written, and you're left with a letter in your hand, and an empty place on the floor with nothing to go in it. They'd moved one of the boxes. It had been noted.",
      hints: ["They moved one of the boxes, and he doesn't say which. The newest letters would have been sent to where the boxes really were.", "Three of the places on the round have a letter. One hasn't, and there's a letter for somewhere that the round leaves out. The one box was moved to the other."],
    },
  ],
  cairns: [
    {
      flaw: 'stranger', at: 2,
      written: "From the hard you go to {said1}. Then {said2}. Then strike out for {said3}, though it looks to be the wrong way. {Said4} brings you out on the green.\n\nThere is one more, that only goes to the pub. I should say that I had been to the pub, when I wrote this up.",
      seen: "You feel each of them over. The road is older than the village, and its markers have been cut deep, by somebody with time to spare: {used}. The other's a good deal newer, and shallow, and there's a ring on the top of it where people have put down a glass.",
      trap: "You go by the survey, and at the second marker the wall takes you off to the left. After forty yards there's a glow, and a burst of singing, and a smell of beer coming up through three fathoms of water. You feel your way to the beginning again.",
      hints: ["The surveyor owns up to where he'd been that evening. One of his markers may be the wrong one. I can feel them for myself.", "Four of the markers are old and deep. The survey has one that isn't, and leaves out one that is. I should put the old one in where he has the new."],
    },
    {
      flaw: 'backwards',
      written: "I took them coming home. I had walked out by the fields, and had supper there. So, from the green, there's {said1}. Then {said2}. Then strike out for {said3}, though it looks to be the wrong way. {Said4} brings you out on the hard, with your boots full.",
      seen: "You're on the hard now, with your back to the land. You put down your hand into the water for the first of them, where the wall begins. It's quite close. You can make it out with your fingers: {true1}.",
      trap: "You try for the first that the survey names, and it isn't here. It's at the far end, beside the green, and you go in to the thigh looking for it. Something takes hold of your boot, quite gently, and sets it back on the wall for you.",
      hints: ["I ought to look at which way the surveyor was going, and at which end of the road I'm standing.", "He measured it from the green to the hard. I want to go from the hard to the green. The one that he comes to last is the one that's under my hand."],
    },
  ],
  basket: [
    {
      flaw: 'swapped', at: 1,
      written: "Put in {said1}, before anything. Next time it's {said2}. After it you send down {said3}, if there are any. And with the last you send {said4}, because somebody will be wanting it, and won't say. I've put this as it ought to be done. What I do myself is my own affair.",
      heard: { from: 'dancer', text: "My mother wrote it all out very proper, but she never kept to it herself. It was {true1} that she'd send down first of all. {true2} could wait till after, she said, for that was only manners." },
      trap: "It comes back up with everything still in it, tidied. There's a note this time, in pencil, on the back of a seed packet. 'WE ARE NOT COMPANY,' it says. 'Your mother never stood on ceremony.'",
      hints: ["She wrote down how it ought to be done, and she did it otherwise. {dancer} used to go with her.", "{dancer} remembers which of two things went down first, and the rules have them the other way about. The rest of the rules she must have kept."],
    },
    {
      flaw: 'scattered', names: [2, 4, 1, 3], rules: { written: [[2, 3], [3, 4]], other: [[1, 2]] },
      written: "Have it all by you before you begin: {said1}, {said2}, {said3}, {said4}. One at a time, and wait for the basket. Never send {true3} until they've had {true2}, or they'll think that you're after something. With the very last you send {true4}. Somebody will be wanting it, and won't say.",
      seen: "There are pigeonholes in the box, and the wood in front of one of them has been worn right down by people reaching for it before they'd so much as sat down. It's the one for {true1}.",
      trap: "It comes back up with everything still in it, tidied. You'd sent it down as she says to have it ready. One lace curtain, thirty feet down, falls back into place. You were laying things out. You weren't calling.",
      hints: ["The rules begin with what to have by you. That isn't what to send first. The box has been used by people who knew.", "The box shows me what they always reached for first. The rules say what must wait for what, and what goes with the last basket."],
    },
  ],
  round: [
    {
      flaw: 'swapped', at: 2,
      written: "We set the clock by him. At seven he goes to look at {said1}. Quarter past, it's {said2}. Half past, it's {said3}. And by a quarter to eight he's at {said4}, and he'd stay all day if he had not got to come in here and say 'Good morning.' (That's what the lad has put down. The lad was on the step with a girl for the middle part of it.)",
      seen: "It's early yet. You wait in his place, and you look. {True2} is all over and done with in five minutes, and the curtain's drawn again. It's only after that that there's anything to see of {true3}.",
      trap: "It doesn't fit. You're at the right window to begin with, and then there are two in a row where all that you see is somebody's back. He'd have been late, and he's never been late. The lad had his mind on something else.",
      hints: ["The boy from the shop wasn't attending in the middle. I'm standing where Mr. Reed stands, and I can look for myself.", "One of these things is over before another begins, and the shop has them the other way about. The first and the last the boy had seen for himself."],
    },
    {
      flaw: 'stranger', at: 1,
      written: "We set the clock by him. At seven he goes to look at {said1}. Quarter past, it's {said2}. Half past, it's {said3}. And by a quarter to eight he's at {said4}, and he'd stay all day if he had not got to come in here and say 'Good morning.' (Something gave him a fright at the first one, in August, and he's gone somewhere else to begin with ever since. The clock hasn't been right.)",
      seen: "He's worn the grass away in four places, wherever he can see in without being seen. You try them one after another. {used}. There's a fifth place, where he might have stood once, and the grass has grown up in it.",
      trap: "You start where the shop has him start, and the grass there is up to your knees. Nobody's stood in it since the summer. He'd be late, by the time that you had got yourself round to the next. He's never been late.",
      hints: ["He had a fright in August, and the shop doesn't know where he goes now to begin with. The grass would show it.", "He's worn four places in the grass. The shop's list has three of those, and one that has grown over. The fourth must be where he starts now."],
    },
  ],
  case: [
    {
      flaw: 'backwards',
      written: "If you should find his case, there's something for him under the lining that he won't know about. I packed it, so I can tell you. I put in {said1} first, on top of the lining. Then I put in {said2}. Then it was {said3}. Then {said4}, and I sat on the lid. Take them out, and press down in the corner.",
      seen: "The trays sit one upon another, as neat as plates, and they've each got a little brass catch that's held down by the one above it. There's no getting at the bottom of it in a hurry.",
      trap: "It jams. You had gone for the first that she names, and it's underneath all the others. Behind you a pleasant voice says, 'I never could get it to go any further, either,' and you turn, and there's nobody, but the reeds are moving.",
      hints: ["She says how she packed it. I'm not packing it.", "What she put in last is on the top, and has to come out first. I ought to go up her list from the bottom."],
    },
    {
      flaw: 'swapped', at: 3,
      written: "If you should find his case, there's something for him under the lining that he won't know about. You take out {said1}. Then {said2}. Then it's {said3}. {Said4} last of all, and you press down in the corner. I'm nearly sure. He was always changing it about to please the customers.",
      heard: { from: 'widow', text: "The traveller had that case open on my kitchen table. He'd a way of doing it. {true3} had to come out before he'd show you {true4}, and he made a face, as if that was the best of all." },
      trap: "It jams at the third. Behind you a pleasant voice says, 'I never could get it to go any further, either,' and you turn, and there's nobody, but the reeds are moving. He was always changing it about, she says.",
      hints: ["His wife was only nearly sure. {widow} had seen him do it, at a kitchen table.", "{widow} remembers the end of his performance, and which of two things came out before the other. The letter has those two the other way about."],
    },
  ],
  manners: [
    {
      flaw: 'swapped', at: 1,
      written: "It has learned to be called on, and it goes: {said1}, then {said2}, {said3}, and {said4}. Do it in that order. Do NOT ask it where it comes from. (We had it so in '49. It has been going out a good deal since, and may have picked up better manners than ours.)",
      seen: "He's a little nervous, you think. He's going over it to himself under his breath, as people do outside a door. You can just catch it. First it's {true1}, and only then {true2}. After that he loses his place.",
      trap: "He turns his head rather too far. 'Oh,' says Mr. Reed. 'Is that how you do it at home?' He's not offended. But you've begun with the wrong foot, and he can't think how to go on from there. 'Begin again?' he says.",
      hints: ["The chapel wrote that down in 1949, and he's been to a great many houses since. He's practising. I might listen.", "He says the first two under his breath, and they're the other way round from the paper. I don't suppose that he has changed how one leaves."],
    },
    {
      flaw: 'stranger', at: 2,
      written: "It has learned to be called on, and it goes: {said1}, then {said2}, {said3}, and {said4}. Do it in that order. We have found that it's the second of these that gets rid of it, for days at a time, if you want the road clear.",
      seen: "He has a card in his top pocket, and he looks at it when he thinks that you aren't looking. It's written very large. It has only four things on it, as far as you can make out, and he hasn't got them in any order: {used}.",
      trap: "For a second there is nothing on the front of his head at all. Then he gives a cough, and it comes back. He's shaking. The chapel had wanted him got rid of, you think, and they'd found out how. 'Begin again?' says Mr. Reed. 'I'd so much rather that we began again.'",
      hints: ["The chapel's paper is about how to get rid of him. I don't want to be rid of him. He has something written down himself.", "There are four things on his card. The chapel has one that isn't there, and it's the one that hurts. What he has instead should go in its place."],
    },
  ],
} as const satisfies Record<string, readonly PuzzleVersion[]>;
