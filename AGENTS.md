# Guide for coding agents

vibekit.js uses Next.js App Router, React, strict TypeScript, Better Auth, Drizzle and PostgreSQL. Local development uses embedded PostgreSQL. Hosted environments use a PostgreSQL connection string.

## Commands

| Task | Command |
| --- | --- |
| First local setup | `npm ci && npm run setup` |
| Run locally | `npm run dev` |
| Lint, typecheck, database integration tests | `npm run check` |
| Verify production mode in a browser | `npm run build && npm run test:e2e` |
| Generate a migration | `npm run db:generate -- --name feature_name` |
| Apply migrations | `npm run db:migrate` |
| Grant admin access after enabling MFA | `npm run admin:grant -- you@example.com` |

## Where things go

- `src/app` holds pages and route handlers. Pages and handlers call feature services.
- `src/modules` holds validation, authorization and shared business logic.
- `src/db/schema.ts` describes tables. Keep reviewed SQL migrations in `drizzle/`.
- `src/auth` holds session, authentication and two-factor settings.
- `src/components` holds shared UI. Start from the existing button and input components.
- `tests` uses ephemeral PostgreSQL. `e2e` runs against a throwaway database in production mode.

Keep authorization on the server and scope every query to the authenticated owner or the explicit admin role. Write audit events in the same transaction as the action they record. Keep credentials and connection strings server-side and out of Git. Preserve deployed migrations and add tests for behavior changes.

If asked to build from numbered prompts, follow `docs/prompts/MASTER_PROMPT.md` and skip entries marked done in `PROGRESS.md`. Use the `vibekit` skill only when requested.
