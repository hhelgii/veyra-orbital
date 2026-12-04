# VEYRA ORBITAL

Full-stack web platform for **VEYRA ORBITAL**, a fictional private space tourism company offering week-long stays aboard an orbital station in low Earth orbit (inaugural flights planned for 2031).

**Live:** [veyra-orbital-oqld.onrender.com](https://veyra-orbital-oqld.onrender.com) · API health: [veyra-orbital-api-ihcc.onrender.com/api/health](https://veyra-orbital-api-ihcc.onrender.com/api/health)

## Tech Stack

- **Frontend (`apps/web`):** React 19, TypeScript, Vite 6, Tailwind CSS v4
- **Backend (`apps/api`):** Node.js, Express 4, TypeScript, Helmet, CORS
- **Database (`apps/api/prisma`):** PostgreSQL + Prisma 6
- **Shared (`packages/shared`):** Zod validation schemas, domain constants, and API types (`@veyra/shared`)
- **Tooling:** npm workspaces, ESLint 9 (flat config), TypeScript strict mode

## Prerequisites

- **Node.js** `>= 20.10.0`
- **npm** `>= 10.0.0`
- **PostgreSQL** `>= 15` (only required when running database migrations or database-backed API endpoints; not required to start the frontend/backend scaffold or run checks)

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Update `DATABASE_URL` in `.env` when you are ready to connect PostgreSQL.

3. **Generate the Prisma client** (no active database connection required):
   ```bash
   npm run db:generate
   ```

4. **Apply the database migrations** (needs `DATABASE_URL`; for Neon use the direct, non-pooled connection string):
   ```bash
   npm run db:migrate
   ```

5. **Start both frontend and backend in development mode:**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:4000`
   - Health check: `http://localhost:4000/api/health` (also proxied via `http://localhost:5173/api/health`)

## Deployment

Production runs on **Render** (API + static frontend, one Blueprint) with **Neon** PostgreSQL. Everything is declared in [`render.yaml`](./render.yaml).

1. Create a Neon project and copy its **direct** connection string (host without `-pooler`).
2. In Render: **New → Blueprint**, select this repository, and paste the connection string when asked for `DATABASE_URL`.
3. Render builds and starts both services:
   - **`veyra-orbital-api`** (Node web service, Frankfurt). On start it runs `prisma migrate deploy` (applies committed migrations only; a no-op when current), then `node dist/server.js`. Health check: `/api/health`.
   - **`veyra-orbital`** (static site). Serves `apps/web/dist`, rewrites client routes such as `/reserve` to `index.html`, and sends cache and security headers (including a Content-Security-Policy).
4. The two services point at each other through `CORS_ORIGIN` (API) and `VITE_API_BASE_URL` (frontend, applied at build time). Render gave the services suffixed URLs because the plain names were taken, so `render.yaml` sets them explicitly:
   - Frontend: `https://veyra-orbital-oqld.onrender.com`
   - API: `https://veyra-orbital-api-ihcc.onrender.com`

   If the services are ever recreated under different URLs, update `CORS_ORIGIN`, `VITE_API_BASE_URL` and the CSP `connect-src` in `render.yaml`, then redeploy.

| Variable | Service | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | API | Neon connection string (secret, entered once in Render) |
| `CORS_ORIGIN` | API | The frontend's public URL; other origins are refused |
| `TRUST_PROXY` | API | `1` on Render, so rate limiting sees each visitor's IP |
| `NODE_ENV` | API | `production` |
| `VITE_API_BASE_URL` | Web | The API's public URL, built into the bundle |

> The free Render plan sleeps after ~15 idle minutes and takes ~30–50 s to wake. The reservation page pings `/api/health` as soon as it opens, so the API is usually awake by the time the form is submitted.

## Available Scripts

Run all commands from the repository root:

| Command | Description |
| --- | --- |
| `npm run dev` | Build `@veyra/shared` and start API + Web dev servers concurrently |
| `npm run dev:web` | Start only the Vite frontend dev server |
| `npm run dev:api` | Start only the Express API dev server (`node --watch` with the `tsx` loader) |
| `npm run build` | Build `@veyra/shared`, `@veyra/api`, and `@veyra/web` |
| `npm run build:shared` | Build `@veyra/shared` (run after editing shared schemas/types) |
| `npm run typecheck` | Run TypeScript type checking across all workspaces |
| `npm run lint` | Run ESLint across the monorepo |
| `npm run lint:fix` | Run ESLint with auto-fix |
| `npm run db:generate` | Generate Prisma Client from `apps/api/prisma/schema.prisma` |
| `npm run db:migrate` | Run Prisma migrations against `DATABASE_URL` |
| `npm run db:push` | Push schema changes directly to `DATABASE_URL` (dev only) |
| `npm run db:studio` | Open Prisma Studio |

## Project Structure

```text
veyra-orbital/
├── apps/
│   ├── web/        # React + Vite + Tailwind frontend
│   └── api/        # Express + Prisma backend
├── packages/
│   └── shared/     # Shared Zod schemas, constants, and API types
├── docs/
│   ├── ARCHITECTURE.md
│   ├── IMPLEMENTATION_PLAN.md
│   └── DATABASE.md
├── CLAUDE.md       # Primary instructions for Claude Code
├── AI_NOTES.md     # AI usage & reflection log
└── .env.example
```

## Documentation

- [`CLAUDE.md`](./CLAUDE.md) — Development rules, conventions, and workflow instructions for Claude Code.
- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — Architecture overview, technical decisions, and data flow.
- [`docs/IMPLEMENTATION_PLAN.md`](./docs/IMPLEMENTATION_PLAN.md) — Phased development roadmap (order, dependencies, scope and risks).
- [`docs/DATABASE.md`](./docs/DATABASE.md) — Database schema, validation rules, and migration strategy.
