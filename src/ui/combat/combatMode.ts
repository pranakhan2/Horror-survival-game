/** What the next tap in a fight will do. */
import type { ItemId } from '../../content/ids';

export type CombatMode =
  | { type: 'attack'; aimed: boolean }
  | { type: 'shove' }
  | { type: 'throw'; item: ItemId };
