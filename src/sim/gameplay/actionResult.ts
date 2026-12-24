/** What every player intent returns: success, or a reason fit to show the player. */
export type ActionResult = { ok: true } | { ok: false; reason: string };

export const SUCCESS: ActionResult = { ok: true };

/** A refusal with a player-facing explanation. */
export function refuse(reason: string): { ok: false; reason: string } {
  return { ok: false, reason };
}
