import { randomInt } from 'node:crypto';

/**
 * Unambiguous characters only: no 0/O, 1/I/L, so a code can be read aloud
 * or copied by hand without mistakes. 31 symbols → 923,521 codes per
 * mission year; collisions are retried against the unique index.
 */
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const SUFFIX_LENGTH = 4;

/** "VYR-2031-7QK4": prefix, mission year, random suffix (crypto RNG). */
export function generateReferenceCode(missionDate: string): string {
  const year = missionDate.slice(0, 4);
  let suffix = '';
  for (let i = 0; i < SUFFIX_LENGTH; i += 1) {
    suffix += ALPHABET[randomInt(ALPHABET.length)];
  }
  return `VYR-${year}-${suffix}`;
}
