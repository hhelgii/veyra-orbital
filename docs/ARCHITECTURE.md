# ARCHITECTURE.md — VEYRA ORBITAL

## 1. System Overview

VEYRA ORBITAL is structured as a lightweight **npm workspaces monorepo** containing two deployable applications (`apps/web` and `apps/api`) and one internal contract package (`packages/shared`).

```text
┌────────────────────────────┐         JSON / HTTPS         ┌────────────────────────────┐
│        apps/web            │ ───────────────────────────► │         apps/api           │
│  React 19 + Vite 6 + TW4   │ ◄─────────────────────────── │  Node 20 + Express 4 + TS  │
└─────────────┬──────────────┘                              └─────────────┬──────────────┘
              │ imports schemas & types                                   │ Prisma 6
              ▼                                                           ▼
┌────────────────────────────┐                              ┌────────────────────────────┐
│      packages/shared       │                              │        PostgreSQL          │
│  Zod schemas & constants   │                              │    reservations table      │
└────────────────────────────┘                              └────────────────────────────┘
```

This layout keeps frontend, backend, and database responsibilities cleanly separated while preserving end-to-end TypeScript safety and single-source-of-truth validation via `@veyra/shared`.

---

## 2. Key Technical Decisions

### Frontend: React 19 + TypeScript + Vite 6
- **Chosen:** Vite 6 + React 19 + TypeScript (`strict`).
- **Why:** Fast HMR, zero SSR hydration pitfalls with scroll-driven animation/WebGL/canvas libraries, simple static deployment (Vercel/Netlify/Cloudflare Pages), and clear separation from the Node.js API.
- **Alternatives considered:** Next.js (App Router).
- **Why Vite fits this assignment:** VEYRA ORBITAL is a cinematic marketing + booking experience with a dedicated Node.js backend requirement. Next.js adds SSR/RSC complexity and hydration overhead for scroll/3D choreography without delivering benefits that outweigh Vite's speed within a 72-hour window.

### Styling: Tailwind CSS v4
- **Chosen:** Tailwind CSS v4 (`@tailwindcss/vite`).
- **Why:** First-class Vite integration, CSS-first `@theme` design tokens, minimal boilerplate, rapid responsive iteration (`375px–1920px`), and tiny production CSS bundles.
- **Alternatives considered:** Tailwind v3, CSS Modules, styled-components.

### Routing Strategy
- **Chosen:** Defer installing a router until Phase 3/6; keep the landing page on `/` and either mount the reservation flow as a dedicated route (`/reserve` via `react-router-dom`) or a full-screen multi-step drawer/modal triggered from any CTA.
- **Why:** Avoids premature dependencies; both options are trivial to wire once the design system is finalized.

### Form Management & Validation
- **Chosen:** Shared **Zod** schemas (`packages/shared`) for both client and server validation. Frontend can pair Zod with React state or `react-hook-form` + `@hookform/resolvers` during Phase 6.
- **Why:** Guarantees identical validation rules on client and server, eliminating contract drift.

### Animation & Interactive Centrepiece Strategy
- **Chosen:** Keep animation/3D libraries uninstalled in the scaffold; select and install intentionally in Phase 3–5:
  - **Scroll storytelling:** `framer-motion` (Motion) or `gsap` + ScrollTrigger (with `prefers-reduced-motion` fallback).
  - **Interactive centrepiece:** Either a lightweight Three.js / React Three Fiber orbital station viewer (lazy-loaded via `React.lazy` + `Suspense`, disabled/simplified on low-power mobile or reduced motion) OR a high-craft interactive SVG/Canvas orbital trajectory & cabin explorer.
- **Why:** Keeps initial bundle lean and avoids committing to heavy WebGL dependencies before the centrepiece concept is finalized.

### Backend: Node.js + Express 4 + TypeScript
- **Chosen:** Express 4 with TypeScript (`tsx` in dev, `tsc` for production build), `helmet`, and `cors`.
- **Why:** Battle-tested, minimal learning curve, predictable middleware pipeline, excellent Claude Code comprehension, and zero framework magic.
- **Alternatives considered:** Fastify, NestJS. NestJS is over-engineered for a 72-hour test; Fastify is solid, but Express has simpler middleware ergonomics and fewer type-plugin friction points.

### Database & ORM: PostgreSQL + Prisma 6
- **Chosen:** PostgreSQL with Prisma 6 (`@prisma/client`).
- **Why:** Declarative schema (`schema.prisma`), generated strongly-typed client, straightforward migrations (`prisma migrate dev`), and easy hosted setup (Neon, Supabase, or Railway).
- **Alternatives considered:** Drizzle ORM, raw `pg`. Prisma's schema-first workflow and Prisma Studio accelerate iteration and debugging in a 72-hour sprint.

---

## 3. Frontend Structure (`apps/web/src`)

