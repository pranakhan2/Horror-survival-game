/** The shape shared by every static-model recipe: draw into a sculptor, optionally tune the finish. */
import type { FinishOptions, Sculptor } from '../geometry';

/**
 * Sculpts one variant of a static model. All randomness must come from
 * `sculptor.rng`, which is already seeded for this kind and variant.
 */
export type PropSculpt = (sculptor: Sculptor, variant: number) => FinishOptions | void;
