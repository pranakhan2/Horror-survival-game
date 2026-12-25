/** Nights when they came for a reason. Each is used at most once, and tells the player something. */
import type { Condition, Effect } from './sceneTypes';

export interface ReasonedAttack {
  id: string;
  when: readonly Condition[];
  title: string;
  text: string;
  effects?: readonly Effect[];
}
export const REASONED_ATTACKS: readonly ReasonedAttack[] = [
  {
    id: 'bolt_drawn', when: [{ is: 'atHouse', role: 'betrayer' }, { is: 'unmarked', mark: 'betrayer_confronted' }], title: "The bolt",
    text: "When you go to look at the back door you find the bolt drawn. It hasn't been forced. It has been drawn, and oiled, from the inside, and then somebody has had second thoughts, and pushed a chair under the handle. They all swear that they shut it. One of them says so a little before the others.",
    effects: [{ does: 'learn', topic: 'betrayer' }],
  },
  {
    id: 'sang_at_the_window', when: [{ is: 'atHouse', role: 'heir' }], title: "Under one window",
    text: "They had trampled the bed under one window flat, and left the others alone. It's {heir}'s. On the sill outside there's a row of small wet presents, a shell, a gold pin, a fish with its eye in. {heir} says, 'I expect that they got the wrong house,' and sweeps them into the yard, and doesn't look at you.",
    effects: [{ does: 'learn', topic: 'heir' }],
  },
  {
    id: 'came_for_the_stones', when: [{ is: 'pieces', atLeast: 2 }], title: "What they were after",
    text: "They'd had no interest in the food. There are wet marks on the study glass, at the height of a tall man's face, and lower down, at the height of a child's. They'd stood and looked in at the desk. One had breathed on the pane and drawn on it, with care, the pieces of the seal all fitted together. They've got it upside down.",
    effects: [{ does: 'mark', mark: 'pane_drawn_on' }],
  },
  {
    id: 'the_keepers_window', when: [{ is: 'marked', mark: 'keeper_against' }, { is: 'atHouse', role: 'keeper' }], title: "The study window",
    text: "It was the study window, and it was on the latch. You'd shut it. You had said that you would be watching it, and you were, until about two. {keeper} is asleep, or lying with closed eyes. On the desk your uncle's papers have been moved, and squared, and moved back.",
    effects: [{ does: 'trust', who: 'keeper', by: -5 }],
  },
  {
    id: 'a_christening', when: [{ is: 'atHouse', role: 'order_child' }, { is: 'unmarked', mark: 'order_child:opened' }], title: "What was left on the wall",
    text: "In the morning there's a tin bath on the garden wall, full of sea water, still rocking. There's a towel over the end, and a little cake of soap. They'd not come to hurt anybody. They'd come to finish a baptism. {order_child} tips it out without a word, and keeps the towel.",
  },
  {
    id: 'one_of_ours', when: [{ is: 'marked', mark: 'turned_one_away' }], title: "The hat",
    text: "Afterwards there's one of them lying by the gate, that none of you had struck. It's got its hat over its face. It is the one that knocked. It had got between the others and the door, by the look of the ground, and it had stood there for quite some time.",
    effects: [{ does: 'sanity', by: -5 }],
  },
  {
    id: 'sentry', when: [{ is: 'marked', mark: 'sheltered_the_changed' }], title: "Somebody on the step",
    text: "It might have been a great deal worse. The front step's scored, and there's an oar broken across it. Somebody stood there last night, on the outside of the door, with their back against it, and it wasn't one of you. There's a wet patch on the mat, and a hat.",
    effects: [{ does: 'morale', by: 8 }],
  },
];
