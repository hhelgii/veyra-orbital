# AI_NOTES.md — VEYRA ORBITAL

How AI tools were used during the 72-hour VEYRA ORBITAL assignment.

---

## 1. AI Tools Used

- **Claude Code (Claude Opus 5.5)** was the main development tool, used from the design system onwards. It wrote the product code across frontend, backend, database and deployment config, and nearly every commit is co-authored with it.
- **Antigravity** was used only at the very start, for requirements analysis, the monorepo scaffold and the foundation docs (`CLAUDE.md`, `docs/*`, commit `896aa66`).

---

## 2. Workflow & How Claude Code Was Used

We worked through a phased plan (`docs/IMPLEMENTATION_PLAN.md`, Phases 1–10), one vertical slice at a time. `CLAUDE.md` set the rules: TypeScript in strict mode, shared Zod schemas, reduced motion, accessibility, and run typecheck, lint and build after every change. Each phase ended the same way:
1. **Verify:** Claude ran typecheck, lint and build, plus headless-Chrome screenshots at 375 to 1920 px, axe accessibility audits and Lighthouse runs.
2. **Propose:** Claude suggested a Conventional Commit message.
3. **Approve:** I reviewed the result before anything was committed or pushed.

**What Claude Code implemented:**

- **Frontend (`apps/web`):**
  - **Design system:** the "Instrument & Horizon" tokens (Tailwind v4 `@theme`) and the core primitives.
  - **Landing page:** hero, mission tiers, FAQ and footer.
  - **Hero backdrop:** the eclipse `Orb` (WebGL), with reduced-motion and no-WebGL fallbacks.
  - **Journey section:** the scroll-driven `Launch → Orbit → Station → Return` story, later upgraded to a Three.js orbital scene.
  - **Station section:** the explorer with its architectural cutaway diagram.
  - **Reservation flow:** four steps, with client-side validation reusing the shared schema.
- **Shared (`packages/shared`):** Zod schemas, per-guest pricing, mission constants, the dial-code table with E.164 phone validation, and the API response types.
- **Backend (`apps/api`):** Express with Helmet, CORS, rate limiting and `validateBody()`. The server, not the client, sets the price and the reference code. Duplicate email/phone submissions return 409.
- **Database:** Prisma schema and migrations on Neon PostgreSQL, including a migration that normalizes existing data and adds unique indexes on email and phone.
- **Deployment and performance:** Render Blueprint (`render.yaml`) with `prisma migrate deploy` on start. Three.js loads only when the journey section is near the screen, and the build enforces a size budget for the first JavaScript file the browser loads.

---

## 3. Key Prompts (real examples, condensed)

1. **Journey → Three.js scene**
   > "Upgrade the Journey with three: starfield, luminous core, 3–4 tilted rings, an ivory tapered trajectory and markers, scroll-driven camera choreography… lazy-load, procedural geometry only, DPR cap, pause off-screen and when hidden, dispose; compact framing on mobile; reduced motion or no WebGL → static SVG. Outline first, then implement and verify."
   - **Outcome:** a lazy-loaded scene that draws only until its motion settles and pauses off-screen. My follow-ups tuned the size, framing, a −20° tilt, a brighter planet and the stars.

2. **Hero → offset eclipse Orb**
   > "Use the React Bits `Orb` as a massive bottom-right eclipse… keep the headline/CTA contrast intact… shift it ~50px left and 50px down on desktop, keep mobile framing balanced."
   - **Outcome:** an adapted `Orb` with origin and offset controls, framing presets for mobile and desktop, and a CSS planet as the no-WebGL fallback. The page palette was then retuned around it, without changing the orb's own colours.

3. **CTA audit**
   > "There are too many 'Reserve' buttons… overly salesy instead of calm, exclusive, and luxury. Perform a full CTA audit… list every reservation button… recommend which to keep, remove, or soften… present your audit first and wait for my approval."
   - **Outcome:** 8 booking elements became 6:
     - **Top bar:** a quiet text link instead of the outlined button.
     - **Solid gold buttons:** only the hero and the footer.
     - **Tier preselection:** kept in Mission Tiers.

4. **Station Explorer → single selection, then a cutaway blueprint**
   > "Two cabins/modules can end up highlighted at the same time… Remove the tier filter… use one single `activeModuleId`… strictly one module active… linked hover preview." Then: "Let's go with Option C (architectural cutaway blueprint + orbital light layer)… secondary annotations hide cleanly at 375px… daylight sweep pauses off-screen… reduced motion switches to a static light angle."
   - **Outcome:**
     - **Selection:** one source of truth for the selected module, and hover shows a preview in both the guide and the diagram.
     - **Diagram:** an SVG cutaway with hatched hulls, interiors and spec callouts. A gold glow glides to the selected module, and a band of daylight passes across the hulls every 90 s.

