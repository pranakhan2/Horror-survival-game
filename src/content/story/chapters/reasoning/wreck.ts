/** How each puzzle of the wreck is to be reasoned out. See light.ts, and PuzzleVersion in ../variantTypes.ts for the slots. */
import type { PuzzleVersion } from '../variantTypes';

export const WRECK_REASONING = {
  recall: [
    {
      flaw: 'backwards',
      written: "I ran down as I was. When I had done, I held the lantern up to see how they hung. Next above my hand there was {said1}. Above that was {said2}. {Said3} was at the very top, and I could hardly see it. I stood there until my arm gave out.",
      seen: "There's a printed card inside the lid of the locker, for the use of clerks. 'A HOIST IS READ FROM THE TOP DOWN. The flag at the top is the first that was bent on to the line.'",
      trap: "You run them up, beginning with the one that was next to his hand. By the book, that hoist means 'I have a cargo of bones for manure.' It's his signal, hung upside down.",
      hints: ["The clerk's note says how the flags hung. That isn't quite the same as which went up first. There's a card in the locker.", "He counts upward from his hand. The card says that the first flag to go up is the one at the top. So he has named the first one last."],
    },
    {
      flaw: 'stranger', at: 3,
      written: "I ran down as I was. I sent up {said1}. I sent up {said2} under it. Last I sent up {said3}, or I meant to, but the lantern had blown out by then and I went by feel. I held on to the line until my arm gave out.",
      seen: "The flags that he'd had out are wet through and stuck to the floor: {used}. The other two are rolled up in their proper holes. They're dry, and they've got dust on them.",
      trap: "You run them up as his note has it. By the book, that hoist means 'I have a cargo of bones for manure.' The last of them comes down in your hands quite dry. It's never been out in the rain in its life.",
      hints: ["He did the last one in the dark, by feel. The flags might tell me what he really had in his hand.", "Three flags are wet. The note has two of those, and one that's dry. What he sent up last must have been the wet one that he doesn't mention."],
    },
  ],
  bell: [
    {
      flaw: 'late', at: 3,
      written: "To all watchkeepers. As some of you can't count, and the mate can't hear, we'll have no eight bells aboard here. At the end of the watch it goes {said1}, {said2}, {said3}, {said4}, round and round until somebody comes up, and nothing else.",
      seen: "There's a chalk mark on the beam over the lanyard, where a man would look who had forgotten how to begin. It's been gone over so many times that it's as thick as icing. It stands for {true1}.",
      trap: "You ring it as it's written in the orders. Below decks somebody starts to get up, and stops. It's their bell, and it has started in the middle. They think that they've slept through the first of it.",
      hints: ["The orders say that it goes round and round. A man would still have to begin somewhere.", "The chalk on the beam is there to say how one begins. The orders have all four in their round. I should come in where the chalk says, and go on from there."],
    },
    {
      flaw: 'backwards',
      written: "To all watchkeepers. As some of you can't count, and the mate can't hear, we'll have no eight bells aboard here. I have had the end of the watch cut into the beam where you can all see it. Going forward to aft it's {said1}, {said2}, {said3}, {said4}, and nothing else.",
      seen: "You look up. The cuts in the beam are nearly worn away. Over the after end of them there's a small brass hand, screwed to the wood, with its finger pointing forward. BEGIN, it says.",
      trap: "You ring it going aft, as the orders have it. Below decks, feet run to the wrong stations. You've rung the watch on, and not off. Somebody swears, in a voice with a lot of water in it.",
      hints: ["The orders say which way along the beam they're written. They don't say which way they're rung. I ought to look up.", "The orders go from forward to aft. The brass hand is at the after end, and points forward. I should start with the last."],
    },
  ],
  supper: [
    {
      flaw: 'swapped', at: 1,
      written: "How he has {said1} in first, always. Then {said2}, and then it's {said3}, and last {said4}, and nobody's to lift a fork till they're all sat down. Only I think that you've put the first two wrong on purpose, Joe, to make me laugh.",
      heard: { from: 'landlady', text: "Even at my table they went in by the same rule. {true1} had to be sat down before {true2} would so much as take his cap off. I thought it was a joke." },
      trap: "There's a sort of shuffle outside, and somebody laughs. It's a stoker's laugh, a long way down. He'd told it wrong to make his wife laugh, and here's somebody who believed him. Nobody comes in.",
      hints: ["The stoker's wife thought that he was teasing her. {landlady} had the whole crew to dinner, and saw them sit down.", "The letter has the first two one way, and {landlady} saw them the other. The wife didn't doubt the rest of it."],
    },
    {
      flaw: 'scattered', names: [4, 2, 3, 1], rules: { written: [[2, 3], [3, 4]], other: [[1, 2]] },
      written: "How there's {said1}, and {said2}, and {said3}, and {said4}, and how each of them has to be sung out for by himself. And you say that {true4} always comes in last of anybody, and has to be told to wash. And that {true3} comes in right on the heels of {true2}, and treads on them.",
      seen: "One chair has been pulled out a little way already, by somebody who'd been listening for his name and was sure of being the first. There's a tally scratched on the back of it. It's the place for {true1}.",
      trap: "There's a sort of shuffle outside, and a silence, the silence of eight people who have been embarrassed on your account. You had called them as she names them. She was only telling the street who there was.",
      hints: ["The letter says who there was, and what they were like about it. It doesn't set out to give the order. The table may.", "The chair says who was called first. The letter says who was always last, and who came in behind whom. That settles all four."],
    },
  ],
  sighting: [
    {
      flaw: 'stranger', at: 2,
      written: "The first of it is {said1}. That's the first tick. By and by there's {said2}, and you want to sit up then. After that you'll have {said3}. Then comes {said4}, and you'd better have your eyes open, for she'll be there, and there's not two minutes in it. That is how my father had it, in 1944. I've gone by it all my life, and I've twice missed her.",
      seen: "Round the edge of the slate there are little pictures, scratched with a nail, and under each a row of ticks. Four have hundreds of ticks between them: {used}. The other has a picture and no ticks at all.",
      trap: "You sit. You wait a long time for the second thing, and it doesn't come, and while you're waiting for it you miss the rest. Your feet get cold. You wonder how many nights the old man had sat here like that, out of respect for his father.",
      hints: ["He had it from his father, and he's twice missed the ship by it. The slate is his own.", "One of the signs has never once been ticked, and it's in the notes. One that has been ticked over and over isn't there. I should put the one in place of the other."],
    },
    {
      flaw: 'late', at: 3,
      written: "I've cut them round the edge of the slate, so as not to lose them. There's {said1}, and there's {said2}, and there's {said3}, and there's {said4}. When you have had all four you'd better have your eyes open, for she'll be there, and there's not two minutes in it.",
      seen: "The words run right round the frame of the slate, without a gap. But there's a hole for a nail in it, where it used to hang on a wall, and that would have been the top. The words over the hole are to do with {true1}.",
      trap: "You sit, and wait for them as his notes have them. The first two come, and you're pleased. Then you see her stern light going away into the fog. You'd been waiting for the end of it, and had taken it for the beginning.",
      hints: ["It's written round the edge of a slate, like the words on a plate. I ought to find out which way up the slate goes.", "The nail hole shows me the top of the slate. The notes have the words in their round, only not from the top. I should start from there."],
    },
  ],
  ashore: [
    {
      flaw: 'swapped', at: 2,
      written: "We were to go up in order of who'd lost most. So {said1} went first. Then it was {said2}. Then {said3} went up, with the baby. And then {said4}, who were very grand about it and had to be helped.\n\nMy cousin says that I have the middle of it wrong. She was five, and I was seven, so I ought to know.",
      seen: "Beside the names there's a word or two in chalk, for whoever was to do the calling. Only one can still be made out. On the heap that belongs to {true3} it says, 'WAIT FOR {true2}.'",
      trap: "Somebody coughs. There's a scrape of feet, and two families have got up at once, and each of them sits down again to let the other go by. It isn't the end of the line that's wrong, nor the beginning.",
      hints: ["There was a cousin who told it differently. The chalk was here at the time, and it wasn't five or seven.", "The chalk says that one family was to wait for another. The grandmother has those two the other way about. It's the middle that the cousin complained of."],
    },
    {
      flaw: 'backwards',
      written: "When we were all up we stood in a line on the quay, and they counted us from the water. {Said1} were at the water's edge. Next came {said2}. After that it was {said3}. {Said4} were right at the top, by the road, under the lamp.",
      heard: { from: 'grandchild', text: "She was always very particular about that. As each lot came up the ladder, the ones before had to move along to make room. The first up went furthest, she said, and got the lamp." },
      trap: "Somebody coughs. There's a scrape of feet, and then a stiff sort of silence. You had begun with the ones by the water. They had only just got there. They were last, and they'd been hoping that nobody would remark on it.",
      hints: ["The paper says how they stood on the quay. {grandchild} told me something about how they came to be standing so.", "The first up the ladder moved furthest along. The paper counts from the water. So the last that it names were the first ashore."],
    },
  ],
  course: [
    {
      flaw: 'stranger', at: 3,
      written: "When you've the island fair ahead, steer for {said1} until you hear surf. Then for {said2}. You'll want to turn sooner, and you mustn't. Hold on, and come round for {said3}, and when it's dead ahead put her at {said4}, and take your hands off. This is from the chart, and the chart's of 1890. I haven't been out to look.",
      seen: "Whoever had the wheel has cut a notch in the rim for each mark that he found, and there's a scrap of tape tied at every one. You can read them with your thumb. {used}. He never found the fifth. You have a feeling that he spent a good while in looking for it.",
      trap: "You steer by the paper, and at the third mark there's nothing there. You hang on for it, as he did. There's a long tearing shudder, and the deck goes out from under you, and you are on your knees in the wreck. It hasn't been there since 1890.",
      hints: ["The pilot went by an old chart, and he never went to look. The man at the wheel had to go by what he could see.", "There are four notches in the wheel, and one of them is for a mark that the paper leaves out. The paper has one with no notch. That's where the man at the wheel went wrong."],
    },
    {
      flaw: 'swapped', at: 3,
      written: "When you've the island fair ahead, steer for {said1} until you hear surf. Then for {said2}. You'll want to turn sooner, and you mustn't. Then there's {said3}, and there's {said4}, and take your hands off. I was in two minds about those last. It all looks the same in fog.",
      seen: "You can feel how she wants to go. When you let the spokes slide she comes round by herself, and what she makes for is {true3}. It's only after that, and quite gently, that she begins to feel for {true4}.",
      trap: "You steer by the paper. The first two go well. Then the wheel pulls one way and the paper says the other, and you go by the paper. There's a long tearing shudder, and you are on your knees in the wreck. The ship had known better.",
      hints: ["The pilot was in two minds about the end of it. The ship has done it once a fortnight for fifty years.", "She pulls toward one of the last two marks before the other, and the paper has them the other way about. I ought to let her have her head."],
    },
  ],
  swap: [
    {
      flaw: 'swapped', at: 1,
      written: "I have it now, I think. If one wishes to answer politely it goes like this. First {said1}. Beside that one lays {said2}. Next comes {said3}. And one ends with {said4}. The candle ought to be lit. Leave it overnight and don't peep. (They put the first two back the other way round. I can't think why. Must ask.)",
      seen: "They've left their own row on the stone, as an example. The end of it has been washed away. But it begins with {true1}, and next to that there's {true2}, and somebody has drawn a wet line underneath the pair of them, as a schoolmistress does.",
      trap: "You wait. There's a faint wet clinking, and when you look again they have all been put back in the crate, but for the first two. Those have been left on the stone. They've been turned about, and patted.",
      hints: ["My uncle noticed that they had corrected him, and he didn't see what they meant. They have laid out a row themselves.", "Their own row starts with the same two things as his, the other way round. I should do as they do, and then go on as he does."],
    },
    {
      flaw: 'backwards',
      written: "I have it now, I think. If one wishes to answer politely, then going from my left hand to my right it's {said1}, and {said2}, and {said3}, and {said4}. The candle ought to be lit. Leave it overnight and don't peep. They seem to find it funny. I don't know what I've said.",
      seen: "The stone has been scrubbed on both sides, and the space for you is opposite. They sit facing you, then, when they come. What is at your left hand will be at their right. Their own row starts at the end that's nearest to your right.",
      trap: "You wait. Then there's a faint wet clinking. They've put your things back in the crate, quite kindly. You have a notion that you'd said something like 'safe house my person please'. It was very nearly right. It was only that you had said it to yourself.",
      hints: ["They found my uncle's answer funny. I should think about where he was sitting, and where they were.", "He laid it out from his own left to right. They read it from across the stone, and they start at the other end. It wants turning round."],
    },
  ],
  tray: [
    {
      flaw: 'stranger', at: 4,
      written: "It's nearly always in this order, whatever else they've got: {said1}, then {said2}, then {said3}, and at the very end {said4}. That's seven mornings. On the eighth they put something else at the end, and I didn't get a proper look at it. A bell will be moved three times until it's got what they want on either side of it.",
      seen: "The four compartments are empty, but they've been lined with weed, and the weed has kept the shape of what was in it. You can tell from the hollows more or less what sort of things they were. {used}. They're not in any order, because the fish bones have slipped.",
      trap: "You step back to look. The first three sit there as if they had always been there. The last won't lie down. There isn't a hollow for it. My uncle's notes were a day behind.",
      hints: ["The notes say that they changed something on the last morning. The tray has kept the shape of what they were using.", "The hollows are for four sorts of thing. The notes end with a sort that has no hollow. What goes there must be the one that the notes leave out."],
    },
    {
      flaw: 'swapped', at: 2,
      written: "It is always the same four things, whatever else they've got: {said1}, then {said2}, then {said3}, and at the very end {said4}. I watched it through the spyglass, and a gull walked across in the middle. I think that it's writing. I think that we're being told something, very slowly, by somebody with excellent manners.",
      seen: "There's a thread of weed stitched from one compartment to another, so that nobody can get it wrong. Most of it has come adrift. But you can see where it goes from the place for {true2} into the place for {true3}.",
      trap: "You step back to look. It's wrong. Both ends of it are right, and the middle is as wrong as a picture hung crooked. When you've blinked, everything is in the heap again. You think about the gull.",
      hints: ["A gull got in the way, in the middle of it. The tray itself has been sewn.", "The thread joins two of the compartments, and by the notes they'd come the other way about. The first and the last aren't in question."],
    },
  ],
  sentence: [
    {
      flaw: 'late', at: 2,
      written: "I have been reading it from the hatch, because that's where the ladder is. {Said1}. {Said2}. {Said3}. {Said4}. Then it goes round again, and there's a gap in the row somewhere that I've never been able to account for.",
      seen: "You walk the length of it. The things follow on each other without a break, except that every so often there's a space, swept clean, as wide as a man lying down. What comes after the space is always {true1}.",
      trap: "You read it as the phrase book has it, from the hatch. It makes a sentence, and it has the breath in the wrong place. You go back up the ladder and look along the row again. Nobody begins a letter at the door just because the reader came in that way.",
      hints: ["My uncle read it from the foot of the ladder. That's where he happened to be, and it needn't be where they begin.", "The gap in the row is the end of one saying of it, and the beginning of the next. The phrase book has the order. I need only start after the gap."],
    },
    {
      flaw: 'swapped', at: 1,
      written: "The order's this. {Said1}. {Said2}. {Said3}. {Said4}. Then the gap. I had a glass put up to it, since I can't get down that ladder now, and it's not easy to be sure of the near end.",
      heard: { from: 'owner', text: "I'd shone the torch along it from the near end. The first thing that I saw was {true1}, and I nearly laughed. Then behind it there was {true2}. After that I didn't look so closely." },
      trap: "You read it as the phrase book has it. It makes a sentence, and it's a horrible one. It has what was done in front of whom it was done to. They wouldn't have taken so much trouble over that.",
      hints: ["My uncle couldn't get down the ladder, and wasn't sure of the near end. {owner} was closer to it than he was.", "{owner} saw the first two things in the row, and the phrase book has them the other way about. My uncle had no doubts about the rest."],
    },
  ],
} as const satisfies Record<string, readonly PuzzleVersion[]>;
