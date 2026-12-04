import { Prisma, type Reservation } from '@prisma/client';
import {
  calculateReservationTotalUsd,
  DUPLICATE_RESERVATION_CODE,
  DUPLICATE_RESERVATION_MESSAGES,
  type ApiFieldError,
  type CreateReservationInput,
  type DuplicateField,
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

/** The columns behind a unique-constraint violation (P2002), as Prisma reports them. */
function uniqueViolationTarget(error: unknown): string | null {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') return null;
  // `target` is the field list, or the constraint name, depending on the driver.
  return JSON.stringify(error.meta?.target ?? '');
}

/**
 * Which of the guest's contact details already belong to a reservation.
 * Input is already normalized by the shared schema (email lowercased, phone
 * E.164), which is also how rows are stored.
 */
async function findContactConflicts(
  prisma: ReturnType<typeof getPrismaClient>,
  input: Pick<CreateReservationInput, 'email' | 'phone'>,
): Promise<DuplicateField[]> {
  const existing = await prisma.reservation.findMany({
    where: { OR: [{ email: input.email }, { phone: input.phone }] },
    select: { email: true, phone: true },
  });
  const conflicts: DuplicateField[] = [];
  if (existing.some((row) => row.email === input.email)) conflicts.push('email');
  if (existing.some((row) => row.phone === input.phone)) conflicts.push('phone');
  return conflicts;
}

function duplicateError(conflicts: DuplicateField[]): AppError {
  const details: ApiFieldError[] = conflicts.map((field) => ({
    field,
    message: DUPLICATE_RESERVATION_MESSAGES[field],
  }));
  return new AppError(
    409,
    DUPLICATE_RESERVATION_CODE,
    'A reservation already exists with these contact details.',
    details,
  );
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

  // One reservation per email and per phone. Checked up front to report every
  // clashing field; the unique indexes still guard against concurrent requests.
  try {
    const conflicts = await findContactConflicts(prisma, input);
    if (conflicts.length > 0) {
      logger.info('Duplicate reservation rejected', { fields: conflicts });
      throw duplicateError(conflicts);
    }
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (isDatabaseUnavailable(error)) {
      logger.error('Database unavailable while checking contact details', { message: (error as Error).message });
      throw unavailable();
    }
    throw error;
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
      const target = uniqueViolationTarget(error);
      if (target !== null && /email|phone/.test(target)) {
        // A concurrent request took this email or phone after our check.
        const conflicts = await findContactConflicts(prisma, input);
        throw duplicateError(conflicts.length > 0 ? conflicts : [target.includes('email') ? 'email' : 'phone']);
      }
      if (target !== null) {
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
