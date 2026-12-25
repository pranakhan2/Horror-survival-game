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
