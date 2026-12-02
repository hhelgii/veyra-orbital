# VEYRA ORBITAL

Full-stack web platform for **VEYRA ORBITAL**, a fictional private space tourism company offering week-long stays aboard an orbital station in low Earth orbit (inaugural flights planned for 2031).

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

4. **Start both frontend and backend in development mode:**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:4000`
   - Health check: `http://localhost:4000/api/health` (also proxied via `http://localhost:5173/api/health`)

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
- [`docs/IMPLEMENTATION_PLAN.md`](./docs/IMPLEMENTATION_PLAN.md) — 72-hour phased development roadmap.
- [`docs/DATABASE.md`](./docs/DATABASE.md) — Database schema, validation rules, and migration strategy.
