/** A third strand for each chapter: the horn, the flower rota, the ship's post, and the toll. See strands.ts for how they are woven in. */
import { FIRST_PAPER, SECOND_PAPER, Strand } from './strandTypes';

/** Somebody has been sounding a foghorn that has had no works in it for years. */
export const THE_HORN: Strand = {
  id: 'horn', chapter: 'light', title: "The horn",
  approach: [
    { id: 'horn_complaint', do: 'read', paper: FIRST_PAPER, task: "Read what is written about the foghorn, at {noteSite}" },
    {
      id: 'horn_drill', do: 'examine', at: ['ferry_dock', 'fishing_camp', 'village', 'cabin', 'farm'], looks: ['machine', 'lever', 'ship_bell', 'strongbox', 'loose_boards', 'bookshelf'], task: "Try Wilfred's practice horn, at {at}",
      scene: { title: "The practice horn", text: "It's a yard long, with a brass mouthpiece, and a label: 'W. Eliot. Not a toy.' Wilfred Eliot had charge of the foghorn until 1961, when they took the works out of it to save on oil. Every horn on this coast has a call of its own, so that a ship will know which rocks it is that she's about to hit. Out in the fog, a good way off, something has just given the first note of ours. It has stopped. It's waiting to see if anybody knows the rest." },
      puzzle: {
        options: ["Blow a long one", "Blow a short one", "Hold your breath", "Let it fall away", "Blow a cheerful one"], length: 4, lastIsNever: true,
        told: ["a long one", "a short one", "a breath held", "one that falls away", "a cheerful one"],
        wrong: "That's somebody else's rocks. There's an offended silence out there, and then it gives you the first note over again, slowly, as if to a child.",
        nudge: "Wilfred taught it to the relief: {horn_drill}. It should never on any account be cheerful, he says, or they'll think that it's a party.",
      },
      done: { title: "It answers", text: "You've hardly got your breath back when it comes, from the direction of the light: the whole call, right through, so low that you feel it in the bench. It isn't an echo. An echo wouldn't have put in the breath at the right place. There's no engine in it, either. You have been blowing for five minutes, and your lips have gone numb, and you know what it sounds like when it's somebody's mouth." },
    },
    { id: 'horn_friend', do: 'ask', of: ['sea_bound', 'keeper', 'witness', 'order_child'], task: "Ask {horn_friend} what became of Wilfred Eliot ({horn_friendSite})", spoken: "Wilfred was the horn. That's what we called him. When they took the works out he wrote to everybody, and nobody answered. It was the winter after that he began to change. He went down the rocks one night in his cap. And the next time there was a fog, there was the horn. Seventeen years! The mainland thinks that we had it mended." },
  ],
  place: [
    { id: 'horn_log', do: 'read', paper: SECOND_PAPER, task: "Find Wilfred Eliot's log of the horn, at {noteSite}" },
    {
      id: 'wilfred', do: 'examine', looks: ['lever', 'machine', 'ship_bell', 'loose_boards', 'mirror', 'strongbox'], task: "Speak to Wilfred, down the horn at {place}",
      scene: { title: "Down the horn", text: "The horn goes out through the wall, like a drainpipe, and opens over the rocks. When you put your ear to it there's breathing at the other end. It's slow, and there's a rattle in it. He's down there with his mouth to the bell of it, up to his chest in the sea. It takes the whole of him, every two minutes, day and night, whenever it's thick; and it has been thick now for eight days." },
      also: [{ when: [{ is: 'lightLit' }], text: "The beam goes over. The breathing catches for a moment. He must be able to see it on the water. No one has had it lit for him before." }],
      answers: [
        { id: 'relieve', label: "Tell him that he's relieved", hint: "It's what one says. Somebody will have to do it, then.", then: "'Mr. Eliot,' you say, 'I relieve you.' It goes away down the pipe. There's a long pause. Then a voice, bubbling, very correct, says: 'Wind south-west. Visibility nil. Two hundred and four vessels, no strandings but the one.' And then, 'I stand relieved.' You hear him slide off the rock. You put your own mouth to the brass, which is warm. You do it for an hour, until your ears ring, to give him a start.", effects: [{ does: 'mark', mark: 'relieved_wilfred' }, { does: 'pass', minutes: 60 }, { does: 'sanity', by: 3 }] },
        { id: 'thank', label: "Thank him, from all of them", hint: "He kept the count. No one has ever told him that they did.", then: "You read it to him, all of it: the dates, and the names of the ships. You say 'Thank you' after each one. It takes some time. There's no sound from below until you get to the ship that struck, and then he says, 'I blew. I blew till I saw stars.' You tell him you know that he did. The next call, when it comes, is the best that you have heard. It's just a very little bit cheerful.", effects: [{ does: 'mark', mark: 'thanked_wilfred' }, { does: 'sanity', by: 4 }] },
      ],
    },
  ],
  after: [
    {
      id: 'no_horn', do: 'examine', at: 'house', looks: ['mirror', 'grandfather_clock', 'machine', 'portrait', 'loose_boards', 'writing_desk', 'map_table', 'piano'], task: "See what is keeping them all awake, at {house}",
      scene: { title: "A quiet night", text: "They're all up. They're sitting on the stairs in blankets, each on a different step, looking at nothing. No one can say what's the matter. It isn't a noise. {horn_friend} gets it first. 'It's stopped,' says {horn_friend}. There's thick fog against every window, and no horn. None of them had noticed it in years, any more than their own hearts. And somewhere out there, since the lamp was lit, there might be a boat." },
      also: [{ when: [{ is: 'marked', mark: 'relieved_wilfred' }], text: "They're looking at you. You had relieved him. You hadn't thought about who was going to relieve you." }, { when: [{ is: 'marked', mark: 'thanked_wilfred' }], text: "You think of the rattle in his chest. Eight days. He has gone to sleep, that's all. Surely that's all." }],
      answers: [
        { id: 'rota', label: "Draw up a rota, and go out and blow", hint: "It's every two minutes. You'd need all of them.", then: "You take the preserving pan, and the practice horn, and a tuba that somebody has never mentioned until now. It's dreadful. It's nothing like. But you've got the breath in the right place; and at ten to four, off the point, small and clear, there's a ship's whistle, two shorts, for 'Thank you, I have you'. She goes by. You never see her. They won't go to bed after that. They want to do it again tomorrow.", effects: [{ does: 'mark', mark: 'household_horn' }, { does: 'morale', by: 8 }] },
        { id: 'carry', label: "Take him something hot", hint: "He has a chest. He's been in the water all this while.", then: "You go down over the rocks with a can of soup. He's asleep with his cheek on the brass, and he's enormous, and somebody long ago sewed 'W.E.' inside that cap. You wait till he has drunk it. He says that it's very good of you, and it's wanted a pinch of salt. You sit there next to him, back to back for warmth, and take the short ones, and leave him the long; and up at the house, one after another, you see the lamps go out.", effects: [{ does: 'mark', mark: 'soup_for_wilfred' }, { does: 'morale', by: 4 }, { does: 'sanity', by: 4 }] },
      ],
    },
  ],
  papers: [
    { title: "W. Eliot: to the relief, whoever he is", text: "You'll be told that anyone can blow a horn. They can't.\n\nOurs goes like this. {Horn_drill1}. Then {horn_drill2}. After that it's {horn_drill3}, and you finish on {horn_drill4}. Two minutes by the clock, and again. If you get it wrong you've told him that he's off Cape Ann, and he'll turn left, and that's him drowned.\n\nNever a cheerful one. There was a relief once who'd been at a wedding.\n\n(Below, typed:) The Board thanks Mr. Eliot for his letter of the 4th, and regrets that the horn is to be discontinued." },
    { title: "Horn log, kept in pencil on a slate", text: "Fog, 31 hrs. The Mary Rose, out of Gloucester. Went by.\nFog, 9 hrs. Somebody's yacht. Went by. Waved, but not at me.\nFog, 60 hrs. A tanker. Went by.\n\nI've found that I don't need the engine. I've got more puff than I had. It's an ill wind.\n\nMy sister left a cake on the rocks. I couldn't manage the candles.\n\nFog, 70 hrs. The Gilmans' ship. I blew. I could see that there was no one looking. They were all looking back at the island. I blew till I saw stars.\n\nNo strandings but the one." },
  ],
};

