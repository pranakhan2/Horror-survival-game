/** Somebody whose dead wife or husband comes in with the fog, and who does not want the gate shut. */
import type { RoleArc } from '../sceneTypes';

export const KEEPER: RoleArc = {
  role: 'keeper',
  scenes: [
    {
      id: 'two_cups', opening: "Ask who the second cup is for", trust: 25,
      says: "That's Robin's. We were married nineteen years. You'll think I'm soft in the head, so I will tell you the date on the stone first. It was the fourth of May, 1971. All right? I know that perfectly well. Robin comes in with the fog, about nine, and has a cup of tea.",
      answers: [
        { id: 'drinks', label: "Does the tea get drunk?", then: "Down to the leaves. I used to be told off for making it too strong. I still am. You could come one evening and see for yourself, only I'd want you to wipe your feet.", effects: [{ does: 'trust', who: 'self', by: 8 }] },
        { id: 'sorry', label: "I am sorry about Robin", then: "Thank you. I was sorry for seven years. I got really good at it. I'm not sorry now, that's what I'm trying to tell you.", effects: [{ does: 'trust', who: 'self', by: 5 }] },
      ],
    },
    {
      id: 'slippers', opening: "Ask {him} how Robin is", trust: 30,
      says: "Cold, mostly. The feet were always bad. I burned all the old things in '71, that's what they tell you to do, and now I could kick myself. There's a grave, of course. I can't go. How would I explain it? Would you look whether it's been disturbed? I've got to know which way round it is.",
      answers: [
        { id: 'go', label: "I will go and look", then: "Third row, by the yew. If it's been opened, don't tell me how. Only tell me which side the earth is on.", effects: [{ does: 'trust', who: 'self', by: 6 }] },
        { id: 'why', label: "Does it matter to you which?", then: "It does at about four in the morning. The rest of the time, no. I've had a long time to find out what matters. It turns out that it's mostly who does the washing-up.", effects: [{ does: 'trust', who: 'self', by: 8 }] },
      ],
      errand: { go: 'cemetery', task: "Look at the grave by the yew, at {cemetery}", title: "The fourth of May", description: "{first}'s Robin was buried in {cemetery} seven years ago, and has been coming to tea. {first} would like to know whether the grave has been opened, and from which side.", found: "Nobody has touched it. The turf's all one piece, and there are seven years of daisies on it. You put your palm down flat, feeling foolish. It is quite cold and quite ordinary, and there's somebody down there who has never moved. So whoever comes in with the fog at nine o'clock has only got the voice, and the feet, and knows how Robin liked the tea." },
    },
    {
      id: 'what_it_is', opening: "Tell {him} about the grave", trust: 35, when: [{ is: 'pieces', atLeast: 1 }],
      says: "All one piece. I see. I think I did know. Robin never liked marmalade, and last Tuesday Robin asked for some. So there's something that has gone to all that trouble, for me. I can't make that out to be wicked. Can you? You're going to shut that gate, though. It'll stop.",
      answers: [
        { id: 'honest', label: "Yes. It will stop", then: "You didn't dress it up. Good. Give me until you've got the lot, then. Let me have my evenings. I'll tell you when it comes to it whether I can bear it.", effects: [{ does: 'mark', mark: 'honest_with_keeper' }, { does: 'trust', who: 'self', by: 6 }] },
        { id: 'perhaps', label: "Perhaps it won't all be lost", then: "You're a terrible liar. Your ears go red. It's all right. I'd rather have someone who tries.", effects: [{ does: 'mark', mark: 'lied_to_keeper' }, { does: 'trust', who: 'self', by: 2 }] },
      ],
    },
    {
      id: 'last_evening', opening: "Ask {him} to let Robin go", trust: 45, when: [{ is: 'pieces', atLeast: 3 }],
      says: "I've been thinking what I could do to stop you. You leave that study window on the latch, did you know? I could have had one of those stones out of there and into the sea any night this week. I stood there. I had my hand on it. I'm telling you, so that you can say whatever you've got to say.",
      answers: [
        { id: 'goodbye', label: "Have you ever told Robin goodbye?", hint: "", then: "No. It was very quick. I was at the shops. Nineteen years, and the last thing I said was 'Do we need string?' Oh. Oh, I see. That's what it's for, then. I'll need one more evening, if that's all right. And I'll shut that window for you.", effects: [{ does: 'outcome', role: 'keeper', ending: 'let_go' }, { does: 'trust', who: 'self', by: 15 }, { does: 'journal', title: "Do we need string?", text: "I was asked to be there. At nine the fog came in under the door, and sat down. I looked at the teapot. {keeper} talked for an hour, about nothing: a holiday, a carpet. At the end {keeper} said, 'We don't need string, love. We've got plenty.' And after a bit the cup was only a cup." }] },
        { id: 'ferry', label: "You could leave before I do it", then: "Go away, and not be here for it? So it'd never have stopped. It would just be that I'd moved. That's not brave, is it? I don't think I want to be brave. I'd like a boat, please.", effects: [{ does: 'outcome', role: 'keeper', ending: 'left_first' }, { does: 'leave', who: 'self' }, { does: 'morale', by: -2 }] },
        { id: 'watch', label: "I shall be watching that window", then: "Yes. I expect that I'd do the same. Well, you've been straight with me. I'll be straight with you. I haven't given up.", effects: [{ does: 'outcome', role: 'keeper', ending: 'against' }, { does: 'trust', who: 'self', by: -20 }, { does: 'mark', mark: 'keeper_against' }] },
      ],
    },
  ],
  endings: {
    let_go: "{first} has one cup out on the table now. For a long time {he} still made the tea too strong. {He} has a drawer with a ball of string in it, a very large one, and will not say why.",
    left_first: "{first} took lodgings in a town a long way inland, on a hill, where there is never any fog. {He} leaves the back door on the latch, all the same, at nine.",
    against: "{first} never forgave you. {He} says so, whenever you meet. On the fourth of May there are always two bunches of flowers by the yew tree, and one of them is for what used to come to tea.",
    evenings: "At nine o'clock {first} still puts out two cups. Nobody has had the heart to ask {him} which of them gets drunk.",
  },
};
