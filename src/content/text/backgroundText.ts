/** What islanders make of the player's old trade, said once, when they first meet someone they have something in common with. */
import type { SurvivorProfession } from '../../sim/types';
import type { BackgroundId } from '../ids';

interface Kinship {
  /** The trades that warm to this background. */
  professions: readonly SurvivorProfession[];
  lines: readonly string[];
}

export const BACKGROUND_KINSHIP: Record<BackgroundId, Kinship> = {
  merchant_seaman: {
    professions: ['fisher', 'lighthouse_keeper'],
    lines: [
      "You've been to sea. No, you needn't say, you looked at the sky before you looked at me. What was she carrying? Well. It's good to talk to someone who knows what the water's supposed to do.",
      "That's a merchant sailor's knot on your bag. I had a cousin in the merchant ships. You'll have noticed, then, that the tide here keeps no table. Nobody ashore will believe me.",
    ],
  },
  librarian: {
    professions: ['teacher', 'priest'],
    lines: [
      "Miskatonic? The library? Then you'll know there's a case there that they keep locked, and you'll know better than to ask me how I do. Sit down. It's a relief not to have to begin at the beginning.",
      "You hold a book as if it might be wanted back. The library at Arkham, is it? I wrote to them once, about a hymnal. I had a very kind letter, telling me to burn it.",
    ],
  },
  army_medic: {
    professions: ['doctor', 'constable'],
    lines: [
      "Korea. I thought so. You looked at my hands before my face. Then I shan't have to explain about triage, or why I've stopped doing it. I'm glad you're here.",
      "You've carried a stretcher. You go through a door sideways. Good. There's a kind of tired that I only have to nod at, with you, and I'm obliged for it.",
    ],
  },
  mechanic: {
    professions: ['mechanic', 'farmer'],
    lines: [
      "That's engine oil, under your nails. It never does come out, does it? I'll tell you what I miss: a thing being broken for a reason.",
      "You listened to that generator before you'd said hello. A mechanic. Well, thank God, somebody who'll want to know what's the matter with it, and not what it means.",
    ],
  },
  reporter: {
    professions: ['publican', 'shopkeeper'],
    lines: [
      "Newspaperman. It's the way you wait after I've stopped talking. I've done it myself across a counter for years. Go on, then. Somebody should get it down, and spell the names right.",
      "You'll be the reporter. I'd have thrown you out, in the spring. Now I'd like it in print, all of it, with a date on. Ask me anything you like.",
    ],
  },
  drifter: {
    professions: ['drifter', 'ex_cultist'],
    lines: [
      "You sat down where you could see both doors. So do I. I won't ask where you've been, then, and you'll not ask me, and we'll get on.",
      "You've slept in barns. It's in how you put your bag down, with the strap round your foot. I'm easier with that. It's folk who've always had a door that frighten me here.",
    ],
  },
};
