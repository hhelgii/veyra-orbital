/**
 * Country dial codes offered by the reservation form, and the number of
 * digits each country's national (significant) number has after its code.
 * The same table drives the form's selector, the shared schema's validation
 * and the server, so they can never disagree.
 *
 * Lengths follow each country's numbering plan (mobiles and landlines), kept
 * deliberately simple: a range check, not a full numbering-plan parser.
 */

export interface DialCodeEntry {
  /** ISO 3166-1 alpha-2 region code; unique, so +1 can list two countries. */
  region: string;
  country: string;
  dialCode: `+${string}`;
  /** Allowed digit counts after the dial code, without the trunk prefix. */
  nationalLength: readonly [min: number, max: number];
  /** Countries whose national numbers keep their leading 0 (Italy). */
  keepsLeadingZero?: boolean;
}

export const DIAL_CODES = [
  { region: 'US', country: 'United States', dialCode: '+1', nationalLength: [10, 10] },
  { region: 'CA', country: 'Canada', dialCode: '+1', nationalLength: [10, 10] },
  { region: 'GB', country: 'United Kingdom', dialCode: '+44', nationalLength: [9, 10] },
  { region: 'IE', country: 'Ireland', dialCode: '+353', nationalLength: [7, 9] },
  { region: 'CH', country: 'Switzerland', dialCode: '+41', nationalLength: [9, 9] },
  { region: 'DE', country: 'Germany', dialCode: '+49', nationalLength: [6, 11] },
  { region: 'AT', country: 'Austria', dialCode: '+43', nationalLength: [7, 13] },
  { region: 'FR', country: 'France', dialCode: '+33', nationalLength: [9, 9] },
  { region: 'MC', country: 'Monaco', dialCode: '+377', nationalLength: [8, 9] },
  { region: 'IT', country: 'Italy', dialCode: '+39', nationalLength: [6, 11], keepsLeadingZero: true },
  { region: 'ES', country: 'Spain', dialCode: '+34', nationalLength: [9, 9] },
  { region: 'PT', country: 'Portugal', dialCode: '+351', nationalLength: [9, 9] },
  { region: 'NL', country: 'Netherlands', dialCode: '+31', nationalLength: [9, 9] },
  { region: 'BE', country: 'Belgium', dialCode: '+32', nationalLength: [8, 9] },
  { region: 'LU', country: 'Luxembourg', dialCode: '+352', nationalLength: [6, 11] },
  { region: 'DK', country: 'Denmark', dialCode: '+45', nationalLength: [8, 8] },
  { region: 'SE', country: 'Sweden', dialCode: '+46', nationalLength: [7, 10] },
  { region: 'NO', country: 'Norway', dialCode: '+47', nationalLength: [8, 8] },
  { region: 'FI', country: 'Finland', dialCode: '+358', nationalLength: [6, 11] },
  { region: 'PL', country: 'Poland', dialCode: '+48', nationalLength: [9, 9] },
  { region: 'UA', country: 'Ukraine', dialCode: '+380', nationalLength: [9, 9] },
  { region: 'GR', country: 'Greece', dialCode: '+30', nationalLength: [10, 10] },
  { region: 'TR', country: 'Türkiye', dialCode: '+90', nationalLength: [10, 10] },
  { region: 'IL', country: 'Israel', dialCode: '+972', nationalLength: [8, 9] },
  { region: 'AE', country: 'United Arab Emirates', dialCode: '+971', nationalLength: [8, 9] },
  { region: 'SA', country: 'Saudi Arabia', dialCode: '+966', nationalLength: [8, 9] },
  { region: 'QA', country: 'Qatar', dialCode: '+974', nationalLength: [8, 8] },
  { region: 'IN', country: 'India', dialCode: '+91', nationalLength: [10, 10] },
  { region: 'SG', country: 'Singapore', dialCode: '+65', nationalLength: [8, 8] },
  { region: 'HK', country: 'Hong Kong', dialCode: '+852', nationalLength: [8, 8] },
  { region: 'CN', country: 'China', dialCode: '+86', nationalLength: [10, 11] },
  { region: 'JP', country: 'Japan', dialCode: '+81', nationalLength: [9, 10] },
  { region: 'KR', country: 'South Korea', dialCode: '+82', nationalLength: [8, 10] },
  { region: 'AU', country: 'Australia', dialCode: '+61', nationalLength: [9, 9] },
  { region: 'NZ', country: 'New Zealand', dialCode: '+64', nationalLength: [8, 10] },
  { region: 'BR', country: 'Brazil', dialCode: '+55', nationalLength: [10, 11] },
  { region: 'MX', country: 'Mexico', dialCode: '+52', nationalLength: [10, 10] },
  { region: 'ZA', country: 'South Africa', dialCode: '+27', nationalLength: [9, 9] },
] as const satisfies readonly DialCodeEntry[];

