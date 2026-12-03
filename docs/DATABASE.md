# DATABASE.md — VEYRA ORBITAL

## 1. Database Approach

VEYRA ORBITAL uses **PostgreSQL** managed through **Prisma 6** (`apps/api/prisma/schema.prisma`).

For a 72-hour test assignment featuring a fictional 2031 booking experience, the schema is intentionally **simple, normalized where helpful, and free of premature complexity**. Mission catalog metadata (launch dates, cabin tier pricing, max guest limits) lives as typed constants in `@veyra/shared` so frontend and backend stay in sync without requiring seed-data synchronization across environments.

---

## 2. Schema Overview

### Enums

| Enum | Values | Purpose |
| --- | --- | --- |
| `CabinTier` | `ORBITAL`, `HORIZON`, `ZENITH` | The three mission/cabin tiers offered aboard the station. |
| `ReservationStatus` | `PENDING`, `CONFIRMED`, `CANCELLED` | Lifecycle status of a reservation request (defaults to `PENDING`). |

### Entity: `Reservation` (table: `reservations`)

| Column | Prisma Field | Type | Constraints / Notes |
| --- | --- | --- | --- |
| `id` | `id` | `String` | Primary key (`cuid()`). |
| `reference_code` | `referenceCode` | `String` | `@unique`. Human-readable booking code (e.g., `VYR-2031-7QK4`) generated server-side: mission year plus 4 characters from an unambiguous alphabet (no `0/O/1/I/L`), using `crypto.randomInt`. A collision with the unique index is retried with a fresh code. |
| `mission_date` | `missionDate` | `String` | ISO date string (`YYYY-MM-DD`) validated against `MISSION_LAUNCH_DATES`. |
| `cabin_tier` | `cabinTier` | `CabinTier` | Enum (`ORBITAL` \| `HORIZON` \| `ZENITH`). |
| `guest_count` | `guestCount` | `Int` | Default `1`. Validated `1..maxGuests` for the selected `cabinTier`. |
| `first_name` | `firstName` | `String` | Primary guest first name (2–80 chars). |
| `last_name` | `lastName` | `String` | Primary guest last name (2–80 chars). |
| `email` | `email` | `String` | Validated email address (max 160 chars). |
| `phone` | `phone` | `String` | Contact phone number (7–32 chars). |
| `country` | `country` | `String` | Country or region of residence (2–80 chars). |
| `special_requests` | `specialRequests` | `String?` | Optional dietary, medical, or concierge notes (max 1000 chars). |
| `total_price_usd` | `totalPriceUsd` | `Int` | Authoritative total in whole USD, computed server-side from `CABIN_TIER_CATALOG`. |
| `status` | `status` | `ReservationStatus` | Defaults to `PENDING`. |
| `created_at` | `createdAt` | `DateTime` | Defaults to `now()`. |
| `updated_at` | `updatedAt` | `DateTime` | Auto-updated via `@updatedAt`. |

### Indexes
- `email` — Lookup reservations by guest email.
- `mission_date` — Group/filter bookings by launch window.
- `status` — Filter pending/confirmed reservations.
- `created_at` — Chronological listing.

> **Why `Int` in whole USD instead of cents (`BigInt`)?**
> Space tourism tiers are priced in whole dollars ($450,000–$1,250,000+). Using `Int` in whole USD safely fits up to $2.14B and avoids JavaScript `BigInt` JSON serialization friction while remaining exact (never use floating-point `Float` for money).

---

## 3. Validation Requirements

All external input is validated by `createReservationSchema` in `packages/shared/src/schemas/reservation.ts` before hitting Prisma:

1. `missionDate`: must be one of the allowed 2031 launch dates in `MISSION_LAUNCH_DATES`.
2. `cabinTier`: must be one of `ORBITAL`, `HORIZON`, `ZENITH`.
3. `guestCount`: integer `>= 1` and `<= CABIN_TIER_CATALOG[cabinTier].maxGuests` (enforced via Zod `.superRefine`).
4. `firstName`, `lastName`: trimmed strings, 2–80 characters.
5. `email`: trimmed, valid email format, max 160 characters.
6. `phone`: trimmed string, 7–32 characters.
7. `country`: trimmed string, 2–80 characters.
8. `specialRequests`: optional trimmed string, max 1000 characters.
9. `totalPriceUsd` and `referenceCode`: **never accepted from the client** — always computed and assigned by the backend service.

---

## 4. Migration Strategy

### Local Development
1. Set `DATABASE_URL` in the repository root `.env` (or `apps/api/.env`). `apps/api/prisma.config.ts` loads the same files as the API runtime, so the Prisma CLI finds it from either. For **Neon**, use the **direct** connection string (host without `-pooler`): `prisma migrate` needs a direct connection.
2. Generate the Prisma Client (can be run without a DB connection):
   ```bash
   npm run db:generate
   ```
3. Create and apply the initial migration once PostgreSQL is running:
   ```bash
   npm run db:migrate -- --name init_reservations
   ```
4. Inspect data with Prisma Studio:
   ```bash
   npm run db:studio
   ```

### Production Deployment
- Commit generated migration files under `apps/api/prisma/migrations/` to version control.
- Run `npx prisma migrate deploy` (inside `apps/api`) as a release/pre-start step before starting the API server.
- Never use `prisma db push` in production.

---

## 5. Future Extensions (Out of Scope for Initial 72h Build)

If the platform later grows beyond a single-table booking intake:
- Add a `MissionWindow` table (`id`, `launchDate`, `returnDate`, `capacity`, `status`) with a foreign key from `Reservation`.
- Add a `Guest` table for multi-passenger manifests linked 1:N to `Reservation`.
- Add transactional capacity checks to prevent overbooking per launch window.
