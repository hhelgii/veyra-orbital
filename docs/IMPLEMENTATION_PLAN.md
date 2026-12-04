# IMPLEMENTATION_PLAN.md — VEYRA ORBITAL (Roadmap)

This roadmap breaks the assignment into 10 ordered phases. It gets the end-to-end vertical slice (landing page + working PostgreSQL-backed reservation flow + public deployment) working early, then layers polish on top.

---

## Phase Order & Dependencies

1. **Foundations:** Phase 1 (done) → Phase 2 (Design System). Every section builds on the tokens and primitives.
2. **Landing experience:** Phase 3 (Landing & Hero) → Phase 4 (Scroll Storytelling) → Phase 5 (Station & Interactive Centrepiece), assembled from the design system.
3. **Core booking slice:** Phase 6 (Reservation Flow UI) → Phase 7 (Backend & PostgreSQL Integration). Both share the `@veyra/shared` schemas; this is the highest-priority functional requirement.
4. **Hardening and release:** Phase 8 (Responsive & Accessibility) → Phase 9 (Performance) → Phase 10 (Testing, Deployment & Final Polish), applied once the features exist.

---

## Phase 1 — Project Foundation *(Completed)*
- **Priority:** Critical
- **Dependencies:** None
- **Main tasks:** Monorepo setup, Vite + React + Tailwind v4, Express + TypeScript, Prisma + PostgreSQL schema, `@veyra/shared` Zod contract, ESLint, `CLAUDE.md`, documentation.
- **Expected outcome:** Clean, verified scaffold where `dev`, `build`, `typecheck`, and `lint` pass.
- **Risks:** Node/package version mismatches (mitigated by pinning compatible versions for Node 20.10+).

---

## Phase 2 — Design Direction & Design System
- **Priority:** Critical
- **Dependencies:** Phase 1
- **Main tasks:**
  - Define color palette (deep orbital blacks, warm titanium/ivory neutrals, subtle atmospheric accents), typography pairing (editorial display + geometric sans + tabular mono), spacing scale, and motion easing tokens in `apps/web/src/styles/globals.css`.
  - Load fonts cleanly (self-hosted or preconnected Google Fonts).
  - Build core UI primitives in `apps/web/src/components/`: `Container`, `Button`, `SectionHeading`, `Navigation`, `Divider`.
  - Add `useReducedMotion` hook in `apps/web/src/hooks/`.
- **Expected outcome:** Cohesive visual language and reusable primitives ready to assemble pages quickly without inconsistent ad-hoc styling.
- **Risks:** Over-tuning tokens before seeing real content. Settle a solid baseline, then refine it against real sections.

---

## Phase 3 — Landing Page Shell, Hero, Mission Tiers, FAQ & Footer
- **Priority:** Critical
- **Dependencies:** Phase 2
- **Main tasks:**
  - High-impact Hero section (cinematic framing, concise value proposition, 2031 launch framing, primary CTA to reserve).
  - Three Mission Tiers section (`ORBITAL`, `HORIZON`, `ZENITH`) backed by `CABIN_TIER_CATALOG` from `@veyra/shared`, each linking into the reservation flow with that tier preselected.
  - Accessible FAQ accordion (keyboard navigable, ARIA expanded/controls).
  - Minimal, refined Footer.
- **Expected outcome:** Complete, navigable landing page backbone with strong visual identity.
- **Risks:** Generic SaaS card layouts; keep spacing generous and typographic hierarchy sharp.

---

## Phase 4 — Scroll-Driven Storytelling (`Launch → Orbit → Station → Return`)
- **Priority:** High
- **Dependencies:** Phase 2, Phase 3
- **Main tasks:**
  - Install a single focused animation library (e.g., `framer-motion` or `gsap`).
  - Implement 4-chapter sticky/scroll-linked narrative: Launch, Orbit, Station, Return, with subtle telemetry/altitude indicators and paced transitions.
  - Provide a clean static/stacked layout when `prefers-reduced-motion: reduce` is active.
- **Expected outcome:** Smooth, calm, cinematic scroll sequence that communicates the week-long mission arc.
- **Risks:** Scroll jank on mobile Safari/Chrome or awkward sticky height math. Test on 375px viewport immediately.

---

## Phase 5 — Station Presentation & Interactive Centrepiece
- **Priority:** High
- **Dependencies:** Phase 2, Phase 3
- **Main tasks:**
  - Station presentation covering cabins, panoramic Earth views, and onboard experiences.
  - Decide and build **one** interactive centrepiece (e.g., interactive orbital station deck/module explorer, live orbital altitude/sunrise simulator, or lightweight Three.js orbital sphere with clickable station hotspots).
  - Lazy-load heavy visual assets or 3D chunks with graceful fallback on mobile/reduced motion.
- **Expected outcome:** A memorable signature interaction that elevates the site above a static brochure.
- **Risks:** Over-scoping 3D/WebGL work at the expense of the core booking flow. Keep the centrepiece to one focused interaction and build the core flow first.

