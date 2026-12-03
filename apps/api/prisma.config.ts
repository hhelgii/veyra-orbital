import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { defineConfig } from 'prisma/config';

// The Prisma CLI only reads a .env next to the schema/package. Load the same
// files as src/config/env.ts (apps/api/.env first, then the repo root .env)
// so `npm run db:*` works with the single root .env.
const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, '.env') });
dotenv.config({ path: path.resolve(here, '../../.env') });

export default defineConfig({
  schema: path.join('prisma', 'schema.prisma'),
});
