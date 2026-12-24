# vibekit.js

A full-stack TypeScript starter based on [vibekit](https://github.com/prayangshuuu/vibekit). It includes accounts with OTP, OAuth, passkeys and TOTP, a support desk, administrator tools, scoped REST tokens, signed webhooks, referrals, published knowledge and an optional Gemini workspace.

## Run locally

Install Node.js 24 LTS and run the following from the project folder.

```sh
npm ci
npm run setup
npm run dev
```

Open [localhost:3000](http://localhost:3000) and select **Demo User** or **Demo Admin** for one-click access. Create an account to try the regular sign-in flow. Local setup uses embedded PostgreSQL, so you can start without Docker or a database account.

To try the admin panel, enable two-factor authentication under **Account** and save the recovery codes. Stop the dev server and run `npm run admin:grant -- you@example.com`. Restart the server and sign in again.

## Build an app from the starter

Open this folder in your coding agent and invoke `$vibekit` with your app idea. The support-ticket flow in `src/modules/tickets` is a working example of shared business logic, database writes and access control.

- [Deployment guide](docs/DEPLOYMENT.md)
- [API reference](docs/API_SPEC.md) and generated OpenAPI at /docs/api
- [Manual demo](docs/DEMO.md)
- [Laravel feature migration inventory](docs/MIGRATION.md)

## Verify changes

```sh
npm run check
npx playwright install chromium
npm run build
npm run test:e2e
npm run test:e2e:demo
```
