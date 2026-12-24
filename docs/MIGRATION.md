# Laravel to TypeScript migration

The Next.js edition uses a fresh PostgreSQL schema with Better Auth and Drizzle. The Laravel repository remains the historical reference. Use a dedicated database for the TypeScript edition. Existing Laravel users, password hashes, sessions, Sanctum tokens and legacy IDs are not imported automatically.

| Capability | TypeScript implementation |
| --- | --- |
| Authentication | Email/password, recovery, verified email and email OTP via Resend, optional GitHub and Google OAuth, WebAuthn passkeys, TOTP and recovery codes, optional Turnstile |
| Sudo and privacy | In-place, session-scoped re-authentication, session list and revocation, downloadable JSON exports and account deletion |
| Admin | Next.js admin routes with mandatory TOTP for administrators, audited account actions, time-limited impersonation, runtime switches, branding and announcements |
| REST API | First-party sessions, scoped bearer tokens, OpenAPI 3.1 at /docs/api, HMAC-signed webhook deliveries and retries |
| AI | Optional Gemini workspace, versioned published prompts, per-account idempotency and short-lived result reuse, daily token accounting and published knowledge retrieval |
| Support and knowledge | Ticket threads and closure, support reply notifications, public FAQ and searchable knowledge articles |
| Referrals | Referral links and clicks, conversion review and recorded reward points, gated by a runtime setting |
| Shell | Radix-based primitives with Tailwind v4, persistent theme, command palette, notifications and error recovery |

## Compatibility limits

- Better Auth and Next.js replace Socialite, Sanctum and Filament. Current clients must review the new OpenAPI document before switching hosts.
- The TypeScript AI workspace uses PostgreSQL text retrieval and a bounded request to Gemini. The Laravel vector ingestion pipeline, provider-wide queue workers, conversations, and attachment processing are still separate migration work.
- Profile export is generated on demand and expires after seven days. The original delayed account purge, full privacy export format, legal acceptance, upload scanning, notification email preferences and referral invitations are outside the current TypeScript implementation.
- External integrations require provider credentials. The automated suite uses synthetic email delivery, a virtual WebAuthn authenticator, and mocked Gemini responses. It does not depend on live OAuth, Turnstile, Gemini or public webhook receivers.
