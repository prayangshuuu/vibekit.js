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

- **Agent instructions:** [AGENTS.md](AGENTS.md) lists the commands, repository layout, server-side authorization rules, transactional audit logging, and verification commands.
- **Starter skill (`$vibekit`):** [.agents/skills/vibekit/SKILL.md](.agents/skills/vibekit/SKILL.md) guides agents to plan in `docs/PLAN.md`, break work into testable prompts in `docs/prompts/`, track progress in `PROGRESS.md`, and scaffold new apps with `new-app.sh`.
- **UI design skills:** Includes [.agents/skills/oil-ui/SKILL.md](.agents/skills/oil-ui/SKILL.md) and [.agents/skills/design-taste-frontend/SKILL.md](.agents/skills/design-taste-frontend/SKILL.md) for visual direction exploration, screenshot-based inspection, and responsive polish.
- **Reference feature module:** `src/modules/tickets` demonstrates shared Zod validation, Drizzle persistence, server-side access checks, and transactional audit events.
- **Fast feedback:** `npm run check` runs ESLint, Next.js typegen + TypeScript, and ephemeral PostgreSQL integration tests in seconds, so an agent can find and fix its own mistakes.
- **Written-down decisions:** [docs/PLAN.md](docs/PLAN.md), [docs/API_SPEC.md](docs/API_SPEC.md), and [docs/MIGRATION.md](docs/MIGRATION.md) give an agent the context behind the code.

## How to vibecode your idea

If you can describe an idea in one sentence, you can make an app. You do not need to know how to code. It is made for hackathons, beginners and curious builders: you bring the idea, and your coding agent plans, builds and checks the app.

> [!NOTE]
> **Under 18?** Do this together with a parent or another adult. Coding agents have a minimum age and can cost money, so the account should be theirs. Leave out the flags in step 1 that skip permission prompts on a family computer, and never put your real address, school or passwords in your app.

### Before you start

Install these once, from top to bottom:

