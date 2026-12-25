/** How the puzzle in each strand is to be reasoned out. See light.ts, and PuzzleVersion in ../variantTypes.ts for the slots. */
import type { PuzzleVersion } from '../variantTypes';

export const STRAND_REASONING = {
  clocks: [{
    flaw: 'swapped', at: 2,
    written: "I was lying awake. First I heard {said1} stop. I thought nothing of it. Then I must have dropped off for a minute or two. There was {said2}, and there was {said3}, and by that time I was sitting up. And then a good long while after it was {said4}, and the back door.",
    seen: "They still show the minute that they stopped at, those that have kept their hands. {True2} says nine minutes past two. {True3} says thirteen minutes past.",
    trap: "They tick for a bit, not together. By Mrs. Eliot's account he'd have gone past a thing, and come back to it, and gone past it again, with that in his arms. Then all of them stop. She'd been half asleep.",
    hints: ["Mrs. Eliot had dropped off for a minute in the middle of it. The clocks were awake.", "Two of the clocks show when they stopped, and she has those two the wrong way round. She was awake for the first one, and sitting up for the last."],
  }],
  flashes_of_glass: [{
    flaw: 'late', at: 3,
    written: "The Code is a WHEEL, so that if you find it you won't know where to start. Round it goes {said1}, {said2}, {said3}, {said4}, and back again. We know where to start and we are not telling.\n\nAlways do it in the same order or the other one will think that it's a trap.",
    seen: "Round the frame of the glass he'd scratched the same wheel, very small, with a knife. There's a thumb mark by one part of it, where he had held it every time to begin. It's worn the silver off. That's by {true1}.",
    trap: "The spot of light stops, and then goes round and round in a circle. It's rude, you think. Then you see what it's telling you. A wheel. You had got on it at the wrong place.",
    hints: ["The twins say that it's a wheel, and that they aren't telling. I'm holding the glass that one of them used.", "The code gives me the wheel. The glass is worn where his thumb went when he began. I should start there, and go round."],
  }],
  horn_drill: [{
    flaw: 'swapped', at: 3,
    written: "Ours goes like this. {Said1}. Then {said2}. After that it's {said3}, and you finish on {said4}. Two minutes by the clock, and again. If you get it wrong you've told him that he's off Cape Ann, and he'll turn left, and that's him drowned.\n\nNever a cheerful one. There was a relief once who'd been at a wedding.\n\n(Below, typed:) Corrected by the Board, to agree with the printed list.",
    seen: "On the back of the label there's more, in capitals, and the pencil has gone through the card. 'IT IS {true3} AND THEN {true4}. I HAVE TOLD THEM AND TOLD THEM. WHO HAS BEEN BLOWING IT, ME OR THE BOARD?'",
    trap: "That's somebody else's rocks. It was very nearly ours, until the end. There's an offended silence out there. You think that whatever is listening may have had some correspondence with the Board.",
    hints: ["The Board has corrected Wilfred's drill, and the Board has never blown a horn. He has left his own opinion on this one.", "The label has the last two notes the other way round from the Board's copy. The rest of it they seem to have left alone."],
  }],
  linen: [{
    flaw: 'backwards',
    written: "Monday's the wash. You'll know what sort of a week it's been when you do his shirts, and you're to say nothing. I put them on the pile as I finish them, and I don't move the pile. Looking down it now, there's {said1} on the top. Under that it's {said2}. Then there's {said3}, and I didn't like it. Right at the bottom is {said4}. And I sat down on the copper lid and had a think.",
    seen: "They've been carried here just as they were. You can see it by the string, that's gone rusty at the bottom of the pile and is still white at the top. A pile grows from the ground. The oldest of the parcels has {true1} on its list.",
    trap: "You lay them out from the top of the pile. That would have him in the sea before he'd written a word about it, and then slowly thinking better of it, until he was only a man at his prayers. You fold them up again, badly.",
    hints: ["She tells me what the pile looked like from the top. I ought to think about how a pile of washing comes to be there.", "What she had washed last was on the top. The string says the same. I should begin with what was right at the bottom."],
  }],
  handbells: [{
    flaw: 'stranger', at: 3,
    written: "The notes fall so, if you've handbells: {said1}, {said2}, {said3}, and then you wait, and then {said4}. (He whistled it to our clerk, down the telephone. The clerk has done his best.)",
    seen: "The bosun came himself, in the end, to show the ringers how it went. You can tell which ones he picked up. There's tar on the handles of four: {used}. He hadn't laid a finger on the other.",
    trap: "It's very pretty. It might be Christmas. Then somewhere across the island the big bell gives one flat stroke, all by itself, just after your third note, as a person does who's been called by not quite the right name.",
    hints: ["The clerk took it down over the telephone, from a man whistling. Somebody has had their hands on these bells who knew it better.", "There's tar on four of the handles. The deed has one of the bells that he never touched, and leaves out one that he did."],
  }],
  vase: [{
    flaw: 'stranger', at: 1,
    written: "There is an order to it, and I will thank you to keep to it, although no one will tell you why. First, {said1}. Behind that, {said2}. Next you want {said3}, leaning a little. Last of all {said4}, and stop there. People always go on too long.\n\n(The Order has asked to see this page before I pin it up. I have made one change.)",
    seen: "What was cut this morning is in the bucket, with the stalks slit as she liked it: {used}. The lilies are standing by themselves in the corner, still in their paper. There's a card on them. 'With the compliments of the Order.'",
    trap: "It's a vase of flowers. It looks quite pretty, and the lilies come first. Anybody from the Order would be delighted. You can almost hear somebody, a small dry person in a hat, not saying anything.",
    hints: ["The Order was going to read that page. She'd have put in something to please them. The bucket's more likely to be honest.", "The page begins with the lilies, and she has no lilies in the bucket. There's something in the bucket that the page doesn't mention. That's what she changed."],
  }],
  whistles: [{
    flaw: 'swapped', at: 2,
    written: "If he's under something and won't come out, it's no use pulling. You do it like this. First there's {said1}. Then {said2}. Then you have {said3}, and when he looks at you, then {said4}. He'll come. (Father says that I've got it muddled but I'm writing this on the boat and I can't do it to check because he isn't here.)",
    seen: "You try things out, very quietly, to see what he makes of them. For {true3} he only looks behind you, as if you had left something out. But then you try {true2}, and one eyebrow goes up, and he looks to see if you know what comes after.",
    trap: "He's halfway up, at the first of it, and his tail has gone once. Then you get to the middle, and he looks at you sadly and lies down. It isn't how it goes. He'd like it to be. He's a dog of principle.",
    hints: ["The boy hadn't got the dog there when he wrote it down. I have.", "The dog wanted one thing before another, and the boy has those two the other way round. He didn't mind the beginning, or the end."],
  }],
  table: [{
    flaw: 'backwards',
    written: "If she'll let anybody in to do for her: she likes the table laid even when there's nobody. I go round from the stove, it's nearest. {Said1}, then {said2}, then {said3}, and then {said4}. She'll hear you if you get it wrong. Don't lay for the chapel. (Don't ask.)",
    seen: "'And don't you start from the stove,' she says. 'She always does. I've told her. In this house we lay from the door, so as whoever's coming in has a place to come in to.' The stove's at the other end of the table from the door.",
    trap: "'No,' says old Mrs. Gilman, before you've so much as let go of the plate. 'You're at the stove. I can hear the kettle behind you. You're as bad as Albert's wife.' She waits, with her hands folded, for you to pick it all up.",
    hints: ["Her daughter-in-law wrote the list. They didn't get on. I ought to attend to what the old lady says herself.", "The list goes from the stove to the door. The old lady wants it done from the door to the stove. It's the same four places, from the other end."],
  }],
  pigeonholes: [{
    flaw: 'scattered', names: [4, 2, 1, 3], rules: { written: [[2, 3], [3, 4]], other: [[1, 2]] },
    written: "To the girl, if she has to do the frame while I'm on the dock: there's {said1}, {said2}, {said3} and {said4}, and you're not to go at them anyhow. {True4} always goes last, and then the drawer will open. You can't do {true3} until you've done {true2}. You've seen me do it often enough. You leave the dead letters alone.",
    seen: "The brass has been polished by her thumb, some of the flaps more than others. One has been worn to a point at the corner, by being snatched at every morning at half past six by somebody who was already late. That's the one for {true1}.",
    trap: "All of the flaps come down at once with a smack. You'd done them as she lists them. 'I said NOT anyhow,' says a voice in your head. You've had your fingers caught, and you've deserved it.",
    hints: ["She expected the girl to know how it starts, and so she doesn't say. The brass might.", "The worn flap is the one that she did first. The notice says which goes last, and which must wait for another. That's the lot."],
  }],
  the_dress: [{
    flaw: 'swapped', at: 1,
    written: "First you put on {said1}. Over that goes {said2}. Then {said3}, and I don't care what Aunt says. And at the very last {said4}, where it'll show. At least I think that's how. Mother always did it, and I'm no good at things that go under other things.",
    seen: "Miss Alcott has been a dressmaker for fifty years, and she didn't write back. But she has put two of the pins in, to show how it would have to go. The card for {true2} is pinned over the top of the card for {true1}.",
    trap: "It hangs wrong. There's a lump at the beginning of it that nothing on the top will hide. She'd have looked like a parcel. Miss Alcott had known better than to argue. You take it all off again with your mouth full of pins.",
    hints: ["Lucy says that she's no good at what goes under what. Her dressmaker would have been.", "Two of the cards are pinned one over the other. The letter has them the other way about. I needn't touch the rest."],
  }],
  plants: [{
    flaw: 'late', at: 3,
    written: "Look what's growing. It goes round like a skipping rhyme, so that you can come into it wherever you are. {Said1}, {said2}, {said3}, {said4}, and round again. But if you're going in at the wall you want to know which grows by the wall, and I've told you that till I'm hoarse.\n\nIf you see white flowers all in a ring, sit down where you are, and shout for me.",
    seen: "One side of the tray has a row of pebbles along it, for the wall. He'd stuck a dead stalk in the earth just there, to show them what to look for when they first put a foot over. It's {true1}.",
    trap: "The first peg goes in up to your elbow. The tray's only four inches deep. You'd come into the rhyme at the beginning, and that isn't where the wall is. Something at the bottom takes hold of the end of the peg, and gives it back.",
    hints: ["He says that it's a round, and that one ought to know what grows by the wall. There's a wall in this tray, of a sort.", "The rhyme gives all four, going round. The stalk by the pebbles says which I should be standing on first. I can go on from there."],
  }],
  toll_gate: [{
    flaw: 'backwards',
    written: "COMING OUT OF THE MARSH:\nfirst, {said1}. Then, {said2}. Then, {said3}. And last, {said4}.\n\nGOING IN: the other way about, or it will think that you've been already.",
    seen: "The box stands on the landward side of the wall. There's dry road behind you, and in front there's only the reeds, moving a little. An iron finger on the post points the way that you're facing. IN, it says.",
    trap: "It all comes out again at the bottom, and slightly chewed. From somewhere there's a click of false teeth. 'You've not been in yet,' says an old woman's voice. 'You can't pay for coming home before you've gone.'",
    hints: ["The board has a rule for coming and a rule for going. I ought to be sure which I'm doing.", "I'm on the dry side, going in. The board writes it out for people coming out, and says that it's the other way about. I should begin with the last."],
  }],
} as const satisfies Record<string, readonly PuzzleVersion[]>;
