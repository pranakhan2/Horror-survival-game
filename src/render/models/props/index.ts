/** Every kind of scenery and the recipe that sculpts it. TypeScript proves the list is complete. */
import type { PropKind } from '../../../world/types';
import { FURNITURE_SCULPTS } from './furniture';
import { MANMADE_SCULPTS } from './manmade';
import type { PropSculpt } from './propSculpt';
import { STONE_SCULPTS } from './stone';
import { UNCANNY_SCULPTS } from './uncanny';
import { VEGETATION_SCULPTS } from './vegetation';

export const PROP_SCULPTS: Record<PropKind, PropSculpt> = {
  ...VEGETATION_SCULPTS,
  ...STONE_SCULPTS,
  ...MANMADE_SCULPTS,
  ...UNCANNY_SCULPTS,
  ...FURNITURE_SCULPTS,
};
