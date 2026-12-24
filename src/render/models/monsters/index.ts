/** Every monster kind: how to sculpt it, how it moves, and how long its one-shot animations last. */
import type { MonsterKind } from '../../../content/ids';
import type { AnimatedModel } from '../../api';
import { createAnimatedModel, DEFAULT_DURATIONS, type OneShotDurations, type PoseFunction, type RigTemplate } from '../rig';
import { ACOLYTE_LOOK_COUNT, poseAcolyte, sculptAcolyte } from './acolyte';
import { CHANGED_LOOK_COUNT, poseChanged, sculptChanged } from './changed';
import { poseColour, sculptColour } from './colour';
import { poseDeepOne, sculptDeepOne } from './deepOne';
import { poseGhoul, sculptGhoul } from './ghoul';
import { poseHierophant, sculptHierophant } from './hierophant';
import { poseShoggothSpawn, sculptShoggothSpawn } from './shoggothSpawn';

interface MonsterRecipe {
  /** Distinct outfits, handed out in turn so a crowd does not look cloned. */
  lookCount: number;
  sculpt: (lookIndex: number) => RigTemplate;
  pose: PoseFunction;
  durations: OneShotDurations;
}

const MONSTER_RECIPES: Record<MonsterKind, MonsterRecipe> = {
  fogwalker: { lookCount: CHANGED_LOOK_COUNT, sculpt: sculptChanged, pose: poseChanged, durations: { attack: 0.6, hurt: 0.38, die: 1.2 } },
  thrall: { lookCount: ACOLYTE_LOOK_COUNT, sculpt: sculptAcolyte, pose: poseAcolyte, durations: DEFAULT_DURATIONS },
  gaunt_hound: { lookCount: 1, sculpt: sculptGhoul, pose: poseGhoul, durations: { attack: 0.5, hurt: 0.35, die: 0.9 } },
  mire_lurker: { lookCount: 1, sculpt: sculptShoggothSpawn, pose: poseShoggothSpawn, durations: { attack: 0.6, hurt: 0.35, die: 1.3 } },
  whisperer: { lookCount: 1, sculpt: sculptColour, pose: poseColour, durations: { attack: 0.8, hurt: 0.35, die: 1.1 } },
  tide_horror: { lookCount: 1, sculpt: sculptDeepOne, pose: poseDeepOne, durations: { attack: 0.7, hurt: 0.4, die: 1.3 } },
  unraveled: { lookCount: 1, sculpt: sculptHierophant, pose: poseHierophant, durations: { attack: 0.95, hurt: 0.4, die: 2.2 } },
};

const templateCache = new Map<string, RigTemplate>();

/** Creates one monster. `lookIndex` picks an outfit and may be any non-negative integer. */
export function createMonsterModel(kind: MonsterKind, lookIndex: number): AnimatedModel {
  const recipe = MONSTER_RECIPES[kind];
  const look = lookIndex % recipe.lookCount;
  const cacheKey = `${kind}:${look}`;
  let template = templateCache.get(cacheKey);
  if (!template) {
    template = recipe.sculpt(look);
    templateCache.set(cacheKey, template);
  }
  return createAnimatedModel(template, recipe.pose, recipe.durations);
}
