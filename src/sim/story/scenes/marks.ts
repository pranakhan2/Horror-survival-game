/** Small things the story remembers having happened, by the names the scenes give them. */
import type { RoleId } from '../../../content/story/sceneTypes';
import type { SimContext } from '../../context';
import { flagText } from '../flags';

export function hasMark(ctx: SimContext, mark: string): boolean {
  return ctx.state.flags[`mark:${mark}`] === true;
}

export function setMark(ctx: SimContext, mark: string): void {
  ctx.state.flags[`mark:${mark}`] = true;
}

/** How a part's story ended, or null while it has not. */
export function outcomeOf(ctx: SimContext, role: RoleId): string | null {
  return flagText(ctx.state, `outcome:${role}`);
}

/** Settles how a part's story ends, for good. Scenes may ask after it as the mark `role:ending`. */
export function settleOutcome(ctx: SimContext, role: RoleId, ending: string): void {
  if (outcomeOf(ctx, role) !== null) return;
  ctx.state.flags[`outcome:${role}`] = ending;
  setMark(ctx, `${role}:${ending}`);
}
