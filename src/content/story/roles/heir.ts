/** Another of the blood, who has been sitting with their back to the sea for years. */
import type { RoleArc } from '../sceneTypes';

export const HEIR: RoleArc = {
  role: 'heir',
  scenes: [
    {
      id: 'back_to_sea', opening: "Ask why {he} never looks at the water", trust: 25,
      says: "Don't I? I suppose I don't. It's like when there's somebody across the room, and you've quarrelled, and you know exactly where they're standing. You're the same. You always take the chair that faces the wall. I noticed the first day. I wondered how much you knew.",
      answers: [
        { id: 'dreams', label: "Do you dream about a staircase?", then: "Green. It's painted green, and the paint's worn in the middle. I've never told that to anybody. Not to my own mother. Well, there you are, then. Hello.", effects: [{ does: 'trust', who: 'self', by: 15 }, { does: 'learn', topic: 'heir' }, { does: 'mark', mark: 'heir_confided' }] },
        { id: 'wall', label: "I only like to see the door", then: "If you say so. I used to say it was the draught. When you want to talk about it, I'm generally here. I sleep very badly.", effects: [{ does: 'trust', who: 'self', by: 4 }] },
      ],
    },
    {
      id: 'christening', opening: "Ask {him} what {he} is afraid of", trust: 35, when: [{ is: 'pieces', atLeast: 1 }],
      says: "Getting it wrong. I don't know when it'll be. My grandmother was sixty, and my aunt was twenty-two. There's a book that has it all down, in the chapel. My name's in it, under another name. I'd like to know what the date is. I'm frightened to go and look.",
      answers: [
        { id: 'go', label: "I will go and look for you", then: "Would you? If it's soon, don't make a face. Just tell me the year. I'm good at sums, I can do the rest.", effects: [{ does: 'trust', who: 'self', by: 8 }] },
        { id: 'not', label: "I would rather not know mine", then: "No. But you've got a job to do, and I've only got a deck chair. Go and look anyway, please. You can always tell me that the page was wet.", effects: [{ does: 'trust', who: 'self', by: 5 }] },
      ],
      errand: { go: 'church', task: "Find {first}'s entry in the books at {church}", title: "A date in a book", description: "The chapel kept a book of the families that belong to the sea, with the year when each of them would go down to it. {first} is in it, under another name, and is afraid to look. I have said that I will.", found: "It's quite easy to find. Somebody has kept it up to date. {first}'s mother; then {first}. There is a column for the year. It has been left blank, and next to it, in your uncle's writing, is a note to the clerk: 'This one is undecided. So is my nephew. Kindly do not fill it in for them.' He must have broken in just to write that." },
    },
    {
      id: 'blank', opening: "Tell {him} what was in the book", trust: 40,
      says: "Blank? You're not being kind? He wrote that. Undecided. All these years I've been living as if I'd had a letter from the hospital. Do you know what I've never done? I've never bought a winter coat. It seemed such a waste. What will you do with yours, if it's up to you?",
      answers: [
        { id: 'shut', label: "Shut the gate, and buy a winter coat", then: "Then I'd like to help you shut it. There's a line you have to say up there, isn't there? He told me it only works for one of the family. He never told me which one. I've got a good loud voice.", effects: [{ does: 'mark', mark: 'heir_will_speak' }, { does: 'trust', who: 'self', by: 10 }] },
        { id: 'sea', label: "Some nights I think of going down", then: "So do I. On those nights I go and stand in the kitchen and hold on to the table. Next time knock on my door. We can each hold an end.", effects: [{ does: 'mark', mark: 'heir_shares_dread' }, { does: 'sanity', by: 8 }, { does: 'trust', who: 'self', by: 10 }] },
      ],
    },
    {
      id: 'someone_who_went', opening: "Ask about the aunt who went early", trust: 42,
      says: "Aunt Bel. She was twenty-two. She'd been a stewardess on that old steamer. She always told us that when it was her time she'd go off the end of it, in her uniform, with her hat on. My mother said it was a wicked lie. If you should be out at the wreck, would you see whether there's anything of hers? I'd like to know whether she was frightened. It's the only thing that I'd like to know.",
      answers: [
        { id: 'go', label: "I will look for her at the wreck", then: "She had red hair. She'd have written her name on something. She wrote it on everything, she had it inside her shoes.", effects: [{ does: 'trust', who: 'self', by: 6 }] },
        { id: 'you', label: "Are you frightened?", then: "Every day until about four o'clock. Then it goes off, and I'm hungry. I shouldn't think that Bel was any different. But she'd have made it into a story, and I can't.", effects: [{ does: 'trust', who: 'self', by: 8 }] },
      ],
      errand: { go: 'shipwreck', task: "Look for something of Aunt Bel's by the wreck", title: "Stewardess, one", description: "{first}'s aunt went down to the sea at twenty-two, off the end of the old steamer, in her hat. {first} wants to know whether she was frightened.", found: "There's a locker washed up under the bows, with BEL inside the lid, and a pressed uniform. There's a row of pencil marks as well, and dates. She'd gone in on the Monday, up to the knee, and written 'Cold!' On Tuesday, up to the waist: 'Better.' On Wednesday she's put, 'Swam. Came back for lipstick.' Then there's only one, on the Sunday, and it's got a drawing next to it of a hat, floating. 'Don't wait supper,' it says. 'I've been silly to fuss.'" },
    },
    {
      id: 'up_to_the_knee', opening: "Tell {him} what Bel wrote", trust: 45,
      says: "She came back for lipstick. That's her exactly. So she didn't jump. She went in a bit at a time, like you do on a cold day at the beach, and came out again to tell somebody. I'd always thought it would be one step, and a door shutting. Would you come down to the slip with me? I only want to put my feet in.",
      answers: [
        { id: 'feet', label: "I will put mine in too", then: "It's freezing! Nobody said. All those hymns, and not one of them says that it's freezing. Look at us. We've got the same feet, have you noticed that? Look at the second toe. All right. That's enough for today. I want my tea.", effects: [{ does: 'trust', who: 'self', by: 10 }, { does: 'sanity', by: 3 }] },
        { id: 'hold', label: "I will hold your coat", then: "You're very wise. There. It's just water. I kept thinking it would know who I was. Perhaps it did, and it was only being polite. You can give me the coat now.", effects: [{ does: 'trust', who: 'self', by: 6 }] },
      ],
    },
    {
      id: 'gills', opening: "Ask to see what {he} is hiding", trust: 50, when: [{ is: 'pieces', atLeast: 3 }],
      says: "It's started. Here, under the collar. Give me your hand, you can feel it. It isn't sore. That's the worst of it, it feels like taking off a tight shoe. So it's decided itself, while I was buying a coat. I've got a week, perhaps. How shall I spend it?",
      answers: [
        { id: 'line', label: "Come to the ring, and say the line with me", then: "Two of us. He'd never thought of that, had he? He was so sure it would have to be somebody on their own. All right. If I start to sing the other one, tread on my foot.", effects: [{ does: 'outcome', role: 'heir', ending: 'speaks' }, { does: 'mark', mark: 'heir_at_the_ring' }, { does: 'join', who: 'self' }] },
        { id: 'go', label: "Go down, and don't be sorry", then: "I did want somebody to say that. I wouldn't have gone without. I'd like you to walk me as far as the steps. You needn't look. You could hold the coat.", effects: [{ does: 'outcome', role: 'heir', ending: 'went_down' }, { does: 'leave', who: 'self' }, { does: 'sanity', by: -4 }, { does: 'journal', title: "The coat", text: "I walked down to the water with {heir}, and stood with my back to it, and held the coat. I heard the third step, and the fourth. Then somebody laughed out loud, as you do when it's not as cold as you had thought. It is a good coat. It has never been worn." }] },
        { id: 'fight', label: "Stay here. We will shut out every mirror", then: "And taps, and puddles. And I'm not to hear the tide. It worked for your uncle, or it did for a time. Very well. I'll give you my shoes, then. I'd not get far without shoes.", effects: [{ does: 'outcome', role: 'heir', ending: 'stays' }, { does: 'join', who: 'self' }, { does: 'morale', by: -3 }, { does: 'mark', mark: 'heir_kept_dry' }] },
      ],
    },
  ],
  endings: {
    speaks: "{first} said the line beside you, half a beat behind, in a good loud voice. {He} wears a scarf in all weathers. The date in the book is still a blank, and there is a coat on the hook in the hall.",
    went_down: "{first} comes up to the slip, some evenings, about as far as the third step. {He} always asks if it is cold. You have had {his} coat taken in, and you wear it.",
    stays: "{first} lived for some years in the back room, with the mirrors turned and the taps tied off with rag. {He} was cheerful. {He} never went out when it rained. You have still got the shoes.",
    undecided: "You never knew why {first} always sat with {his} back to the sea. One day the chair was facing the other way, with nobody in it.",
  },
};
