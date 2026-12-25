/**
 * The one who told the chapel. Kind, useful, and always about; there is nothing false in the
 * kindness. The accusation, and what comes of it, is in confrontation.ts.
 */
import type { RoleArc } from '../sceneTypes';

export const BETRAYER: RoleArc = {
  role: 'betrayer',
  scenes: [
    {
      id: 'firewood', opening: "Thank {him} for the firewood", trust: 15, when: [{ is: 'unmarked', mark: 'betrayer_confronted' }],
      says: "Oh, you saw that. I only thought, a cold house, and you a stranger to it. Your uncle always laid the big logs at the back. He'd have shown you. Did he leave you much to go on? Papers, I mean. He was a great one for writing things down.",
      answers: [
        { id: 'open', label: "He left me everything, I think", then: "Everything. Well, that's good. That's as it should be. I expect it's hard reading. If there's anybody named in it that you can't place, you come and ask me first.", effects: [{ does: 'mark', mark: 'told_betrayer_all' }, { does: 'trust', who: 'self', by: 5 }] },
        { id: 'close', label: "Not much. Why do you ask?", then: "No reason at all. I liked him, that's the reason. You've got a way of looking at people that's just like his. I'd forgotten it. I'll bring some more wood on Friday.", effects: [{ does: 'trust', who: 'self', by: 3 }] },
      ],
    },
    {
      id: 'spectacles', opening: "Ask what {he} wanted to give me", trust: 25, when: [{ is: 'unmarked', mark: 'betrayer_confronted' }],
      says: "It's nothing much. Your uncle's reading glasses. I had them to mend, and then there was nobody to take them back to. I've been carrying them about. I'd have liked you to have the case as well. He'll have left it at the grave, I should think. I couldn't find it.",
      answers: [
        { id: 'where', label: "How would you know what he left there?", then: "Because I go up there. Somebody ought to. I go most evenings. I take the leaves off. You needn't make anything of that.", effects: [{ does: 'mark', mark: 'betrayer_tends_grave' }] },
        { id: 'thanks', label: "Thank you. I will look for it", then: "You're a good boy. He said you would be. He'd known you for a week, when you were four, and he talked as if he had brought you up.", effects: [{ does: 'trust', who: 'self', by: 6 }] },
      ],
      errand: { go: 'cemetery', task: "Look for the glasses case at {cemetery}", title: "My uncle's glasses", description: "{first} had my uncle's reading glasses to mend, and thinks that the case may be at his grave, in {cemetery}. {He} seems to have spent a good deal of time there.", found: "The case is on top of the stone, and it's dry, so it hasn't been there for long. The grave has been weeded down to the roots. Someone has knelt in the same place so many times that there are two hollows in the ground. Tucked into the case there's a slip of paper with one word on it, written very small. It says 'Sorry'. It isn't signed." },
    },
    {
      id: 'suppose', opening: "Ask {him} about the slip of paper", trust: 35, when: [{ is: 'unmarked', mark: 'betrayer_confronted' }, { is: 'pieces', atLeast: 1 }],
      says: "Was there? People leave all sorts. Let me ask you something, though. Suppose somebody did a thing, and they had a reason, and it seemed a good one that week. Then it all came out worse than anybody could have dreamed. Would you want to be told? Or would you sooner have the firewood?",
      answers: [
        { id: 'told', label: "I would want to be told", then: "Yes. I thought that's what you'd say. That's what he would have said. Well. I'll think about it. You'll know where to find me, I'm always about.", effects: [{ does: 'mark', mark: 'wants_to_be_told' }, { does: 'learn', topic: 'betrayer' }] },
        { id: 'wood', label: "I would sooner have the firewood", then: "Bless you. You don't know what you've said, but bless you. It's no use to me, mind. It's kind, but it's no use. I'll bring you some more on Friday.", effects: [{ does: 'trust', who: 'self', by: 10 }, { does: 'mark', mark: 'sooner_the_firewood' }] },
      ],
    },
    {
      id: 'his_lamp', opening: "Ask {him} about my uncle's lamp", trust: 40, when: [{ is: 'unmarked', mark: 'betrayer_confronted' }, { is: 'pieces', atLeast: 2 }],
      says: "His lamp? What about it? It's gone, I expect. No. No, I'll tell you that much. I know where it is. Someone picked it up off the grass that night. They couldn't leave it, and they couldn't have it in the house. I believe it was hung up in the chapel, with the others, so that it would look like one more. You might want it. It was a good lamp.",
      answers: [
        { id: 'go', label: "I will go and fetch it", then: "It's got a dent, on the side. That was from before. I mean to say that he'd told me so. You'll have to give it a good clean. I'd have cleaned it myself, only every time I started on it I could see my face.", effects: [{ does: 'trust', who: 'self', by: 5 }] },
        { id: 'who', label: "Who was it that picked it up?", then: "I didn't see. It was dark. There were a lot of people, all running. Whoever it was, they'd have been crying, I should think. You'd cry. Anyone would. It doesn't have to mean something.", effects: [{ does: 'trust', who: 'self', by: 2 }, { does: 'learn', topic: 'betrayer' }] },
      ],
      errand: { go: 'church', task: "Look for my uncle's lamp among the lanterns at {church}", title: "One more lantern", description: "My uncle's lamp was picked up on the hill, that night, by somebody. {first} seems to know that it was hung with the chapel's own, at {church}.", found: "There are twelve on the hooks in the porch, all alike, and a thirteenth. It's got the dent. The brass has been polished down one side, very hard, right through the lacquer, and then it stops, in the middle of a stroke. There's a tag tied to the handle, as if for lost property. 'Belongs to a friend,' somebody has put. The word 'friend' has been crossed out, and written in again, and crossed out." },
    },
    {
      id: 'half_polished', opening: "Show {him} the lamp", trust: 42, when: [{ is: 'unmarked', mark: 'betrayer_confronted' }],
      says: "Yes. That's the one. Would you mind turning it round the other way? Thank you. Do you know what he said about that lamp? He said that a light's no good to the man who is carrying it, he's always looking at the dark part. It's for whoever's coming behind. I was always coming behind. I've got a tin of polish in my pocket. Isn't that ridiculous? I've had it there for a fortnight.",
      answers: [
        { id: 'together', label: "Then let us finish it", then: "You do that side. I'll... no, give me the dull side. That's right. You're rubbing too hard. He'd have liked this. I'm sorry. It's the polish, it always gets in my eyes.", effects: [{ does: 'trust', who: 'self', by: 10 }, { does: 'mark', mark: 'polished_the_lamp' }] },
        { id: 'look', label: "Is there something you want to tell me?", then: "There's nothing that I want to tell you. That's the truth. I've never wanted anything less. If you should find that you've got to ask me something, then ask me it. I won't tell you a lie. I don't think I've got one left.", effects: [{ does: 'trust', who: 'self', by: 3 }, { does: 'learn', topic: 'betrayer' }] },
      ],
    },
  ],
  endings: {
    forgiven: "You never told the others. {first} went on bringing the wood on Fridays. {He} stacked it with the big logs at the back, and never came further in than the mat, though {he} was always asked.",
    exposed: "They found out what {first} had done, because you told them. No one laid a hand on {him}. They only stopped saying good morning, and it turned out that {he} could not live without it. By Christmas the house was empty.",
    exiled: "{first} went when you said to, with one bag. {He} left the firewood stacked, enough for the whole of that winter. You burned it. It was cold, and it was only wood.",
    redeemed: "{first} went with you to the ring, and stood where your uncle had stood, and did not run. {He} is the only one who ever goes up there now. {He} takes the leaves off the altar.",
    accident: "You accused the wrong one first. {first} let you do it, and stood by, and said how sorry {he} was. That was the thing you found it hardest to forgive.",
    undiscovered: "You never did find out who told the chapel what your uncle was planning. Somebody still keeps his grave. You have been meaning to thank them.",
  },
};
