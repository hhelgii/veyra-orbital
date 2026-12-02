# CLAUDE.md — VEYRA ORBITAL

This file is the primary operating guide for Claude Code working in this repository. Follow these rules and conventions strictly to deliver a polished, production-quality product within the 72-hour assignment window.

---

## 1. Project Overview

**VEYRA ORBITAL** is a fictional private space tourism company offering week-long stays aboard a private orbital station in low Earth orbit, with inaugural flights scheduled for 2031.

- **Target audience:** Wealthy, design-conscious travellers.
- **Core deliverable:** A cohesive full-stack web application consisting of:
  1. **Editorial Landing Page:**
     - High-impact hero section.
     - Scroll-driven storytelling sequence: `Launch → Orbit → Station → Return`.
     - Station presentation: cabins, panoramic views, onboard experiences.
     - One interactive centrepiece (exact concept finalized before Phase 5).
     - Three mission tiers (`ORBITAL`, `HORIZON`, `ZENITH`).
     - FAQ section.
     - Footer.
  2. **4-Step Reservation Flow:**
     - Step 1: Mission date selection (2031 launch windows).
     - Step 2: Cabin tier & guest count selection.
     - Step 3: Guest details form.
     - Step 4: Confirmation summary with persisted reservation reference code.
     - Full client + server validation, loading/error/success states, persisted to PostgreSQL via our own API.

---

## 2. Architecture

### Selected Stack
- **Monorepo:** npm workspaces (`apps/*`, `packages/*`).
- **Frontend (`apps/web`):** React 19, TypeScript (strict), Vite 6, Tailwind CSS v4.
- **Backend (`apps/api`):** Node.js (v20+), Express 4, TypeScript (strict), Helmet, CORS.
- **Database (`apps/api/prisma`):** PostgreSQL + Prisma 6.
- **Shared Contract (`packages/shared`, imported as `@veyra/shared`):** Zod schemas, domain constants, and API response/error types.

### Repository Layout
```text
veyra-orbital/
├── apps/
│   ├── web/                  # Vite + React + Tailwind frontend
│   │   └── src/
│   │       ├── app/          # Root shell, routing/layout composition
│   │       ├── components/   # Reusable UI primitives (Button, Modal, Section, etc.)
│   │       ├── features/     # Domain features (landing/, reservation/, station/, etc.)
│   │       ├── hooks/        # Reusable custom hooks (reduced motion, scroll, etc.)
│   │       ├── lib/          # Typed API client, env config, utilities
│   │       ├── styles/       # globals.css, design tokens, font setup
│   │       └── types/        # Frontend-only types
│   └── api/                  # Express + Prisma backend
│       ├── prisma/           # schema.prisma and migrations
│       └── src/
│           ├── config/       # Validated environment variables (env.ts)
│           ├── lib/          # Prisma client (lazy), structured logger
│           ├── middleware/   # validateBody, errorHandler, notFoundHandler
│           ├── modules/      # Feature modules (health/, reservations/)
│           ├── app.ts        # Express app factory
│           └── server.ts     # HTTP listener + graceful shutdown
├── packages/
│   └── shared/               # @veyra/shared — Zod schemas, constants, API types
└── docs/                     # ARCHITECTURE.md, IMPLEMENTATION_PLAN.md, DATABASE.md
```

### Responsibilities & Boundaries
- **`packages/shared`** is the single source of truth for validation schemas (`createReservationSchema`), domain constants (`CABIN_TIER_CATALOG`, `MISSION_LAUNCH_DATES`), and API envelope types (`ApiSuccessResponse<T>`, `ApiErrorResponse`). After modifying `packages/shared`, rebuild it with `npm run build:shared`.
- **`apps/web`** handles presentation, animation, accessibility, client-side validation (reusing `@veyra/shared` schemas), and API communication exclusively through `apps/web/src/lib/api-client.ts`. Never duplicate pricing rules or backend secrets in frontend logic as authoritative—always treat the backend as authoritative for final price calculation and reference code generation.
- **`apps/api`** owns business rules, server-side Zod validation via `validateBody()`, Prisma database persistence, and structured HTTP responses.
- **Database** is accessed solely through `getPrismaClient()` in `apps/api/src/lib/prisma.ts`.

### API Conventions
All API routes live under `/api/*` and return a consistent JSON envelope:
- **Success:** `{ "success": true, "data": ... }`
- **Error:** `{ "success": false, "error": { "code": "ERROR_CODE", "message": "...", "details"?: [{ "field": "...", "message": "..." }] } }`
- Throw `AppError` for expected domain errors (400, 404, 409) and pass Zod schemas to `validateBody(schema)` for request validation.

---

## 3. Development Rules

- **TypeScript Strict Mode:** `strict: true` and `noUncheckedIndexedAccess: true` are enabled globally in `tsconfig.base.json`. Keep them enabled and satisfy them cleanly.
- **Clarity over cleverness:** Prefer readable, maintainable, reusable code. Avoid unnecessary abstractions, factories, or state-management libraries unless genuinely needed.
- **No duplicated business logic:** Put shared schemas, enums, and constants in `packages/shared`.
- **Follow existing conventions:** Match file naming (`kebab-case` for non-component files, `PascalCase` for React components), folder structure, and API response shapes.
- **Keep components focused:** Break large pages into cohesive section/feature components rather than monolithic files with mixed layout, animation, and form logic.
- **Semantic HTML & Accessibility:**
  - Use semantic landmarks (`<header>`, `<main>`, `<section>`, `<nav>`, `<footer>`), proper heading hierarchy (`h1` → `h2` → `h3`), and accessible form labels/ARIA attributes.
  - Ensure full keyboard navigation and visible focus indicators across all interactive elements, accordions, and reservation steps.
  - Maintain sufficient text contrast on dark/atmospheric backgrounds.
