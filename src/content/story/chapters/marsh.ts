/** Three tellings of the marsh: the thing that copies, the village under it, and the man who was made there. */
import { halfOfTheTruth } from '../splitEvidence';
import type { ChapterVariant } from './variantTypes';

/** It copies. It has nobody to teach it but the frightened. */
const THE_VOICE: ChapterVariant = {
  id: 'marsh_voice', chapter: 'marsh', title: "The Marsh: what it has learned to say",
  description: "The last of the four families went into the marsh, to the shrine at {pieceSite}, where the chapel fed the thing that lives in the reeds. It repeats what it hears. My uncle has written down everything that it's ever been heard to say, and there are only nine sentences, and he's put under them, 'Every one of these was somebody's last. It thinks that this is how one says hello.' {person} may know more.",
  asks: ['witness', 'penitent', 'sceptic'],
  spoken: "The chapel fed something in the marsh. The books call it a Shoggoth, and what we have here is a small one. It copies people. My neighbour went in after a cow. For a month after that it stood at the edge of the reeds in the evening, calling the cow. It got the name right and everything. That was the worst part. The cow came.",
  company: { title: "{person} at the edge of the reeds", text: "'Is that you?' say the reeds, in {person}'s own voice. {person} goes grey, and opens {person}'s mouth, and you take hold of a sleeve. The two of you stand there not answering. It's astonishing how rude it feels. After a while the voice says, rather sadly, 'I'll leave the door on the latch, then.'" },
  steps: [
    { id: 'ask', do: 'ask', task: "Ask {person} about the marsh ({personSite})" },
    { id: 'primer', do: 'read', paper: 4, task: "Read what your uncle worked out about the nine sentences, at {noteSite}" },
    {
      id: 'speakers', do: 'examine', at: ['farm', 'village', 'cabin', 'campsite', 'fishing_camp'], looks: ['gravestone', 'loose_boards', 'portrait', 'writing_desk', 'well_head', 'bookshelf'], task: "Find out whose words the marsh has been using, at {at}",
      scene: { title: "Whose they were", text: "Your uncle had been going from door to door with a list. He'd ask, very civilly, whether anyone in the family used to say such and such; and then he would write down the name and the year. Four of them are here on cards, pinned up, in no order at all. If you had them in the order in which it had learned them you might see how it learns." },
      puzzle: {
        options: ["'Is that you?'", "'I'll leave the door on the latch'", "'Mind the step'", "'I'm coming to get you'"], length: 4,
        told: ["the one who asked who was there", "the one who left the door on the latch", "the one who said to mind the step", "the one who was playing"],
        wrong: "Put like that they're only four people who were unlucky near water. You take the cards down, and shuffle them. There's a draught, and somebody at the window says 'Mind the step,' and there's nobody at the window.",
        nudge: "My uncle set down the order of them. It learned from {speakers}. Read in that order it's a good deal less like a monster, and more like something else.",
      },
      done: { title: "How it learned", text: "So the first thing it ever heard was a mother calling to a child. Then it was a wife. Then a neighbour, being kind. The last had been a father playing at bears with his little boy, along the edge of the reeds, in the dusk. They weren't screaming, not one of them. They'd been speaking to someone they were fond of, and it had thought that they meant it. And it had come up out of the water as fast as it could." },
    },
    { id: 'nurse', do: 'ask', of: ['mothers_friend', 'keeper', 'order_child', 'sea_bound'], task: "Ask {nurse} who it was that used to sing to it ({nurseSite})", spoken: "There was one of the chapel women who used to take the bowls out. Miss Peaslee. She'd had a baby once, and hadn't got it any more. She was meant to put down the bowl and come straight away again. But she would stop there half the night. You'd hear her across the marsh, singing it to sleep. After she died, they gave the job to a man who was afraid of it. She wrote the song down for him. He never used it." },
    { id: 'lullaby', do: 'read', paper: 5, task: "Find Miss Peaslee's instructions, at {noteSite}" },
    { id: 'ledger', do: 'read', paper: 0, task: "Read the ledger of offerings at {noteSite}" },
    { id: 'sign', do: 'read', paper: 1, task: "Find another page of the ledger at {noteSite}" },
    { id: 'help', do: 'company', count: 2, task: "Have two people living at the house, to help lay the wards" },
    { id: 'wards', do: 'bring', item: 'salt_ward', count: 1, task: "Make Elder Sign wards from salt and candles" },
    {
      id: 'question', do: 'examine', looks: ['tide_pool', 'well_head', 'cairn', 'idol'], task: "Listen at the edge of the water near {place}",
      scene: { title: "'Is that you?'", text: "It's your mother's voice. It has the little catch in it, and the way she had of going up at the end. 'Is that you? Come in, you'll catch your death.' The reeds don't move. Under the water, close to your boots, something the size of a barn is keeping perfectly still so as to hear what you'll say." },
      answers: [
        { id: 'silent', label: "Say nothing", hint: "Everyone who has answered is in the ledger.", then: "You put your sleeve in your mouth. It tries your uncle. It tries a child. Then it's quiet, and after a time you hear it practising to itself, very low, the sound of a man biting on a wet sleeve and trying not to cry.", effects: [{ does: 'mark', mark: 'kept_silent' }, { does: 'sanity', by: -5 }] },
        { id: 'teach', label: "Teach it something new", hint: "It has only ever been taught by people who were screaming.", then: "'Good evening,' you say. Your voice cracks. There's a long pause. 'Good evening,' say the reeds, in your voice, crack and all. 'Good evening. Good evening.' It says it all the way down the shore, to the herons, to the stones, like a child with a new whistle.", effects: [{ does: 'mark', mark: 'taught_the_marsh' }, { does: 'sanity', by: -2 }] },
      ],
    },
    halfOfTheTruth('want', 'marsh', {
      task: "See what has been left beside the bowls, near {place}", looks: ['tide_pool', 'cairn', 'idol', 'well_head', 'altar_niche', 'gravestone'],
      scene: { title: "Private offerings", text: "There's what the chapel gave it, and there's what people brought by themselves. Those are tucked in behind, where a neighbour wouldn't see. Most are just things to eat. A few have been wrapped, by somebody who had taken trouble over it, and the marsh has moved them up out of the wet." },
    }),
    {
      id: 'sleep', do: 'examine', looks: ['idol', 'cairn', 'tide_pool', 'altar_niche', 'well_head', 'gravestone'], task: "Settle it for the night, as Miss Peaslee used to",
      scene: { title: "The stool", text: "There's a milking stool in the reeds, and in front of it a hollow in the bank, as smooth as a cradle and about the size of a tennis court. The water's shivering all over. It's tired, you think. It's been awake since the nineteenth, with everybody running about and shouting new words at it, and it has been saying them all to itself to try to keep them straight." },
      puzzle: {
        options: ["Hum the first line", "Tell it what day it was", "Say all their names", "Put out the light", "Tell it to be quiet"], length: 4, lastIsNever: true,
        told: ["the first line of the song", "what day it was", "all the names", "putting out the light", "telling it to be quiet"],
        wrong: "It joins in. It does it in nine voices, all together, and louder, with its best sentences, to show you what it can do. You wait with your fingers in your ears until it has run down.",
        nudge: "Miss Peaslee had it all written out. It's {sleep}. And one never tells it to be quiet, since that's what they all said to it, at the end.",
      },
      done: { title: "Settled", text: "You feel a perfect fool; and somewhere in the names, about the fourth of them, you stop feeling one. The shivering slows down. A long ripple goes across from one side of the marsh to the other, and lies flat. Then it says something, thickly, not to you, in a woman's voice that you haven't heard before. 'There's my good boy,' it says. 'There's my good boy.' It's saying it to itself, in case nobody else should." },
    },
    halfOfTheTruth('fate', 'marsh', {
      task: "Read the bowl-minder's slate, near {place}", looks: ['altar_niche', 'idol', 'cairn', 'gravestone', 'well_head', 'tide_pool'],
      scene: { title: "The bowl-minder's slate", text: "The man who had the job after Miss Peaslee was afraid of it, and so he noticed everything. He kept a slate hung from a post, to be handed on to the next man, with whatever was new about the marsh. The last lines are all from this one week. There hasn't been a next man." },
    }),
    { id: 'shrines', do: 'shrines', task: "Shut down the shrine at {next}" },
    { id: 'guardian', do: 'guardian', task: "Meet what comes out of the water at {pieceSite}" },
    { id: 'piece', do: 'piece', task: "Search {pieceSite} for the piece of the seal" },
    {
      id: 'window', do: 'examine', at: 'house', looks: ['mirror', 'loose_boards', 'portrait', 'writing_desk', 'machine'], task: "Listen at the window of {house}, after dark",
      when: [{ is: 'hour', from: 19, to: 6 }], notYet: "The grass has been pressed flat right up to the wall. Whatever did it doesn't care for daylight.",
      scene: { title: "'Is that me?'", text: "It's come up the drain, by the sound of it. There's a voice at the kitchen window, and it's yours. 'Is that me?' it says. It has shut all of the shrines out of its mind, and gone to look for the last person who talked to it. Behind you, on the stairs, {listener} has stopped with a candle. {listener} has gone perfectly white. 'It's asking you a question,' says {listener}." },
      also: [
        { when: [{ is: 'marked', mark: 'fought:marsh' }], text: "There's less of it than there was. It's just enough to fill a sink. It doesn't seem to know that it was you." },
        { when: [{ is: 'marked', mark: 'marsh_said_goodnight' }], text: "'Sleep tight,' it adds, hopefully, in case that's the right answer." },
        { when: [{ is: 'marked', mark: 'counted_by_marsh' }], text: "It has brought back your handkerchief, spread out on the sill." },
      ],
      answers: [
        { id: 'no', label: "Say 'No. That's you.'", hint: "Somebody ought to tell it the difference.", then: "'No,' you say through the glass. 'This is me. That's you.' There's a silence that goes on and on. You hear it trying the words, each way round. 'That's me,' it says at last. 'That's me!' It isn't your voice, or your mother's, or anyone's. It is small, and has got a bubble in it. It goes off down the drain, saying it.", effects: [{ does: 'mark', mark: 'told_it_who_it_is' }, { does: 'sanity', by: 4 }] },
        { id: 'story', label: "Read to it", hint: "It's come to the only house with a light on.", then: "What's to hand is a seed catalogue. You read it that, sitting on the draining board with your back to the window. It likes the beans. {listener} comes down after a while and takes over at the turnips. At some time before it gets light you see that it's gone; and for days afterwards you can hear, right out in the middle of the marsh, someone saying, 'Sow under glass. Sow under glass.'", effects: [{ does: 'mark', mark: 'read_to_the_marsh' }, { does: 'morale', by: 4 }] },
      ],
    },
    { id: 'listener', do: 'ask', of: ['penitent', 'betrayer', 'witness', 'sceptic'], task: "Ask {listener} what is the matter ({listenerSite})", spoken: "One of those voices was my brother. I never told anybody. 'Mind the step.' That's all he was doing, he was seeing somebody home. He's been saying it out there for nineteen years. I go down some nights to hear it. That isn't right, is it? I ought to want it stopped. But if you teach it to talk for itself, then it won't need his any more. The man with the slate left something about that. He was a coward, but he could think." },
    { id: 'coward', do: 'read', paper: 6, task: "Find what the bowl-minder thought about it, at {noteSite}" },
    {
      id: 'voices', do: 'examine', looks: ['tide_pool', 'cairn', 'well_head', 'idol', 'gravestone', 'altar_niche'], task: "Decide with {listener}, beside {place}, what it should keep",
      scene: { title: "Nine sentences", text: "You've come down with {listener}, and a flask. It's a still evening. It knows that you're there. It goes through all the nine of them, one after another, the way a child does who has been told to show what it can do; and when it gets to 'Mind the step,' {listener} puts out a hand and holds your sleeve. Then it stops. It's waiting to be told if that was right." },
      answers: [
        { id: 'keep', label: "Ask it to keep them", hint: "Nobody else has them now.", then: "'Those are good,' you tell it. 'Keep those.' {listener} gets up, and goes to the edge, and says something that you take care not to hear. After a moment the marsh says, 'Mind the step,' and {listener} says, 'I will.' It isn't him. You all three know that it isn't. It's only that somebody should have it by heart.", effects: [{ does: 'mark', mark: 'marsh_keeps_them' }, { does: 'morale', by: 4 }] },
        { id: 'own', label: "Teach it to say something of its own", hint: "They should be let go of, and so should it.", then: "It takes until midnight. You ask it what it can see. That's too hard; nobody ever asked it that. 'Dark,' it says finally. Then, 'Two.' And then, all in a rush, 'Two and a little light.' You both clap. It never says 'Mind the step' again. {listener} listens for it for a week, and then one night sleeps right through.", effects: [{ does: 'mark', mark: 'marsh_speaks_for_itself' }, { does: 'sanity', by: 5 }] },
      ],
    },
  ],
  papers: [
    { title: "Ledger of offerings: the round", text: "The bowls are to be filled at the new moon, and always in the same order, so that It will know the way home.\n\n{order}\n\nIf ever they are to be closed, which God forbid, they must be closed in that order too." },
    { title: "Ledger of offerings: the mark", text: "Paid to the mason, for cutting a sign on the back of the bowl, copied from the hill: two dollars.\n\nThe sign is {glyph}. The old people say that it is the {ordinal} stone{side}, and that It cannot look at it. We have turned the bowl to face the wall, out of kindness." },
    { title: "Ledger of offerings: the last entries", text: "One lamb. One lamb. One dog (ours). Nothing, because of the weather.\n\nIt said 'Is that you?' in my wife's voice, and I answered. I should not have answered. It has been saying my own name since then, and it is getting better at it." },
    { title: "Slip of paper in the ledger", text: "It said a new one tonight. It said 'I don't want to.' I have been trying to think who said that. I'm very much afraid that it may have been It." },
    { title: "Uncle's cards, with a covering note", text: "The nine sentences. I've now been to see the families, and I'm ashamed of the way that I have been talking about it.\n\nThe four oldest came in this order. First it had {speakers1}. That's 1936. After that it had {speakers2}. Then, in the winter, it had {speakers3}. {Speakers4} came last.\n\nI had always supposed that they were cries for help. I wrote so. They aren't. I should think that it was the happiest thing it had ever heard, somebody calling to it out of the dark to come in." },
    { title: "Miss Peaslee, for whoever has the bowls next", text: "You needn't be afraid of it. It's only a baby, though I grant you that it's a big one. It won't settle if it's been frightened, and then nobody gets any rest.\n\nSit down, for a start. Then it's {sleep1}. Then {sleep2}. After that you do {sleep3}, and by then it'll be going off. And {sleep4} is the very last, and come away on tiptoe.\n\nNever tell it to be quiet, please. It has had a great deal of that.\n\nIt's cut a tooth, I think. It has cut several." },
    { title: "The bowl-minder's opinion", text: "I'll say this and then I am going to my sister's.\n\nThey tell us that it's a god, or else a dog. I've fed it for six years and it's neither. It says what we say. That's all that it does. If you go down there scared it's a horror, and I ought to know. If the old woman went down there it was a baby.\n\nSo I ask you what it'll be when they have all finished with it. What's anybody? I had my father's voice until I was past forty. I used to hear it come out of me, at my own boy, and I'd think, who's that?" },
  ],
  barred: { until: 'shrines', text: "Your hands will not close on it. The shrines have to be shut down first." },
  guardian: {
    card: { title: "Over the water", text: "The reeds go flat at {pieceSite}. Black shapes are heaving up out of the bog, all of them the same shape, if it can be called one. Eyes come up in it like bubbles in porridge, and look at you, and go down again. 'Is that you?' it says, on every side. 'Is that you?' It really doesn't know." },
    monsters: [{ kind: 'mire_lurker', count: 3 }],
    fight: { label: "Fight it", then: "'I'm coming to get you!' it says, in the voice of somebody's father, playing." },
    answers: [
      { id: 'goodnight', label: "Say good night to it", hint: "You taught it one good thing. Teach it another.", when: [{ is: 'marked', mark: 'taught_the_marsh' }], then: "'Good evening,' it says, all round you, delighted. 'Good evening,' you say. Then you say, 'Good night,' and walk backwards three steps. It considers that. You can hear it working out what comes after it. 'Good night,' it says. 'Good night. Sleep tight.' You never taught it that. Somebody must have, once. The water closes over, one eye at a time.", effects: [{ does: 'sanity', by: 6 }, { does: 'mark', mark: 'marsh_said_goodnight' }] },
      { id: 'still', label: "Stand as still as a post", hint: "You've kept quiet so far. It hunts by ear.", when: [{ is: 'marked', mark: 'kept_silent' }], then: "It goes over you. There isn't any other way to put it. It is cold and it goes on for some minutes, and you're counted, all your fingers, and the buttons of your coat. It says nothing. You say nothing. When it's gone by, you find that it's taken your pocket handkerchief, and left a folded lily pad there in its stead.", effects: [{ does: 'sanity', by: -8 }, { does: 'mark', mark: 'counted_by_marsh' }] },
    ],
  },
  done: "I have the piece from the marsh. When the last bowl was turned over, my own voice came out of the reeds and said 'Is that me?' It sounded as though it really wished to know. I did not answer. I have been thinking since about what I might have said.",
  closed: "It has ten sentences now, or else it has begun on its own; either way I can hear it from the house when the wind's right. I had thought that we had to do with something that stole people's voices. It had only been spoken to nine times in its life, and it'd kept every one of them.",
  aftermath: [{ does: 'mark', mark: 'marsh_quiet' }],
};