/** The chapel's flowers, and the woman who used them to say what she could not say out loud. */
export const THE_FLOWER_ROTA: Strand = {
  id: 'rota', chapter: 'chapel', title: "The flower rota",
  approach: [
    { id: 'rota_notice', do: 'read', paper: FIRST_PAPER, task: "Read the chapel's flower rota, at {noteSite}" },
    {
      id: 'vase', do: 'examine', at: ['cemetery', 'village', 'farm', 'cabin'], looks: ['gravestone', 'bookshelf', 'loose_boards', 'mirror', 'writing_desk', 'well_head', 'altar_niche'], task: "Make up Miss Pym's vase as she would have, at {at}",
      scene: { title: "Miss Pym's bucket", text: "Miss Pym did the chapel flowers every Sunday for thirty years. Here's her bucket, and her good scissors, and a vase, and today's are standing in the water, quite fresh. There's nobody about. Whoever cut these cut them this morning. The Order only ever saw that it had been given a nice bunch. But she'd a way of doing it, each stalk in its turn, and if you put them in as she did, they'll say something." },
      puzzle: {
        options: ["Put in the rosemary", "Put in the ivy", "Put in the thrift", "Put in the sea holly", "Put in the lilies"], length: 4, lastIsNever: true,
        told: ["the rosemary", "the ivy", "the thrift", "the sea holly", "the lilies"],
        wrong: "It's a vase of flowers. It looks quite pretty. You can almost hear somebody, a small dry person in a hat, not saying anything.",
        nudge: "She wrote it down for whoever took over: {vase}. The lilies were the Order's. She'd use them for the compost.",
      },
      done: { title: "What it says", text: "You step back. It isn't a bunch of flowers now, it's a face, almost; it's somebody with one shoulder higher than the other, and their head on one side. You know who that is. You met him at the ferry on the way over, going home. It's exactly how he stands. She'd put a different person up there every Sunday, for all of them to sing at, in front of God and the sea; and not one of them had ever seen it but her." },
    },
    { id: 'flower_friend', do: 'ask', of: ['mothers_friend', 'penitent', 'heir', 'order_child'], task: "Ask {flower_friend} who Miss Pym did the flowers for ({flower_friendSite})", spoken: "Miss Pym told me once. She'd had a sherry. Each week she would pick somebody, and do them in flowers, and put them up there where the hymn would go over them. She thought that it might count as asking. 'Not that one, please.' That's all she ever asked. She did me in the spring of '71. I had pneumonia, and I got better. I've never known what to think about it." },
  ],
  place: [
    {
      id: 'anemones', do: 'examine', looks: ['altar_niche', 'piano', 'mirror', 'portrait', 'gravestone', 'loose_boards', 'strongbox'], task: "Look at the flowers that are still being done, at {place}",
      scene: { title: "This week's", text: "There's a fresh vase out. It's got no flowers in it. They're anemones, the sort that live on rocks, dark red, and they've been arranged by somebody with a good eye and new hands. They move a little. When you bend over them they shut, all of them, one after the other. You stand still. By and by the first one opens again to see if you've gone. It's a person. One shoulder's higher. It takes you some time, as you do not often see yourself from behind." },
      answers: [
        { id: 'finish', label: "Put in a sprig of rosemary", hint: "She'd begin with it. It isn't there. Perhaps she can't get it, now.", then: "You'd got a bit in your buttonhole, from the bucket. The anemones make room for it. When you come back past there again the vase has been turned to face the door, and there's a second bunch next to it, very small, in an egg cup. It's of somebody short, in a hat, with her head on one side. You have a look round for more rosemary.", effects: [{ does: 'mark', mark: 'rosemary_for_pym' }, { does: 'sanity', by: 4 }] },
        { id: 'move', label: "Move it to where it can't be sung at", hint: "You'd sooner not be asked about.", then: "You put it in the vestry, on the draining board. It's a relief, for about ten minutes. Then you find that you're cold; not all of you, only down the one side. You hadn't noticed that you were being kept warm. You go and get it. You carry it back in both hands, being careful of the water, and set it down where it was, and say that you're sorry.", effects: [{ does: 'mark', mark: 'pym_keeps_asking' }, { does: 'sanity', by: 1 }] },
      ],
    },
    { id: 'pym_book', do: 'read', paper: SECOND_PAPER, task: "Find Miss Pym's own book of the flowers, at {noteSite}" },
  ],
  after: [
    {
      id: 'bulbs', do: 'examine', at: 'house', looks: ['loose_boards', 'writing_desk', 'mirror', 'portrait', 'grandfather_clock', 'machine', 'map_table', 'piano'], task: "Decide at {house} about Miss Pym's list",
      scene: { title: "Who hasn't been done", text: "You've got her book open on the table, and they have found their own names. No one's said much. It goes back thirty years. There's 'fever', and 'the baby', and 'not to go out in the boat'; and there's a tick by nearly all of them. {flower_friend} has turned over to the back, and has got very quiet. 'She's left a list,' {flower_friend} says. 'Of who's not been done. There's eleven of them. She'd got them down for the winter.'" },
      also: [{ when: [{ is: 'marked', mark: 'buried_properly' }], text: "Two of the eleven you've already buried. Somebody gets up, and puts the kettle on, and stands with their back to you." }],
      answers: [
        { id: 'carry_on', label: "Do the eleven, one each night", hint: "It's only flowers. It may be that it was never the flowers.", then: "There isn't a flower on the island. They use what there is: seaweed, wire, a feather duster. Each of them does somebody. It turns out that you've got to know a person very well to do it, how they hold their head, what they do with their hands; you've to go and look at them first. By the third night people are being looked at all over the house. No one could tell you if it's working. But no one here has ever been so well looked at.", effects: [{ does: 'mark', mark: 'carried_on_the_rota' }, { does: 'morale', by: 8 }] },
        { id: 'tell', label: "Go and tell the eleven", hint: "She never told anybody. You could.", then: "You go round the doors with the book. You'd thought they might be frightened. 'Down for the winter?' says the first. 'Me? She'd put me down?' He has to go and tell his wife. The fourth asks if she could do it for somebody else, instead. By the ninth it's gone ahead of you, and they're waiting on the step. The last one doesn't say anything. He's a big man. He's looking at his own name, in that small dry writing, and holding on to the gate.", effects: [{ does: 'mark', mark: 'told_the_eleven' }, { does: 'pass', minutes: 60 }, { does: 'morale', by: 5 }, { does: 'sanity', by: 4 }] },
      ],
    },
  ],
  papers: [
    { title: "Chapel flowers: to whoever does them after me", text: "Vases are under the sink. The water is to be fresh and not from the font.\n\nThere is an order to it, and I will thank you to keep to it, although no one will tell you why. First, {vase1}. Behind that, {vase2}. Next you want {vase3}, leaning a little. Last of all {vase4}, and stop there. People always go on too long.\n\nThe lilies are sent by the Order. Say thank you, and put them on the compost.\n\nIt doesn't matter if nobody notices. I should worry if they did.\n\nE. Pym" },
    { title: "Miss Pym's book", text: "March. Did young Sam Gilman. He's to give up climbing that mast.\n\nApril. Did the doctor. He doesn't sleep.\n\nJune. Did the Hierophant. I was in two minds. But he had looked so tired.\n\nOctober 15th. Did the old scholar. I did him twice, and it wouldn't come right. I couldn't get his head to stay on one side. It kept lifting up, as if he had heard somebody at the door.\n\nOctober 22nd. My hands are not what they were. The scissors are a difficulty. There are some very pretty things in the pools.\n\nHis nephew has been sent for. I'll do him till I'm sure." },
  ],
};

