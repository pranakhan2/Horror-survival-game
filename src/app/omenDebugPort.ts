/** The omens' part of the debug tools, as the debug panel sees them. */
import type { SimContext } from '../sim/context';
import type { OmenKind } from '../sim/events';
import type { ActionResult } from '../sim/gameplay';
import { OMEN_KINDS, debugOmenStatus, debugTriggerOmen } from '../sim/omens';

export interface OmenDebugPort {
  /** How far the arc of the walk has got, as pairs of name and value. */
  status(): readonly { label: string; value: string }[];
  kinds(): readonly { id: OmenKind; label: string }[];
  trigger(kind: OmenKind): ActionResult;
}

export function createOmenDebugPort(context: SimContext): OmenDebugPort {
  return {
    status: () => statusInWords(context),
    kinds: () => OMEN_KINDS.map((id) => ({ id, label: inWords(id) })),
    trigger: (kind) => debugTriggerOmen(context, kind),
  };
}

function statusInWords(context: SimContext): { label: string; value: string }[] {
  const { phase, walked, isInSilence, dread, opening, secondsSinceLast, tilesSinceLast, isMomentFree, recentKinds } = debugOmenStatus(context);
  return [
    { label: 'Part', value: phase === 'walk' && isInSilence ? 'walk, silence before the house' : phase },
    { label: 'Way to the house', value: `${percent(walked)}, dread ${percent(dread)}` },
    { label: 'Before the first fight', value: `${opening.count} of ${opening.most}, sharp ${opening.sharp} of ${opening.mostSharp}` },
    { label: 'Since the last', value: secondsSinceLast === null ? 'none yet' : `${Math.round(secondsSinceLast)} s, ${tilesSinceLast ?? 0} tiles` },
    { label: 'Moment', value: isMomentFree ? 'free' : 'held' },
    { label: 'So far', value: recentKinds.length === 0 ? 'none' : recentKinds.map(inWords).join(', ') },
  ];
}

function percent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

/** "bell_tolls" becomes "Bell tolls". */
function inWords(kind: OmenKind): string {
  const spaced = kind.replaceAll('_', ' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