/** There is a village down there, with its lamps lit. */
const THE_DROWNED_ROAD: ChapterVariant = {
  id: 'marsh_road', chapter: 'marsh', title: "The Marsh: the road to Lower Haven",
  description: "The last of the four families went into the marsh, to the shrine at {pieceSite}. My uncle has an old map with a village there called Lower Haven, forty houses and a chapel. On the next map, from 1931, there are only reeds. He's written, 'No bodies. No boats. The rent is still paid every quarter day, in wet money.' There used to be a road to it. {person} has seen the lights.",
  asks: ['keeper', 'sea_bound', 'order_child'],
  spoken: "There was a village in that marsh. My mother danced there. It went down in one night, in 1931, and nobody drowned. That's what they'll tell you, nobody drowned, and then they change the subject. Go out there after dark some time, and put your lamp out. Don't look at the reeds. Look at the water.",
  company: { title: "{person} on the drowned road", text: "'Forty-one,' says {person}. 'There were forty houses. I can count forty-one lit.' You count them too. The last is new; you can see the ladder against it. A figure on the ladder, a long way down, takes off its hat to you. {person} waves back before thinking about it." },
  steps: [
    { id: 'ask', do: 'ask', task: "Ask {person} about the village in the marsh ({personSite})" },
    { id: 'postman', do: 'read', paper: 4, task: "Read the old postman's round for Lower Haven, at {noteSite}" },
    {
      id: 'sorting', do: 'examine', at: ['village', 'ferry_dock', 'farm', 'cabin'], looks: ['writing_desk', 'strongbox', 'loose_boards', 'bookshelf', 'machine', 'cairn'], task: "Sort the undelivered post for Lower Haven, at {at}",
      scene: { title: "Dead letters", text: "There's a whole sack of it: forty-seven years of post, for forty houses that aren't there. Nobody had liked to send it back. There are seed lists, and a wedding invitation, and a great many bills. Four letters are newer than the others and the ink on them has run. If you sorted them as the old postman walked them, you'd at least know where the houses were." },
      puzzle: {
        options: ["The smithy", "The house with the blue door", "The schoolhouse", "Mrs. Thaxter's", "The pump"], length: 4,
        told: ["the smithy", "the blue door", "the schoolhouse", "Mrs. Thaxter's", "the pump"],
        wrong: "That would have taken him twice across the green and through somebody's hen run. You can feel the disapproval coming up out of the sack. You tip them out on the floor again.",
        nudge: "He'd walked it for twenty-two years, and he put it all down: {sorting}. No one ever writes to the pump.",
      },
      done: { title: "Forty houses", text: "It makes a street. You could walk down it with your eyes shut. And now that they're in order you see that the four with the run ink aren't to Lower Haven. They're from it. They're all in one hand, small and quick; they have been posted, one every spring, in a box that's six feet under water; and they are all addressed in the same way. 'To Anybody, at Kingsport.'" },
    },
    { id: 'dancer', do: 'ask', of: ['mothers_friend', 'sceptic', 'witness', 'penitent'], task: "Ask {dancer} about the people of Lower Haven ({dancerSite})", spoken: "My mother was going to marry a man from there. He went home on the Wednesday to fetch his good boots. She used to take me out there on Sundays, and she'd lie down flat on the bank with her face in the water. She'd come up smiling. She said that he hadn't aged a day, and there she was with her knees gone. There are manners about it, she said. You can't just shout down a well. She wrote them out for me." },
    { id: 'manners_below', do: 'read', paper: 5, task: "Find what she wrote about calling on people down there, at {noteSite}" },
    { id: 'survey', do: 'read', paper: 0, task: "Read the surveyor's notes at {noteSite}" },
    { id: 'sign', do: 'read', paper: 1, task: "Find the chapel's rent book at {noteSite}" },
    { id: 'rope', do: 'bring', item: 'rope', count: 1, task: "Find or braid a rope, to be sure of getting back" },
    { id: 'wards', do: 'bring', item: 'salt_ward', count: 1, task: "Make an Elder Sign ward from salt and candles" },
    {
      id: 'cairns', do: 'examine', looks: ['cairn', 'gravestone', 'well_head'], task: "Find the old road after dark, with your light out", opens: true,
      scene: { title: "The road markers", text: "Your eyes get used to it. There is a glow in the water, yellow, in squares. Windows. Between them runs a pale line, and that's the road, and it's the top of its wall that you are standing on. The markers are still there, just breaking the surface, and each has something cut into it that you can read with your fingers." },
      when: [{ is: 'hour', from: 19, to: 6 }, { is: 'lightOut' }], notYet: "You can see nothing but reeds. {person} said to come after dark, and to put the lamp out.",
      puzzle: {
        options: ["The marker with a fish", "The marker with a wheel", "The marker with a sheaf", "The marker with a hand", "The marker with a jug"], length: 4,
        told: ["the fish", "the wheel", "the sheaf", "the hand", "the jug"],
        wrong: "You go in to the thigh. It's warm. Something takes hold of your boot, quite gently, and sets it back on the wall for you. You feel your way to the beginning again.",
        nudge: "I have been over the survey with a ruler. The road to Lower Haven goes by {cairns}. There's one marker that he says only leads to the pub.",
      },
      done: { title: "Lower Haven", text: "You're over the middle of it. You look straight down the chapel chimney. There are people at their supper, and a child practising the piano; you can hear it, slow and wrong and very clear, coming up through your feet. No one down there looks unhappy. A woman comes out to shake a cloth, and sees the soles of your boots." },
    },
    halfOfTheTruth('want', 'marsh', {
      task: "See what is laid on the ledge at {pieceSite}", looks: ['altar_niche', 'cairn', 'idol', 'well_head', 'gravestone', 'tide_pool'],
      scene: { title: "The ledge", text: "People have left things here for the ones below. A good few have been taken in, and a receipt left. There are some that weren't meant for Lower Haven, and those have been put on one side, very properly, with a slate over them against the rain: 'Not ours. Private. Did not read past the first line.'" },
    }),
    {
      id: 'basket', do: 'examine', looks: ['well_head', 'tide_pool', 'trapdoor', 'altar_niche', 'idol', 'gravestone', 'cairn'], task: "Send the right things down, before you ask for anything",
      scene: { title: "The basket", text: "There's a basket on a line that goes straight down into the lit water. Next to it is a box where the callers of forty years have kept what's needed. You wouldn't go to anybody's house with your hands empty; and you've the feeling that you are being observed, from behind a good many net curtains, to see if you've been nicely brought up." },
      puzzle: {
        options: ["Send down a newspaper", "Send down a loaf in oilcloth", "Send down the letters", "Send down a dry handkerchief", "Send down a lit match"], length: 4, lastIsNever: true,
        told: ["the newspaper", "the loaf", "the letters", "the dry handkerchief", "the lit match"],
        wrong: "It comes back up with everything still in it, tidied. No note. One lace curtain, thirty feet down, falls back into place.",
        nudge: "Her mother's rule was {basket}. One doesn't send down fire. It's not that it would hurt them. It would only make them sad.",
      },
      done: { title: "Received with thanks", text: "The line gives two tugs. When you pull up the basket it's lighter, and there's a receipt in it, stamped. You look over the edge. There's a man reading the newspaper aloud to a ring of people on the green. You see him stop, and turn back to the front, to look at the date; and they all look up at you, forty households, with nothing in their faces but the wish not to make you feel uncomfortable." },
    },
    halfOfTheTruth('fate', 'marsh', {
      task: "Read what somebody has nailed to the post at {pieceSite}", looks: ['cairn', 'gravestone', 'idol', 'well_head', 'altar_niche', 'tide_pool'],
      scene: { title: "Parish notices, upper", text: "It's the parish notice board, or the dry end of it. They've had it brought up here on a pole, so that anyone who's passing can put up what might concern the village. There's a lost cat, from 1938. Someone has been putting up notices about this last week too, and has not known what to make of what they saw." },
    }),
    {
      id: 'well', do: 'examine', looks: ['well_head', 'tide_pool', 'trapdoor', 'altar_niche', 'idol'], task: "Speak to whoever answers at the well of {pieceSite}", opens: true,
      scene: { title: "The well", text: "It stands up out of the bog, on its own, with its bucket. It's a deep one. At the bottom is a small round lighted picture of a man in a waistcoat, looking up. He calls out something. Then he puts it in the bucket, as anybody would who'd had this trouble with visitors before, and rings the bell for you to wind it up." },
      answers: [
        { id: 'agree', label: "Read it, and agree", hint: "They seem reasonable people.", then: "'Sir, the green stone was left with us for safe keeping, and it hums. We've none of us slept since the nineteenth. If you'd take it away we should be obliged. The thing in the top field came with it, and we'd be glad if you'd see to that as well. We are quite comfortable here. Kindly do not drain anything.'\n\nYou write YES on the back, and send it down.", effects: [{ does: 'mark', mark: 'promised_haven' }, { does: 'sanity', by: 2 }] },
        { id: 'ask', label: "Ask them if they want to come up", hint: "Nobody seems to have asked.", then: "He reads it, and passes it round. Someone fetches a chair for an old woman so that she can read it too. The bucket is some time in coming up. 'That is kindly meant,' it says. 'We had a meeting about it in 1931. There were two in favour.' Then there's something else, in another hand, small and quick: 'I was one of them. Is there still a Kingsport?'", effects: [{ does: 'mark', mark: 'asked_haven' }, { does: 'sanity', by: -4 }] },
      ],
    },
    { id: 'shrines', do: 'shrines', task: "Shut down the shrine at {next}" },
    { id: 'guardian', do: 'guardian', task: "Meet the thing in the top field, at {pieceSite}" },
    { id: 'piece', do: 'piece', task: "Search {pieceSite} for the piece of the seal" },
    {
      id: 'visitor', do: 'examine', at: 'house', looks: ['loose_boards', 'mirror', 'writing_desk', 'machine', 'portrait'], task: "See who has come to {house}, after dark",
      when: [{ is: 'hour', from: 19, to: 6 }], notYet: "There's a trail of drips up to the door, and then back again, several times over. I think someone has lost their nerve. They may try again after dark.",
      scene: { title: "One of the two in favour", text: "She's about nineteen. She's in a cotton frock and a cardigan, from 1931, and she's holding a small suitcase with both hands, and the water runs off her in a steady sort of way and doesn't stop. 'It's Ada Thaxter,' she says. 'I'm sorry to come so late. I was up the ladder when you called, and I thought, well, now or never. You did say that there was still a Kingsport?'" },
      also: [
        { when: [{ is: 'marked', mark: 'drowned_haven' }], text: "'You needn't say about the others,' says Ada. 'I was on the ladder. I saw the light come down. I just kept climbing.'" },
        { when: [{ is: 'marked', mark: 'asked_haven' }], text: "It was her hand, then, in the bucket, small and quick. She has brought your note with her. You'd asked, she says. In all that time you were the only one who had." },
      ],
      answers: [
        { id: 'in', label: "Ask her in, and find a towel", hint: "It won't help, but it's what one does.", then: "She stands on the mat in the hall and looks at the electric light. She won't sit down, on account of the chairs. {hostess} brings some tea, and Ada holds it; and as she warms up you see that there's a line at the corner of her mouth, and then two. She sees it as well, in the hall mirror. 'Oh,' says Ada, with great interest. 'It's catching up.'", effects: [{ does: 'mark', mark: 'ada_came_in' }, { does: 'morale', by: 3 }] },
        { id: 'porch', label: "Sit out in the porch with her", hint: "She keeps looking back at the marsh.", then: "You take out two chairs and a blanket. She wants to know about talking pictures. She'd like to know whether hats are still worn. You tell her about the war, and there's rather a lot of it, and she says, 'Goodness. We only had the geese.' By midnight there's a line at the corner of her eye that wasn't there before. She has noticed it too.", effects: [{ does: 'mark', mark: 'ada_on_the_porch' }, { does: 'sanity', by: 4 }] },
      ],
    },
    { id: 'hostess', do: 'ask', of: ['mothers_friend', 'keeper', 'heir', 'order_child'], task: "Ask {hostess} how Ada is getting on ({hostessSite})", spoken: "Ada's no trouble. She has done all the washing up, twice. But I put her in the bath to see if it'd help, and she asked me to let the water out, she wants to be dry. It's a year for every hour or so. I've been counting. She was nineteen on the step. She'll be sixty-six by the end of tomorrow, and then I suppose it'll stop. She knows. There was something about it in what the council wrote to her when she went." },
    { id: 'council_letter', do: 'read', paper: 6, task: "Find the council's letter to Ada, at {noteSite}" },
    {
      id: 'ada', do: 'examine', at: 'house', looks: ['mirror', 'writing_desk', 'portrait', 'bookshelf', 'loose_boards'], task: "Talk to Ada at {house} about what she wants",
      scene: { title: "Ada, at forty", text: "She's in front of the glass on the landing, trying on your uncle's reading spectacles. She has got them to suit her. There's some grey coming in over the ear, and she keeps turning her head, to see it. 'I look like Mother,' says Ada. 'I never thought that I'd get to.' It's a quarter to six. If she went down again now she would be as she is for good. If she stays till tomorrow night she'll be old." },
      answers: [
        { id: 'stay', label: "Tell her that there's a ferry coming", hint: "Kingsport's still there. She'd be sixty-six in it.", then: "'I'd get the bus,' says Ada. 'By myself. With a purse.' She thinks about that for some time, with her eyes shining. By the next evening she's a stout old lady with a bad hip, in {hostess}'s second-best coat, and she's sitting on the hall chair, dry as a bone, with her suitcase on her knees. She won't be parted from it. She doesn't intend to miss another boat.", effects: [{ does: 'mark', mark: 'ada_waits_for_the_boat' }, { does: 'morale', by: 6 }] },
        { id: 'back', label: "Offer to walk her back to the road", hint: "Forty is a good age to be. She'd have the piano.", then: "She takes your arm. At the first of the markers she stops and gives you the spectacles. 'I shan't need them,' she says. 'I can see everything from there.' Then she goes down the wall, step by step, with her suitcase, a woman of forty coming home from a day out; and there's somebody in a waistcoat running up the road to meet her, with his arms out, and he's not aged a day.", effects: [{ does: 'mark', mark: 'ada_went_home' }, { does: 'sanity', by: 5 }] },
      ],
    },
  ],
  papers: [
    { title: "Surveyor's notes, Lower Haven road", text: "Re-walked it, to see if it could be raised. The markers stand proud at low water, but there are more of them than there should be, so I set down the true ones. From the hard you go to {cairns1}. Then {cairns2}. Then strike out for {cairns3}, though it looks to be the wrong way. {Cairns4} brings you out on the green.\n\nThe other one only goes to the pub. I mention it because I went there.\n\nAs to the shrines, they are to be shut in their proper order, if at all. {order}" },
    { title: "Chapel rent book", text: "Lower Haven, Michaelmas quarter: $40, wet. Dried on the stove.\nLady Day: $40, wet. With a jar of honey. (How?)\n\nThey've asked to have a sign cut upon their well, 'for the noise'. It is {glyph}. The old scholar says it's the {ordinal} stone{side}, and that they have more sense than we have. Struck out: he's not to be let see this book again." },
    { title: "Parish council, Lower Haven, 1931", text: "It was put to the meeting that it was going to happen on Thursday in any case, and the only question was whether to be cross about it. Mr. Thaxter asked if there'd be post. It was thought not. Resolved to bring the geese in." },
    { title: "Label on a jar of honey", text: "FOR THE PEOPLE UPSTAIRS." },
    { title: "Postman's round, Lower Haven", text: "For the relief man. Mind the geese.\n\nYou come in by the hard. First is {sorting1}, and he'll talk. Then you go on to {sorting2}. Then it's {sorting3}, and you'll want to have peppermints on you. Last there's {sorting4}, and she'll have the kettle on, and that's you done.\n\nThere's no box at the other place, whatever anybody's told you for a joke.\n\n(In pencil, later:) I went out on the Friday the same as always. You could see all of them, going about. I stood on the bank with the bag. I didn't know what was the regulation." },
    { title: "Calling on people below", text: "Now this is how it's done, and I won't have you going out there and showing me up.\n\nYou don't shout. You send the basket. Put in {basket1}, before anything, since they do like to know. Next time it's {basket2}. After it you send down {basket3}, if there are any. And with the last you send {basket4}, because somebody will be wanting it, and won't say.\n\nNo fire of any kind. They used to sit round it, you see.\n\nHe has still got my ring. I can see it on the nail by the door. I expect that he thinks I'm only late." },
    { title: "Parish Council of Lower Haven, to Miss A. Thaxter", text: "Dear Ada, the Council has met about your wish to go up, and it was carried, with one against, and that was your father, who has asked me to say that he will change it to an abstention.\n\nYou should know that it'll all come at once. It has only been put by. It's yours, and nobody can say that you're not entitled to it.\n\nIf you want to come home again you've only to walk down the road. We shall not say, 'We told you so.' It has been put to the vote that nobody is to say it.\n\nTake a cardigan." },
  ],
  barred: { until: 'shrines', text: "Your hands will not close on it. The shrines have to be shut down first." },
  guardian: {
    card: { title: "The top field", text: "Where the light goes across the bog it goes grey. It has already had the reeds, and the birds in them, which are standing up quite perfectly and would go to powder if you breathed. It's a Colour. It drifts to and fro above the roofs like somebody trying the handles of parked cars. Under it, black shapes shoulder up out of the mud to get away." },
    monsters: [{ kind: 'whisperer', count: 1 }, { kind: 'mire_lurker', count: 1 }],
    fight: { label: "Fight it", then: "Far down below, somebody is drawing the curtains, one house after another." },
    answers: [
      { id: 'lamp', label: "Lower a lit lamp into the well, and shut it in", hint: "It follows a light. Needs a light in your hand, and two pieces of scrap wood.", when: [{ is: 'lightLit' }, { is: 'carrying', item: 'scrap_wood', count: 2 }, { is: 'unmarked', mark: 'promised_haven' }], then: "You let the light down on the bucket rope, slowly, and the Colour comes round, and pours itself in after it like dirty water going down a sink. You put the boards across. You're half way home, and pleased with yourself, before you remember what's at the bottom of that well. In the morning there are forty windows. The rent has not been paid since.", effects: [{ does: 'take', item: 'scrap_wood', count: 2 }, { does: 'mark', mark: 'drowned_haven' }, { does: 'sanity', by: -10 }] },
      { id: 'lead', label: "Lead it away over the marsh with your lamp", hint: "It follows a light. You'll have to walk ahead of it.", when: [{ is: 'lightLit' }], lacking: "You need a light in your hand, and lit.", then: "You walk backwards, holding up the light, by the way you came: {cairns3}, {cairns2}, {cairns1}. It follows like a cow. When you get to the shore you throw the light as far out as you can, over the deep water, and lie down flat. When you look up there's one star, low down, of no colour that you know, going out to sea. All along the marsh the windows come on again.", effects: [{ does: 'mark', mark: 'saved_haven' }, { does: 'sanity', by: 3 }] },
    ],
  },
  done: "I have the piece from the marsh. They sent it up in the bucket, wrapped in a clean tea towel, with a note: 'With thanks. We had not liked to say, but it was in very poor taste.' I've got the tea towel. It says A PRESENT FROM LOWER HAVEN, and it isn't quite dry.",
  closed: "There were two in favour, in 1931. I have met one. I asked her what had become of the other, and she laughed, and said that he had only wanted to get out of the washing up. It had never crossed my mind that one could be drowned for forty-seven years, and be chiefly bored.",
  aftermath: [{ does: 'mark', mark: 'knows_lower_haven' }, { does: 'give', item: 'preserves', count: 2 }],
};

