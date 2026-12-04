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
  /**
   * Price PER GUEST in whole US dollars. A reservation's total is
   * basePriceUsd × guestCount: always compute it with
   * calculateReservationTotalUsd() so UI and API never diverge.
   */
  basePriceUsd: number;
  maxGuests: number;
}

/**
 * Domain metadata for the three mission tiers: names, per-guest prices and
 * guest limits. Presentation copy lives in apps/web (tier-content.ts).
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
 * The single pricing rule: total = basePriceUsd (per guest) × guestCount.
 * Used by the reservation UI (estimate) and the API (authoritative total).
 *
 * Throws RangeError if guestCount is not an integer between 1 and the tier's
 * maxGuests, so an invalid combination can never be priced.
 */
export function calculateReservationTotalUsd(cabinTier: CabinTier, guestCount: number): number {
  const tier = CABIN_TIER_CATALOG[cabinTier];
  if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > tier.maxGuests) {
    throw new RangeError(
      `${tier.name} accepts 1–${tier.maxGuests} guests; received ${guestCount}.`,
    );
  }
  return tier.basePriceUsd * guestCount;
}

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
