/**
 * The gameplay systems' written voice: what monsters look like arriving, how blows
 * read in the log, and what the player hears when sanity runs low.
 * Tone and vocabulary follow docs/LORE.md: losing sanity is also remembering.
 */
import type { MonsterKind } from '../../content/ids';
import type { CombatCondition } from '../types';

/** How each monster is named in the middle of a sentence. */
export const MONSTER_REFERENCE: Record<MonsterKind, string> = {
  fogwalker: 'the changed one',
  thrall: 'the acolyte',
  gaunt_hound: 'the ghoul',
  mire_lurker: 'the shoggoth-spawn',
  whisperer: 'the Colour',
  tide_horror: 'the Deep One',
  unraveled: 'the Unravelled',
};

/** The log line when a monster first becomes aware of the player. */
export const NOTICE_LINES: Record<MonsterKind, string> = {
  fogwalker: 'A figure in Sunday clothes turns its head. Its neck opens and closes.',
  thrall: 'Someone in a green robe stops singing.',
  gaunt_hound: 'Something meeps among the stones, and is answered.',
  mire_lurker: 'The black water beside you stands up.',
  whisperer: 'The fog ahead takes on a colour you have no word for. It has begun to look at you.',
  tide_horror: 'Unblinking eyes, a long way off the ground, settle on you.',
  unraveled: 'Bright globes touch and part in the air. A voice inside them says your family\'s name.',
};

/** Completed by "N damage." when a monster's blow lands on the player. Keyed by attack name. */
export const ATTACK_HIT_LINES: Record<string, string> = {
  'Webbed grasp': 'A cold webbed hand closes on your sleeve, then your throat.',
  'Gutting knife': 'The acolyte cuts at you the way one cleans a fish.',
  'Broken hymn': 'The acolyte sings a line of the hymn at you. You nearly know the next.',
  'Ghoul\'s bite': 'The ghoul\'s jaws find your forearm.',
  'Engulfing limb': 'A limb that was not there a moment ago folds over you.',
  'Tekeli-li': '"Tekeli-li," it says, in your mother\'s voice.',
  'Draining touch': 'The Colour passes through your hand. The skin is grey where it went.',
  'Raking claws': 'The Deep One rakes you aside, without anger.',
  'Opening hand': 'He reaches for you from a direction you cannot point to.',
  'Iridescent globes': 'The globes drift through you. For a moment you are in several places.',
};

/** When a monster's blow misses the player. Keyed by attack name. */
export const ATTACK_MISS_LINES: Record<string, string> = {
  'Webbed grasp': 'Webbed fingers slide off your coat.',
  'Gutting knife': 'The knife goes past your ribs.',
  'Broken hymn': 'The acolyte loses the tune.',
  'Ghoul\'s bite': 'Teeth meet on nothing, close by your ear.',
  'Engulfing limb': 'The limb falls where you were standing.',
  'Tekeli-li': 'It tries a word, and gets it wrong.',
  'Draining touch': 'The Colour gutters past you. The grass there goes to ash.',
  'Raking claws': 'Claws take a long curl of wood out of the world beside you.',
  'Opening hand': 'His hand closes on the place you just left.',
  'Iridescent globes': 'The globes swell, touch, and drift wide.',
};

/** How each monster ends. */
export const DEATH_LINES: Record<MonsterKind, string> = {
  fogwalker: 'The changed one sits down slowly, and stops trying to breathe.',
  thrall: 'The acolyte folds. The tiara rolls a little way and lies glinting.',
  gaunt_hound: 'The ghoul drops, and looks at once like something long dead.',
  mire_lurker: 'All its eyes open together. Then it is only water.',
  whisperer: 'The Colour streams upward, very fast, and the fog closes after it.',
  tide_horror: 'The Deep One falls. It looks at the sea the whole time.',
  unraveled: 'The globes go out one after another. A man in a wet robe says thank you, and is not there.',
};

/** Waking after a collapse, by what gave way and where the player comes to. */
export const COLLAPSE_LINES: Record<'health' | 'sanity', Record<'home' | 'dock', string>> = {
  health: {
    home: 'You wake on the floor of the family home, under a blanket you do not own. Your wounds have been washed in salt water. You do not remember the walk.',
    dock: 'You wake on the dock with your coat folded under your head. Something carried you here, carefully. The planks are wet in a trail that begins and ends at the sea.',
  },
  sanity: {
    home: 'You are standing in the family home with your hand on the lamp. Hours have gone. There is sea-water in your shoes.',
    dock: 'You are sitting at the end of the dock, and have been for hours. There is sea-water in your shoes. You feel that you were in the middle of a conversation.',
  },
};

/** The last line of the log when a collapse is final. */
export const FINAL_LINES: Record<'health' | 'sanity', string> = {
  health: 'You lie down. The fog comes over you like a sheet being drawn up.',
  sanity: 'You remember all of it now. You were never afraid of the water.',
};

/** When a monster breaks away from a fight. */
export const MONSTER_ESCAPE_LINE = 'It drags itself off into the fog. You let it.';

/** When a hallucination is struck or arrives. */
export const DISPEL_LINES: readonly string[] = [
  'There is nothing there. There is a coat on a branch, and then there is no coat.',
  'The night-gaunt folds its wings over its blank face, and is a gap in the fog.',
  'Your uncle steps back out of the doorway. There is no doorway.',
  'The figure in yellowed lace bows to you. You are alone.',
];

/** When a hallucination first appears at the edge of sight. */
export const HALLUCINATION_LINES: readonly string[] = [
  'At the edge of the light something horned and faceless settles, without a sound.',
  'Your uncle is standing in a doorway. You had not noticed a doorway.',
  'A woman in yellowed Innsmouth lace is watching you. She looks pleased.',
  'Something is walking exactly when you walk.',
];