- `app/` — Root `App.tsx`, providers, top-level page composition.
- `components/` — Reusable, domain-agnostic UI primitives (`Button`, `Container`, `Accordion`, `Modal`, `Input`).
- `features/` — Domain-scoped modules:
  - `features/landing/` — Hero, storytelling chapters, station showcase, mission tiers, FAQ, footer.
  - `features/centrepiece/` — Isolated interactive centrepiece (lazy-loaded if heavy).
  - `features/reservation/` — 4-step reservation wizard, step state, validation, API submission.
- `hooks/` — Shared hooks (`useReducedMotion`, `useScrollProgress`, `useMediaQuery`).
- `lib/` — Typed `apiClient` (`api-client.ts`) and environment helper (`env.ts`).
- `styles/` — `globals.css` with Tailwind v4 `@theme` tokens and reduced-motion rules.

---

## 4. Backend Structure (`apps/api/src`)

- `config/env.ts` — Loads `.env` and validates environment variables with Zod at startup.
- `lib/prisma.ts` — Lazy singleton `PrismaClient` accessor (`getPrismaClient()`) so the server can boot and serve `/api/health` even before PostgreSQL is connected.
- `lib/logger.ts` — Minimal structured logger (avoids raw `console.log`).
- `middleware/`:
  - `validate.ts` — `validateBody(zodSchema)` middleware.
  - `not-found.ts` — Consistent 404 JSON envelope.
  - `error-handler.ts` — Maps `AppError`, `ZodError`, malformed JSON, and unexpected 500s into `ApiErrorResponse`.
- `modules/`:
  - `health/health.routes.ts` — `GET /api/health`.
  - `reservations/` *(Phase 7)* — `reservations.routes.ts`, `reservations.controller.ts`, `reservations.service.ts`.
- `app.ts` / `server.ts` — Express app factory separated from HTTP listener for testability and graceful shutdown.

---

## 5. API Design & Data Flow

### Standard Response Envelopes (`@veyra/shared`)
```ts
// Success
{ "success": true, "data": T }

// Error
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": [{ "field": "email", "message": "Please provide a valid email address." }]
  }
}
```

### Planned Endpoints
| Method | Path | Purpose | Status |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Service health check | Implemented |
| `POST` | `/api/reservations` | Validate & persist a new reservation | Phase 7 |
| `GET` | `/api/reservations/:referenceCode` | Retrieve confirmation details by reference code (optional) | Phase 7 (optional) |

### Reservation Submission Data Flow
1. User completes Steps 1–3 in `apps/web` (`missionDate`, `cabinTier`, `guestCount`, guest details).
2. Frontend validates step inputs with `createReservationSchema` from `@veyra/shared`.
3. On submit, `apiClient.createReservation(payload)` sends `POST /api/reservations`.
4. Express runs `validateBody(createReservationSchema)` — rejects invalid input with `400 VALIDATION_ERROR` and field-level `details`.
5. `reservation.service.ts` computes the authoritative `totalPriceUsd` with `calculateReservationTotalUsd()` from `@veyra/shared`, generates a unique `referenceCode` (e.g. `VYR-2031-7QK4`, retried on collision), and inserts into PostgreSQL via Prisma. Client-sent `totalPriceUsd`, `referenceCode` or `status` are stripped by the schema and never used. An unconfigured or unreachable database returns `503 SERVICE_UNAVAILABLE`.
6. API returns `201 Created` with the persisted `ReservationRecord`.
7. Frontend transitions to Step 4 (Confirmation) displaying the reference code and summary.

---

## 6. Shared Concerns

- **Security Basics:** `helmet()` HTTP headers, explicit `CORS_ORIGIN` allowlist, `100kb` JSON body limit, strict Zod input validation, parameterized Prisma queries, and no secrets committed to git. `POST /api/reservations` is rate limited per IP with `express-rate-limit` (10 requests / 15 min, `429 RATE_LIMITED`); set `TRUST_PROXY` to the number of proxy hops in production so the limit keys on the visitor IP. There is intentionally no lookup-by-reference endpoint, so a short code never exposes guest details.
- **Testing Strategy:** Pragmatic for 72 hours — prioritize TypeScript + ESLint + build checks, API integration verification (via `curl`/script or Vitest + Supertest against `createApp()`), and manual responsive/accessibility walkthroughs.
- **Deployment Architecture:**
  - **Frontend:** Vercel or Netlify (build `npm run build:shared && npm run build --workspace=@veyra/web`, output `apps/web/dist`, set `VITE_API_BASE_URL`).
  - **Backend:** Render, Railway, or Fly.io (build `npm run build:shared && npm run build --workspace=@veyra/api`, start `npm run start --workspace=@veyra/api`, set `DATABASE_URL` and `CORS_ORIGIN`).
  - **Database:** Managed PostgreSQL on Neon, Supabase, or Railway.

---

## 7. Potential Future Improvements

- Real-time cabin availability and seat inventory per launch window (normalized `MissionWindow` table).
- Email confirmation delivery (Resend / Postmark) upon reservation creation.
- Idempotency keys on `POST /api/reservations`, and a shared rate-limit store (e.g. Redis) if the API runs on more than one instance.
- End-to-end Playwright smoke tests covering landing scroll and reservation submission.
- Admin dashboard / authentication for reviewing and confirming pending reservations.
