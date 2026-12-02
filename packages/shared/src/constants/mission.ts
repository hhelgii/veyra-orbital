export const CABIN_TIERS = ['ORBITAL', 'HORIZON', 'ZENITH'] as const;
export type CabinTier = (typeof CABIN_TIERS)[number];

export const RESERVATION_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'CANCELLED',
] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export interface CabinTierMeta {
  id: CabinTier;
  name: string;
  basePriceUsd: number;
  maxGuests: number;
}

/**
 * Initial domain metadata for the three mission tiers.
 * Copy, amenities, and visual presentation will be expanded during UI implementation.
 */
export const CABIN_TIER_CATALOG: Record<CabinTier, CabinTierMeta> = {
  ORBITAL: {
    id: 'ORBITAL',
    name: 'Orbital Cabin',
    basePriceUsd: 450_000,
    maxGuests: 2,
  },
  HORIZON: {
    id: 'HORIZON',
    name: 'Horizon Suite',
    basePriceUsd: 750_000,
    maxGuests: 2,
  },
  ZENITH: {
    id: 'ZENITH',
    name: 'Zenith Residence',
    basePriceUsd: 1_250_000,
    maxGuests: 4,
  },
};

/**
 * Planned 2031 launch windows (ISO YYYY-MM-DD).
 * Shared between frontend date selection and backend validation.
 */
export const MISSION_LAUNCH_DATES = [
  '2031-04-12',
  '2031-06-21',
  '2031-09-14',
  '2031-11-08',
] as const;

export type MissionLaunchDate = (typeof MISSION_LAUNCH_DATES)[number];
