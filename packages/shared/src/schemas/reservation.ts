import { z } from 'zod';
import {
  CABIN_TIERS,
  CABIN_TIER_CATALOG,
  MISSION_LAUNCH_DATES,
  RESERVATION_STATUSES,
} from '../constants/mission.js';
import { normalizePhone, phoneProblem } from '../constants/phone.js';

/** Letters in any script, plus the punctuation real names use. */
const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}'’ .-]*$/u;
/** Country names may also contain commas and brackets ("Korea, Republic of"). */
const COUNTRY_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}'’ .,()&-]*$/u;

const personName = (label: string) =>
  z
    .string()
    .trim()
    .min(2, `${label} must be at least 2 characters.`)
    .max(80, `${label} is too long.`)
    .regex(NAME_PATTERN, `${label} can contain letters, spaces, apostrophes and hyphens only.`);

/**
 * Email: trimmed and lowercased before it is checked or stored, so
 * "Guest@Example.com " and "guest@example.com" are the same guest.
 */
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Please provide your email address.')
  .email('Please provide a valid email address.')
  .max(160, 'Email address is too long.');

/**
 * Phone: normalized to E.164 ("+447700900123") before it is checked or
 * stored, so the same number typed with spaces, dashes or brackets matches.
 */
export const phoneSchema = z
  .string()
  .transform(normalizePhone)
  .superRefine((value, ctx) => {
    const problem = phoneProblem(value);
    if (problem) ctx.addIssue({ code: z.ZodIssueCode.custom, message: problem });
  });

export const createReservationSchema = z
  .object({
    missionDate: z.enum(MISSION_LAUNCH_DATES, {
      errorMap: () => ({ message: 'Please select an available 2031 launch window.' }),
    }),
    cabinTier: z.enum(CABIN_TIERS, {
      errorMap: () => ({ message: 'Please select a valid cabin tier.' }),
    }),
    guestCount: z
      .number({ invalid_type_error: 'Please choose the number of guests.' })
      .int('Please choose a whole number of guests.')
      .min(1, 'At least 1 guest is required.')
      .max(4, 'A reservation can include up to 4 guests.'),
    firstName: personName('First name'),
    lastName: personName('Last name'),
    email: emailSchema,
    phone: phoneSchema,
    country: z
      .string()
      .trim()
      .min(2, 'Please provide your country or region.')
      .max(80, 'Country name is too long.')
      .regex(COUNTRY_PATTERN, 'Country can contain letters, spaces and basic punctuation only.'),
    specialRequests: z
      .string()
      .trim()
      .max(1000, 'Special requests must be under 1000 characters.')
      .optional(),
  })
  .superRefine((data, ctx) => {
    const tier = CABIN_TIER_CATALOG[data.cabinTier];
    if (data.guestCount > tier.maxGuests) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['guestCount'],
        message: `${tier.name} accommodates up to ${tier.maxGuests} guests.`,
      });
    }
  });

export type CreateReservationInput = z.infer<typeof createReservationSchema>;

/**
 * One reservation per email address and per phone number. The API answers a
 * repeat with 409 and one field error per clashing field.
 */
export const DUPLICATE_RESERVATION_CODE = 'DUPLICATE_RESERVATION';
export const DUPLICATE_RESERVATION_MESSAGES = {
  email: 'A reservation with this email address already exists.',
  phone: 'A reservation with this phone number already exists.',
} as const;
export type DuplicateField = keyof typeof DUPLICATE_RESERVATION_MESSAGES;

export const reservationRecordSchema = z.object({
  id: z.string(),
  referenceCode: z.string(),
  missionDate: z.enum(MISSION_LAUNCH_DATES),
  cabinTier: z.enum(CABIN_TIERS),
  guestCount: z.number().int(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string().email(),
  phone: z.string(),
  country: z.string(),
  specialRequests: z.string().nullable(),
  totalPriceUsd: z.number().int(),
  status: z.enum(RESERVATION_STATUSES),
  createdAt: z.string(),
});

export type ReservationRecord = z.infer<typeof reservationRecordSchema>;
