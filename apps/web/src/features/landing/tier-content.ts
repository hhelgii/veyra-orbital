import type { CabinTier } from '@veyra/shared';

/**
 * Presentation copy for each tier. Names, prices and guest limits are NOT
 * here: they come from CABIN_TIER_CATALOG in @veyra/shared.
 */
export interface TierPresentation {
  tagline: string;
  livingSpace: string;
  window: string;
  highlights: string[];
}

export const TIER_PRESENTATION: Record<CabinTier, TierPresentation> = {
  ORBITAL: {
    tagline: 'A private cabin with its own viewport, set on the quiet side of the ring.',
    livingSpace: '9 m²',
    window: '60 cm viewport',
    highlights: [
      'Private sleep cabin',
      'Shared observation deck',
      'Full seven-day mission programme',
    ],
  },
  HORIZON: {
    tagline: 'A suite on the Earth-facing ring, built around one long panoramic window.',
    livingSpace: '14 m²',
    window: '1.2 m panoramic window',
    highlights: [
      'Earth-facing panoramic window',
      'Private lounge and sleep cabin',
      'Chef’s table dinner in orbit',
    ],
  },
  ZENITH: {
    tagline: 'The station’s crown module: a residence beneath its own cupola.',
    livingSpace: '26 m²',
    window: '360° private cupola',
    highlights: [
      'Private cupola and residence',
      'Dedicated mission host',
      'Extended pre-flight preparation',
    ],
  },
};