/** The last post, which went aboard with the families, and did not get off the reef. */
export const THE_LAST_POST: Strand = {
  id: 'post', chapter: 'wreck', title: "The last post",
  approach: [
    { id: 'post_notice', do: 'read', paper: FIRST_PAPER, task: "Read the notice about the last post, at {noteSite}" },
    {
      id: 'pigeonholes', do: 'examine', at: ['village', 'ferry_dock', 'cabin', 'farm'], looks: ['writing_desk', 'strongbox', 'bookshelf', 'loose_boards', 'machine', 'map_table'], task: "Work the sorting frame as the postmistress did, at {at}",
      scene: { title: "The frame", text: "It's a wall of pigeonholes, with a brass flap across each, and a card that says CLOSED, turned to the wall. She'd sent the last bag down to the ship with the families. She would have kept the book, though: what went, and to whom. It's in the drawer beneath, and the drawer's worked from the flaps. She must have thought that was clever. You lift one flap, to see, and a voice in your head says, quite sharply, 'Not until I've finished with this gentleman.'" },
      puzzle: {
        options: ["Lift the flap for the mainland", "Lift the flap for the farms", "Lift the flap for the shore", "Lift the flap for the chapel", "Lift the flap for dead letters"], length: 4, lastIsNever: true,
        told: ["the mainland", "the farms", "the shore", "the chapel", "the dead letters"],
        wrong: "All of the flaps come down at once with a smack. You've had your fingers caught, and you've deserved it.",
        nudge: "She'd always done the round in the same way: {pigeonholes}. And nobody was to touch the dead letters, not ever, not even to dust.",
      },
      done: { title: "Registered, one bag", text: "The drawer slides out. It's all down in her book. On the last day she'd taken in a hundred and sixty letters, and had never seen so many. Everybody who'd stopped behind was writing to somebody. Most of them weren't to people on the mainland at all. They'd given her letters for each other. They had put a stamp on and sent it by way of Kingsport, to be delivered two streets off, since they wouldn't be there when it came. The bag's down as 'aboard'." },
    },
    { id: 'post_friend', do: 'ask', of: ['witness', 'mothers_friend', 'sceptic', 'penitent'], task: "Ask {post_friend} what was in the last post ({post_friendSite})", spoken: "I put one in that bag myself. We all did. We'd thought that we should be dead by the time the ship got in, so you could say what you liked. And I did. I put down all of it, and I put on a stamp. Then I wasn't dead! I've been saying good morning to that person for a week. If you should find that bag, don't read them. Or, if you do, don't look at me." },
    { id: 'post_mistress', do: 'ask', of: ['keeper', 'order_child', 'sea_bound', 'heir'], task: "Ask {post_mistress} why the postmistress went aboard ({post_mistressSite})", spoken: "Hetty Crane went with the bag. She wasn't leaving. She'd only gone to see it stowed, and get a receipt. That was the rule. Then they'd cast off, and there she was at the rail in her slippers, with the pencil in her hand. I waved. I thought that she was waving back. I've thought about it since. I believe she wanted somebody to sign." },
  ],
  place: [
    {
      id: 'mail_room', do: 'examine', looks: ['strongbox', 'loose_boards', 'trapdoor', 'mirror', 'ship_bell', 'cairn', 'tide_pool', 'portrait'], task: "Find the mail bag at {place}",
      scene: { title: "The mail room", text: "It's a cupboard, really, with a grille. The bag's hung up on a hook, out of the wet. She had taken off her cardigan and wrapped it round the bag; and she'd lashed the grille shut, from the inside, with the cord of her dressing gown. The water has been up to here. You can see the line. There's nobody in there now. There's a ledger with a pencil on a string, and it's open at 'Received by', and there's nothing written after it." },
      also: [{ when: [{ is: 'marked', mark: 'at_their_posts' }], text: "Somebody has set a cup down for her on the ledge outside, with a saucer on the top. One of the crew, you'd think." }],
      answers: [
        { id: 'sign', label: "Sign for it", hint: "That was the rule.", then: "You write your name, and the date, and the time, and then, since there's a space for remarks, 'All present and dry.' The pencil's pulled gently out of your fingers. A tick appears next to it. You hear slippers go away along the passage, in no hurry, squelching slightly, and a door shut, as when somebody has finished for the day.", effects: [{ does: 'mark', mark: 'signed_for_the_post' }, { does: 'sanity', by: 4 }] },
        { id: 'ask', label: "Ask her if there's anything for you", hint: "It's silly. One always does ask, though.", then: "There's a silence. Then there's a sort of flutter inside the bag, as if somebody were going through it with a wet thumb. One letter works itself out at the neck and drops on the ledge. It has no stamp. It's addressed to 'The Gentleman at the Grille'. All that's in it is a receipt, made out ready, with a cross in pencil where you're to sign. So you do.", effects: [{ does: 'mark', mark: 'signed_for_the_post' }, { does: 'sanity', by: 2 }] },
      ],
    },
    { id: 'hetty', do: 'read', paper: SECOND_PAPER, task: "Find what Hetty Crane wrote to the head office, at {noteSite}" },
    {
      id: 'drying', do: 'examine', looks: ['mirror', 'loose_boards', 'strongbox', 'ship_bell', 'trapdoor', 'portrait', 'cairn', 'tide_pool'], task: "See to the letters that the sea has got at, at {place}",
      scene: { title: "Eleven that got wet", text: "They've nearly all come through. There are eleven at the bottom that haven't. You lay them out in a row. The envelopes have gone, so there's no telling who they were to, and the ink has run; and what's left is a line here and there. 'I never liked your cooking and I miss it.' 'It was me who shot the dog.' 'You were quite right about Harold.' 'I ought to have asked you to dance.' You didn't mean to read them. There isn't a way to pick them up without it." },
      answers: [
        { id: 'pin', label: "Keep them to pin up where all can see", hint: "Whoever wrote it will know. So will whoever it's for.", then: "You peg them on a string across your back to dry, and climb down like that, fluttering. You'll put them on the board outside the shop with no names. You find yourself hoping for the one about the dance. You think that it's the kind of thing that a number of people might go up and take down, one after the other, when no one was about.", effects: [{ does: 'mark', mark: 'pinned_the_eleven' }, { does: 'morale', by: 3 }] },
        { id: 'sea', label: "Let the sea have them", hint: "They were written by dead men, or so they thought.", then: "You let them go over the side one by one, face down. They don't sink. They go off in a line, very steadily, against the tide, along the shore towards the houses. By the time you've got to the plank the first has come aground, below somebody's garden. You see a curtain move. You remember then that it's been said of the sea here that it always delivers.", effects: [{ does: 'mark', mark: 'sea_delivered' }, { does: 'sanity', by: 3 }] },
      ],
    },
  ],
  after: [
    {
      id: 'delivery', do: 'examine', at: 'house', looks: ['writing_desk', 'loose_boards', 'bookshelf', 'mirror', 'portrait', 'grandfather_clock', 'map_table', 'piano'], task: "Decide at {house} what to do with the bag",
      scene: { title: "A hundred and forty-nine", text: "It's on the kitchen table. They're standing back from it as though it ticked. Every one of them has a letter in there, and nearly every one of them has got a letter in there to somebody else in this room. {post_friend} is the colour of putty. 'We could burn it,' says {post_friend}. 'We wrote those when we were dead.' {post_mistress} says that Hetty Crane sat in that cupboard with the water up to her chin so that these should be delivered. And there it is." },
      answers: [
        { id: 'deliver', label: "Deliver them, every one", hint: "They'll all know everything.", then: "You do it yourself, in the postman's cap. There's a knock, and a flap, and you go on to the next. For an hour there isn't a sound on the island. Then a door opens. Someone's running, in one shoe. There's shouting, in the lane, and it goes on and on, and then it stops as if it had been kissed. You sit down on the wall. There's one left in the bag, for this house. It's for your uncle. It's from the postmistress. It says, 'I always steamed yours open. They were so interesting.'", effects: [{ does: 'mark', mark: 'delivered_the_post' }, { does: 'pass', minutes: 60 }, { does: 'morale', by: 7 }] },
        { id: 'back', label: "Give each back to the one who wrote it", hint: "They can post it again, if they still mean it.", then: "They come up for them one at a time and don't look at you. Some go straight into the stove. {post_friend} holds one for a good while, and then goes across the kitchen, and puts it into somebody's hand, and goes out, and stands in the yard in the rain. By midnight, by your count, forty-one have been burned, and a hundred and eight have been delivered. Hetty would have liked it to be more. But she'd have been pleased with the rate.", effects: [{ does: 'mark', mark: 'gave_back_the_post' }, { does: 'morale', by: 5 }, { does: 'sanity', by: 3 }] },
      ],
    },
    { id: 'post_reply', do: 'ask', of: ['witness', 'mothers_friend', 'sceptic', 'penitent'], task: "See how {post_reply} has taken it ({post_replySite})", spoken: "I got mine. From next door. Twenty years we've shared a wall, and I thought they couldn't stand me. It was four pages. The last thing on it was, 'You sing when you wash up. I turn the wireless off for it.' I haven't known where to put myself. I did the washing-up tonight with my mouth shut. Then I heard their wireless go off. So I had to, didn't I?" },
  ],
  papers: [
    { title: "POST OFFICE: LAST COLLECTION", text: "The last bag goes by the ship. No parcels. No livestock. I have had to ask twice now about livestock.\n\nTo the girl, if she has to do the frame while I'm on the dock: you start with {pigeonholes1}. Then it's {pigeonholes2}, and then {pigeonholes3}. You finish with {pigeonholes4}, and the drawer will open. You leave the dead letters alone. They're not ours. They were in there when I came.\n\nThe Post Office is not responsible for anything that you may say in the belief that you will not be here.\n\nH. Crane" },
    { title: "H. Crane, to the Head Postmaster, Kingsport", text: "Sir, I have the honour to report one bag, a hundred and sixty items, delayed.\n\nThe ship's on some rocks. I've got the bag up on the hook. I have put my cardigan round it. It isn't regulation, but it's a good thick one.\n\nThe gentleman from the engine room says that there is a boat, and that I'm to come this minute. I've asked him if he'd sign for the bag, and he used an expression.\n\nI can't leave it without a signature. You'll understand that, I know. I've never lost one.\n\nIt's quite cold. I remain, Sir," },
  ],
};

