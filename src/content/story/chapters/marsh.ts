/** Three tellings of the marsh: the thing that copies, the village under it, and the man who was made there. */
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
    { id: 'shrines', do: 'shrines', task: "Shut down the shrine at {next}" },
    { id: 'guardian', do: 'guardian', task: "Meet what comes out of the water at {pieceSite}" },
    { id: 'piece', do: 'piece', task: "Search {pieceSite} for the piece of the seal" },
  ],
  papers: [
    { title: "Ledger of offerings: the round", text: "The bowls are to be filled at the new moon, and always in the same order, so that It will know the way home.\n\n{order}\n\nIf ever they are to be closed, which God forbid, they must be closed in that order too." },
    { title: "Ledger of offerings: the mark", text: "Paid to the mason, for cutting a sign on the back of the bowl, copied from the hill: two dollars.\n\nThe sign is {glyph}. The old people say that it is the {ordinal} stone{side}, and that It cannot look at it. We have turned the bowl to face the wall, out of kindness." },
    { title: "Ledger of offerings: the last entries", text: "One lamb. One lamb. One dog (ours). Nothing, because of the weather.\n\nIt said 'Is that you?' in my wife's voice, and I answered. I should not have answered. It has been saying my own name since then, and it is getting better at it." },
    { title: "Slip of paper in the ledger", text: "It said a new one tonight. It said 'I don't want to.' I have been trying to think who said that. I'm very much afraid that it may have been It." },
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
  ],
  papers: [
    { title: "Surveyor's notes, Lower Haven road", text: "Re-walked it, to see if it could be raised. The markers stand proud at low water, but there are more of them than there should be, so I set down the true ones. From the hard you go to {cairns1}. Then {cairns2}. Then strike out for {cairns3}, though it looks to be the wrong way. {Cairns4} brings you out on the green.\n\nThe other one only goes to the pub. I mention it because I went there.\n\nAs to the shrines, they are to be shut in their proper order, if at all. {order}" },
    { title: "Chapel rent book", text: "Lower Haven, Michaelmas quarter: $40, wet. Dried on the stove.\nLady Day: $40, wet. With a jar of honey. (How?)\n\nThey've asked to have a sign cut upon their well, 'for the noise'. It is {glyph}. The old scholar says it's the {ordinal} stone{side}, and that they have more sense than we have. Struck out: he's not to be let see this book again." },
    { title: "Parish council, Lower Haven, 1931", text: "It was put to the meeting that it was going to happen on Thursday in any case, and the only question was whether to be cross about it. Mr. Thaxter asked if there'd be post. It was thought not. Resolved to bring the geese in." },
    { title: "Label on a jar of honey", text: "FOR THE PEOPLE UPSTAIRS." },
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
  aftermath: [{ does: 'mark', mark: 'knows_lower_haven' }, { does: 'give', item: 'preserves', count: 2 }],
};

/** A quiet man who pays his bills and does not know what he is. */
const MR_REED: ChapterVariant = {
  id: 'marsh_man', chapter: 'marsh', title: "The Marsh: Mr. Reed",
  description: "The last of the four families went into the marsh, to the shrine at {pieceSite}, and gave their piece of the seal to somebody there to mind. My uncle's note says, 'Mr. Reed has it. Be careful how you ask. He's the best neighbour I ever had, and I have never been able to find out where he was born. I don't believe he was.' {person} knows him.",
  asks: ['mothers_friend', 'sceptic', 'witness'],
  spoken: "Mr. Reed? Everybody likes him. He came out of the marsh one spring, must be thirty years ago, and asked if there was any work. He's never been ill. He's never been late. He comes to all the funerals, and he copies the rest of us, when to sit and when to stand. I asked him once what his first name was, and he laughed, and went home, and I heard him asking it to himself all the way down the lane.",
  company: { title: "{person} calls on Mr. Reed", text: "'Morning, Mr. Reed!' calls {person}. 'Morning, Mr. Reed!' says a pleasant voice behind the reeds; then, after just a moment too long, it says, 'Morning, {person}.' {person} smiles. 'He always does that,' {person} says. Then the smile stays where it is for a while, with nothing behind it." },
  steps: [
    { id: 'ask', do: 'ask', task: "Ask {person} about Mr. Reed ({personSite})" },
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
    { id: 'wards', do: 'bring', item: 'salt_ward', count: 1, task: "Make an Elder Sign ward from salt and candles" },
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
  ],
  papers: [
    { title: "Clinic card: REED, Mr.", text: "1949. Presented for a certificate to work. Fit. Pulse: could not find. Told him he had the constitution of an ox. He asked what an ox was like.\n\n1956. Cut hand. Nothing in it. I mean that there was nothing in it. He was so embarrassed that I put a bandage on.\n\n1971. Came in to ask if it was normal not to have been a child. I said that lots of people don't remember much. I gave him a barley sugar. I have been a coward about this man for twenty-two years, and I'd do it again." },
    { title: "Chapel, to whoever calls on Reed", text: "It got hold of a drowned man in '48, and has been him ever since. It does not know. Let it alone. It's a great deal less trouble like this.\n\nIt has learned to be called on, and it goes: {manners1}, then {manners2}, {manners3}, and {manners4}. Do it in that order. Do NOT ask it where it comes from.\n\nThe bowls are to be shut, if they must be, thus. {order} And there's a sign on his doorstep, to keep the rest of it from coming in after him. {Glyph}; the {ordinal} stone{side}. He wipes his feet on it." },
    { title: "Mr. Reed's commonplace book", text: "When somebody dies you say, 'He had a good innings.'\nWhen a baby comes, 'Hasn't he got your eyes.'\nWhen people are sad, touch the sleeve, not the face.\nWhen by yourself: (nothing is written here).\nAsk {person} what people do when by themselves." },
    { title: "Note under Mr. Reed's door", text: "Mr. Reed, you left your hat at my mother's funeral. You were the only one who cried. I've brought it back. I saw you through the window, dear. You had put yourself down for the night and you were all over the floor. I haven't told a soul, and I'd like you to come to us at Christmas as usual." },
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
  aftermath: [{ does: 'mark', mark: 'met_mr_reed' }],
};

export const MARSH_VARIANTS: readonly ChapterVariant[] = [THE_VOICE, THE_DROWNED_ROAD, MR_REED];
