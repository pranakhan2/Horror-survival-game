/**
 * Accusing somebody of having told the chapel. The player may do it once he has worked out a
 * name, and he may have worked out the wrong one.
 */
import type { Answer } from './sceneTypes';
import type { HerringId, MotiveId } from './truthText';

export const ACCUSE_OPENING = "Ask if {he} told the chapel about my uncle";
/** When it has all been said, and nothing has been done about it. */
export const JUDGE_OPENING = "Say what is to be done about my uncle";

/** The truth, when it is asked for. {uncle} */
export const CONFESSIONS: Record<MotiveId, string> = {
  fear: "Yes. I've been waiting for you to ask me. There was a man in my yard with my little girl's shoes. She was in bed, and he had her shoes, and they were wet. I gave them Mondays. I said your uncle goes up the hill on Mondays. I told myself that it was only a day of the week.",
  faith: "Yes. I used to stand outside and listen to them sing. You don't know what it's like, to be cold for years and see a lit window. They asked me in. They asked me what I had to give, and I hadn't got anything. I only knew about your uncle. So I gave them that.",
  money: "Yes. Five hundred and fifty dollars. I can tell you what it went on, if you like, to the cent. I thought they'd talk to him. I thought that somebody would come round and be rude to him. I've got a house on the mainland now with a garden, and I can't go and live in it.",
  love: "Yes. I had fourteen months of being married. Then I had two cups on a slipway. They told me that if the gate opened there'd be no more stairs, it would all be one floor. I'd have told them about anybody. I'd have told them about you.",
  blood: "Yes. Here, you can look, it's all down the one side now. They're my people. I never asked them to be. They said that when my time came there'd be someone to hold the door, if I'd only tell them who was meaning to shut it. I was so frightened of going down on my own.",
};

/** After the confession. Each settles the matter for good. */
export const JUDGEMENTS: readonly Answer[] = [
  { id: 'forgive', label: "I will not tell the others", then: "You won't? I don't know what to say to that. I'd got so used to thinking what I'd do when you shouted. I'll go on with the wood, then. If you'll have it.", effects: [{ does: 'outcome', role: 'betrayer', ending: 'forgiven' }, { does: 'trust', who: 'self', by: 20 }, { does: 'sanity', by: 6 }] },
  { id: 'redeem', label: "Come to the ring, and stand where he stood", then: "Up there? Where he was? I'd be no good to you, I ran the last time. No. No, that's why, isn't it? All right. Tell me when. I'll be ready before you are.", effects: [{ does: 'outcome', role: 'betrayer', ending: 'redeemed' }, { does: 'join', who: 'self' }, { does: 'trust', who: 'self', by: 15 }, { does: 'mark', mark: 'betrayer_at_the_ring' }] },
  { id: 'expose', label: "The others have a right to know", then: "They'll never speak to me again. I know what they're like. I'm like it myself. Go on, then. You go in first, and I'll wait here until you've finished.", effects: [{ does: 'outcome', role: 'betrayer', ending: 'exposed' }, { does: 'trust', who: 'self', by: -30 }, { does: 'morale', by: -6 }, { does: 'mark', mark: 'betrayer_exposed' }] },
  { id: 'exile', label: "I want you gone by morning", then: "By morning. Yes. That's more than he got. I'll leave you the wood.", effects: [{ does: 'outcome', role: 'betrayer', ending: 'exiled' }, { does: 'leave', who: 'self' }, { does: 'sanity', by: -3 }, { does: 'give', item: 'scrap_wood', count: 10 }] },
];

/** From somebody who did nothing of the kind, with the truth of what looked so bad. {uncle} {betrayer} */
export const DENIALS: Record<HerringId, string> = {
  watch: "The watch? Is that what this is? He gave me that watch. It was at the gate, on the Sunday, to buy my boy a pair of boots. I sold it, and then I sat in the road and howled. I thought you'd come here to ask how he was. That last day. I'd have told you.",
  quarrel: "You think I'd kill a man over a game of chess? I shouted at him in the street, and I'd give my arm not to have. We'd made it up. He'd sent me his next move. It's on my mantelpiece. I haven't been able to look up what it does.",
  letters: "I write to my sister. She's in there. She was nineteen. I write to tell her that the cat's had kittens, and I don't know if they ever give it to her. And you've been going round thinking that. All right. Well, now I know what you think of me.",
};
export const WRONGED_ANSWERS: readonly Answer[] = [
  { id: 'sorry', label: "I am sorry. I was wrong", then: "Yes, you were. Give me a day or two. I dare say I'd have thought the same. Somebody did it, though, didn't they? And they'll have let you come and say it to me.", effects: [{ does: 'trust', who: 'self', by: -8 }] },
  { id: 'hold', label: "It still looks bad", then: "Then look at it. Go on. Look at it all you like. I've got nothing else to say to you.", effects: [{ does: 'trust', who: 'self', by: -25 }, { does: 'morale', by: -3 }] },
];
export const ACCUSATION_JOURNAL = {
  right: { title: "I asked {first}", text: "I asked, and {first} told me. I had thought that I should be angry, and that it would be some use. {confession}" },
  wrong: { title: "I was wrong about {first}", text: "I asked {first} if {he} had told the chapel about my uncle. {He} had not. I shall not soon forget {his} face. Somebody else did it, and knows that I have been asking." },
} as const;
