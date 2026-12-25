/**
 * Rendering quality tiers. Each tier switches off or shrinks the most expensive
 * effects so older devices can still hold their frame rate.
 */

export type RenderQuality = 'high' | 'medium' | 'low';

export interface QualitySettings {
  /** Upper limit on physical pixels per CSS pixel. */
  maximumPixelRatio: number;
  /** Multisample count for the main scene target (0 = no anti-aliasing). */
  multisamples: number;
  /** The same while drawing below full resolution to save time. */
  multisamplesWhenScaled: number;
  /** Shadow map edge length in texels, or 0 to disable shadows. */
  shadowMapSize: number;
  bloom: boolean;
  /** Drifting banks of fog above the ground mist. */
  fogBanks: boolean;
  /** Samples of the ground-mist layer taken along each view ray. */
  mistSamples: number;
  /** Fraction of ground-cover tufts and pebbles drawn, 0..1. */
  groundCoverDensity: number;
  /** How many real point lights may burn at once. */
  pointLights: number;
}

export const QUALITY_SETTINGS: Record<RenderQuality, QualitySettings> = {
  high: {
    maximumPixelRatio: 2, multisamples: 4, multisamplesWhenScaled: 2, shadowMapSize: 2048, bloom: true,
    fogBanks: true, mistSamples: 3, groundCoverDensity: 1, pointLights: 6,
  },
  medium: {
    maximumPixelRatio: 1.5, multisamples: 2, multisamplesWhenScaled: 0, shadowMapSize: 1024, bloom: true,
    fogBanks: false, mistSamples: 3, groundCoverDensity: 0.6, pointLights: 4,
  },
  low: {
    maximumPixelRatio: 1, multisamples: 0, multisamplesWhenScaled: 0, shadowMapSize: 0, bloom: false,
    fogBanks: false, mistSamples: 2, groundCoverDensity: 0.25, pointLights: 3,
  },
};
