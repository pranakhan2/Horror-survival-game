/**
 * The vocabulary in which one-off scenes are written: what must be true for a scene or an
 * answer to be open, and what comes of it. Authors write these beside the prose; the rules
 * that carry them out are in src/sim/story/scenes/.
 *
 * Slots in any text: the world slots; {first} {he} {him} {his} {himself} {name} for the person the
 * scene belongs to; and the first name of whoever was cast in a part, as {witness}, {heir}...
 */
import type { ItemId, MonsterKind, StructureKind } from '../ids';
import type { SiteKind } from '../../world/types';

/** The parts dealt to the islanders, a different set of people in each game. */
export const ROLE_IDS = [
  'betrayer', 'witness', 'heir', 'penitent', 'keeper', 'sea_bound', 'mothers_friend', 'sceptic', 'order_child',
] as const;
export type RoleId = (typeof ROLE_IDS)[number];

/** Facts about this island that the player can work out. */
export const TRUTH_TOPICS = ['betrayer', 'heir', 'spoiling', 'want', 'fate', 'hope'] as const;
export type TruthTopic = (typeof TRUTH_TOPICS)[number];

/** Something that must hold. Several together must all hold. */
export type Condition =
  | { is: 'carrying'; item: ItemId; count?: number }
  | { is: 'marked'; mark: string }
  | { is: 'unmarked'; mark: string }
  | { is: 'accompanied' }
  /** Between two hours of the clock; may run over midnight. */
  | { is: 'hour'; from: number; to: number }
  | { is: 'lightOut' }
  | { is: 'lightLit' }
  | { is: 'built'; structure: StructureKind }
  | { is: 'household'; atLeast: number }
  /** Somebody holds this part, and is alive and to be found. */
  | { is: 'cast'; role: RoleId }
  | { is: 'atHouse'; role: RoleId }
  | { is: 'pieces'; atLeast: number }
  /** The player has worked this much out. */
  | { is: 'believes'; topic: TruthTopic }
  /** One of the facts dealt to this island. */
  | { is: 'truth'; topic: 'motive' | 'spoiling' | 'want' | 'fate' | 'hope'; value: string }
  | { is: 'dreading'; sanityBelow: number }
  | { is: 'anyOf'; of: readonly Condition[] };

/** Who an effect falls on: a part, or `self` for the person whose scene it is. */
export type SceneTarget = RoleId | 'self';

/** Something that comes of a scene. */
export type Effect =
  | { does: 'trust'; who: SceneTarget; by: number }
  | { does: 'sanity'; by: number }
  | { does: 'morale'; by: number }
  | { does: 'give'; item: ItemId; count?: number }
  | { does: 'take'; item: ItemId; count?: number }
  | { does: 'mark'; mark: string }
  | { does: 'journal'; title: string; text: string }
  /** The player learns whatever evidence is next on a subject, as if it had been told to him. */
  | { does: 'learn'; topic: TruthTopic }
  | { does: 'attack'; monster: MonsterKind; count: number }
  | { does: 'die'; who: SceneTarget }
  /** Goes away for good. */
  | { does: 'leave'; who: SceneTarget }
  | { does: 'join'; who: SceneTarget }
  | { does: 'pass'; minutes: number }
  /** Puts the nearest unknown place of a kind on the map. */
  | { does: 'reveal'; place: SiteKind }
  /** Ends a role's story in one of its ways. */
  | { does: 'outcome'; role: RoleId; ending: string };

/** An answer the player can give. */
export interface Answer {
  id: string;
  /** At most 48 characters. */
  label: string;
  /** What the player can expect of it, in one line. Conversations show only the label. */
  hint?: string;
  when?: readonly Condition[];
  /** Said when `when` does not hold. Without it the answer is simply not offered. */
  lacking?: string;
  /** What happens or is said then. */
  then: string;
  effects?: readonly Effect[];
}

/** Something to do between two scenes with a person. */
export type Errand =
  | { go: SiteKind; task: string }
  | { fetch: ItemId; count: number; task: string };

/** One scene of a person's story, spoken in conversation. */
export interface RoleScene {
  id: string;
  /** What the player says to begin it. At most 48 characters. */
  opening: string;
  /** Trust needed, 0 to 100. */
  trust: number;
  when?: readonly Condition[];
  says: string;
  answers: readonly Answer[];
  /** Set the player when the scene has been played; the next waits until it is done. */
  errand?: Errand & {
    title: string;
    description: string;
    /** What is found, for an errand that is a journey; or what is said when the things are handed over. */
    found: string;
  };
}

/** Everything one part has to play. */
export interface RoleArc {
  role: RoleId;
  scenes: readonly RoleScene[];
  /** A paragraph of the epilogue for each way it can end; {first} and the rest are theirs. */
  endings: Readonly<Record<string, string>>;
}

/** A small scene met by chance, used at most once in a game. */
export interface Encounter {
  id: string;
  /** The encounter this comes of. It is dealt with that one, never by itself. */
  follows?: string;
  where: 'road' | 'house' | 'house_at_night' | readonly SiteKind[];
  when?: readonly Condition[];
  title: string;
  text: string;
  answers: readonly Answer[];
}
