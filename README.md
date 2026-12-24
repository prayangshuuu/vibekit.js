<h3 align="center">vibekit.js</h3>

<p align="center">
  Production-ready Next.js &amp; TypeScript starter built for fast vibecoding, based on <a href="https://github.com/prayangshuuu/vibekit">vibekit</a>.
  <br>
  <a href="AGENTS.md">Agent Guide</a>
  ·
  <a href="docs/DEPLOYMENT.md">Deployment</a>
  ·
  <a href="docs/API_SPEC.md">API Specification</a>
  ·
  <a href="docs/DEMO.md">One-Click Demo</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-24%20LTS-343434?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 24 LTS">
  <img src="https://img.shields.io/badge/Next.js-16%20App%20Router-343434?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16 App Router">
  <img src="https://img.shields.io/badge/React-19-343434?style=flat-square&logo=react&logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-strict-343434?style=flat-square&logo=typescript&logoColor=white" alt="Strict TypeScript">
  <img src="https://img.shields.io/badge/PostgreSQL-Drizzle%20%2B%20PGlite-343434?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL + Drizzle">
  <img src="https://img.shields.io/badge/tests-Vitest%20%2B%20Playwright-2DD4BF?style=flat-square" alt="Vitest and Playwright">
  <img src="https://img.shields.io/badge/license-MIT-343434?style=flat-square" alt="MIT license">
</p>

---

## Contents

