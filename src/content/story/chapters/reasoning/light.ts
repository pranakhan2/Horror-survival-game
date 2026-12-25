/**
 * How each puzzle of the lighthouse is to be reasoned out: what the papers have wrong, what shows it, and what comes of
 * believing them. See PuzzleVersion in ../variantTypes.ts for the slots.
 */
import type { PuzzleVersion } from '../variantTypes';

export const LIGHT_REASONING = {
  question: [
    {
      flaw: 'late', at: 2,
      written: "I have to wait until Mother has gone down stairs, so they have allways begun. First I see {said1}. Then it is {said2}. Then it is {said3}. Then it all goes round again, and some times there is a long dark bit and the lighthouse does its flash.",
      seen: "The fog takes most of it. But twice, while you're sitting there, you see the long dark gap come to an end, and both times what ends it is {true1}.",
      trap: "You set it out as the copybook has it, and watch it come round. Your row is right, and it is in the wrong place. The long gap falls in the middle of it, like a breath taken halfway through a word.",
      hints: ["I ought to look at the reef itself, and not only at the copybook. The question must begin somewhere.", "The boy came to his window late, and wrote down what he saw from then on. From here I can see which light comes straight after the gap. His row may be right if I begin it there, and go round."],
    },
    {
      flaw: 'swapped', at: 1,
      written: "First there is {said1}. Then it is {said2}. Then it is {said3}, and then they wait. Then the lighthouse gives them there answer and they stop.\n\n(In red ink: 'Philip, you still write your d as a b. Do check which way round things go.')",
      seen: "Whoever set out the pebbles was careful about one thing. There is a line scratched on the stone, with an arrow on it, and it runs from {true1} to {true2}.",
      trap: "You set it out as the copybook has it. The reef goes through it again, and the end of it matches, and the beginning doesn't. You think of a small boy who can't tell a b from a d.",
      hints: ["The boy's teacher didn't trust him to say which way round things went. I might look at what the other watcher left on this stone.", "The copybook gives me three, in order. The arrow scratched here joins two of them, and it points the other way from the copybook. I think he turned those two about."],
    },
  ],
  mistake: [
    {
      flaw: 'stranger', at: 2,
      written: "I ought to have sent them the usual. I wasn't looking at my hands. I had my head round to the hill, and I've had to work out since what it must have been. I believe that I sent {said1}, and then {said2}, and then, God forgive me, {said3}. I learned all of those by watching. I never meant to use them.",
      seen: "He had gone over it here afterwards, to find out what he'd done. The dust is off the plate at three of the words: {used}. The other two are furred over, and haven't been touched in years.",
      trap: "You do it as his letter has it. The little bulb blinks out something that he can't have said, because your own finger has had to go through the dust to reach the middle word of it.",
      hints: ["He says himself that he wasn't looking at his hands. The dust on this plate was.", "The letter gives three words in order, but one of them is still under the dust here. If I put in its place the word that has been touched and that he doesn't mention, I shall have what he said."],
    },
    {
      flaw: 'backwards',
      written: "I ought to have sent them the usual. I have gone over and over it since, and this is how it comes to me. There's {said1}. There's {said2}. There is, God forgive me, {said3}. I learned all of those by watching. I never meant to use them.",
      heard: { from: 'neighbour', text: "The keeper told me it wouldn't come to mind forwards, that night. 'I can only get at it from the end,' he said, 'like a man going back along a road for his glove.'" },
      trap: "You do it as his letter has it. It comes out like somebody walking backwards out of a room. You can hear that it's the right three words. He'd have said the last of them first.",
      hints: ["The keeper wrote his letter in a bad way. {neighbour} spoke to him afterwards, and might be worth listening to again.", "The letter has the three words. {neighbour} says how he came by them: from the end, going back. I ought to turn the letter round."],
    },
  ],
  flashes: [
    {
      flaw: 'backwards',
      written: "I have left the pegs written down, for when my hands go. Going along the plate from the window to the stair, it's {said1}, {said2}, {said3}, {said4}. It means 'Not yet.'",
      seen: "There's an arrow cut in the brass, very worn, to show which way the row is read. It goes from the stair to the window.",
      trap: "You set the pegs as he has written them, and try it once with your hand over the glass. Beyond the reef a light comes on, very quickly, like somebody sitting up. It's the keeper's answer, back to front. You have said 'Yet. Not.' You pull the pegs out again.",
      hints: ["He wrote down where the pegs go. The machine must say somewhere which of them falls first.", "In the log he goes along the plate from the window to the stair. The arrow on the plate goes from the stair to the window. The last that he names must be the first to fall."],
    },
    {
      flaw: 'late', at: 3,
      written: "Don't ask me where it starts. I've done it so long that it goes round and round in my head like a hymn, and I come in anywhere. {Said1}, {said2}, {said3}, {said4}, and so on until they're satisfied. It means 'Not yet.'",
      seen: "One peg-hole at the end of the row has been ringed with a dab of white paint, long ago, for a beginner. Beside it is scratched a sign for one of the four movements. It is {true1}.",
      trap: "You set the pegs as he has written them, and try it once with your hand over the glass. Beyond the reef a light comes on, and waits. It's like hearing a man say grace from the middle. All of it is there, and it isn't grace. You pull the pegs out again.",
      hints: ["The keeper says plainly that he doesn't know where it starts. He was a beginner once, and somebody must have shown him.", "The log has the four, going round. The paint and the scratch on this plate say which was shown him as the first. I should start the round from there."],
    },
  ],
  letters: [
    {
      flaw: 'swapped', at: 2,
      written: "The first was the one about {said1}. Then we all had {said2}. Next was {said3}, which made me laugh, and last of all the one about {said4}. After that they stopped. I put it down from memory, at Christmas, and I had been at the sherry.",
      seen: "You read them for anything that might tell you. In the one about {true3} she says, 'as I told you in my last,' and what she had told them in her last was all about {true2}.",
      trap: "You read them as the postmistress has them. It very nearly goes. But in the middle Alma answers a question that nobody has asked her yet, and then in the next letter they ask it.",
      hints: ["The postmistress wrote her list from memory. The letters themselves may know better.", "One of these letters speaks of the one before it. The daybook has those two the other way about. The rest of the daybook I have no reason to doubt."],
    },
    {
      flaw: 'backwards',
      written: "I made a note of each and put it on the spike, as I do with everything. I've just been down the spike from the top. It goes {said1}, then {said2}, then {said3}, and at the bottom {said4}.",
      seen: "She'd begun in a clear round hand. In the one about {true4} it has got so large that there are only three words to a line, and the paper has been wet.",
      trap: "You read them as the postmistress has them, and you watch a woman get better. Her writing mends. She stops hearing him on the stairs. By the end of it she's homesick. You would give a good deal for it to have gone that way.",
      hints: ["A spike is a queer sort of filing. I should think about which paper would be on the top of it. And I might look at Alma's writing.", "What goes on to a spike last is the first that you come to. The daybook goes down from the top. Alma's hand is at its worst in the letter that the daybook puts first."],
    },
  ],
  knocks: [
    {
      flaw: 'swapped', at: 1,
      written: "So first I {said1}, and then I {said2}, and then I {said3}, and by then she's ready for me. That's how it was to begin with. She's had me change it since, for her nerves, and I forget that I wrote it down.",
      seen: "Low down on the paper, where a man would write who had a tray in his other hand, there's a line in pencil. 'I'm not to {true2} until I {true1}. She was quite sharp about it.'",
      trap: "You do it as it stands in the housekeeping book. On the other side a chair creaks, as if somebody had started to get up. Then there's a sigh. He used to do it so. It was years ago, before she asked him not to.",
      hints: ["The book was written early on, and he says that she had him change it. He may have made himself a note of it, near the door.", "The book has three things in order. The pencil by the wall says that one of them must wait for another. I need only change those two about."],
    },
    {
      flaw: 'scattered', names: [3, 2, 1], rules: { written: [[2, 3]], other: [[1, 2]] },
      written: "It's three things, and she knows me by them. I {said1}. I {said2}. I {said3}. I wouldn't {true3} before I {true2}, that would be like walking in on a person. She'll not have it hurried, either.",
      seen: "Low down on the paper there's a mark that eleven years of him have made, at the place where he always began. Beside it, very small, is a note that he had made for himself. 'First I {true1}. Then I WAIT.'",
      trap: "You do the three things as they come in the housekeeping book. There's silence, and then a step, going away from the wall. He'd only been making a list. He wasn't telling anybody the order of it.",
      hints: ["The book names three things, but I don't think it means to say in what order. The wall itself has worn where he began.", "The mark on the wall tells me what was first. The book tells me which of the other two he'd never do before the other. That's all three."],
    },
  ],
  evening: [
    {
      flaw: 'stranger', at: 3,
      written: "First there's {said1}. Then he sees to {said2}. Then it's {said3}, and at the very end {said4}, and he sits with me until it gets light. At least it was so when I began this letter, and that was in the spring. We've given up one of them since, and found another that suits us better.",
      seen: "There is salt over everything, eleven years of it, like a frost. But you can see where a man's hand has gone through it every evening, and at the end there were four things that he saw to: {used}.",
      trap: "You do it as her letter has it. It is somebody's evening, but it isn't the last one. One of the things that you've touched had salt on it a quarter of an inch thick, and now there are your fingers in it.",
      hints: ["She says in the letter that they gave up one thing and found another. The salt in here ought to show which.", "The letter has four things in order. The salt has four that were touched. The one that's only in the letter was given up, and the one that's only in the salt took its place."],
    },
    {
      flaw: 'late', at: 2,
      written: "I've generally dropped off, and what wakes me is {said1}. Then he sees to {said2}. After that it's {said3}, and he sits with me until it gets light. He says there's {said4} to be done as well, and I say I'll take his word for it. I have never once been awake for it.",
      seen: "He had pinned a list for himself inside the door, and the damp has had all of it but the top line. 'BEFORE ANYTHING,' it says, and then something about {true1}.",
      trap: "You do it as her letter has it, with the one that she never saw left until the end. Nothing stirs. If she was awake from then until morning, you think, she would have seen what came at the end.",
      hints: ["There is one thing in her letter that she never saw him do. I ought to ask myself when she was asleep.", "She was awake from when he woke her until it got light. So what she never saw came before that. The list on the door says the same, what there is left of it."],
    },
  ],
  scraps: [
    {
      flaw: 'stranger', at: 4,
      written: "It began with {said1}. Then came {said2}. Then there was {said3}, that I didn't care for at all, and it finished with {said4}. That's how I tell it, anyhow. I've told it a good many times, and a story wants an ending.",
      seen: "Four of the snippets have gone the same brown as each other: {used}. The fifth is still quite white. It's from some other day, and he must have put it in later.",
      trap: "You lay them out as his notebook has it. It reads very well, and the last piece is the wrong colour. He'd found a better ending somewhere, and he had gone and got it.",
      hints: ["The boatman liked a story to have an ending. I ought to look hard at the paper that these are printed on.", "Four of them have aged together, and one is new. His notebook has the new one in it. Whichever of the brown ones he leaves out must belong where he put it."],
    },
    {
      flaw: 'swapped', at: 3,
      written: "It began with {said1}. Then came {said2}. Then there was {said3}, that I didn't care for at all, and it finished with {said4}. My wife says it was never that way round at the end, but she wasn't in the boat.",
      seen: "He'd cut them with pinking scissors, and you try the edges. Most are too worn to say. But the bottom of the one about {true3} goes into the top of the one about {true4} like teeth.",
      trap: "You lay them out as his notebook has it. The first two sit well enough. After that the cut edges don't meet, and you can see daylight between them. His wife had been right.",
      hints: ["His wife says that he has the end of it wrong. The cut edges can't be mistaken about that.", "The notebook puts them all in order. Two of the edges fit, and by the notebook they'd be the other way about. It's the last two that he turned round."],
    },
  ],
  dials: [
    {
      flaw: 'backwards',
      written: "(In pencil:) They won't tell you the order. I've had it out of the thing by trial and error, at the cost of a good pair of trousers. I have chalked it up over the flaps, left to right: {said1}, {said2}, {said3}, {said4}. Leave the other one alone. It doesn't like to be told about that one.",
      seen: "The chalk marks have been rubbed away. Above where they were there's a brass plate, with the tape creeping past under it from right to left. ENTER AS THE TAPE RUNS, it says.",
      trap: "You enter them from left to right, as you'd read a page. The flaps all spring back up together. The tape gives a jerk to the left, and prints: OTHER END.",
      hints: ["The observer says where he chalked the readings, not which one goes in first. The machine has a plate on it.", "He wrote them left to right. The tape runs from right to left, and the plate says to do as the tape does. I should begin at the end of his list."],
    },
    {
      flaw: 'stranger', at: 2,
      written: "(In pencil:) They won't tell you the order. I've had it out of the thing by trial and error, at the cost of a good pair of trousers. It wants {said1} first, always. Then {said2}. {Said3} next, which makes no sense to me, but I only work here. {Said4} last. Leave the other one alone.\n\n(This was the summer of '31. It has its moods.)",
      heard: { from: 'gambler', text: "The observer told me that it had turned against one of its own dials. It wouldn't be told about {odd} any more. He had to give it {right} instead, and it's been good as gold since." },
      trap: "You do it as the instructions have it. The flaps spring back up. The tape gives a jerk, and prints: WE DO NOT SPEAK OF THAT NOW. It seems to be the second reading that has upset it.",
      hints: ["That pencil note is from 1931. {gambler} knew the observer a good deal later than that.", "The instructions give the four readings in order. {gambler} says that one was given up and another put in its place. I should do as the instructions say, with that one changed."],
    },
  ],
  asking: [
    {
      flaw: 'swapped', at: 1,
      written: "5. Enquiry is by means of the brass slugs. They are to be offered in the following order: {said1}; {said2}; {said3}; {said4}.\n\n(In another hand: 'As typed. The typist had been up here to ask it something herself, the same afternoon, and was not attending.')",
      seen: "The brass has worn where one slug is always set down against another. Two of them have rubbed a groove in each other. By the wear, {true1} has stood in front of {true2} for fifty years.",
      trap: "You set them out as the page has it. It prints, one letter at a time, as if it were being patient: YOU HAVE BEEN TALKING TO THE TYPIST. BEGIN AGAIN. YOU BEGAN BADLY. The brass words slide back into the tray.",
      hints: ["The page was typed by somebody with her mind on something else. The slugs have been handled by people who got their answer.", "The page gives all four. Two of the slugs have worn against each other, and they've worn the opposite way about from the page. The mistake is in the first two."],
    },
    {
      flaw: 'scattered', names: [3, 1, 4, 2], rules: { written: [[2, 3], [3, 4]], other: [[1, 2]] },
      written: "5. Enquiry is by means of the brass slugs, viz. {said1}, {said2}, {said3} and {said4}. The Department is not at liberty to state the order. Observers have remarked that it will not hear of {true3} until it has been given {true2}, nor of {true4} until it has been given {true3}. They were asked not to remark on it.",
      seen: "One of the slugs has had its corners rubbed quite round, as the bottom step of a stair is worn more than the others. It's the one that everybody set down first. It has to do with {true1}.",
      trap: "You set them out as the page lists them. It prints, one letter at a time, as if it were being patient: THAT IS AN INVENTORY. The brass words slide back into the tray.",
      hints: ["The page only lists the slugs. The Department says that it won't give the order, and then very nearly does. The slugs have something to say too.", "The wear tells me which goes first. The page tells me what must wait for what. Between the two there's only one way to set them out."],
    },
  ],
} as const satisfies Record<string, readonly PuzzleVersion[]>;
