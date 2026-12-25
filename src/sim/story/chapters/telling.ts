/** Which telling of each chapter this game was dealt. */
import { variantById } from '../../../content/story/chapters/index';
import type { ChapterVariant } from '../../../content/story/chapters/variantTypes';
import type { SimContext } from '../../context';
import { dealOf } from '../deal';
import type { GroundId } from './layout';

export function tellingOf(ctx: SimContext, id: GroundId): ChapterVariant {
  return variantById(dealOf(ctx).chapters[id]);
}
