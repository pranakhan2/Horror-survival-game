/** Somebody with no claim on the sea at all, who has fallen in love with it. */
import type { RoleArc } from '../sceneTypes';

export const SEA_BOUND: RoleArc = {
  role: 'sea_bound',
  scenes: [
    {
      id: 'rain_barrel', opening: "Ask why {his} hair is wet", trust: 20,
      says: "I've been in the rain barrel. I can do a minute and fifty. I was a minute twenty when I started. I'm not from one of those families, more's the pity. I've got ordinary lungs. But they can't all have been born to it, can they? Somebody must have been the first to learn.",
      answers: [
        { id: 'why', label: "Why would you want to go down there?", then: "Have you ever been the last one left at a party? Everybody else has gone on somewhere, and you can still just hear them. They've got a city. I've got a rented room and a bad chest.", effects: [{ does: 'trust', who: 'self', by: 7 }] },
        { id: 'time', label: "Shall I time you?", then: "Would you? I've been doing it with a kitchen timer, and it pings, and I can't hear it. You are nice. Everybody else shouts at me.", effects: [{ does: 'trust', who: 'self', by: 12 }, { does: 'mark', mark: 'timed_the_barrel' }] },
      ],
    },
    {
      id: 'letter_below', opening: "Ask if anyone has answered {him}", trust: 25,
      says: "I put letters in the sea. In bottles. I tell them what I can do. I'm good with children, and I can upholster. There's a place on the shore where things come back, if they're going to. My legs aren't up to it today. Would you look for me? It'd be a green bottle.",
      answers: [
        { id: 'go', label: "I will look", then: "Don't read it. Well, read it, but don't tell me what it says before I've sat down.", effects: [{ does: 'trust', who: 'self', by: 5 }] },
        { id: 'doubt', label: "They may not want you", then: "No. I've been not wanted before, though. I know how that goes. You just say, 'Thank you for letting me know.'", effects: [{ does: 'trust', who: 'self', by: 3 }] },
      ],
      errand: { go: 'fishing_camp', task: "Look for a green bottle on the shore, at a fishing camp", title: "A green bottle", description: "{first} has been writing to the city under the sea, to ask if they would have {him}. An answer would come ashore near one of the fishing camps, in a green bottle.", found: "There are eleven green bottles, stood in a row above the tide, with all of {first}'s letters in them. They've been opened, and read, and put back. There's just one that's new. The paper's a kind of skin. 'You write a very good letter,' it says. 'We have read them aloud. But you would drown, dear. It is only that. We should be so sorry. Do write again.'" },
    },
    {
      id: 'reply', opening: "Tell {him} what the bottle said", trust: 30, when: [{ is: 'pieces', atLeast: 1 }],
      says: "They read them aloud. All of them? Even the one about the settee? 'You would drown, dear.' Nobody's called me that in years. Do you know, I'm not even sad. I think that I'm better at letters than I am at people. What would you say to them, if you were me?",
      answers: [
        { id: 'garden', label: "Tell them about the garden", then: "What, the beans? They'd hardly want to hear about beans. Though I don't suppose they've got any. I could send some. In a jar. You've got me thinking, now.", effects: [{ does: 'mark', mark: 'seabound_garden' }, { does: 'trust', who: 'self', by: 8 }] },
        { id: 'practise', label: "Ask how long you would need to hold your breath", then: "That's it. That's a practical question. If it's only a matter of minutes, then it's only practice. I'm going to need a bigger barrel.", effects: [{ does: 'mark', mark: 'seabound_practises' }, { does: 'trust', who: 'self', by: 8 }] },
      ],
      errand: { fetch: 'canned_food', count: 3, task: "Bring {first} three tins with their labels on", title: "What we have up here", description: "{first} is going to write to the people under the sea about ordinary things. {He} wants three tins, with their labels on, to put in with the letter, so that they can see what is eaten up here.", found: "Beans, look, and peaches. That's a lovely label. They'll think that somebody painted it specially. You didn't once tell me not to be silly. I did notice that." },
    },
    {
      id: 'practice', opening: "Ask {him} how long {he} can do now", trust: 34,
      says: "Two minutes and forty. But I've been thinking about manners. You can't just turn up. The old families had a place, by the shrine in the marsh, where you would leave your card and wait to be asked. Nobody's used it for years. I've done some cards. I've put 'Upholstery'. Would you leave one for me? You needn't say anything. You turn down the corner, I believe.",
      answers: [
        { id: 'go', label: "I will leave your card", then: "The left-hand corner. That's if you come yourself. The right is if you've sent somebody. No, wait. Oh, turn down both, they'll see that we meant well.", effects: [{ does: 'trust', who: 'self', by: 6 }] },
        { id: 'why', label: "Why do you want it so much?", then: "They're so interested. Haven't you noticed that? Nobody up here has ever asked me one question about a chaise longue. I know it's silly. I'd have liked to be from somewhere, that's all.", effects: [{ does: 'trust', who: 'self', by: 8 }] },
      ],
      errand: { go: 'marsh_shrine', task: "Leave {first}'s card at the nearest shrine in the marsh", title: "'Upholstery'", description: "{first} has had some visiting cards written out, for the people under the sea, and would like one to be left at the shrine, where the old families used to leave theirs.", found: "There's a dish for them, under the bowl, and it's full to the brim. They go back a hundred years. You put {first}'s on the top, with both corners turned down. It looks very white. You've gone only a few steps when you hear a sort of plop; and there, beside it, is another, on a slip of bone, with the ink still wet. There's no name on it. It says, 'At Home. Thursdays.' And below, after what must have been some thought: 'We have a sofa.'" },
    },
    {
      id: 'thursdays', opening: "Give {him} the card from the shrine", trust: 36,
      says: "'We have a sofa.' Oh, I say. What sort of a sofa, do you suppose? It'll be horsehair, off some wreck. It will have gone at the seams. They've been sitting on it like that for years and nobody's known how to tell them. I could put that right in a week. I'd only need a curved needle. Isn't it dreadful? I've never been so happy, and I can't get there.",
      answers: [
        { id: 'pattern', label: "Send them the needle, and show them how", then: "By post! A bit at a time, like a correspondence course. 'Lesson One. Do not be afraid of the webbing.' They could do it on Thursdays. I'd have pupils. You are clever. You've no idea how clever that is.", effects: [{ does: 'trust', who: 'self', by: 10 }, { does: 'mark', mark: 'correspondence_course' }, { does: 'morale', by: 2 }] },
        { id: 'sorry', label: "I am sorry that you can't", then: "So am I. But I've been asked, haven't I? You can be asked, and not go. People do it all the time. I'm going to put it on the mantelpiece, where I'd put any other one.", effects: [{ does: 'trust', who: 'self', by: 7 }] },
      ],
    },
    {
      id: 'last_word', opening: "Ask {him} what {he} has decided", trust: 40, when: [{ is: 'pieces', atLeast: 2 }],
      says: "I've had another. They want to know about snow. They've never seen it from on top. And they say there's a room, if I should ever be passing, with air in it, that somebody had made for a guest once. It might last me a month. A whole month. What would you do?",
      answers: [
        { id: 'stay', label: "Stay, and tell them about the snow", then: "Every winter. I could do a bit every day, couldn't I? What it's like when it's just started, and nobody's trodden on it. That's years of letters. That's a job of work. You know, I believe I'd be the only person who's ever done it.", effects: [{ does: 'outcome', role: 'sea_bound', ending: 'correspondent' }, { does: 'trust', who: 'self', by: 15 }, { does: 'morale', by: 5 }] },
        { id: 'go', label: "Take the month", then: "I hoped you'd say so. I've got my bag packed. I'm taking the beans. Don't stand on the shore, please, I'll only look back at you, and I'll want all the breath I have.", effects: [{ does: 'outcome', role: 'sea_bound', ending: 'guest' }, { does: 'leave', who: 'self' }, { does: 'sanity', by: -4 }] },
        { id: 'forbid', label: "I am not going to let you", then: "Let me? Oh. And I'd thought that you were the one who didn't shout.", effects: [{ does: 'outcome', role: 'sea_bound', ending: 'drowned' }, { does: 'die', who: 'self' }, { does: 'sanity', by: -7 }, { does: 'journal', title: "The rain barrel", text: "I found {sea_bound} in the rain barrel. The timer was on the ledge. It had gone off, and nobody had heard it. It said four minutes. There was a letter on the table, sealed, and I put it in a bottle, and put that in the sea. I thought that they ought to be told by somebody." }] },
      ],
    },
  ],
  endings: {
    correspondent: "{first} writes every day. {He} has got as far as the thaw. The answers come on the spring tides, in green glass; there is a whole windowful of it now, and on fine mornings the kitchen is like the bottom of the sea.",
    guest: "{first}'s month was up in November. In the spring a bottle came ashore, with beans in it, sprouted. 'Settled in very well,' it said. 'Has re-covered all the chairs.'",
    drowned: "They went on writing to {first}. You have never known how to answer. In the end you told them about the garden.",
    writing: "{first} still puts bottles in the sea. If you should find one, and it is green, it is not for you.",
  },
};