1. [Node.js 24 LTS](https://nodejs.org) (or `>= 22`). No Docker or external database is needed locally.
2. [Git](https://git-scm.com).
3. One coding agent: [Claude Code](https://claude.com/claude-code), [Codex](https://developers.openai.com/codex) or [Antigravity](https://antigravity.google).
4. Optional: the [GitHub CLI](https://cli.github.com). Sign in once with `gh auth login`, and your app can be saved in a private GitHub repository.

You type the commands below into a **terminal**, a window for text commands. On a Mac, press `⌘ Space`, type `Terminal` and press Enter. On Windows, first [install WSL](https://learn.microsoft.com/windows/wsl/install), then open `Ubuntu` from the Start menu and install Node.js, Git and the agent in there.

### 1. Clone vibekit.js and open your agent in it

Copy this into the terminal and press Enter:

```bash
git clone https://github.com/prayangshuuu/vibekit.js.git
cd vibekit.js
```

**This folder becomes your starter, or your agent can scaffold a sibling app folder with `new-app.sh`.** The vibekit skill is already in `.agents/skills/vibekit`, so there is nothing else to install.

Then start the agent. These commands let it work without asking for permission at every step:

| Agent | Command |
|---|---|
| Claude Code | `claude --dangerously-skip-permissions` |
| Codex | `codex --yolo` |
| Antigravity | `agy --dangerously-skip-permissions` |

> [!WARNING]
> In this mode the agent runs any command without asking, with access to your files and accounts. Use a virtual machine, or a computer without important data. Without the flag everything below still works, but you have to approve each step.

### 2. Tell it your idea

Copy this and fill it in:

```text
/vibekit
My idea is: an app where neighbours lend each other tools
App name: ToolShare
Repo name: toolshare
Deadline: 24 hours
```

In Codex, write `$vibekit` instead of `/vibekit`. Use any language, and any idea: small, silly or huge. If you leave out the app name, repo name or deadline, it asks once for what is essential and treats a missing deadline as flexible. It decides everything else itself and writes it down in `docs/PLAN.md`, where you can change it. For a hackathon, also paste the theme and the judging criteria.

The deadline decides how much gets built:

| Deadline | What you get |
|---|---|
| Up to 3 hours | An MVP: one user journey that works from start to end and looks finished |
| Less than 8 hours | An MVP with one feature people remember |
| 8 hours to 3 days | The main journey, the memorable feature and the most useful extras |
| Up to 2 weeks | All must-have features |
| Longer / flexible | A complete first version, ready for real users |

Even a one-hour build is split into small prompts, so there is always something working to show.

### 3. Let it work

You don't have to do anything else. Your agent:

1. creates a sibling app folder via `.agents/skills/vibekit/scripts/new-app.sh` (or continues in your existing app folder),
2. runs `npm ci && npm run setup && npm run dev` to boot the app with embedded PostgreSQL,
3. writes the main user journey, permissions, and services in `docs/PLAN.md`,
4. splits the plan into small, testable prompts in `docs/prompts/` and tracks progress in `PROGRESS.md`,
5. executes each prompt, adding Drizzle migrations (`npm run db:generate -- --name <feature>`), server-side handlers, shared React components, and tests,
6. runs `npm run check`, `npm run build`, `npm run test:e2e`, and `npm run test:e2e:demo` before it delivers.

If it is ever interrupted, open your app's folder, start your agent and type one line, with the number of prompts it told you:

```text
Execute prompt 1 - 20
```

It skips entries marked done in `PROGRESS.md` and continues from where it stopped.

### 4. Show it and change it

At the end you have an app with synthetic demo data, a one-click demo mode (`Demo User` and `Demo Admin`), and a list of what still needs external accounts or API keys.

To change something, open your agent in the same folder and say it in your own words:

| You say | What happens |
|---|---|
| Start my app | It starts the app and shows you `http://localhost:3000` |
| Make the buttons green | It changes them and tells you where to look |
| Add a page where my friends can leave comments | It builds, migrates, and tests the page |
| It is broken | It finds the problem and fixes it |
| Undo that | It brings back the version from before |

> [!TIP]
> Many hackathons have rules about templates and AI tools. Read them before you start, and name vibekit.js and your agent in your submission if they ask for it.

Good to know: building an app uses a lot of your agent's quota. Your app gets its own folder and Git history, and nothing is ever pushed to the template repository.

<details>
<summary><strong>Step by step, without the skill</strong></summary>

Do the same yourself if you want to decide after each step. Clone the repo, open your agent in it, then send these messages in order.

```bash
git clone https://github.com/prayangshuuu/vibekit.js.git my-app && cd my-app
```

1. **Run the project:**

   ```text
   Read AGENTS.md. Run npm ci && npm run setup && npm run dev, fix any configuration problems, and tell me how to open it.
   ```

2. **Plan your app:**

   ```text
   Help me plan an app: {your idea}
   My app name: {your app name}
   Deadline: {for example 24 hours}

   I will use this Next.js + TypeScript + PostgreSQL starter. It has Better Auth (email/password, email OTP, TOTP 2FA, passkeys, GitHub/Google OAuth, Turnstile), sudo re-auth, active sessions, GDPR data exports, account deletion, support tickets, admin queue & Manage app settings, audit logs, scoped API tokens, HMAC webhooks, referrals, FAQ/knowledge base, OpenAPI 3.1 docs, and optional Gemini AI.

   List all features my app requires and which existing ones are not necessary. Choose only what can be finished in that time. Write the plan to docs/PLAN.md. Do not change any code yet.
   ```

3. **Write the build prompts:**

   ```text
   Split docs/PLAN.md into small, testable prompts in docs/prompts/ with docs/prompts/MASTER_PROMPT.md and PROGRESS.md. Give each prompt an observable outcome and a verification command.
   ```

4. **Build it:**

   ```text
   Execute prompt 1 - 20
   ```

</details>

## Core capabilities

| Module | What it does |
|---|---|
| **Authentication &amp; MFA** | Email/password sign-in, registration, password reset, email OTP (via Resend), GitHub &amp; Google OAuth, Passkeys (WebAuthn), TOTP 2FA with recovery codes, and Turnstile bot protection |
| **Sudo &amp; Privacy** | In-place sudo re-authentication (`POST /api/v1/auth/sudo`), active session management, GDPR-style JSON data exports, and account deletion |
| **Support Desk &amp; Admin** | Threaded support tickets (`open`, `in_progress`, `waiting_on_user`, `resolved`, `closed`) with idempotent creation; `/admin` queue, audit event log, user management (roles, bans, session revocation, impersonation), branding &amp; feature flags |
| **One-Click Demo Mode** | **Demo User** and **Demo Admin** workspaces (`VIBEKIT_DEMO_MODE=true` or local dev) with isolated synthetic data and role switching |
| **Versioned REST API** | `/api/v1` endpoints with dual auth (same-origin cookies or scoped `Bearer` tokens), interactive API reference (`/docs/api`), and generated OpenAPI 3.1 JSON (`/docs/api/openapi.json`) |
| **Signed Webhooks** | Subscribable events (`ticket.created`, `ticket.replied`, `ticket.closed`, `ticket.status_changed`), encrypted signing secrets, delivery logs, manual retry, and scheduled retries via `/api/jobs/webhooks` |
| **AI Workspace** | Optional Gemini integration with versioned system prompts, daily token quotas, cached runs, and `Idempotency-Key` support |
| **Knowledge &amp; Referrals** | Public searchable `/knowledge` and `/faq` pages with draft/published states; `/r/[code]` referral links with click/signup/reward tracking and admin conversion reviews |
| **Obsidian Telemetry UI** | Dark-first obsidian (`#0B0D10`) and graphite (`#13161B`) workspace with signal teal (`#2DD4BF`) accents, cool-slate light theme (`System` / `Light` / `Dark`), `⌘K` command palette, and `/notifications` feed |

## How it works

### Runtime

```mermaid
flowchart LR
    U[Browser · API client] -->|HTTP / HTTPS| N[Next.js 16 App Router<br/>React 19 · Server Components]
    N --> A[Better Auth<br/>Sessions · MFA · Passkeys · OAuth]
    N --> M[Feature Services<br/>src/modules/tickets · platform]
    M --> DB[(PostgreSQL<br/>PGlite locally · Neon in prod)]
    N -->|Cron / Post-mutation| W[Webhook Worker<br/>/api/jobs/webhooks]
    W -->|HTTPS · HMAC-SHA256| X[Webhook Receivers]
    M --> E[Resend · Gemini · Turnstile]
```

### Repository layout

```text
src/
├── app/
│   ├── (auth)/          # Login, register, password reset, MFA verification
│   ├── (workspace)/     # Authenticated shell: dashboard, tickets, settings, admin, ai, referrals, developer, notifications
│   ├── api/             # Better Auth (/api/auth/*), REST API (/api/v1/*), webhook cron (/api/jobs/webhooks)
│   ├── docs/api/        # REST API reference UI & OpenAPI 3.1 JSON
│   ├── faq/ & knowledge/# Public searchable FAQ & knowledge base
│   └── r/[code]/        # Referral redirect & attribution tracking
├── auth/                # Better Auth server/client config, session helpers, demo mode, security
├── components/          # Shared UI (Button, Input, CommandPalette, TicketList, SudoProvider, platform tools)
├── db/                  # Drizzle schema (src/db/schema.ts) and PGlite / Postgres client
└── modules/
    ├── tickets/         # Ticket business logic, access control, and transactional audit logging
    └── platform/        # Settings, OpenAPI, tokens, webhooks, referrals, AI, privacy, rate limiting
```

- **Server-side authorization:** Pages and route handlers call feature services that scope every query to the authenticated owner or an MFA-verified admin.
- **Transactional audit events:** Mutations write audit events in the same database transaction as the state change they record.

## Tech stack

| Layer | Technology |
| --- | --- |
| **Framework** | Next.js 16 (App Router), React 19, TypeScript 6 (strict) |
| **Styling &amp; UI** | Tailwind CSS v4, Radix UI Slot, CVA, Lucide Icons, DM Sans Variable |
| **Auth &amp; Security** | Better Auth (OAuth, Passkeys, TOTP 2FA, Email OTP), Turnstile |
| **Database** | Drizzle ORM, PostgreSQL (`@electric-sql/pglite` locally, `postgres` / Neon in production) |
| **Validation &amp; API** | Zod v4, `@asteasolutions/zod-to-openapi` (OpenAPI 3.1) |
| **Testing &amp; Quality** | Vitest (ephemeral PostgreSQL integration tests), Playwright (E2E), ESLint, TypeScript |

## Quick start

Install **Node.js 24 LTS** (or `>= 22`) and run:

```sh
git clone https://github.com/prayangshuuu/vibekit.js.git
cd vibekit.js
npm ci
npm run setup
npm run dev
```

`npm run setup` generates a local auth secret in `.env.local` and applies Drizzle migrations to an embedded PostgreSQL database (`PGlite`)—no Docker or external database account needed.

Open [http://localhost:3000](http://localhost:3000) and select **Demo User** or **Demo Admin** for one-click access, or create a personal account to test the full sign-up flow.

### Local URLs

| Surface | URL | Notes |
| --- | --- | --- |
| **Home** | `http://localhost:3000` | Landing page, one-click demo access, and ticket preview |
| **Dashboard** | `http://localhost:3000/dashboard` | Workspace overview, ticket telemetry, and resources |
| **Admin** | `http://localhost:3000/admin` | Support queue, audit log, and **Manage app** settings |
| **Support tickets** | `http://localhost:3000/tickets` | Create and follow support requests |
| **Account settings** | `http://localhost:3000/settings` | Profile, password, 2FA, passkeys, sessions, data export, API tokens |
| **API docs** | `http://localhost:3000/docs/api` | REST API reference (OpenAPI 3.1 JSON at `/docs/api/openapi.json`) |
| **Knowledge &amp; FAQ** | `http://localhost:3000/knowledge` · `/faq` | Searchable published articles |

### Granting admin access locally

1. Register a personal account and enable **Two-factor authentication** under **Account** (save your recovery codes).
2. Stop the dev server (`Ctrl+C`) so the embedded PostgreSQL lock is released.
3. Run:
   ```sh
   npm run admin:grant -- you@example.com
   ```
4. Restart `npm run dev` and sign in again with your authenticator code.

## Deployment

Production deployment targets **Vercel** and **Neon** (or any Node.js 22+ host with PostgreSQL), with a daily webhook retry cron in [vercel.json](vercel.json).

Full production runbook: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — covers:

- Required environment variables (`DATABASE_URL`, `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`).
- Running `npm run db:migrate` and `npm run admin:grant -- you@example.com` against your target database.
- Optional integrations (GitHub/Google OAuth, Turnstile, Gemini AI, signed webhooks + `CRON_SECRET` / `WEBHOOK_ENCRYPTION_KEY`) and standalone `VIBEKIT_DEMO_MODE=true` deployments.

## Documentation

| Area | Documents |
| --- | --- |
| **Agent rules &amp; planning** | [AGENTS.md](AGENTS.md) · [docs/PLAN.md](docs/PLAN.md) · [docs/prompts](docs/prompts) |
| **API &amp; migration** | [docs/API_SPEC.md](docs/API_SPEC.md) · [docs/MIGRATION.md](docs/MIGRATION.md) |
| **Demo &amp; operations** | [docs/DEMO.md](docs/DEMO.md) · [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) |

## Quality gates

Run lint, type generation + TypeScript, and ephemeral PostgreSQL integration tests in one command:

```sh
npm run check
```

Or run individual checks and the full Playwright E2E suite (standard + demo mode):

```sh
npm run lint                                    # ESLint
npm run types                                   # Next.js typegen + TypeScript (tsc --noEmit)
npm test                                        # Vitest + ephemeral PostgreSQL integration tests
npx playwright install chromium                 # Install Chromium for E2E (first time)
npm run build && npm run test:e2e               # Production build + Playwright E2E suite
npm run test:e2e:demo                           # Playwright E2E suite in VIBEKIT_DEMO_MODE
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