5. **Reservation validation and duplicate protection**
   > "Add a country dial-code selector… normalize to E.164… validate strictly in `packages/shared`… block a new reservation if one already exists with the same email or phone (service logic + database uniqueness)… return `409` with field-level details… verify end-to-end against Neon and clean up test rows."
   - **Outcome:**
     - **Phone field:** a native-select dial-code picker next to the local number.
     - **Validation:** a shared dial-code table with an expected digit count per country, plus email lowercasing.
     - **Duplicates:** a check before inserting and unique indexes in the database, so a 409 lists exactly the clashing fields and the form keeps the user's input.
     - **Verified:** with real HTTP requests against Neon, including three identical submissions sent at once.

---

## 4. Where Claude Got It Wrong & How We Fixed It

- **Station Explorer state bug:**
  - **Problem:** the "Where you would stay" tier filter kept its own highlight state alongside diagram clicks, so two modules could look selected at once. The section had three overlapping ways to select.
  - **Fix:** I spotted it while testing. We removed the filter, kept a single `activeModuleId`, and added a hover preview kept in sync between the guide and the diagram.
- **Too many Reserve CTAs, and a redundant Exit button:**
  - **Problem:** Claude's first passes added a booking button to almost every section, which diluted the calm, luxury tone.
  - **Fix:** a CTA audit cut them to the highest-intent placements. The Exit button on `/reserve` was later removed too (the wordmark and the browser's Back already lead home).
- **Visuals too flat at first:**
  - **Problem:** the first versions of the hero, the journey diagram and the station diagram were too understated for the brief.
  - **Fix:** targeted upgrades: the eclipse Orb, the Three.js orbits and the cutaway blueprint.
- **Performance regression:**
  - **Problem:** the first Three.js version loaded on browser idle, and Lighthouse mobile dropped to 81.
  - **Fix:** the scene now mounts only when its section is near the viewport. Lighthouse went back to 93 on mobile and 100 on desktop, and Three.js is no longer requested on page load.
- **Smaller technical hiccups:**
  - **API wouldn't start with the web app:** under `concurrently` on Windows, `tsx watch` blocked on stdin, so `npm run dev` started only the web app. Fixed with `node --watch` plus the tsx loader.
  - **Prisma CLI couldn't see the root `.env`:** fixed with `prisma.config.ts`, which loads the same env files as the API.
  - **Console error without WebGL:** Three.js logged one; fixed by requesting the WebGL2 context before creating the renderer.
  - **Deep links missed their section:** links like `/#missions` landed in the wrong place until the scroll ran after the client render.
  - **Tilt in the wrong direction:** the first −20° camera tilt rotated clockwise; caught in screenshot verification and flipped.
  - **Migration blocked by old data:** the unique-index migration couldn't run while earlier test reservations in Neon shared emails/phones. Claude found this with a count-only query and asked before deleting anything.

---

## 5. What I Did Manually

- **Visual tuning:** I tuned the hero eclipse by hand: the `Orb` colours, the glow, bleed and highlight balance, and its framing and position. I also adjusted the page palette, the scene colours and the station orbit brightness until the mood felt right.
- **Testing:** I tested visually and functionally on desktop and mobile. That's how I caught the double highlight, the CTA overload, the missing country-code phone validation and the duplicate-booking gaps, and I specified the exact fixes.
- **Product and architecture decisions:** per-guest pricing, the direction of the interactive centrepiece (single-selection explorer, then Option C), which booking buttons to keep, the Neon + Render deployment setup, and which data could be deleted from the database.
- **Review and git:** I approved every commit and push. Each phase was reviewed before it went in.

---

## 6. Personal Reflections

- Working with Claude Code on this assignment was smooth, fast and genuinely enjoyable, and it's a great test task. The phased plan, the strict rules in `CLAUDE.md`, and the habit of "outline first, then implement and verify" kept a large scope coherent and reviewable.
- Human judgement mattered most in taste and product decisions: when a visual was too flat, when the page felt too salesy, and which edge cases (double highlights, duplicate bookings) actually matter to a guest.
- **Next time:** explore animation and 3D libraries and references during planning, and settle the exact visual building blocks *before* implementation. That beats letting the AI build its own first visual pass and then searching for stronger interactive visuals afterwards.