export type DialRegion = (typeof DIAL_CODES)[number]['region'];

export function findDialRegion(region: string): DialCodeEntry | undefined {
  return (DIAL_CODES as readonly DialCodeEntry[]).find((entry) => entry.region === region);
}

/** Separators people type in phone numbers; removed before validation. */
const PHONE_SEPARATORS = /[\s().\-‐-―]/g;

/**
 * Normalizes a typed international number towards E.164: drops separators and
 * an optional "(0)" trunk marker, and turns a leading 00 into +.
 * "+44 (0)7700 900-123" → "+447700900123". Validation happens separately.
 */
export function normalizePhone(raw: string): string {
  const compact = raw.trim().replace(/\(0\)/g, '').replace(PHONE_SEPARATORS, '');
  return compact.startsWith('00') ? `+${compact.slice(2)}` : compact;
}

/**
 * Combines a selected dial code with a locally typed number. A single trunk
 * 0 is dropped ("07700 900123" with +44 → "+447700900123"), except where the
 * country keeps it in international form (Italy).
 */
export function composePhone(entry: DialCodeEntry, local: string): string {
  let national = normalizePhone(local);
  if (national.startsWith('+')) return national; // already international
  if (!entry.keepsLeadingZero && national.startsWith('0')) national = national.slice(1);
  return `${entry.dialCode}${national}`;
}

/** The dial-code entries matching an E.164 number (longest code first). */
export function dialEntriesFor(e164: string): DialCodeEntry[] {
  const entries = (DIAL_CODES as readonly DialCodeEntry[]).filter((entry) => e164.startsWith(entry.dialCode));
  const longest = Math.max(0, ...entries.map((entry) => entry.dialCode.length));
  return entries.filter((entry) => entry.dialCode.length === longest);
}

export const PHONE_MESSAGES = {
  required: 'Please provide a phone number.',
  characters: 'Use digits only. Spaces, dashes and brackets are fine.',
  dialCode: 'Choose your country dial code.',
  localHasCode: 'Enter the number without its country code; choose the code from the list.',
  unsupported: 'We can’t accept numbers with this country dial code yet.',
} as const;

/** A length message naming the expected digits, e.g. "+44 numbers have 9–10 digits after the country code." */
export function phoneLengthMessage(entry: DialCodeEntry): string {
  const [min, max] = entry.nationalLength;
  const digits = min === max ? `${min}` : `${min}–${max}`;
  return `${entry.dialCode} numbers have ${digits} digits after the country code.`;
}

/**
 * Validates a normalized number. Returns a specific message, or null when the
 * number is valid E.164 with a supported dial code and a plausible length.
 */
export function phoneProblem(normalized: string): string | null {
  if (normalized === '') return PHONE_MESSAGES.required;
  if (!/^\+?\d+$/.test(normalized)) return PHONE_MESSAGES.characters;
  if (!normalized.startsWith('+')) return PHONE_MESSAGES.dialCode;
  const entries = dialEntriesFor(normalized);
  const entry = entries[0];
  if (!entry) return PHONE_MESSAGES.unsupported;
  const national = normalized.slice(entry.dialCode.length);
  const [min, max] = entry.nationalLength;
  if (national.length < min || national.length > max) return phoneLengthMessage(entry);
  // E.164 caps the full number at 15 digits.
  if (normalized.length - 1 > 15) return phoneLengthMessage(entry);
  return null;
}
