/** The grown child of an Order family, whose parents stand at the garden wall every night. */
import type { RoleArc } from '../sceneTypes';

export const ORDER_CHILD: RoleArc = {
  role: 'order_child',
  scenes: [
    {
      id: 'the_wall', opening: "Ask who {he} waves to at night", trust: 20,
      says: "My mum and dad. They come up from the beach about eleven, and stand at the wall. They don't do anything. Mum's brought a cardigan for me, she holds it up. I left the chapel at sixteen, and they never forgave me. They must have. You wouldn't bring a cardigan otherwise.",
      answers: [
        { id: 'speak', label: "Do they speak to you?", then: "Dad can't any more. Mum says my name, or she makes the shape of it. I wave, and I draw the curtain. Then I sit on the floor under the window until they've gone. It's usually about two.", effects: [{ does: 'trust', who: 'self', by: 8 }] },
        { id: 'danger', label: "You must never let them in", then: "I know that. Everybody tells me that. You all say it as if it was the burglar. It's my mum.", effects: [{ does: 'trust', who: 'self', by: 2 }, { does: 'mark', mark: 'warned_order_child' }] },
      ],
    },
    {
      id: 'baby_things', opening: "Ask about {his} parents", trust: 25,
      says: "Dad built boats. He wasn't religious, he only went because she did. She used to cut the crusts off, right up until I left. I've been wondering whether they'd know me if they came close. There was a photo, in our old pew at the chapel, behind the hymn books. If they've kept it, I'd like to know.",
      answers: [
        { id: 'go', label: "I will see if it is still there", then: "Fourth from the front, left side. There's a dent, where I used to kick it.", effects: [{ does: 'trust', who: 'self', by: 6 }] },
        { id: 'if_not', label: "And if they have thrown it out?", then: "Then I can stop, can't I? I'd not have to sit under that window any more. Go and look, though. Go tomorrow. I can wait.", effects: [{ does: 'trust', who: 'self', by: 4 }] },
      ],
      errand: { go: 'church', task: "Look behind the hymn books in the old pew at {church}", title: "Fourth from the front", description: "{first}'s parents belong to the chapel, and have changed. {He} left at sixteen. There used to be a photograph behind the hymn books in the family's pew at {church}, and {he} wants to know if they kept it.", found: "The photograph's there. It has been handled so much that the face has nearly gone. There are others behind it: {first} at the ferry with a suitcase, taken from a long way off. {first} outside a shop. {first} last winter, through a lit window, laughing. They've followed {him} about for years. On the back of every one it says the same thing. 'Looks well. Too thin.'" },
    },
    {
      id: 'the_photographs', opening: "Give {him} the photographs", trust: 30, when: [{ is: 'pieces', atLeast: 1 }],
      says: "This one's the day I left. I thought that nobody came. Too thin. That's her. That's her all over. I want to ask you something, and I'd like it if you didn't answer right away. If I opened the door one night, just the one, would you be in the hall with me?",
      answers: [
        { id: 'yes', label: "Yes, I would be there", then: "You didn't wait. You were supposed to think about it. All right. I'll tell you when. I want to tidy up first.", effects: [{ does: 'trust', who: 'self', by: 15 }, { does: 'mark', mark: 'promised_the_hall' }] },
        { id: 'others', label: "There are other people in the house", then: "I know there are. I know. I've thought of that as well. It's just that they've got people too, haven't they, and theirs don't come to the wall.", effects: [{ does: 'trust', who: 'self', by: 4 }] },
      ],
    },
    {
      id: 'dads_boat', opening: "Ask {him} about the boats {his} father built", trust: 32,
      says: "Dad built the last one for me. He never said so. He'd leave the shed door open, so I would have to go past it. I went on the ferry. I didn't even look in. Someone told me that it's out by the wreck now, that they took it there the night they changed. You'd know it. He always put a little wooden bird on the front. I'd like to know if it was ever in the water.",
      answers: [
        { id: 'go', label: "I will look for the bird", then: "It's a wren. He'd do it with a penknife while the glue dried. If the paint's gone under the water line, then somebody used it. I don't mind who.", effects: [{ does: 'trust', who: 'self', by: 6 }] },
        { id: 'ask', label: "Did you ever tell him why you went?", then: "I left a note. It said that there was some soup. I'd been going to write a good deal more than that. You stand there with the pencil, and in the end you tell them about the soup.", effects: [{ does: 'trust', who: 'self', by: 8 }] },
      ],
      errand: { go: 'shipwreck', task: "Look for the boat with a wren on it, by the wreck", title: "A little wooden bird", description: "{first}'s father built a last boat, with a wren carved on the front, and never said who it was for. It is thought to be somewhere by the wreck.", found: "It's drawn up above the weed, with a tarpaulin tied over it, and every knot is right. There's the wren. The paint below the water line is quite perfect. It has never been in. But the seat's worn. There's a dip in it, on the one side, and on the other a second one, not so deep, and between them on the boards there's fifteen years of crumbs. They'd come out here and sat in it of an evening. They have cut {first}'s name on the back, and they've left the end of the paint pot, for the date." },
    },
    {
      id: 'never_launched', opening: "Tell {him} about the boat", trust: 36,
      says: "They sat in it? On dry land? Mum would have brought a flask. She gets sick in the bath. Fifteen years. I was in a room over a shop, being glad that nobody knew where I was. And there they were, out there in the dark, in a boat, facing the way that I'd gone. I don't know what I'm meant to do about that. What does one do about that?",
      answers: [
        { id: 'launch', label: "You could put it in the water", then: "I can't row. I never told him that either. But I might sit in it. I could bring the flask. There'd be room, if they came, and nobody would have to say anything. We'd all be facing the same way.", effects: [{ does: 'trust', who: 'self', by: 9 }, { does: 'mark', mark: 'sat_in_the_wren' }] },
        { id: 'nothing', label: "Nothing. You know it now", then: "I do. I shan't be able to not know it. I'd got them all worked out, you see. I'd got them so that they'd fit in a box. I'll have to go and buy a bigger one.", effects: [{ does: 'trust', who: 'self', by: 7 }] },
      ],
    },
    {
      id: 'the_door', opening: "Ask {him} what {he} has decided", trust: 45, when: [{ is: 'pieces', atLeast: 2 }, { is: 'built', structure: 'campfire' }],
      says: "Tonight. The wall's going to be the last time, I can tell. They stay a bit shorter every night. They're forgetting. Last night Mum had the cardigan on herself, back to front, and I don't think she knew why she'd brought it. So it's now, or I leave it. Tell me what to do. I'll do it.",
      answers: [
        { id: 'open', label: "Open the door", then: "You stand there, where I can see you. If they do anything, you do what you've got to. I won't be angry. Oh, my hands. You take off the bar, would you? I'll say come in.", effects: [{ does: 'outcome', role: 'order_child', ending: 'opened' }, { does: 'trust', who: 'self', by: 20 }, { does: 'morale', by: 4 }, { does: 'sanity', by: 4 }, { does: 'journal', title: "The one night", text: "I took the bar off. They came in as far as the mat, and stood there dripping, and looked at the lamp. {order_child} said 'Hello, Mum.' She put the cardigan round {order_child}'s shoulders, and did up the top button. It took her a long time with those hands. The father looked at the hinges, and nodded; it is a good door. Then they went home. They have not been to the wall since." }] },
        { id: 'wall', label: "Go out to them, as far as the wall", then: "Out there. With the wall between us. You're a clever one. Then it's nobody's house, is it? It's only a wall. Lend me your light.", effects: [{ does: 'outcome', role: 'order_child', ending: 'the_wall' }, { does: 'trust', who: 'self', by: 15 }, { does: 'sanity', by: -2 }, { does: 'journal', title: "Over the wall", text: "I watched from the step. {order_child} went right up to the wall, and leaned on it, as neighbours do. I could not hear. Something was passed across. Then all three of them had their arms on the top of the wall, and it was difficult, from where I was, to see whose were whose. One came back. I counted." }] },
        { id: 'curtain', label: "Draw the curtain. Let them forget", then: "You're right. It's right. Everybody's safe, and that's how it should be. I'm going to go up now. Would you mind telling them? You needn't say anything. Only wave.", effects: [{ does: 'outcome', role: 'order_child', ending: 'curtain' }, { does: 'trust', who: 'self', by: -5 }, { does: 'sanity', by: -5 }, { does: 'journal', title: "I waved", text: "They stood there until two. I waved, as I had been asked. She held up the cardigan. After that she put it down on the top of the wall, and patted it, and they went. It was still there in the morning. Nobody has touched it. It has begun to rain." }] },
      ],
    },
  ],
  endings: {
    opened: "{first} wears the cardigan. It has never quite dried. There is a new hinge on the front door, a better one than you could have bought. It was there one morning, oiled, with nobody's name on it.",
    the_wall: "{first} has had the wall mended, all but one place at the top, where it is worn smooth. {He} leans there, of an evening. {He} says that it is a good place for looking at the sea.",
    curtain: "{first} sleeps at the back now. You took the cardigan in, in the end, and washed it, and put it at the bottom of a drawer. {He} has never asked you what became of it.",
    waving: "At eleven o'clock {first} still goes up to {his} window, and waves. Some nights you think that there is somebody at the wall. {He} says that they look well.",
  },
};
