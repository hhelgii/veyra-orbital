import { CABIN_TIERS, type CabinTier } from '@veyra/shared';

/** Path of the reservation flow. The single place CTAs point to. */
export const RESERVE_PATH = '/reserve';

/** Link into the reservation flow, optionally with a tier preselected. */
export function reserveHref(tier?: CabinTier): string {
  return tier ? `${RESERVE_PATH}?tier=${tier}` : RESERVE_PATH;
}

/** Reads `?tier=` from a query string. Anything not in CABIN_TIERS → null. */
export function parseTierParam(search: string): CabinTier | null {
  const value = new URLSearchParams(search).get('tier')?.toUpperCase();
  return CABIN_TIERS.find((tier) => tier === value) ?? null;
}
