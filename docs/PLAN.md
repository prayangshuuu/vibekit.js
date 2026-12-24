# vibekit.js

Build a TypeScript edition of the vibekit template in a sibling repository. The starter should give a new app developer a complete sign-up → dashboard → support ticket → admin workflow and deploy to Vercel with Neon PostgreSQL.

- Next.js App Router, React, strict TypeScript, Tailwind and existing reusable UI primitives.
- Better Auth handles sessions, email/password, password resets, TOTP and account deletion.
- PostgreSQL through Drizzle. Use embedded PostgreSQL (PGlite) for local development and isolated tests. Use Neon via a pooled connection in Vercel.
- Keep a user and admin experience, audit events, and a versioned support API. Use fresh schema migrations. Compatibility with legacy Laravel databases, cookies, API tokens and clients requires a separate migration.
- Use the original app's ticket workflow and status names as the first worked example. Privileged writes require an admin role and MFA enrollment. Writes and their audit records commit together.
- A private GitHub repository is the delivery target. The app is prepared for Vercel Hobby personal demos, subject to the provider's terms. No production services are created by setup.

The first TypeScript release covers the starter journey. Track the remaining Laravel modules in the migration inventory before considering feature parity complete.
