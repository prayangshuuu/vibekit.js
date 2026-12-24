# JSON API v1

All v1 routes use the Better Auth session cookie and set `Cache-Control: no-store` and `X-Request-Id`. For mutations, send JSON and a browser `Origin` equal to the configured app origin. Account registration, authentication and recovery use the Better Auth routes under `/api/auth`.

| Method | Path | Description |
| --- | --- | --- |
| GET | /api/v1/me | Current user's profile and role |
| GET | /api/v1/tickets | Up to 100 of your tickets, most recently updated first |
| POST | /api/v1/tickets | Create a ticket with `subject` and `body` |
| GET | /api/v1/tickets/{id} | Read your ticket |
| GET | /api/v1/tickets/{id}/messages | List messages in order |
| POST | /api/v1/tickets/{id}/messages | Reply with `body` |
| POST | /api/v1/tickets/{id}/close | Close your ticket |
| GET | /api/v1/admin/tickets | List the admin queue |
| GET | /api/v1/admin/tickets/{id} | Read a queue ticket |
| GET, POST | /api/v1/admin/tickets/{id}/messages | Read the conversation or reply as an admin |
| PATCH | /api/v1/admin/tickets/{id} | Set `status` to `open`, `in_progress`, `waiting_on_user`, `resolved` or `closed` |
| GET | /api/v1/admin/audit-events | Read up to 100 recent audit events |

Admin routes require an administrator with MFA enabled. Ticket IDs are UUIDs. An inaccessible ticket returns 404. A closed ticket rejects new replies with 409. Success responses wrap the resource in `data`. Errors use `error.code`, `error.message`, `error.details` and `error.request_id`.

See [migration scope](MIGRATION.md) before pointing any Laravel v1 client at this API.

Clients can include an optional UUID in `Idempotency-Key` when creating a ticket. Replaying the same input returns the existing ticket. Reusing the key with different input returns 409. The key is scoped to the signed-in user.
