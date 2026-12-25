/** How each puzzle of the mast is to be reasoned out. See light.ts, and PuzzleVersion in ../variantTypes.ts for the slots. */
import type { PuzzleVersion } from '../variantTypes';

export const RADIO_REASONING = {
  aerial: [
    {
      flaw: 'backwards',
      written: "On the big set at the mast, from left to right, there's {said1}. A bit further on there's {said2}. Then comes {said3}, and last of all {said4}. Learn it in the dark, because that's when you will want it.",
      seen: "This isn't the big set. It's one that he made up himself, out of spares. He's put a strip of paper under the dial: 'Wound the coil the wrong way. This one goes from right to left. Too tired to do it again.'",
      trap: "You go along the marks as his list has it. All four of them are there, but you've met them like people coming the other way down a corridor, and none of them knew you.",
      hints: ["The list was made for the set at the mast. I ought to look at what sort of set I've got here.", "His list goes from left to right on the big one. The slip of paper says that this dial goes the other way. The end of his list must be the beginning of this."],
    },
    {
      flaw: 'swapped', at: 2,
      written: "From left to right, there's {said1}. A bit further on there's {said2}. Then comes {said3}, and then it's a long way to the end, and there's {said4}. Learn it in the dark, because that's when you will want it. (List made in May. Things move about in the summer.)",
      heard: { from: 'wireless', text: "By August the operator was cross about it. Two of them had changed over, up there, in the middle of the dial. 'I get {true2} now, before I get {true3},' he said." },
      trap: "You go along the marks as his list has it. The first is where he says, and so is the last. In between somebody's talking who ought to be somebody else. The list was made in May.",
      hints: ["The list is from May. {wireless} heard the operator grumbling about it in August.", "Two of the stations had changed over by the end of the summer. {wireless} said which. The first and the last on his list ought still to be good."],
    },
  ],
  operator: [
    {
      flaw: 'swapped', at: 2,
      written: "First, {said1}. Now it'll go quiet, and you'll think that you've broken it, and you haven't. After that {said2}. {Said3}. And last of all, {said4}.",
      seen: "This set has been used by somebody who had read those notes. There's a strip of sticking plaster on the lid, and on it in capitals: 'IT'S {true2}, AND THEN {true3}, YOU OLD FOOL. YOU'VE WRITTEN IT DOWN WRONG AGAIN.'",
      trap: "You do it as his notes have it. The music swells up, just where he says that it will go quiet. It's his mistake, then, and not yours. He made it often enough to have stuck something on the lid about it.",
      hints: ["The operator knew that his own notes were wrong. He said so, on something in front of me.", "The notes have four things in order. The plaster on the lid puts two of them the other way about. The rest he hadn't any quarrel with."],
    },
    {
      flaw: 'stranger', at: 4,
      written: "First, {said1}. Wait for the woman with the fish to go by. Then {said2}. {Said3}. And last of all, {said4}, and there he'll be, clearing his throat. (I've an idea that the last isn't right. It was late, and the baby was up.)",
      seen: "The knobs show what's been done with them. There's bright metal wherever a thumb has worked night after night. By that reckoning a person does four things to a set like this: {used}. The fifth has never been done to it at all.",
      trap: "You do it as his notes have it. Everything goes well until the last, and then the music swells up as if somebody had opened the door of a ballroom. He'd said himself that he wasn't sure of the last.",
      hints: ["He had his doubts about the end of it. The metal has kept a better record than he did.", "The wear shows four things, and his notes have one that isn't among them. The one that he has left out must be what comes last."],
    },
  ],
  reels: [
    {
      flaw: 'swapped', at: 2,
      written: "2140, by the ship's clock: {said1}, all stations. 2152, by the ship's clock: {said2}. 2158, by Lt. F.'s watch: {said3}. 2203, by the ship's clock: {said4}. Lt. F.'s query, nine times, throughout. No reply.\n\nThere's a line here for the cheering. It was typed in beforehand. I was in the room, and I can tell you that you could've heard a pin.",
      heard: { from: 'veteran', text: "Farrow had a watch that he'd worn that night. It was eleven minutes fast. My aunt told him every week, and he'd say, 'I know. I should like to have had them.'" },
      trap: "You run them by the times in the order. It nearly holds together. But in the middle there's an answer to something that hasn't happened yet, by about ten minutes. Somebody's clock was out.",
      hints: ["There are two clocks in the clerk's paper. {veteran} said something about one of them.", "One of the times was taken from Farrow's watch, and {veteran} says how fast that was. If I take the eleven minutes off, one of the spools moves up."],
    },
    {
      flaw: 'stranger', at: 4,
      written: "2140: {said1}, all stations. 2152: {said2}. 2154: {said3}. 2155: Lt. F.'s query. 2156: Lt. F.'s query. No reply. 2203: {said4}.\n\nThis is a fair copy of the order as it was typed the day before. I was told to file it as it stood. I've kept the spools.",
      seen: "The fifth spool is in much better order than the rest. It has {odd} on it. The label says that it's the property of the Navy, for use with newsreels, and it is dated the week before.",
      trap: "You run them as the order has it. It all goes well, and it ends in cheers. The men on the spool before were not going to cheer. The order was typed the day before, by somebody who had known how it ought to end.",
      hints: ["The order was typed before the thing happened. The spools were made while it did. All but one of them.", "One of the things in the order comes from a newsreel, and never took place. There's a spool here that the order doesn't mention at all. That's what they put it in the place of."],
    },
  ],
  recording: [
    {
      flaw: 'swapped', at: 3,
      written: "1. {Said1}.\n2. {Said2}.\n3. {Said3}.\n4. {Said4}. Then speak.\n\n(In pencil:) Not how I do it. But they printed it, so there it is.",
      seen: "If you listen under the officer there's somebody else, close to the microphone, muttering to himself as he works. It's the clerk. '...{true3}, then {true4}, whatever the card says...' And then the click.",
      trap: "'Charges away,' says the boy again. The cups jump on the shelf. You did it by the card. Under the noise the clerk is still muttering away to himself, and by the sound of it he has gone wrong with you at the third.",
      hints: ["The clerk says that he didn't do it by the card. He's on the recording himself, if I listen for him.", "I can hear him do two of the four things, and he does them the other way round from the card. He makes no complaint about the first two."],
    },
    {
      flaw: 'late', at: 2,
      written: "{Said1}.\n{Said2}.\n{Said3}.\n{Said4}.\n\n(In pencil:) They had this printed round a drum, so that it could be turned. They've copied it out flat for you, and I don't suppose that it crossed anybody's mind to say where it starts.",
      seen: "The drum's here, by the set, no bigger than a cotton reel. It goes round and round, with no top to it. But a pin has been stuck in it, with a red head, for the use of somebody in a hurry. It's at {true1}.",
      trap: "'Charges away,' says the boy again. The cups jump on the shelf. You did it as it's copied out. You notice that the voices go round as well, and that you had come in at the second verse.",
      hints: ["It was printed round a drum, and copied flat. A drum hasn't got a beginning, unless somebody has given it one.", "The copy has the four of them in their proper round. The pin in the drum says where to start. I should begin at the pin, and carry on round."],
    },
  ],
  questions: [
    {
      flaw: 'swapped', at: 3,
      written: "In June it was {said1}. He made a sort of joke of it. In July, {said2}. I thought that was thoughtful. August: {said3}. In September it was {said4}, and then he said, 'Well, I think that's everything.' (My wife did the last two months. I had been away.)",
      heard: { from: 'friend', text: "The end of August, that was me. He asked about {true3}. I'd remember, for it was my birthday. The other thing he didn't come to until the nights were drawing in." },
      trap: "The dead telephone gives one ping, like a teaspoon on a glass. 'You've been reading somebody's notes,' it says, warmly. 'June and July, quite right. Then it all gets a little muddled, doesn't it? She wasn't well, poor thing.' You put it back on its hook, and stand on the hook.",
      hints: ["The operator didn't take down the whole of it himself. {friend} was one of the people that were asked.", "{friend} knows which question came in August, since it was put to {friend}. The transcript has that one in September. The last two want changing about."],
    },
    {
      flaw: 'late', at: 2,
      written: "In July it was {said1}. He made a sort of joke of it. In August, {said2}. I thought that was thoughtful. September: {said3}. He was so taken with that. He asked it three times.\n\nThen there's {said4}. That's on a loose sheet, and I've put it at the end. I know that he said, 'Well, I think that's everything,' but I couldn't swear to when.",
      seen: "A calendar hangs by the telephone, and somebody has kept a note of the calls. It begins in June. On the first Sunday it says, 'Such a nice man! Wanted to know about {true1}.'",
      trap: "The dead telephone gives one ping, like a teaspoon on a glass. 'Not quite,' it says, warmly. 'You've put my first at the end. I'm always so nervous with a new person.' You put it back on its hook, and stand on the hook.",
      hints: ["There's a loose sheet that the operator didn't know what to do with. The calendar here may have the date of it.", "The transcript begins in July. The calendar begins in June. The question on the loose sheet doesn't belong at the end, but before all the others."],
    },
  ],
  below: [
    {
      flaw: 'swapped', at: 1,
      written: "While he's talking, and don't let him know, you do {said1}, and {said2}. He'll say something nice about your mother. {Said3}. Now he'll ask how many you are. DON'T TELL HIM. {Said4}, quick, and you'll be through to the real one, who is a pig.",
      seen: "On the side of the set, where you'd find it with a finger while you kept your eyes on something else, there are words scratched. '{true1} BEFORE {true2}. He was listening when I wrote it down, and so I wrote it wrong.'",
      trap: "'Oh, you've got his little notes!' says the voice. 'I was there when he wrote them. I said to him at the time, I don't think that's how you begin.' It is delighted. 'Now then. How many of you are there?'",
      hints: ["The operator had company when he wrote that warning. He may have found another way to leave word.", "The scratches on the set say that two of the moves were written wrong on purpose. They're the first two. The voice never knew about the scratches."],
    },
    {
      flaw: 'stranger', at: 3,
      written: "While he's talking, and don't let him know, you do {said1}, and {said2}. He'll say something nice about your mother. {Said3}. Now he'll ask how many you are. DON'T TELL HIM. {Said4}, quick, and you'll be through to the real one, who is a pig.\n\n(In a rounder hand, one of the lines has been gone over in fresh ink.)",
      seen: "'I expect you'll be doing {odd} in a moment,' the voice says. 'Don't let me put you off. I always think that's the best part.' It's extremely helpful about it. It doesn't mention {right} at all, and when you put your hand out that way it coughs.",
      trap: "'There!' says the voice. 'That's just how I would have done it.' And you think that it very likely is. Somebody has been at the operator's paper with a pen. 'You were going to say how many,' it says.",
      hints: ["Somebody has gone over a line of that warning. I ought to listen to what the voice is so anxious for me to do.", "The voice wants me to do the third thing on the paper, and it doesn't like the one that isn't there. I think that it changed the one for the other."],
    },
  ],
} as const satisfies Record<string, readonly PuzzleVersion[]>;
