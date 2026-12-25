/** How each puzzle of the chapel is to be reasoned out. See light.ts, and PuzzleVersion in ../variantTypes.ts for the slots. */
import type { PuzzleVersion } from '../variantTypes';

export const CHAPEL_REASONING = {
  tune: [
    {
      flaw: 'late', at: 3,
      written: "I can't tell you where it starts, because we're all singing something else by then. It goes round. I get {said1}. Then you get {said2}, and you think it's stopped. Next comes {said3}. Then {said4}, and off it goes again.",
      seen: "The four bits of paper are in no order. But whoever wrote down {true1} has drawn a clef in front of it, with a great deal of care, and none of the others has one. You'd only put a clef where a tune begins.",
      trap: "You hum it through as the soprano has it. It's the tune, and you've begun it in the wrong place. It's like hearing the end of a joke first. A dog that had got up to listen waits for you to go back.",
      hints: ["The soprano says that she can't tell where it starts. One of the people who wrote on these scraps might have known.", "Her letter has the four parts, going round and round. One of the scraps has a clef on it. I ought to come into the round there."],
    },
    {
      flaw: 'swapped', at: 2,
      written: "It starts off with {said1}. Then you get {said2}, and you think it's stopped. Next comes {said3}. And it finishes on {said4}, every time. I had to write it on my knee, with Mrs. Lunt's elbow in my ribs, so don't go by the middle.",
      seen: "The child's piece is longer than the rest. She was skipping, and hadn't stopped for breath, so there are two parts of it run together on the one sheet: {true2}, and straight after it, {true3}.",
      trap: "You hum it through as the soprano has it. It begins well, and it ends well. In the middle it trips over its own feet. A small girl with a rope would have fallen flat on her face.",
      hints: ["The soprano doesn't vouch for the middle. The scraps on the wall were taken down by other people.", "The child sang two of the parts without a break. The letter has those two the other way about. A child couldn't have skipped to it wrong."],
    },
  ],
  stops: [
    {
      flaw: 'stranger', at: 1,
      written: "Begin with {said1}. Let it alone for a bar. Then you want {said2}, quite softly, and as soon as you feel the bench shake bring in {said3}. Last of all is {said4}, and take your hands away. (This will be out of date when they've had the builders in.)",
      seen: "The stops are bone, and four of them are worn down to the wood behind: {used}. The other is as smooth and yellow as the day it was put in. Nobody has cared to use it since the builders left.",
      trap: "It's a horrible noise. You had begun as the notes tell you to, with a stop so stiff that you'd to use both hands. From below there's a pause, and then, unmistakably, a polite cough.",
      hints: ["The notes were written before they had the builders in. The stops themselves will have been used since.", "Four of the stops are worn, and the notes begin with the one that isn't. The worn stop that's not in the notes must have taken over from it."],
    },
    {
      flaw: 'scattered', names: [4, 2, 1, 3], rules: { written: [[2, 3], [3, 4]], other: [[1, 2]] },
      written: "You'll need {said1}, {said2}, {said3} and {said4}, and the greatest care. {True3} is not to be touched until {true2} has made the bench shake. {True4} is what sends them back to bed, so you'll have nothing after it. How one begins is a matter of taste. It is not a matter of your taste, Mr. Eliot.",
      seen: "There's a card tucked behind the music stand, for the organist's own eye. The pencil is so faint that you have to hold it slantwise. 'E. will ask. Don't tell him. It's {true1}.'",
      trap: "It's a horrible noise. You'd pulled them out as he names them, and he was only counting up what you would need. From below there comes a pause, and then, unmistakably, a polite cough.",
      hints: ["The notes go out of their way not to say how one begins. The organist must have put it somewhere.", "The card gives me the first. The notes say which can't be touched until another has done its work, and which has nothing after it. That's all four, if I put them end to end."],
    },
  ],
  places: [
    {
      flaw: 'swapped', at: 2,
      written: "They can't abide a muddle. Gloves on, and give the books out in this order. First {said1}. Next {said2}, and don't forget to say good evening. After that {said3}. Last of all is {said4}, and then get back behind the wall. There's been a falling-out since, and two of them have changed over. I'll put it in the books.",
      seen: "Somebody has pencilled a number inside each cover, and most have been thumbed away. You can still make out two. The book that belongs to {true2} has the lower of them, and the one that belongs to {true3} has the next.",
      trap: "You step back. There's a shuffling, under the grass, and then a coldness that you can feel through your shoes. Two people who are not on speaking terms have been put in each other's seats.",
      hints: ["The sexton says that two of them fell out after he had made the list. He says where he'd write it down, too.", "Two of the books still have their numbers, and they go the other way about from the list. Those will be the two who changed over."],
    },
    {
      flaw: 'backwards',
      written: "They can't abide a muddle. This is how they sit, going away from the wall, where I stand. The nearest is {said1}. Then it's {said2}, and then {said3}, and the furthest off is {said4}. Gloves on, and a word to each, and then get back behind the wall, for they're shy of being watched until they've warmed up.",
      heard: { from: 'alto', text: "The old sexton told me how he did it. He would walk right out to the far end first, and come home toward his wall, giving out as he came. He didn't care to have them behind him." },
      trap: "You step back. There's a shuffling, under the grass, of people being too polite to say anything. You had begun with those nearest to the wall. Now they've all got their books, and there's nobody between them and you.",
      hints: ["The list says how they sit. It doesn't say who gets a book first. {alto} told me something about how the sexton went round.", "The sexton's list begins at the wall, and the sexton didn't. He started with the furthest off. I ought to go down the list from the bottom."],
    },
  ],
  route: [
    {
      flaw: 'swapped', at: 3,
      written: "I held the back door for her that morning. I couldn't go with her, but I watched, and I heard. First she went by {said1}. Then {said2}. I lost sight of her for a bit, with crying, and after that I'm not so sure. I think it was {said3}, and then {said4}, and running, with him in her arms, nearly as big as she was.",
      seen: "You can see for yourself how the ground lies. {True3} would be at the top of the slope, or it was then. {True4} is a good way further down, nearer to the water. She'd hardly have gone back up the hill.",
      trap: "You follow it as it's written, and the last part of it takes you back up the hill. She was running, with a child of four on her hip. She'd not have run uphill. You go back to the corner.",
      hints: ["Whoever wrote it had been crying, and isn't sure of the end. I can see the ground from here.", "The first two I can take as they're written. The last two are the wrong way round for somebody who was running down to the water."],
    },
    {
      flaw: 'stranger', at: 2,
      written: "I held the back door for her that morning. I couldn't go with her, but I watched, and I heard. First she went by {said1}. Then {said2}. The next I knew she was at {said3}. She stopped there. I thought that they'd got her. And then I saw her going by {said4}, and running, with him in her arms, nearly as big as she was.\n\n(I may have one of these from the day before. I'd been watching for her two days.)",
      seen: "Most of it can be made out still, from this corner, going down toward the water. You can find {used}, all on the one side. For {odd} you'd have to go clean across to the other side of the green, in full view of the chapel.",
      trap: "It takes you straight across the green, in front of the chapel steps. She'd never have come this way. You can feel at the back of your neck how much she'd not have come this way. You go back to the corner.",
      hints: ["The one who wrote it had been on the watch for two days, and may have mixed them up. I might see what lies on the way from here, and what doesn't.", "Four of the things are on the way to the water. The account has only three of them, and one that's right over by the chapel. The fourth belongs in its place."],
    },
  ],
  stones: [
    {
      flaw: 'backwards',
      written: "I'll tell you it as I walk it. I go round by the road, so that nobody will see where I'm bound, and I come away through the stones. So, from the plot: {said1}, and then I turn at {said2}, and then it's straight by {said3} and out of the gate for my tea.",
      seen: "You're at the gate now. The way in is overgrown, but the first thing to look for from here can't be mistaken. It's the stone with a bit of old rope round it, as if somebody had wanted to be sure of finding the gate again: {true1}.",
      trap: "You start with the first that he names, and walk about for a quarter of an hour looking for the second. You come out by the compost heap. He told it as a man who's leaving, and you are arriving.",
      hints: ["I should think about which way the sexton was walking when he told it, and which way I am.", "He went by the stones on his way out. I'm on my way in. The one that he passes last, at the gate, is the first that I shall come to."],
    },
    {
      flaw: 'stranger', at: 2,
      written: "Go in at the gate and make for {said1}. Turn there and keep on until you come to {said2}. It's behind {said3}, close up against the wall. That was so in '54. The frost has had one of them down since, and I use another in its place, but you'll soon see which.",
      seen: "One man's boots have been going the same way for twenty-four years, and it shows. There's a bare patch, about the size of two feet, in front of each of three stones: {used}.",
      trap: "You go to the second that he names, and it's lying on its face with a bramble through it. You turn there, as you're told to, and come out by the compost heap. Something in the long grass sits down to wait while you start again.",
      hints: ["The sexton says that one of his stones came down, and that he uses another. He'd have worn a path to it.", "Three stones have bare ground in front of them. The directions have two of those, and one that he hasn't stood at for years. I need only change that one."],
    },
  ],
  lid: [
    {
      flaw: 'swapped', at: 1,
      written: "For whoever has the opening of it. {Said1} is what you do first. Next it's {said2}. Then {said3}, and mind your fingers. {Said4} last, and lift.",
      heard: { from: 'bearer', text: "The joiner's bill has to be read with care, his wife told me. Bills get looked at. He'd turned two of them about, right at the start. 'It's {true1} before {true2},' he used to say, and tap his nose." },
      trap: "You do it by the bill. The second thing won't move, because the first is sitting on it. Something inside drops back with a click, like a tongue against teeth. He had known that a bill might be read.",
      hints: ["The joiner knew that somebody else might see his bill. {bearer} had something from his wife about that.", "The bill gives me four things to do. {bearer} says that the first two were changed about on purpose. After that he'd no reason to lie."],
    },
    {
      flaw: 'stranger', at: 4,
      written: "For whoever has the opening of it. {Said1} is what you do first. Next it's {said2}. Then {said3}, and mind your fingers. {Said4} last, and lift. (That's as it was drawn. I altered one when I came to make it, and I've charged for the drawing.)",
      seen: "You run a thumbnail round the edges. There's a hair's breadth of play in {used}. The other is only for show: it's been glued, and planed, and cut to look as though it moved.",
      trap: "You do it by the bill. It goes sweetly until the last, and that doesn't move, and was never meant to. Something inside drops back with a click, like a tongue against teeth. He'd said that he altered one.",
      hints: ["The bill was for the drawing, and not for what he made. I ought to feel along the box and see what really moves.", "Four things on the box have some play in them. The bill ends with one that hasn't. So I should end with the one that the bill leaves out."],
    },
  ],
  boats: [
    {
      flaw: 'swapped', at: 1,
      written: "First away, {said1}, with the big ones who can row. Eleven minutes. Then {said2}, with Ruth in charge, heaven help them. Eleven minutes. Then {said3}, and all of the babies, and me. That is the PLAN.\n\nThe one that leaks I shan't use, unless it turns out that there's someone to go back for.",
      seen: "The keel marks run down one over another. It was a night with frost in it, and they've set like plaster. The mark that goes with {true2} is cut clean across the one that goes with {true1}.",
      trap: "You set it out by the shopping list, with bits of slate, on the wet sand. It goes, more or less. But then you look at the real marks, and somebody has had to change her mind in the dark. You can almost hear her say, 'No, dear. The other one.'",
      hints: ["The list was only the plan. What was done that night has left its marks on the ground here.", "One keel mark is cut across another, so its boat went after. By the list it went before. I should think that she changed the first two about when it came to it."],
    },
    {
      flaw: 'scattered', names: [3, 1, 2], rules: { written: [[1, 3], [2, 3]], other: [[1, 2]] },
      written: "Boats: {said1} (babies, blankets, self). {Said2} (big ones, who can row). {Said3} (Ruth's lot, heaven help them). The babies are not to be put on the water until I've seen both of the others safe away.\n\nThe one that leaks I shan't use, unless it turns out that there's someone to go back for.",
      seen: "The keel marks run down one over another. It was a night with frost in it, and they've set like plaster. The mark that goes with {true2} is cut clean across the one that goes with {true1}.",
      trap: "You set it out by the shopping list, with bits of slate, on the wet sand. That has the babies out there by themselves, first of all, in the pitch dark. She'd simply never have done it. She was only counting heads.",
      hints: ["The list says who was to go in which. It isn't in order. There are marks on the ground here, too.", "The list tells me which boat had to wait for the other two. The keel marks tell me which of those two went after the other."],
    },
  ],
  catechism: [
    {
      flaw: 'swapped', at: 2,
      written: "First it's {said1}, as quick as can be.\nNext it's {said2}, while you count up to three.\nThen {said3}, and they'll never find thee.\n\n(I had to turn two of them about to make it scan. They know better, but DO go over it with the little ones.)",
      seen: "Someone very small has been set to write it out on the slate, as a punishment or for practice. There's not much that the sponge has left. '{true2} and THEN {true3} and THEN {true2} and THEN {true3}.'",
      trap: "'That's how we SING it,' says the voice, not at all crossly. 'It isn't how we do it. Samuel sang it to himself one night, and did it as he sang it, and we had a very near thing. Shall we start again?'",
      hints: ["Miss Alden changed something to make her song scan. The children had to learn it properly, and one of them has been writing here.", "The slate has two of the three, one after the other. The song has them the other way about. The first of the song must be right as it is."],
    },
    {
      flaw: 'stranger', at: 1,
      written: "First it's {said1}, as quick as can be.\nNext it's {said2}, while you count up to three.\nThen {said3}, and they'll never find thee.\n\n(This is the version for the parents' evening.)",
      heard: { from: 'parent', text: "They sang it for us at the parents' evening. The first thing was to fetch a grown-up, and we all clapped. But at home my sister's two had it another way. {right}, they'd say, that was the first thing." },
      trap: "There's quite a long silence. 'I expect that your mother taught you that,' says the voice. 'It's what we sing when they're listening, dear. Now, you think for a minute. Which of the grown-ups were you going to fetch?'",
      hints: ["This is what they sang when the parents were in the room. I ought to think about what a parent might not have been told.", "{parent} heard the children say it differently at home. It was the first thing in the song that was put in for the parents. The other two could stand."],
    },
  ],
  drawings: [
    {
      flaw: 'swapped', at: 2,
      written: "When you're in the boat there won't be a grown-up. So say it with me. The first thing we do is {said1}. The next thing we do is {said2}. When we hear them in the water, we {said3}. And then, and only then, we {said4}.\n\nNo, Samuel. You're quite right, and I have it wrong. I'm a little tired. You all do it as you've drawn it.",
      seen: "Most of the class did one picture each. One child has done two on the one sheet, with a line down the middle, and big wobbly arrows to show how you go across. On the left it says, '{true2}.' On the right it says, '{true3}.'",
      trap: "You try to be five, and you do it just as Miss said it. In the middle of it all of the children in the drawings seem to be looking at you. 'No, Miss,' one can almost hear. 'It's the other way.'",
      hints: ["She got it wrong herself, and a child put her right. She told them to do it as they'd drawn it.", "One of the sheets has two of the pictures side by side, with an arrow. The lesson has those two changed about. The beginning and the end of it nobody corrected."],
    },
    {
      flaw: 'scattered', names: [3, 1, 4, 2], rules: { written: [[2, 3], [3, 4]], other: [[1, 2]] },
      written: "When you're in the boat there won't be a grown-up. So what are the things we do? We {said1}. We {said2}. We {said3}. We {said4}. Good. And when do we {true3}? As soon as we've done with '{true2}', and not a minute before. And '{true4}' is for when there is nothing else left to do.",
      seen: "They've been hung in rows, one row to a child, and not one of the rows is in the same order as the next. But every row starts from the door, and nearest to the door it's always the same picture. '{true1},' it says underneath, in crayon.",
      trap: "You try to be five, and do them as Miss said them. But she'd only asked what the things were. You get muddled up, and look back at the beach, and there's your mother standing on it. You pick up all the drawings and begin again.",
      hints: ["She asks them what the things are, and then she asks them when. Those are two different questions. The drawings on the wall start somewhere, too.", "The row by the door tells me the first. The lesson tells me what comes straight after what, and what is left until there's nothing else. Between them that's all four."],
    },
  ],
} as const satisfies Record<string, readonly PuzzleVersion[]>;
