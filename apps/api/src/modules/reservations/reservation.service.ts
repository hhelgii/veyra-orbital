import { Prisma, type Reservation } from '@prisma/client';
import {
  calculateReservationTotalUsd,
  type CreateReservationInput,
  type MissionLaunchDate,
  type ReservationRecord,
} from '@veyra/shared';
import { logger } from '../../lib/logger.js';
import { getPrismaClient } from '../../lib/prisma.js';
import { AppError } from '../../middleware/error-handler.js';
import { generateReferenceCode } from './reference-code.js';

/** Fresh codes to try if one collides with an existing reservation. */
const MAX_CODE_ATTEMPTS = 5;

const unavailable = () =>
  new AppError(503, 'SERVICE_UNAVAILABLE', 'Reservations are temporarily unavailable. Please try again shortly.');

/** Database row → API contract (dates as ISO strings). */
function toRecord(row: Reservation): ReservationRecord {
  return {
    id: row.id,
    referenceCode: row.referenceCode,
    // Stored as text; only validated MISSION_LAUNCH_DATES are ever written.
    missionDate: row.missionDate as MissionLaunchDate,
    cabinTier: row.cabinTier,
    guestCount: row.guestCount,
    firstName: row.firstName,
    lastName: row.lastName,
    email: row.email,
    phone: row.phone,
    country: row.country,
    specialRequests: row.specialRequests,
    totalPriceUsd: row.totalPriceUsd,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

/** Connection-level failures: the database is down or misconfigured. */
function isDatabaseUnavailable(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientInitializationError ||
    (error instanceof Prisma.PrismaClientKnownRequestError && ['P1001', 'P1002', 'P1008', 'P1017'].includes(error.code))
  );
}

/**
 * Persists a validated reservation. The server alone decides the price and
 * the reference code; neither is ever taken from the request.
 */
export async function createReservation(input: CreateReservationInput): Promise<ReservationRecord> {
  let prisma;
  try {
    prisma = getPrismaClient();
  } catch (error) {
    logger.error('Reservation storage not configured', { message: (error as Error).message });
    throw unavailable();
  }

  const totalPriceUsd = calculateReservationTotalUsd(input.cabinTier, input.guestCount);

  for (let attempt = 1; attempt <= MAX_CODE_ATTEMPTS; attempt += 1) {
    const referenceCode = generateReferenceCode(input.missionDate);
    try {
      const row = await prisma.reservation.create({
        data: {
          referenceCode,
          missionDate: input.missionDate,
          cabinTier: input.cabinTier,
          guestCount: input.guestCount,
          firstName: input.firstName,
          lastName: input.lastName,
          email: input.email,
          phone: input.phone,
          country: input.country,
          specialRequests: input.specialRequests ?? null,
          totalPriceUsd,
        },
      });
      logger.info('Reservation created', { referenceCode, cabinTier: row.cabinTier, attempt });
      return toRecord(row);
    } catch (error) {
      if (isUniqueViolation(error)) {
        logger.warn('Reference code collision, retrying', { attempt });
        continue;
      }
      if (isDatabaseUnavailable(error)) {
        logger.error('Database unavailable while creating reservation', { message: (error as Error).message });
        throw unavailable();
      }
      throw error; // unexpected: errorHandler logs it and answers 500
    }
  }

  logger.error('Could not allocate a unique reference code', { attempts: MAX_CODE_ATTEMPTS });
  throw new AppError(500, 'REFERENCE_CODE_EXHAUSTED', 'We could not complete your reservation. Please try again.');
}
