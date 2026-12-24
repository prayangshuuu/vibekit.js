# Deploy to Vercel and Neon

Vercel Hobby is for personal, non-commercial use. Check [Vercel's pricing terms](https://vercel.com/pricing) before using it for a business. Neon offers a [free PostgreSQL plan](https://neon.com/docs/introduction/plans) subject to quotas.

1. Import your private GitHub repository into Vercel and select the Next.js preset. Use Node.js 24.
2. Create a Neon database and use its **pooled** connection string as `DATABASE_URL` in Vercel. Set `BETTER_AUTH_URL` to the exact HTTPS origin users will visit and generate a unique secret for `BETTER_AUTH_SECRET`, for example with `openssl rand -hex 32`.
3. Set `RESEND_API_KEY` and `EMAIL_FROM` to working Resend credentials and a verified sender. Set both for public sign-up, email verification, password resets and account deletion confirmation. For a private demo without email, use the demo configuration below. A verified sending domain may have a cost if you do not already own one.
4. Before opening the deployment to users, apply the schema to the target Neon database. From a local checkout, export the target `DATABASE_URL` in the shell and run `npm run db:migrate`. Run migrations from one operator or CI job at a time. App builds do not run migrations.
5. Deploy. Open the canonical URL and test registration, verification, sign-in and ticket creation. To grant admin access, first verify the target account's email and enroll its authenticator. With the same target `DATABASE_URL`, run `npm run admin:grant -- you@example.com`. Then sign in again with the authenticator.

Use separate databases, secrets, sender configuration and auth origins for environments that run the full preview app. Keep preview deployments private until their environment is configured. Protect and back up the production database separately.

## Private demo without email

Set `VIBEKIT_DEMO_MODE=true` to close public registration and run the app without Resend. After migrating the database, load the same demo environment variables locally and run `npm run demo:create -- demo@example.test`. Copy the generated sign-in details privately. Use a dedicated demo database and only synthetic data. Email recovery is unavailable in this mode.

You can grant the demo account admin access after enabling its authenticator. To launch with public registration later, create a separate database and configure the email settings before deploying.
