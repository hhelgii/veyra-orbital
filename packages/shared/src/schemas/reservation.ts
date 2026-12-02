import { z } from 'zod';
import {
  CABIN_TIERS,
  CABIN_TIER_CATALOG,
  MISSION_LAUNCH_DATES,
  RESERVATION_STATUSES,
} from '../constants/mission.js';

export const createReservationSchema = z
  .object({
    missionDate: z.enum(MISSION_LAUNCH_DATES, {
      errorMap: () => ({ message: 'Please select an available 2031 launch window.' }),
    }),
    cabinTier: z.enum(CABIN_TIERS, {
      errorMap: () => ({ message: 'Please select a valid cabin tier.' }),
    }),
    guestCount: z.number().int().min(1, 'At least 1 guest is required.').max(4),
    firstName: z
      .string()
      .trim()
      .min(2, 'First name must be at least 2 characters.')
      .max(80, 'First name is too long.'),
    lastName: z
      .string()
      .trim()
      .min(2, 'Last name must be at least 2 characters.')
      .max(80, 'Last name is too long.'),
    email: z.string().trim().email('Please provide a valid email address.').max(160),
    phone: z
      .string()
      .trim()
      .min(7, 'Please provide a valid phone number.')
      .max(32, 'Phone number is too long.'),
    country: z
      .string()
      .trim()
      .min(2, 'Please provide your country or region.')
      .max(80, 'Country name is too long.'),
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