/** Low-sanity whispers. They drift from unease towards recognition. */
export const WHISPERS: readonly string[] = [
  'The tide is going out. You can feel it from here, like a hand leaving yours.',
  'You have not blinked for some time.',
  'Someone is humming. When you stop to listen, it stops in your own throat.',
  'It smells of low water. It smells of home.',
  'The fog is not hiding anything. The fog is being polite.',
  'You know this road. You were carried along it, wrapped in something wet.',
  'Your mother used to check your neck when she thought you were asleep.',
  'The bell under the water rings twice. It is only calling us to supper.',
  'You count your fingers. It takes longer than it should.',
  'There are lights below Devil Reef. We always leave a light on.',
  'Something faceless is keeping pace at the edge of the light. It has never once hurt you.',
  'Father Dagon. Mother Hydra. You had forgotten there was a second verse.',
  'The stairs go down a long way. We swam them when we were small.',
  'Your shadow has let its wings hang loose.',
  'How dry it is. How did we ever bear it?',
  'A telephone rings in an empty house. It is for you. It has been ringing since 1928.',
  'You remember a garden, and the anemones closing one by one at your touch.',
  'The faces in the photograph have turned to look at the photographer.',
  'It is quite beautiful, the fog, once you stop looking through it.',
  'They are not calling you back. They are only wondering what kept you.',
  'You catch yourself breathing in time with the waves.',
  'There is a city. You are late.',
  'Uncle was wrong about us. He was so frightened, at the end, of being loved.',
  'The stars are very nearly where we left them.',
  'You taste salt. You have been smiling.',
  'Nothing out there hates you. Nothing out there has noticed. Try to find that restful.',
];

/** How conditions read in the log: of anyone else, after their name; and of the player. */
export const CONDITION_LINES: Record<CombatCondition, readonly [of: string, ofPlayer: string]> = {
  bleeding: ['is bleeding.', 'You are bleeding.'],
  burning: ['is on fire.', 'You are on fire.'],
  staggered: ['staggers.', 'You are knocked off balance.'],
  afraid: ['recoils from it.', 'You cannot make yourself go closer.'],
};
export const SHOVE_FAILED_LINE = 'You put your shoulder to it, and it does not seem to notice.';
export const SHOVE_BLOCKED_LINE = 'There is nowhere for it to go. It strikes what is behind it.';
export const GUARD_LINE = 'You wait, and watch the way it must come.';
export const BRACE_LINE = 'You set your feet and tuck in your chin.';
export const ACOLYTE_BRACE_LINE = 'The acolyte sets its feet and hums, waiting for you.';
export const FEAR_OF_FIRE_LINE = 'shrinks from the fire.';

/** Seen, or half seen, before the family home is found. */
export const GLIMPSE_LINES: readonly string[] = [
  'Something stands in the road ahead. When you look again it has gone.',
  'A figure in Sunday clothes watches you from the edge of the fog, and steps back into it.',
  'Ahead of you, somebody stops walking a moment after you do.',
  'You see wet footprints on dry stone, going away. They are still filling.',
  'Something withdraws, without hurry, as one makes room for a guest.',
];
export const INTRUDER_LINE = 'The house is shut again, and something is still inside it. Fight it, or leave it a way to the door.';
export const HOUSE_QUIET_LINE = 'The house is empty again, but for you.';
export const INTRUDER_REST_REFUSAL = 'Something is still inside the house. You cannot sleep until it is dead or gone.';

export const HEMMED_IN_LINE = 'You cannot get at anything from here. You can stand guard, brace yourself, see to your things, or run.';

export const OUT_OF_BREATH_LINE = 'You are out of breath. You will have to walk until it comes back.';

export const SECOND_WIND_LINE = 'You find that you are still standing. Something in you has decided so.';

/** Heard through a barred door as it weakens, strongest first. Each covers a quarter of its strength. */
export const BATTERING_LINES: readonly string[] = [
  'Something tries the door, politely, and then with its shoulder.',
  'A thud, and a pause, and a thud. Dust comes down from the lintel.',
  'A board splits along the grain. Whatever is outside stops to listen.',
  'The nails are walking out of the frame. Cold air comes through, and the smell of low tide.',
];
export const DOOR_LOCKED_LINE = 'The door is locked.';
/** For a sealed inner door when the story has no words of its own for it. */
export const SEALED_DOOR_LINE = 'The door will not open. No key or crowbar is going to change that.';

export const BARRICADE_BROKEN_LINE = 'The barricade goes all at once. The fog comes in first.';
export const BAR_DOOR_LINE = 'You nail planks across the door, and put your back to it for a moment.';
export const MEND_DOOR_LINE = 'You drive the nails home again and wedge what has split.';
export const UNBAR_DOOR_LINE = 'You draw the nails, and stand listening before you lift the last plank away.';
export const BOARD_WINDOWS_LINE = 'You board the windows from inside. The room becomes very small, and very much yours.';
export const REMOVE_BOARDS_LINE = 'You take down the boards. The fog is exactly where you left it.';

/** On gaining a level, when the mind is sound. */
export const LEVEL_LINES: readonly string[] = [
  'You are beginning to understand this place.',
  'The lanes make sense to you now. You could walk them with your eyes shut.',
  'You find you know which way the sea is, always.',
  'Things you have read here begin to agree with one another. You had hoped they would not.',
];
/** On gaining a level, when it is not. */
export const LOW_SANITY_LEVEL_LINES: readonly string[] = [
  'You are not learning this. We told you all of it once, when you were small.',
  'You understand a little more, and it is like being tucked in.',
];

/** Upper-cases the first letter, for starting a sentence with a monster's reference. */
export function capitalised(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