- [Overview](#overview)
- [Screenshots](#screenshots)
- [Built for vibecoding](#built-for-vibecoding)
- [How to vibecode your idea](#how-to-vibecode-your-idea)
- [Core capabilities](#core-capabilities)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Quick start](#quick-start)
- [Local URLs](#local-urls)
- [Deployment](#deployment)
- [Documentation](#documentation)
- [Quality gates](#quality-gates)
- [Contributing](#contributing)
- [Author](#author)
- [License](#license)

## Overview

**vibekit.js** gives you the boring, critical parts of a modern SaaS—account security, role-based administration, a support desk, a versioned REST API with OpenAPI 3.1, signed webhooks, referrals, published knowledge, and an optional Gemini AI workspace—already wired together and verified by unit and end-to-end tests.

You clone it, run `npm ci && npm run setup && npm run dev` (with embedded PostgreSQL—no Docker or external database required), and start shipping product features right away without sacrificing strict TypeScript, server-side authorization, or production readiness.

| | |
|---|---|
| **Who it's for** | Solo builders, startups, and teams shipping Next.js + TypeScript products fast |
| **What it does** | Auth &amp; MFA → Support desk &amp; Admin → Versioned REST API &amp; Webhooks → Optional Gemini AI &amp; Knowledge base |
| **How it's built** | Next.js 16 App Router · React 19 (strict TypeScript) · Better Auth · Drizzle ORM · PostgreSQL (`PGlite` locally, Neon/Postgres in production) |
| **How it ships** | Vercel + Neon (with daily webhook cron in `vercel.json`) or any Node.js 22+ host |

## Screenshots

| Dashboard | Admin panel |
|---|---|
| ![Workspace dashboard](docs/images/dashboard.png) | ![Admin panel](docs/images/admin.png) |

## Built for vibecoding

Coding agents work best when a project tells them its rules and checks their work. vibekit.js does both:

- **Agent instructions:** [AGENTS.md](AGENTS.md) defines the repository layout, server-side authorization rules, transactional audit logging, and verification commands.
- **Starter skill (`$vibekit`):** [.agents/skills/vibekit](.agents/skills/vibekit/SKILL.md) guides agents to plan in `docs/PLAN.md`, break work into testable prompts in `docs/prompts/`, track progress in `PROGRESS.md`, and scaffold new apps with `new-app.sh`.
- **UI design skills:** Includes [.agents/skills/oil-ui](.agents/skills/oil-ui/SKILL.md) and [.agents/skills/design-taste-frontend](.agents/skills/design-taste-frontend/SKILL.md) for visual direction exploration, screenshot-based inspection, and responsive polish.
- **Reference feature module:** `src/modules/tickets` demonstrates shared Zod validation, Drizzle persistence, server-side access checks, and transactional audit events.
- **Fast feedback:** `npm run check` runs ESLint, Next.js typegen + TypeScript, and ephemeral PostgreSQL integration tests in seconds.

## How to vibecode your idea

1. Open this folder in your coding agent and invoke **`$vibekit`** with your app idea, app name, and target deadline.
2. Review the generated plan in `docs/PLAN.md` and prompt sequence in `docs/prompts/`.
3. Let the agent implement each prompt, adding Drizzle migrations (`npm run db:generate -- --name feature_name`), server-side handlers, and tests.
4. Verify everything locally with `npm run check`, `npm run build`, `npm run test:e2e`, and `npm run test:e2e:demo`.

## Core capabilities

- **Authentication & Account Security (`src/auth`):**
  - Email/password sign-in, registration, password reset, and email OTP (via Resend when configured).
  - Social OAuth (GitHub and Google).
  - Passkeys (WebAuthn via `@better-auth/passkey`) and TOTP two-factor authentication with recovery codes.
  - Sudo re-authentication prompt (`POST /api/v1/auth/sudo`) for sensitive account, token, and admin actions.
  - Turnstile bot protection on auth forms (`@marsidev/react-turnstile`), active session management, and GDPR-style JSON data exports.
- **Support Desk & Administration (`src/modules/tickets`, `src/app/(workspace)/admin`):**
  - Full ticket lifecycle (`open`, `in_progress`, `waiting_on_user`, `resolved`, `closed`) with threaded replies and idempotent creation (`Idempotency-Key`).
  - Admin support queue, audit event log, branding & module feature-flag management, user management (roles, bans, session revocation, user impersonation), FAQ/Knowledge editor, Gemini prompt editor, and referral reviews under **Admin → Manage app**.
  - One-click **Demo User** and **Demo Admin** workspaces (`VIBEKIT_DEMO_MODE=true` or local dev) with isolated synthetic data and role switching.
- **Versioned REST API & OpenAPI 3.1 (`src/app/api/v1`, `src/modules/platform/openapi.ts`):**
  - Interactive API reference at `/docs/api` and generated OpenAPI 3.1 spec at `/docs/api/openapi.json`.
  - Dual auth: same-origin browser session cookies or scoped `Authorization: Bearer <token>` API tokens (`profile:read`, `tickets:read`, `tickets:write`, `webhooks:read`, `ai:read`, `ai:run`).
- **Signed Webhooks (`src/modules/platform/webhooks.ts`):**
  - Subscribable events (`ticket.created`, `ticket.replied`, `ticket.closed`, `ticket.status_changed`), encrypted signing secrets, delivery attempt logs, manual retry, and scheduled retries via `/api/jobs/webhooks`.
  - Verifiable `X-Vibekit-Delivery`, `X-Vibekit-Timestamp`, and HMAC-SHA256 `X-Vibekit-Signature` headers.
- **Platform Modules (`src/modules/platform`):**
  - **Knowledge base & FAQ:** Public searchable `/knowledge` and `/faq` pages with draft/published states.
  - **Referrals:** Shareable `/r/[code]` referral links, click/signup/reward tracking, and admin conversion reviews.
  - **Optional Gemini AI workspace:** Versioned system prompts, daily token quotas per account, cached runs, and idempotent execution.
  - **Notifications:** Unread indicator bell and `/notifications` activity feed.
- **Obsidian Telemetry UI:**
  - Dark-first obsidian (`#0B0D10`) and elevated graphite (`#13161B`) workspace with signal teal (`#2DD4BF`) accents, a cool-slate light theme (`System` / `Light` / `Dark` switcher), and a `⌘K` command palette.

## How it works

```text
src/
├── app/
│   ├── (auth)/          # Login, register, password reset, MFA verification
│   ├── (workspace)/     # Authenticated shell: dashboard, tickets, account, admin, AI, referrals, webhooks, notifications
│   ├── api/             # Better Auth (/api/auth/*), REST API (/api/v1/*), webhook cron (/api/jobs/webhooks)
│   ├── docs/api/        # REST API reference UI & OpenAPI 3.1 JSON
│   ├── faq/ & knowledge/# Public searchable FAQ & knowledge base
│   └── r/[code]/        # Referral redirect & attribution tracking
├── auth/                # Better Auth server/client config, session helpers, demo mode, security
├── components/          # Shared UI (Button, Input, CommandPalette, TicketList, SudoProvider, platform tools)
├── db/                  # Drizzle schema (src/db/schema.ts) and PGlite / Postgres client
└── modules/
    ├── tickets/         # Ticket business logic, access control, and audit logging
    └── platform/        # Settings, OpenAPI, tokens, webhooks, referrals, AI, privacy, rate limiting
```

- **Server-side authorization:** Pages and route handlers call feature services that scope every query to the authenticated owner or an MFA-verified admin.
- **Transactional audit events:** Mutations write audit events in the same database transaction as the state change they record.

## Tech stack

| Layer | Technology |
| --- | --- |
| **Framework** | Next.js 16 (App Router), React 19, TypeScript 6 (strict) |
| **Styling & UI** | Tailwind CSS v4, Radix UI Slot, CVA, Lucide Icons, DM Sans Variable |
| **Auth & Security** | Better Auth (OAuth, Passkeys, TOTP 2FA, Email OTP), Turnstile |
| **Database** | Drizzle ORM, PostgreSQL (`@electric-sql/pglite` locally, `postgres` / Neon in production) |
| **Validation & API** | Zod v4, `@asteasolutions/zod-to-openapi` (OpenAPI 3.1) |
| **Testing** | Vitest (ephemeral PostgreSQL integration tests), Playwright (E2E) |

## Quick start

Install **Node.js 24 LTS** (or `>= 22`) and run:

```sh
npm ci
npm run setup
npm run dev
```

`npm run setup` generates a local auth secret in `.env.local` and applies Drizzle migrations to an embedded PostgreSQL database—no Docker or external database account needed.

Open [http://localhost:3000](http://localhost:3000) and select **Demo User** or **Demo Admin** for one-click access, or create a personal account to test the full sign-up flow.

### Granting admin access locally

1. Register a personal account and enable **Two-factor authentication** under **Account** (save your recovery codes).
2. Stop the dev server (`Ctrl+C`) so the embedded PostgreSQL lock is released.
3. Run:
   ```sh
   npm run admin:grant -- you@example.com
   ```
4. Restart `npm run dev` and sign in again with your authenticator code.

## Local URLs

| Surface | URL | Notes |
| --- | --- | --- |
| **Home** | `http://localhost:3000` | Landing page, one-click demo access, and ticket preview |
| **Dashboard** | `http://localhost:3000/dashboard` | Workspace overview, ticket telemetry, and resources |
| **Admin** | `http://localhost:3000/admin` | Support queue, audit log, and **Manage app** settings |
| **Support tickets** | `http://localhost:3000/tickets` | Create and follow support requests |
| **Account settings** | `http://localhost:3000/settings` | Profile, password, 2FA, passkeys, sessions, data export, API tokens |
| **API docs** | `http://localhost:3000/docs/api` | REST API reference (OpenAPI 3.1 JSON at `/docs/api/openapi.json`) |
| **Knowledge & FAQ** | `http://localhost:3000/knowledge` · `/faq` | Searchable published articles |

## Deployment

Production deployment targets **Vercel** and **Neon** (or any Node.js host with PostgreSQL). See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the complete checklist, including:

- Required environment variables (`DATABASE_URL`, `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`).
- Running `npm run db:migrate` and `npm run admin:grant -- you@example.com` against your target database.
- Optional integrations (GitHub/Google OAuth, Turnstile, Gemini AI, signed webhooks + `CRON_SECRET` / `WEBHOOK_ENCRYPTION_KEY`) and standalone `VIBEKIT_DEMO_MODE=true` deployments.

## Documentation

| Area | Documents |
| --- | --- |
| **Agent rules & planning** | [AGENTS.md](AGENTS.md) · [docs/PLAN.md](docs/PLAN.md) · [docs/prompts](docs/prompts) |
| **API & migration** | [docs/API_SPEC.md](docs/API_SPEC.md) · [docs/MIGRATION.md](docs/MIGRATION.md) |
| **Demo & operations** | [docs/DEMO.md](docs/DEMO.md) · [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) |

## Quality gates

Run lint, type generation + TypeScript, and ephemeral PostgreSQL integration tests:

```sh
npm run check
```

Verify the production build and full Playwright E2E suite (standard + demo mode):

```sh
npx playwright install chromium
npm run build
npm run test:e2e
npm run test:e2e:demo
```

## Contributing

1. Branch from `main`: `feature/<name>`, `fix/<name>`, or `docs/<name>`.
2. Keep `npm run check` and `npm run test:e2e` green and add tests for behavior changes.
3. Open a pull request with a clear summary and screenshots for UI changes.

Security issues: see [SECURITY.md](SECURITY.md) for responsible disclosure.

## Author

<table>
  <tr>
    <td align="center" width="140">
      <a href="https://github.com/prayangshuuu">
        <img src="https://github.com/prayangshuuu.png?size=200" width="96" alt="Prayangshu Biswas Hritwick"><br>
        <strong>Prayangshu Biswas Hritwick</strong>
      </a>
      <br>
      <sub>Creator and lead engineer</sub>
    </td>
    <td>
      Designed and built vibekit and vibekit.js: architecture, backend, frontend, and developer experience.
      <br><br>
      <a href="https://github.com/prayangshuuu"><img src="https://img.shields.io/badge/GitHub-@prayangshuuu-343434?style=flat-square&logo=github&logoColor=white" alt="GitHub @prayangshuuu"></a>
      <a href="https://www.facebook.com/prayangshuuu"><img src="https://img.shields.io/badge/Facebook-@prayangshuuu-343434?style=flat-square&logo=facebook&logoColor=white" alt="Facebook @prayangshuuu"></a>
      <a href="https://www.instagram.com/prayangshuuu"><img src="https://img.shields.io/badge/Instagram-@prayangshuuu-343434?style=flat-square&logo=instagram&logoColor=white" alt="Instagram @prayangshuuu"></a>
      <a href="https://www.youtube.com/@prayangshuuu"><img src="https://img.shields.io/badge/YouTube-@prayangshuuu-343434?style=flat-square&logo=youtube&logoColor=white" alt="YouTube @prayangshuuu"></a>
    </td>
  </tr>
</table>

## License

Open-sourced under the [MIT license](LICENSE).

---

<p align="center">
  <strong>vibekit.js</strong>: production-ready Next.js &amp; TypeScript starter built for fast vibecoding.
  <br>
  <a href="https://github.com/prayangshuuu/vibekit.js">Repository</a>
  ·
  <a href="https://github.com/prayangshuuu/vibekit.js/issues">Issues</a>
  ·
  <a href="SECURITY.md">Security</a>
  ·
  <a href="LICENSE">MIT license</a>
  <br>
  <sub>Built by <a href="https://github.com/prayangshuuu">Prayangshu Biswas Hritwick</a></sub>
</p>