- **Reduced Motion:** Respect `prefers-reduced-motion: reduce` everywhere. Both CSS (`globals.css`) and JS-driven animations (scroll storytelling, transitions, 3D/canvas centrepiece) must provide a calm, usable fallback when reduced motion is enabled.
- **Mobile Performance:** Optimize images (WebP/AVIF, explicit dimensions, `loading="lazy"` below the fold), animate compositor-friendly properties (`transform`, `opacity`), and keep 3D/canvas assets lightweight or gracefully simplified on mobile devices.
- **Intentional Dependencies:** Do not install libraries "just in case." Justify every new package (e.g., `framer-motion` or `gsap` for scroll choreography, `react-hook-form` + `@hookform/resolvers` if helpful for the reservation form, `lucide-react` for minimal icons).

---

## 4. Code Quality

- **Proper error handling:** Handle network failures, validation errors, and unexpected 500s gracefully in both API and UI. Never swallow errors silently.
- **No `any`:** `@typescript-eslint/no-explicit-any` is an ESLint error. Use `unknown` with type narrowing or explicit types.
- **No hardcoded secrets:** All secrets and environment-specific URLs must come from `.env` via `apps/api/src/config/env.ts` or `apps/web/src/lib/env.ts`.
- **No stray `console.log`:** Use `logger` in `apps/api/src/lib/logger.ts` for backend logs; avoid `console.log` in frontend code.
- **Validate all external input:** Validate request bodies, params, and environment variables with Zod.
- **Consistent API contracts:** Update `packages/shared` first when adding or changing an endpoint payload, then update `apps/api` and `apps/web/src/lib/api-client.ts` together.
- **Complete UI states:** Every async flow (especially reservation submission) must explicitly handle **loading**, **error** (with field-level feedback and retry), **empty**, and **success** states.

---

## 5. Design Direction

- **Tone & Identity:** Premium, calm, cinematic, architectural, and understated. Think private aerospace engineering meets quiet luxury—comparable in polish and restraint to *arianatmar.com*, *linear.app*, and *stripe.com* without copying any of their layouts.
- **Typography & Spacing:** Use an intentional typographic hierarchy (editorial display + crisp geometric sans + tabular monospace for telemetry/coordinates/mission dates), generous negative space, and disciplined alignment.
- **Sophisticated Motion:** Slow, deliberate, physics-informed motion (smooth easing, subtle parallax/scroll progress, micro-interactions). Never bouncy, noisy, or gratuitous.
- **Consistent Design System:** Define color tokens, typography scale, spacing rhythm, borders, and surface elevations in `apps/web/src/styles/globals.css` (using Tailwind v4 `@theme`) before building sections.
- **Responsive Range:** Must look intentional and refined across the entire `375px–1920px` viewport range, with zero horizontal overflow.
- **No generic SaaS templates:** Avoid clichéd neon gradients, generic 3-column icon grids, stock-looking cards, or cluttered hero overlays.

---

## 6. Workflow Instructions for Claude

1. **Read before editing:** Inspect relevant existing files (`packages/shared`, `apps/web`, `apps/api`, `docs/`) before making changes.
2. **Plan before complex work:** For multi-file features (e.g., scroll storytelling, interactive centrepiece, reservation API + UI), briefly outline the approach and files to touch before writing code.
3. **Work in small, verifiable increments:** Complete one phase or vertical slice at a time following `docs/IMPLEMENTATION_PLAN.md`.
4. **Reuse before creating:** Check `apps/web/src/components/`, `apps/web/src/hooks/`, and `packages/shared` before adding new helpers.
5. **Preserve working code:** Do not refactor or rewrite working code outside the scope of the current task without a clear reason.
6. **Verify after every meaningful change:** Run:
   - `npm run typecheck`
   - `npm run lint`
   - `npm run build`
   - Manual / browser verification for UI and API behavior.
7. **Report accurately:** List modified/created files, verification commands run, and any remaining caveats or risks. Never claim a feature works without actually verifying it.
8. **Clarify genuine ambiguity:** Ask concise questions when a product/design choice is genuinely open (e.g., choosing the interactive centrepiece concept).
9. **Protect the 72-hour deadline:** Prioritize a complete, cohesive, deployed end-to-end product over over-engineered polish on one isolated section.

---

## 7. Definition of Done

A feature is **not** complete until all of the following are verified:

- [ ] Functional requirements for the feature work end-to-end.
- [ ] Responsive layout verified across mobile (`375px`), tablet (`768px`), and desktop (`1280px–1920px`) with no horizontal overflow.
- [ ] Loading, error, empty, and success states are implemented and tested.
- [ ] Semantic HTML, keyboard navigation, focus states, and `prefers-reduced-motion` are respected.
- [ ] `npm run typecheck`, `npm run lint`, and `npm run build` pass with zero errors.
- [ ] For API/DB features: validated with real HTTP requests against PostgreSQL and verified persistence.
