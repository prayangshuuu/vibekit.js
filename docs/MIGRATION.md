# Laravel migration inventory

This edition starts a fresh database and focuses on the TypeScript starter journey. It extends the original template's support and account patterns. The original repository contains the Laravel edition and its migrations.

| Area | TypeScript edition |
| --- | --- |
| Accounts | Email and password, email verification and recovery via Resend, TOTP, recovery codes, display name, password change, server-side sessions and account deletion |
| Support | Ticket list and detail, create, reply, close, admin status and replies |
| Admin | Admin provisioning, MFA checks, support queue and ticket audit history |
| JSON API | Session-based profile, tickets, ticket messages and admin queue and audit |
| Scheduled work | Laravel jobs and scheduler need a serverless-compatible queue and scheduler design |
| Additional account flows | OTP sign-in, passkeys, OAuth, email change, session management UI, impersonation, data export and sign-in history need porting |
| Additional modules | FAQ, legal acceptance, notifications, referrals, runtime branding, settings and flags, API tokens, webhooks, uploads with scanning, Gemini and pgvector knowledge base need porting |
| Existing installations | Import tooling, password or identity migration, MariaDB, original API contracts and original audit data need dedicated migration work |

Laravel cookies and tokens cannot be reused. The new IDs, schemas, permissions and response formats need review before migrating an existing application.