/** A quiet man who pays his bills and does not know what he is. */
const MR_REED: ChapterVariant = {
  id: 'marsh_man', chapter: 'marsh', title: "The Marsh: Mr. Reed",
  description: "The last of the four families went into the marsh, to the shrine at {pieceSite}, and gave their piece of the seal to somebody there to mind. My uncle's note says, 'Mr. Reed has it. Be careful how you ask. He's the best neighbour I ever had, and I have never been able to find out where he was born. I don't believe he was.' {person} knows him.",
  asks: ['mothers_friend', 'sceptic', 'witness'],
  spoken: "Mr. Reed? Everybody likes him. He came out of the marsh one spring, must be thirty years ago, and asked if there was any work. He's never been ill. He's never been late. He comes to all the funerals, and he copies the rest of us, when to sit and when to stand. I asked him once what his first name was. He laughed, and went home. I heard him asking it to himself all the way down the lane.",
  company: { title: "{person} calls on Mr. Reed", text: "'Morning, Mr. Reed!' calls {person}. 'Morning, Mr. Reed!' says a pleasant voice behind the reeds; then, after just a moment too long, it says, 'Morning, {person}.' {person} smiles. 'He always does that,' {person} says. Then the smile stays where it is for a while, with nothing behind it." },
  steps: [
    { id: 'ask', do: 'ask', task: "Ask {person} about Mr. Reed ({personSite})" },
    { id: 'tick', do: 'read', paper: 4, task: "Read Mr. Reed's account at the shop, at {noteSite}" },
    {
      id: 'round', do: 'examine', at: ['village', 'farm', 'ferry_dock', 'cabin', 'church'], looks: ['mirror', 'loose_boards', 'gravestone', 'bookshelf', 'strongbox', 'cairn', 'writing_desk'], task: "Follow Mr. Reed's morning, from {at}",
      scene: { title: "The same every day", text: "You could set your watch by him, people say, and it turns out that they do. He has worn a path. You stand where he stands, and look where he'd look. There's a gap in the hedge here, and through it you've got a view into four different lives. He comes by each morning and has a look at how it's done. If you knew which he goes to first, you'd know what he had thought was the most important." },
      puzzle: {
        options: ["Watch the man shaving", "Watch the woman laying a table", "Watch the children being kissed", "Watch the old couple bickering", "Watch the dog being let out"], length: 4,
        told: ["the man shaving", "the woman laying a table", "the children being kissed", "the old couple bickering", "the dog being let out"],
        wrong: "It doesn't fit. You'd be at the wrong window at the wrong time, and all you would see is somebody's back. He'd have been late, and he's never been late.",
        nudge: "The shop had noticed. They set their clock by it: {round}. He takes his hat off to the dog, but he doesn't stop for it.",
      },
      done: { title: "What he goes to see", text: "You do the whole round, a quarter of an hour at each. How to have a face. How to have a guest. How to go away from somebody. And the old couple are what he stays longest for. They've been having the same quarrel about a window since before the war. You'd thought that he must come for the words. But you see her, without stopping, push his cup nearer to his hand; and you'll bet that was what he came for. You'll bet that he's never known what to do about it." },
    },
    { id: 'widow', do: 'ask', of: ['keeper', 'penitent', 'witness', 'sea_bound'], task: "Ask {widow} who was drowned in 1948 ({widowSite})", spoken: "In '48 there was a commercial traveller. Thomas Reed. He sold brushes. He went across the marsh for a short cut, with his case. The spring after that, in walks Mr. Reed. Same face. Same suit, even. We all saw it, and we looked at each other, and somebody said, 'Good morning.' And that was that, you see. After that you couldn't very well say anything. There was a wife, on the mainland. She wrote." },
    { id: 'reeds_wife', do: 'read', paper: 5, task: "Find the letter from the first Mr. Reed's wife, at {noteSite}" },
    { id: 'doctor', do: 'read', paper: 0, task: "Read what the doctor wrote about him, at {noteSite}" },
    { id: 'sign', do: 'read', paper: 1, task: "Find what the chapel wrote about him, at {noteSite}" },
    {
      id: 'parlour', do: 'examine', looks: ['idol', 'altar_niche', 'cairn', 'well_head', 'mirror', 'portrait'], task: "Call at Mr. Reed's, beside {place}", opens: true,
      scene: { title: "Mr. Reed's parlour", text: "He's built it from the outside in, from looking through other people's windows. There's a mantelpiece, with nothing under it. The clock has a painted face. All the books on the shelf are the same book. It's as clean as a pin. And on the table, on a doily, he's set out what he thinks you'd like, which is a cup of hot marsh water, with a biscuit made of clay." },
      answers: [
        { id: 'drink', label: "Drink the tea", hint: "He has gone to some trouble.", then: "It tastes of leaves and pennies. 'Lovely,' you say. From the other room there's a sound like an entire bog relaxing. 'I never know if it's right,' says Mr. Reed's voice. 'Nobody ever says.'", effects: [{ does: 'mark', mark: 'drank_reeds_tea' }, { does: 'sanity', by: -3 }] },
        { id: 'mirror', label: "Look at what he sees when he shaves", hint: "There's a mirror. It has been painted, too.", then: "He's painted a face on the glass, quite a good one, a little like the constable's and a little like the late King's. You scratch at the corner. There is real glass under it. If ever he should see that, you think, he'd have to know.", effects: [{ does: 'mark', mark: 'found_reeds_mirror' }] },
      ],
    },
    halfOfTheTruth('want', 'marsh', {
      task: "See what he has been keeping for people, near {place}", looks: ['altar_niche', 'idol', 'tide_pool', 'cairn', 'strongbox', 'gravestone'],
      scene: { title: "Lost property", text: "He goes out early along the edge of the marsh and picks up what's been left there. It upsets him that people should have lost things. He's got them in a row, dusted, each with a ticket: 'Found.' He can't tell an umbrella from an offering. One or two of them have been private." },
    }),
    { id: 'wards', do: 'bring', item: 'salt_ward', count: 1, task: "Make an Elder Sign ward from salt and candles" },
    {
      id: 'case', do: 'examine', looks: ['cairn', 'tide_pool', 'well_head', 'altar_niche', 'idol', 'gravestone', 'portrait', 'mirror'], task: "Go through the traveller's sample case, near {place}",
      scene: { title: "The sample case", text: "It's been in the marsh for thirty years, and it's as good as new; somebody has oiled the clasps. T. REED, BRUSHES. It has got four straps, and four little trays that lift out, and it has been gone through again and again by somebody trying to work out from it what sort of man he was. There's a catch in the bottom that he can't ever have found. You'd have to take out the trays as the wife says." },
      puzzle: {
        options: ["Lift out the clothes brushes", "Lift out the shaving brushes", "Lift out the bottle brushes", "Lift out the one for a doll's house", "Lift out the order book"], length: 4,
        told: ["the clothes brushes", "the shaving brushes", "the bottle brushes", "the one for a doll's house", "the order book"],
        wrong: "It jams. Behind you a pleasant voice says, 'I never could get it to go any further, either,' and you turn, and there's nobody, but the reeds are moving.",
        nudge: "His wife knew how it was packed, since she'd done it. It's {case}, and then one presses on the lining.",
      },
      done: { title: "Under the lining", text: "There's a photograph in the bottom: a plain woman, squinting, and a baby, or most of a baby; it had moved. On the back is 'T. from D. and the Bump. Don't be late.' So there were two of them. He had a joke that he told, and a joke that he didn't. And for thirty years somebody has worn his face, and paid his bills, and never let anyone down, and has had no idea that he was expected home." },
    },
    halfOfTheTruth('fate', 'marsh', {
      task: "Read his notes on the visitors, near {place}", looks: ['well_head', 'cairn', 'gravestone', 'altar_niche', 'idol', 'tide_pool'],
      scene: { title: "The visitors' book", text: "He'd bought a proper visitors' book, with a ribbon. Nobody visits, so he's put down whoever goes past. He has tried very hard to say what each of them was doing. It's a week since anybody walked by here who was well, and he hasn't liked to draw attention to it." },
    }),
    {
      id: 'manners', do: 'examine', looks: ['tide_pool', 'gravestone', 'idol', 'cairn', 'well_head'], task: "Make a proper visit of it, as he has learned that one does",
      scene: { title: "A proper visit", text: "He's standing with his back to you, looking out at the water: a tall man, in a good suit, a trifle damp at the cuffs. He's waiting for you to begin. You remember what the chapel wrote: he only knows one way for it to go, and if it goes another way he doesn't know what he is supposed to be." },
      puzzle: {
        lastIsNever: true,
        options: ["Remark on the weather", "Ask after his health", "Admire something", "Say you mustn't keep him", "Ask where he comes from"], length: 4,
        told: ["the weather", "his health", "something to admire", "that one mustn't keep him", "where he comes from"],
        wrong: "He turns his head rather too far. For a second there is nothing on the front of it. Then he gives a cough, and it comes back, and he looks out at the water again. 'Begin again?' says Mr. Reed. 'I'd so much rather that we began again.'",
        penalty: [{ does: 'sanity', by: -4 }],
        nudge: "One pays a call on Mr. Reed in a set order, like a dance: {manners}. And never the other thing. It's the only question that he can't answer, and it frightens him.",
      },
      done: { title: "'You must come again'", text: "He turns round, beaming. It's a very nice face. 'There,' says Mr. Reed. 'There, now, wasn't that pleasant! You must come again. Everybody must.' He shakes your hand, and his own is firm and dry, and has got no lines on it. 'You'll be wanting the parcel,' he says. 'They did say that somebody would. I'm afraid the garden is in rather a state.'" },
    },
    { id: 'shrines', do: 'shrines', task: "Shut down the shrine at {next}" },
    { id: 'guardian', do: 'guardian', task: "See Mr. Reed about the parcel, at {pieceSite}" },
    { id: 'piece', do: 'piece', task: "Search {pieceSite} for the piece of the seal" },
    {
      id: 'hat', do: 'examine', at: 'house', looks: ['loose_boards', 'portrait', 'mirror', 'writing_desk', 'grandfather_clock'], task: "See what has been left in the hall of {house}, after dark",
      when: [{ is: 'hour', from: 19, to: 6 }], notYet: "There's a smell of wet leaves in the hall. It was only after dark, somebody told me, that he used to walk about.",
      scene: { title: "The hat on the peg", text: "It's Mr. Reed's hat, on the peg next to yours, as if he'd just come in. There's a drop hanging from the brim. Under it, on the hall table, is the commonplace book, and it has been left open at the page where nothing's written, with a pencil laid across. 'When by yourself:' it says. The whole house has gone quiet. You think that he's asking." },
      also: [
        { when: [{ is: 'marked', mark: 'mr_reed_stays' }], text: "He's out there on the path, under the tree, looking the other way with great tact. He'll come in if he's asked. He won't if he isn't." },
        { when: [{ is: 'marked', mark: 'mr_reed_knows' }], text: "You had seen him go into the water, and there'd been more and more of him. There must have been a little that didn't go." },
        { when: [{ is: 'marked', mark: 'fought:marsh' }], text: "You put an end to him. You saw the suit fall down. It must have been put on again by something, in the dark, that hadn't quite got the trick of the buttons, and only knew that there was somewhere it was expected." },
      ],
      answers: [
        { id: 'book', label: "Sit down and fill in the page", hint: "'When by yourself:'", then: "It's harder than you'd think. You put, 'Whistle.' You put, 'Talk to the kettle.' You put, 'Wonder whether you ought to have said something different,' and cross that out, and then put it in again. By the time you have finished the page is full, and the hat's gone from the peg. Down the lane someone's whistling, rather well, a tune that nobody taught him.", effects: [{ does: 'mark', mark: 'filled_the_page' }, { does: 'sanity', by: 5 }] },
        { id: 'supper', label: "Lay another place at supper", hint: "He's been looking in at windows for thirty years.", then: "It's a tight fit. Nobody asks who it's for. Through the soup there's one empty chair, and then you all look up and it isn't. 'I hope I'm not late,' says a pleasant voice. {bereaved} passes the salt. No one can remember, afterwards, just what he looked like, only that he'd eaten everything, and the spoon as well, and had said that it was lovely.", effects: [{ does: 'mark', mark: 'reed_came_to_supper' }, { does: 'morale', by: 5 }] },
      ],
    },
    { id: 'bereaved', do: 'ask', of: ['mothers_friend', 'order_child', 'betrayer', 'heir'], task: "Ask {bereaved} about the photograph from the case ({bereavedSite})", spoken: "That baby. Let me see it. I know who that is. She came over on the boat two summers ago, a big woman, thirty or so, asking after her father. She'd got a photograph. We sent her away. What else could we do? He was standing right there behind her in the shop, with his basket. He raised his hat. She said, 'Excuse me,' and went round him. She left a letter, in case. No one has dared to open it." },
    { id: 'daughter', do: 'read', paper: 6, task: "Find the letter that the daughter left, at {noteSite}" },
    {
      id: 'reply', do: 'examine', at: 'house', looks: ['writing_desk', 'bookshelf', 'portrait', 'grandfather_clock', 'loose_boards', 'map_table', 'piano'], task: "Decide at {house} what to write to Miss Reed",
      scene: { title: "Dear Miss Reed", text: "You've got as far as that. It's in front of you, with the photograph propped up on the inkwell. She'd like to know if he suffered. She'd like to know whether he'd meant to come home. You happen to know both of those, near enough. You also know what she had said 'Excuse me' to, in the shop, and how it had gone home afterwards and asked itself its own name all down the lane." },
      answers: [
        { id: 'father', label: "Write to her about her father", hint: "Thomas Reed, who sold brushes, and was going home.", then: "You tell her that he was drowned in the spring of '48, taking a short cut, because he was late. That he'd had her with him, under the lining. You put in the photograph. You read it over, and it's all perfectly true; and then you turn over the page and write on the back, 'He was well thought of here, for a very long time,' and that's true too, and you leave her to make of it what she can.", effects: [{ does: 'mark', mark: 'wrote_to_miss_reed' }, { does: 'sanity', by: 4 }] },
        { id: 'both', label: "Write to her about both of them", hint: "There were two Mr. Reeds. She met one.", then: "It takes you half the night. {bereaved} reads it and says that you can't send that. Then {bereaved} says, 'You left out about the funerals,' and pulls up a chair. In the end there are nine pages, and everybody has put in something. At the bottom, in pencil, in very careful capitals that weren't there when you went up to bed, is: SO SORRY TO HAVE MISSED YOU. HASN'T SHE GOT HIS EYES.", effects: [{ does: 'mark', mark: 'told_her_of_both' }, { does: 'morale', by: 6 }] },
      ],
    },
  ],
  papers: [
    { title: "Clinic card: REED, Mr.", text: "1949. Presented for a certificate to work. Fit. Pulse: could not find. Told him he had the constitution of an ox. He asked what an ox was like.\n\n1956. Cut hand. Nothing in it. I mean that there was nothing in it. He was so embarrassed that I put a bandage on.\n\n1971. Came in to ask if it was normal not to have been a child. I said that lots of people don't remember much. I gave him a barley sugar. I have been a coward about this man for twenty-two years, and I'd do it again." },
    { title: "Chapel, to whoever calls on Reed", text: "It got hold of a drowned man in '48, and has been him ever since. It does not know. Let it alone. It's a great deal less trouble like this.\n\nIt has learned to be called on, and it goes: {manners1}, then {manners2}, {manners3}, and {manners4}. Do it in that order. Do NOT ask it where it comes from.\n\nThe bowls are to be shut, if they must be, thus. {order} And there's a sign on his doorstep, to keep the rest of it from coming in after him. {Glyph}; the {ordinal} stone{side}. He wipes his feet on it." },
    { title: "Mr. Reed's commonplace book", text: "When somebody dies you say, 'He had a good innings.'\nWhen a baby comes, 'Hasn't he got your eyes.'\nWhen people are sad, touch the sleeve, not the face.\nWhen by yourself: (nothing is written here).\nAsk {person} what people do when by themselves." },
    { title: "Note under Mr. Reed's door", text: "Mr. Reed, you left your hat at my mother's funeral. You were the only one who cried. I've brought it back. I saw you through the window, dear. You had put yourself down for the night and you were all over the floor. I haven't told a soul, and I'd like you to come to us at Christmas as usual." },
    { title: "Shop account: Mr. Reed", text: "Pays on the nail. One candle, one tin of polish, one doll's tea set. Biscuits, 'the kind that people have'.\n\nWe set the clock by him. At seven he goes to look at {round1}. Quarter past, it's {round2}. Half past, it's {round3}, and he always has his hat off for that. And by a quarter to eight he's at {round4}, and he'd stay all day if he had not got to come in here and say 'Good morning.'\n\nOther people would have had a constable on him. My wife says that he's never once looked in after dark. He wouldn't think it was right." },
    { title: "Mrs. D. Reed, to the constable", text: "Dear Sir, he said that he would be home by the Friday. He's never late, or he always is, but he's never this late.\n\nIf you should find his case, there's something for him under the lining that he won't know about. I packed it, so I can tell you. You take out {case1}. Then {case2}. Then it's {case3}. Then {case4} comes up, and you press down in the corner.\n\nHe talks a lot. People say that he's a bit of a bore. He'll have told you the one about the bishop.\n\nI have had the baby. She's very cross. He'd better come soon, or she'll have grown out of it." },
    { title: "From Miss P. Reed, left at the shop", text: "To whom it may concern,\n\nYou were all very kind, and nobody would look at me.\n\nI don't expect that he's alive. I'm not a child. I would only like to know if he'd been coming home, or if he had been going the other way. My mother never could decide. She'd lay for him on Fridays.\n\nThere was a gentleman in the shop who held the door for me. He put his hand on my sleeve. I don't know why I should tell you this, but I cried all the way back on the boat, and I felt so much better. If you know who he was, would you please thank him?" },
  ],
  barred: { until: 'shrines', text: "Your hands will not close on it. The shrines have to be shut down first." },
  guardian: {
    card: { title: "Mr. Reed", text: "Now that the bowls are shut he's having some difficulty. He has got the suit on, but it is getting to be a job to keep all of himself in it. Behind him in the reeds the rest of what he is has begun to heave and mutter. 'I am so sorry,' says Mr. Reed. 'I don't seem to be quite myself.' And he looks at you, with real terror. 'Am I?'" },
    monsters: [{ kind: 'mire_lurker', count: 3 }],
    fight: { label: "Put an end to it", then: "'Oh,' says Mr. Reed. Then the suit falls down, and what was in it doesn't." },
    answers: [
      { id: 'innings', label: "Tell him who he is", hint: "Mr. Reed. A good neighbour. It's true, as far as it goes.", when: [{ is: 'anyOf', of: [{ is: 'marked', mark: 'drank_reeds_tea' }, { is: 'marked', mark: 'solved:manners' }] }], then: "'You're Mr. Reed,' you say. 'You came to all the funerals.' You touch his sleeve, not his face. You tell him everything that you've heard about him, and it's all good, and he holds on to each piece while you find him the next. Bit by bit the marsh behind him lies down. 'Have I had a good innings?' he asks. You say that he's not out yet. He goes to get you your parcel.", effects: [{ does: 'mark', mark: 'mr_reed_stays' }, { does: 'sanity', by: 8 }] },
      { id: 'show', label: "Show him the mirror", hint: "He asked you. It would be the truth.", when: [{ is: 'marked', mark: 'found_reeds_mirror' }], then: "You scrape the painted face away with your knife, and hold up the glass. He looks for a very long time. 'I see,' he says at last. 'Thank you. People have been so kind.' He folds the jacket, and lays the hat on it. Then he walks out into the water, and there's more and more of him as he goes, and when it's up to the reeds he isn't anybody. The parcel's on the step, with your name on it.", effects: [{ does: 'mark', mark: 'mr_reed_knows' }, { does: 'sanity', by: -9 }] },
    ],
  },
  done: "I have the piece from the marsh. He'd kept it for them all this time in a hatbox. On the lid he had written what he supposed people wrote: 'PERSONAL. Photographs. Baby teeth.' I looked, and there were some teeth. I think that he had asked around.",
  closed: "I've posted the letter in my own coat, to go by the first boat. I keep thinking of the two of them in the shop, and him holding the door. He'd had her eyes in front of him, that he had been wearing for thirty years, and he touched her on the sleeve and not the face, as one ought. He got it exactly right. Nobody had told him.",
  aftermath: [{ does: 'mark', mark: 'met_mr_reed' }],
};

export const MARSH_VARIANTS: readonly ChapterVariant[] = [THE_VOICE, THE_DROWNED_ROAD, MR_REED];