/** The Waites used to take a toll of whoever crossed the marsh, and it was never money. */
export const THE_TOLL: Strand = {
  id: 'toll', chapter: 'marsh', title: "The toll",
  approach: [
    { id: 'toll_board', do: 'read', paper: FIRST_PAPER, task: "Read the table of tolls, at {noteSite}" },
    {
      id: 'toll_gate', do: 'examine', at: ['farm', 'cabin', 'village', 'campsite', 'quarry'], looks: ['strongbox', 'lever', 'loose_boards', 'well_head', 'cairn', 'writing_desk', 'machine'], task: "Pay at Granny Waite's box, at {at}",
      scene: { title: "The box", text: "It's an iron box, with a slot, and a stool beside it worn to the shape of one person. Granny Waite had the toll of the marsh road until she died, and her mother before her. She never asked for money, as the marsh has no use for it. There's a tray with some odds and ends, for people who'd come without. There's a smell of peppermint. You've got the distinct idea that if you were to walk by without paying you would be sent for." },
      puzzle: {
        options: ["Pay with a button", "Pay with a crust", "Pay with a hair", "Pay with something true", "Pay with your name"], length: 4, lastIsNever: true,
        told: ["a button", "a crust", "a hair", "something true", "your name"],
        wrong: "It all comes out again at the bottom, in the wrong order, and slightly chewed. From somewhere there's a click of false teeth.",
        nudge: "It's painted up on the board: {toll_gate}. And there's a line about never giving your name, underlined three times by three different people.",
      },
      done: { title: "Something true", text: "You had to say it into the slot. You'd meant it to be some small thing. You said that you had been glad, a little, when the news came, since it was somewhere to go. There's a pause, and then the bottom drawer opens, with a ping, and in it there's your change. It's a ticket, for the crossing, and it's good for a year. And at the back is a bundle of older tickets, never handed in. Each has a name, and what was taken. 'His whistle.' 'Her sense of direction.' 'How his mother's kitchen smelt.'" },
    },
    { id: 'payer', do: 'ask', of: ['sceptic', 'sea_bound', 'penitent', 'witness'], task: "Ask {payer} what the marsh took for the crossing ({payerSite})", spoken: "It took my whistle. You can laugh. I'd got a really good whistle, two fingers, you could've heard it in Arkham. I came over in a hurry one night with no crust. A voice said, 'What have you got, then?' I said it could whistle for it. I've never made a sound since, only air. It's a silly thing to mind. But I had a dog in those days, and he never knew that I was calling him." },
  ],
  place: [
    {
      id: 'toll_house', do: 'examine', looks: ['well_head', 'cairn', 'altar_niche', 'idol', 'gravestone', 'tide_pool', 'mirror'], task: "Find where the tolls are kept, near {place}",
      scene: { title: "What has been taken", text: "It's all here, under the bank, on shelves cut in the peat. It has been dusted. There are jam jars. In one of them somebody's laughing, very faintly, a long way down. There's a limp, folded up. There's a good night's sleep. You find {payer}'s easily, as it goes off when you touch the lid; and just by it there's a very small jar with a very old label, in a round hand. 'The boy at the scholar's. June 1954. Was carried over at night. Paid: what she said to him on the way.'" },
      answers: [
        { id: 'whistle', label: "Take {payer}'s, and leave your own", hint: "You've done without it for twenty-four years.", then: "You have your ticket. It's good for one. You stand there with a jar in each hand for longer than you'd like {payer} to know. Then you put the small one back, and turn it so that the label's to the front. It's got a warm sort of light in it. You had thought that you couldn't remember it because there had been nothing to remember. It's a good deal to have been told, for nothing.", effects: [{ does: 'mark', mark: 'brought_the_whistle' }, { does: 'sanity', by: 3 }] },
        { id: 'both', label: "Take both, and pay for the second", hint: "It'll want something of the same size.", then: "'What have you got, then?' says the bank. You think about it. You give it the winter that you had the flat to yourself, and the snow came down, and you'd got nobody to tell. It's a good one. It takes it gently. You unscrew the small lid there and then. 'Nearly there,' says your mother in your ear, out of breath. 'Look at the stars. That's us, going over. You won't remember any of this. Never mind. I shall.'", effects: [{ does: 'mark', mark: 'brought_the_whistle' }, { does: 'mark', mark: 'what_she_said' }, { does: 'sanity', by: 6 }] },
      ],
    },
    { id: 'granny', do: 'read', paper: SECOND_PAPER, task: "Find Granny Waite's accounts, at {noteSite}" },
  ],
  after: [
    {
      id: 'jars_at_home', do: 'examine', at: 'house', looks: ['strongbox', 'mirror', 'writing_desk', 'loose_boards', 'portrait', 'bookshelf', 'map_table', 'piano'], task: "Open the jar with {payer}, at {house}",
      scene: { title: "Two in the one jar", text: "It isn't only the whistle. You see that as soon as it's in a good light. There's something at the bottom of the jar, small and grey, curled up tight, that has been in with it all these years. {payer} looks at it, and sits down. 'That's the dog,' says {payer}. 'That's when he died. I'd wondered why I never minded. I thought I was just hard.' They came over the marsh together that night, one inside the other, and she'd charged for the two. You can't tip out the one and leave the other." },
      also: [{ when: [{ is: 'marked', mark: 'what_she_said' }], text: "You think of your own, and of the bill for it. You wouldn't have it back in the jar." }],
      answers: [
        { id: 'open', label: "Say that you'd open it", hint: "It'll hurt. It was always going to.", then: "{payer} takes off the lid. Nothing happens for a moment. Then {payer} makes a noise that brings everybody in from the kitchen, and nobody says anything, and somebody very old-fashioned finds a handkerchief. It goes on for about as long as you would mind a dog. Then there's a breath; and two fingers go up. It nearly takes the windows out. They've all got their hands over their ears, and are laughing. Away down the valley, after a bit, something barks.", effects: [{ does: 'mark', mark: 'whistle_came_back' }, { does: 'morale', by: 6 }] },
        { id: 'keep', label: "Say that it will keep", hint: "It has kept until now. There's enough to bear at present.", then: "{payer} thinks about that. The jar goes up on the mantelpiece, between the clock and the tea caddy. 'Not this month,' says {payer}. 'When it's quiet. I'd like to do it properly.' It isn't hidden. Everybody knows what it is. You notice, after a day or two, that people touch the lid in passing, as you'd pat something. And {payer} has begun going about with two fingers up, near the mouth, getting them used to the idea.", effects: [{ does: 'mark', mark: 'whistle_will_keep' }, { does: 'morale', by: 4 }, { does: 'sanity', by: 2 }] },
      ],
    },
  ],
  papers: [
    { title: "TABLE OF TOLLS, painted on a board", text: "ALL PERSONS CROSSING, ON FOOT\n\nFirst, {toll_gate1}. Then, {toll_gate2}. Then, {toll_gate3}. And last, {toll_gate4}.\n\nTHE SAME COMING BACK.\n\nFuneral parties, half. Children in arms, by arrangement.\n\nThose who have not got it about them will be asked what else they have. They are not obliged to like it.\n\nDO NOT GIVE YOUR NAME. DO NOT. Not to me, not to it, not if it asks you nicely.\n\nS. Waite, Toll" },
    { title: "Granny Waite's accounts", text: "I don't set the price. I should like that to be known. I only sit here so that there's a person to ask.\n\nIt used to take what it wanted, before my mother's time. It took all of them, boots and everything. She went out, and she sat down in front of it with her knitting, and she said, 'Now, this won't do.' They were at it four days. A button, a crust, a hair, something true. That's what she'd got it down to.\n\nIt's kept to it, too. It is very honest. It has only got no idea what things are worth to people.\n\nI keep them all dusted. Someone might come." },
  ],
};
