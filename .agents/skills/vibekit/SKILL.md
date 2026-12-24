---
name: vibekit
description: Build an app from the vibekit.js TypeScript starter or continue an existing vibekit.js app. Preserve existing work, plan the main user journey, implement it in tested steps, and prepare a private GitHub and Vercel handoff when requested.
argument-hint: "My idea is ... | App and repo name: ... | Deadline: ..."
disable-model-invocation: true
---

# Build with vibekit.js

Use this skill when the user invokes it by name to build or continue an app. Read the target project's AGENTS.md for architecture and verification commands.

## Choose the project

- Continue an existing app in its current folder. Keep its commits, remotes, and user data.
- For a new app, read the user's idea, name, repo name, and deadline. Ask once for information essential to the idea. Default the repo name to the app name and treat a missing deadline as flexible.
- Create a new sibling folder by cloning via `scripts/new-app.sh` in this skill. Run that script from the directory where the new project should live. It uses the local vibekit.js template when available and otherwise clones the TypeScript template from GitHub. The starter history stays available in the clone. The clone has no push remote.
- Use `npm ci` then `npm run setup` and `npm run dev`. Setup creates a local auth secret and applies migrations to an embedded PostgreSQL database. Stop the dev server before running a local migration or granting an admin role.

## Plan and build

1. Open `docs/PLAN.md` in the app. Record the main user journey, must-have features, permissions, deployment assumptions, and any outside services. Keep the existing authentication, account security and admin foundations where the app uses them.
2. Split the plan into small, testable prompts in `docs/prompts/`. Give each prompt an observable outcome and a verification command. Track progress in `PROGRESS.md`. On `continue` or `Execute prompt X - Y`, skip completed prompts and carry on without asking between steps.
3. Follow the support-ticket module under `src/modules/tickets` as a feature example. Put validation and shared rules in the feature, persistence in Drizzle, and access checks on the server. Add a migration with `npm run db:generate -- --name <feature>` and apply it with `npm run db:migrate`. Reuse the shared React components and preserve the API contract used by existing clients.
4. Check the main journey for a new user, empty lists, invalid input, and forbidden access. Use the one-click Demo User and Demo Admin roles to walk through the same sample workspace. Use synthetic demo data. Run `npm run check`, `npm run build`, and `npm run test:e2e` and `npm run test:e2e:demo` before delivery.

## Deliver

- Commit the reviewed changes under the user's Git identity. Create or push to the user's private repo only if requested. Never push an app to the template repo. Never reset existing history, force push, expose secrets, or wipe a database.
- For personal demos, document Vercel Hobby and Neon. Follow `docs/DEPLOYMENT.md` and confirm the target's actual environment variables before claiming a deployment works. Commercial projects need a hosting plan that permits commercial use. Deploy, incur charges, or make anything public only with authorization.
- Tell the user where the app is, what to try first, which checks passed, and what still needs an account or external setup. Keep instructions short and concrete.