---

## Phase 6 — Multi-Step Reservation Flow (Frontend)
- **Priority:** Critical
- **Dependencies:** Phase 2, Phase 3
- **Main tasks:**
  - Build 4-step reservation flow:
    1. Mission date selection (`MISSION_LAUNCH_DATES`).
    2. Cabin tier & guest count selection (`CABIN_TIER_CATALOG`, enforcing `maxGuests`).
    3. Guest details form (first/last name, email, phone, country, special requests).
    4. Confirmation screen displaying persisted reference code, mission summary, and estimated total.
  - Validate per step using `createReservationSchema` from `@veyra/shared`.
  - Implement explicit loading, field-level error, server-error retry, and success states.
- **Expected outcome:** Polished, accessible 4-step booking flow ready to connect to the live API.
- **Risks:** Losing form state when navigating back between steps; keep multi-step state centralized in a single feature hook/reducer.

---

## Phase 7 — Backend API & PostgreSQL Integration
- **Priority:** Critical
- **Dependencies:** Phase 1, Phase 6
- **Main tasks:**
  - Provision PostgreSQL (local or Neon/Supabase) and run `npm run db:migrate`.
  - Implement `apps/api/src/modules/reservations/` (`routes`, `controller`, `service`).
  - Add `POST /api/reservations` using `validateBody(createReservationSchema)`, authoritative server-side pricing, unique `VYR-2031-XXXX` reference code generation, and Prisma persistence.
  - Add lightweight rate limiting on `POST /api/reservations`.
  - Wire `apiClient.createReservation()` in `apps/web/src/lib/api-client.ts` and verify end-to-end persistence.
- **Expected outcome:** Real reservations submitted from the browser are validated, persisted in PostgreSQL, and confirmed with a real reference code.
- **Risks:** CORS misconfiguration or `DATABASE_URL` SSL issues on hosted Postgres (verify early).

---

## Phase 8 — Responsive Refinement & Accessibility Audit
- **Priority:** Critical
- **Dependencies:** Phases 3–7
- **Main tasks:**
  - Audit every section and reservation step at `375px`, `768px`, `1024px`, `1440px`, and `1920px`.
  - Eliminate horizontal overflow, cramped touch targets, and text contrast issues.
  - Verify full keyboard navigation (Tab, Enter, Escape, Arrow keys in FAQ/steps) and visible focus rings.
  - Verify `prefers-reduced-motion: reduce` across all animations and the centrepiece.
- **Expected outcome:** Consistently refined, accessible experience on both mobile and widescreen displays.
- **Risks:** Subtle overflow from animated/off-canvas elements; use `overflow-x: clip` (not `hidden`, which breaks `position: sticky`).

---

## Phase 9 — Performance Optimization
- **Priority:** High
- **Dependencies:** Phases 4–8
- **Main tasks:**
  - Convert/compress imagery to WebP/AVIF, add explicit width/height and lazy loading below the fold.
  - Code-split the interactive centrepiece and reservation flow if bundle size warrants it.
  - Run Lighthouse (mobile + desktop) and fix major LCP/CLS/TBT bottlenecks.
- **Expected outcome:** Fast initial load and smooth scrolling even on mid-tier mobile devices.
- **Risks:** Unoptimized hero media or unthrottled scroll listeners hurting mobile FPS.

---

## Phase 10 — Testing, Deployment & Final Polish
- **Priority:** Critical
- **Dependencies:** Phases 1–9
- **Main tasks:**
  - Run `npm run typecheck`, `npm run lint`, `npm run build`.
  - Verify API validation, error responses, and happy-path reservation creation against production PostgreSQL.
  - Deploy database (Neon/Supabase/Railway), backend API (Render/Railway), and frontend (Vercel/Netlify).
  - Smoke-test the public production URL end-to-end (including submitting a real reservation and checking the database).
  - Complete `AI_NOTES.md` with honest reflections and actual Claude Code usage.
- **Expected outcome:** Live, publicly accessible, polished VEYRA ORBITAL deployment ready for review.
- **Risks:** Leaving deployment until the very end. Deploy a staging version right after Phase 7 so production plumbing is already proven.

---

## Scope-Cut Plan (Priorities)

If scope has to shrink, **protect the core requirements first** and simplify in this order:
1. **Simplify the interactive centrepiece:** Replace a full 3D WebGL scene with a sleek interactive SVG/Canvas orbital station deck switcher or orbital telemetry visualizer.
2. **Simplify scroll storytelling:** Replace complex scroll-scrubbed timelines with clean intersection-observer chapter reveals + sticky progress indicator.
3. **Defer optional API endpoints:** Skip `GET /api/reservations/:referenceCode` lookup UI; keep `POST /api/reservations` + confirmation screen rock-solid.
4. **Never cut:** End-to-end PostgreSQL persistence, validation/error states, mobile responsiveness (`375px`), accessibility, or public deployment.
