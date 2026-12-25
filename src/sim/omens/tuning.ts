/** Every number that shapes the foreshadowing: how much of it there is, how far apart, and how near. */
import type { OmenKind } from '../events';

/** How often the director looks for its moment, in seconds. */
export const SECONDS_BETWEEN_LOOKS = 0.5;

// -- Quiet -------------------------------------------------------------------

/** No two omens ever come closer together than this, in seconds of walking about... */
export const LEAST_QUIET_SECONDS = 5;
/** ...nor, on the road to the house, in tiles walked. */
export const LEAST_QUIET_TILES = 10;
/** On the road, the quiet actually left after an omen is drawn from this range, in tiles walked. */
export const QUIET_TILES = { min: LEAST_QUIET_TILES, max: 13 };
/** Sharp omens are kept further apart than that. */
export const LEAST_SECONDS_BETWEEN_SHARP = 9;
export const LEAST_TILES_BETWEEN_SHARP = 24;

/** How long the director holds off, in seconds, after something else has had the player's attention. */
export const HOLD_SECONDS = {
  /** A card, a letter or a lock has just been put away. */
  reading: 5,
  /** Another line of unease in the log, such as a glimpse of a real monster drawing back. */
  eerieLine: 8,
  placeFound: 4,
  noticedByMonster: 12,
  combat: 25,
  collapse: 45,
} as const;
/** A monster this near and in plain view is frightening enough by itself, in tiles. */
export const MONSTER_IN_VIEW_TILES = 13;
/** One that is hunting the player is, too, whether or not he can see it. */
export const HUNTER_NEAR_TILES = 22;

// -- The walk to the house ----------------------------------------------------

/** Shares of the way from the ferry to the house at which the walk changes its character. */
export const WALK = {
  /** Before this, nothing at all. */
  doubtBegins: 0.12,
  /** Then faint things, easy to doubt, until here. */
  middleBegins: 0.44,
  /** Then nothing again, until here. */
  sharpBegins: 0.52,
  /** Then sharper things, and from here silence all the way to the door. */
  silenceBegins: 0.8,
} as const;
/** The silence before the house is never shorter than this, in tiles of the way left. */
export const SILENT_TILES_BEFORE_HOUSE = 22;
/** Nothing happens until the player has walked this far, whatever share of the way it is. */
export const FIRST_STRETCH_TILES = 12;
/** On the road no kind of omen is seen more often than this. */
export const MOST_OF_ONE_FAINT_KIND = 2;

/** Everything on the road and at the house together. */
export const MOST_OMENS_BEFORE_FIRST_FIGHT = 11;
export const MOST_SHARP_OMENS_BEFORE_FIRST_FIGHT = 3;

// -- At the house, before the first fight -------------------------------------

/** Seconds of peace after the player first sets foot in the house. */
export const HOUSE_PEACE_SECONDS = 15;
export const SECONDS_BETWEEN_HOUSE_BEATS = 12;
/** Being this near the house counts as being there, in tiles. */
export const AT_HOUSE_TILES = 16;

// -- The rest of the game -------------------------------------------------------

/** Seconds between omens in an ordinary stretch of play, before anything hastens them. */
export const LATER_QUIET_SECONDS = { min: 300, max: 540 };
/** The player must also have gone this far since the last. */
export const LATER_QUIET_TILES = 45;
/** Whatever hastens them, never closer together than this, in seconds. */
export const LATER_LEAST_QUIET_SECONDS = 40;
/** How far difficulty bends the wait: 0 not at all, 1 in full proportion to the pressure of threats. */
export const DIFFICULTY_WEIGHT = 0.5;
/** Shares of the usual wait near the ritual, and as sanity goes. */
export const NEAR_RITUAL_WAIT = 0.5;
export const LOW_SANITY_WAIT = 0.35;
export const LATER_SHARP_CHANCE = 0.2;
export const LATER_SECONDS_BETWEEN_SHARP = 900;
export const NEAR_RITUAL_TILES = 30;
/** Shares of full sanity below which omens crowd in, and below which some are not there at all. */
export const LOW_SANITY = 0.4;
export const UNREAL_SANITY = 0.3;
export const UNREAL_CHANCE = 0.5;
/** An attack this many game minutes away sends something ahead of it. */
export const HERALD_MINUTES = 16;
/** How long the director goes on looking for a way to mark a newly found place, in seconds. */
export const NEW_PLACE_SECONDS = 90;

// -- Words ---------------------------------------------------------------------

/** Chance that an omen is also spoken of in the log. Most are only seen and heard. */
export const LINE_CHANCE: Readonly<Record<OmenKind, number>> = {
  figure_in_fog: 0.35, crossing: 0.6, watcher_at_window: 0.45, shape_in_water: 0.4, birds_rise: 0.25, lamps_flicker: 0.45,
  door_slams: 0.3, distant_cry: 0.15, bell_tolls: 0.5, footsteps_behind: 0.45, whisper_close: 0,
};
/** On that chance, when the omen before was spoken of. */
export const LINE_CHANCE_AFTER_A_LINE = 0.3;
