/** Every part that can be dealt to an islander, with its whole story. */
import type { RoleArc, RoleId } from '../sceneTypes';
import { BETRAYER } from './betrayer';
import { HEIR } from './heir';
import { KEEPER } from './keeper';
import { MOTHERS_FRIEND } from './mothersFriend';
import { ORDER_CHILD } from './orderChild';
import { PENITENT } from './penitent';
import { SCEPTIC } from './sceptic';
import { SEA_BOUND } from './seaBound';
import { WITNESS } from './witness';

export const ROLE_ARCS: Readonly<Record<RoleId, RoleArc>> = {
  betrayer: BETRAYER, witness: WITNESS, heir: HEIR, penitent: PENITENT, keeper: KEEPER, sea_bound: SEA_BOUND,
  mothers_friend: MOTHERS_FRIEND, sceptic: SCEPTIC, order_child: ORDER_CHILD,
};

/** The ending of a part whose story the player never saw through. */
export const UNFINISHED_ENDING: Readonly<Record<RoleId, string>> = {
  betrayer: 'undiscovered', witness: 'silent', heir: 'undecided', penitent: 'waiting', keeper: 'evenings', sea_bound: 'writing',
  mothers_friend: 'unread', sceptic: 'explains', order_child: 'waving',
};

/** Why somebody will not yet speak of what is on their mind. */
export const NEEDS_TRUST_FOR_SCENE = "Not enough trust yet. Help with a task, give a gift or trade.";
