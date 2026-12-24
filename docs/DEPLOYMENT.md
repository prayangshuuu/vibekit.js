# Deploy to Vercel and Neon

Vercel Hobby is for personal, non-commercial use. Check [Vercel's pricing terms](https://vercel.com/pricing) before using it for a business. Neon offers a [free PostgreSQL plan](https://neon.com/docs/introduction/plans) subject to quotas.

1. Import your private GitHub repository into Vercel and select the Next.js preset. Use Node.js 24.
2. Create a Neon database and use its **pooled** connection string as `DATABASE_URL` in Vercel. Set `BETTER_AUTH_URL` to the exact HTTPS origin users will visit and generate a unique secret for `BETTER_AUTH_SECRET`, for example with `openssl rand -hex 32`.
3. Set `RESEND_API_KEY` and `EMAIL_FROM` to working Resend credentials and a verified sender. Set both for public sign-up, email verification, password resets and account deletion confirmation. For a private demo without email, use the demo configuration below. A verified sending domain may have a cost if you do not already own one.
4. Before opening the deployment to users, apply the schema to the target Neon database. From a local checkout, export the target `DATABASE_URL` in the shell and run `npm run db:migrate`. Run migrations from one operator or CI job at a time. App builds do not run migrations.
5. Deploy. Open the canonical URL and test registration, verification, sign-in and ticket creation. To grant admin access, first verify the target account's email and enroll its authenticator. With the same target `DATABASE_URL`, run `npm run admin:grant -- you@example.com`. Then sign in again with the authenticator.

Use separate databases, secrets, sender configuration and auth origins for environments that run the full preview app. Keep preview deployments private until their environment is configured. Protect and back up the production database separately.

## One-click demo without email

Set `VIBEKIT_DEMO_MODE=true` on a dedicated demo deployment with its own database. Apply migrations before opening the app. Visitors can select **Demo User** or **Demo Admin** on the homepage or sign-in page and switch roles inside a workspace with sample data. Public registration and email recovery are closed in this mode. A demo admin can access only their demo workspace.

Remove the flag on a regular deployment with Resend and a verified sender. Use `npm run demo:create -- demo@example.test` only if you also need an account with a password for a private presentation.

## Optional integrations

| Integration | Environment configuration |
| --- | --- |
| Email OTP and recovery | `RESEND_API_KEY` and `EMAIL_FROM` |
| GitHub OAuth | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, callback `/api/auth/callback/github` |
| Google OAuth | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, callback `/api/auth/callback/google` |
| Turnstile | `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` before building |
| Gemini | `GEMINI_API_KEY`, then enable AI and publish a Gemini prompt in **Admin → Manage app** |
| Webhooks | Set `CRON_SECRET` and a stable `WEBHOOK_ENCRYPTION_KEY` before registering endpoints |

Set `BETTER_AUTH_URL` to the exact HTTPS app origin for OAuth and WebAuthn. Use `http://localhost:3000` for local passkeys.

When the webhook worker is configured, ticket mutations attempt delivery after responding. The bundled daily Vercel cron retries due work. On hosting with more frequent schedules, call `GET /api/jobs/webhooks` with the cron bearer secret more often. Receivers should deduplicate on `X-Vibekit-Delivery` and verify the signature against the raw body. Rotate an endpoint's signing secret independently of the storage encryption key.

The full versioned API reference is at `/docs/api`.
