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
    lines: ["You've been to sea. I can tell by the way you looked at the sky. I'm glad to meet another sailor.", "That's a sailor's knot on your bag. Good. You'll know that the tide here is wrong."],
  },
  librarian: {
    professions: ['teacher', 'priest'],
    lines: ["You're from the library at Arkham? Then you'll understand what I have to tell you.", "You're a librarian. Good. We need someone here who reads carefully."],
  },
  army_medic: {
    professions: ['doctor', 'constable'],
    lines: ["You were an army medic. I can tell, because you checked my hands for wounds first. I'm glad you're here.", "You've carried a stretcher before. We could use someone like you."],
  },
  mechanic: {
    professions: ['mechanic', 'farmer'],
    lines: ["That's engine oil under your nails. A mechanic! We need one badly.", "You work with machines, don't you? Good. There's a lot here that needs mending."],
  },
  reporter: {
    professions: ['publican', 'shopkeeper'],
    lines: ["You're a newspaperman, aren't you? Good. Someone should write all this down.", "A reporter! Ask me anything. People ought to know what happened here."],
  },
  drifter: {
    professions: ['drifter', 'ex_cultist'],
    lines: ["You sat down where you can see both doors. So do I. We'll get along.", "You've slept rough before. So have I. I trust that more than a clean collar."],
  },
};
