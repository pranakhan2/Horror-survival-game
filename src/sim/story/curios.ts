/**
 * What comes of putting a hand on one of the island's curios. This game may have made it part
 * of a chapter, or laid evidence there; otherwise it is only what it is, and worth a remark.
 */
import { CURIO_AGAIN, CURIO_NAMES, CURIO_REMARKS, CurioRemark, NOTHING_MORE_TO_IT } from '../../content/story/curioText';
import { Rng } from '../../core/rng';
import type { DeviceSpot } from '../../world/types';
import type { SimContext } from '../context';
import { showCard } from './cards';
import { isClaimed } from './chapters/curioClaims';
import { examineForChapter, openClaim } from './chapters/examine';
import { activate, isActivated } from './deviceState';
import { announce } from './effects';
import { writeJournal } from './journal';
import { devicesOfKind } from './places';
import { carryOut } from './scenes/effects';
import { evidenceAt, evidenceWords, noteEvidence } from './truth/evidence';

const lookedAtFlag = (curio: DeviceSpot): string => `curioSeen:${curio.id}`;

/** Whether the player has already had a look at this curio, and it has nothing new to show unless the story brings him back. */
export function isCurioLookedAt(ctx: SimContext, curio: DeviceSpot): boolean {
  return ctx.state.flags[lookedAtFlag(curio)] === true || isActivated(ctx, curio);
}

export function examineCurio(ctx: SimContext, curio: DeviceSpot): void {
  const claim = openClaim(ctx, curio);
  if (claim) return examineForChapter(ctx, claim);
  const piece = evidenceAt(ctx, curio.id);
  if (piece && !isActivated(ctx, curio)) {
    const { title, text } = evidenceWords(ctx, piece);
    announce(ctx, `evidence:${piece.id}`, title, text);
    writeJournal(ctx, 'lore', title, text);
    noteEvidence(ctx, piece);
    return activate(ctx, curio);
  }
  remarkOn(ctx, curio);
}

/** Says what there is to be seen, and once only gives whatever is to be had. */
function remarkOn(ctx: SimContext, curio: DeviceSpot): void {
  const isAgain = isCurioLookedAt(ctx, curio);
  const remark = isAgain ? null : remarkFor(ctx, curio);
  if (!remark) {
    ctx.events.emit('log', { text: isAgain ? CURIO_AGAIN : NOTHING_MORE_TO_IT, tone: 'neutral' });
    ctx.state.flags[lookedAtFlag(curio)] = true;
    return;
  }
  ctx.state.flags[lookedAtFlag(curio)] = true;
  showCard(ctx, 'curio', { title: CURIO_NAMES[curio.look!], text: remark.text });
  carryOut(ctx, remark.effects);
  // One that a chapter will want later must not be marked as having done its work.
  if (!isClaimed(ctx, curio.id)) activate(ctx, curio);
}

/** Each remark goes to one curio of its kind, by the seed; when they run out there is none. */
export function remarkFor(ctx: SimContext, curio: DeviceSpot): CurioRemark | null {
  if (!curio.look) return null;
  const alike = devicesOfKind(ctx, 'curio').filter(({ id, look }) => look === curio.look && !evidenceAt(ctx, id));
  const deck = new Rng(`${ctx.island.seed}:curios:${curio.look}`).shuffled(CURIO_REMARKS[curio.look]);
  return deck[alike.findIndex(({ id }) => id === curio.id)] ?? null;
}
