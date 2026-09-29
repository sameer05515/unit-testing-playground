# SPP IQ Test v5 (PostgreSQL)

A server-rendered Express + EJS reasoning quiz application with PostgreSQL persistence, user/admin management, security-question recovery, and security hardening.

## v5 highlights

- Persistent recovery throttling and lockout stored in PostgreSQL.
- Per-email and per-IP throttling on recovery initiation.
- Per-account and per-IP throttling on security-answer verification.
- Generic recovery response for unknown/unconfigured accounts to reduce account enumeration.
- Session-based synchronizer CSRF tokens on every POST form and request.
- Security audit trail for login outcomes, logout, recovery lifecycle, security-question changes, admin role changes, and administrator password resets.
- Admin-only audit viewer at `/admin/audit` (latest 200 records).
- Existing v4 features retained: quiz, analytics, question bank, user roles, admin password reset, security questions.

## Requirements

- Node.js 18+ (Node.js 20 LTS recommended)
- PostgreSQL 14+
- npm

## Setup (Windows PowerShell)

```powershell
# 1. Extract the ZIP and open the project folder
npm install

# 2. Copy environment template
Copy-Item .env.example .env

# 3. Edit .env and set a long random SESSION_SECRET and PostgreSQL connection
notepad .env

# 4. Initialize / migrate the database (safe to run on an existing v4 database)
npm run db:init

# 5. Start development server
npm run dev
```

Open `http://localhost:3000`.

Example `.env`:

```env
PORT=3000
NODE_ENV=development
SESSION_SECRET=replace-with-a-long-random-secret-at-least-32-characters
DATABASE_URL=postgresql://expense_user:URL_ENCODED_PASSWORD@localhost:5432/spp_iq_test
DB_SSL=false
```

If your database password contains characters such as `@`, `:`, `/`, `#`, or `%`, URL-encode the password portion of `DATABASE_URL`. Never commit `.env`.

## Upgrade from v4

1. Back up the database.
2. Extract v5 over a separate new folder (do not delete your v4 folder).
3. Reuse the existing `.env` values and point to the same PostgreSQL database.
4. Run `npm install`.
5. Run `npm run db:init`. The schema uses `CREATE TABLE IF NOT EXISTS` and safe `ALTER TABLE` statements.
6. Start the app and verify login, quiz, recovery and admin functions.

The standalone migration is `migrations/005_security_hardening.sql`. It expects the v4 `users` table to exist. Prefer `npm run db:init` for the complete application schema.

## Initial admin

Use the existing `admin-setup.sql` instructions from v4. Do not expose admin credentials in source control. Promote a trusted account only.

## Security settings and behavior

### CSRF

The application creates a cryptographically random token in the session. All POST requests must include `_csrf`; EJS forms receive the token through `res.locals.csrfToken`. Missing or invalid tokens return HTTP 403. Session cookies are `httpOnly`, `sameSite=lax`, and `secure` in production.

When adding a new POST form, include:

```ejs
<input type="hidden" name="_csrf" value="<%= csrfToken %>">
```

Do not disable the CSRF middleware for convenience. If building JSON/API endpoints later, design a separate CSRF/authentication strategy rather than silently exempting them.

### Recovery throttling and lockout

Limits are persisted in `security_rate_limits`, so restarting Node does not clear them.

| Flow | Scope | Threshold | Window | Lock |
|---|---|---:|---:|---:|
| Start recovery | Hashed email + IP | 5 per email / 10 per IP | 15 min | 30 min |
| Verify answers | User ID + IP | 5 per account / 15 per IP | 15 min | 30 min |

The attempt that reaches the threshold is processed; subsequent requests are blocked while locked. The implementation uses a PostgreSQL advisory transaction lock per scope to serialize concurrent counter updates. Recovery responses do not confirm whether an email exists.

On successful answer verification, the account verification counter is cleared. On successful password reset, the account's recovery counters are cleared and existing sessions for that user are revoked.

### Audit logging

Security events are written to `security_audit_logs`. The admin page `/admin/audit` shows the latest 200 events. Events include:
- Successful/failed login (failed login stores only a SHA-256 email fingerprint, not the submitted email).
- Logout.
- Recovery started, unknown account, throttled request, failed answer, lockout, verified answers and completed password reset.
- Security-question updates.
- Admin role changes and admin-initiated password resets.

Passwords, password hashes, security answers and answer hashes are never written to audit details. Audit rows use nullable foreign keys so logs remain when a user is deleted. Restrict database access to trusted operators; audit logs contain IP addresses and user-agent strings.

### Important production hardening still recommended

This is an application-level baseline, not a substitute for a professional security review. Before public production deployment:
1. Put the app behind HTTPS and set `NODE_ENV=production`.
2. Configure Express `trust proxy` only for your known reverse proxy; otherwise IP-based limits may be inaccurate.
3. Add a maintained security-header policy (for example Helmet) and a global request/body-size limit.
4. Add rate limits to login and registration as well as password recovery.
5. Add CSRF tests and automated integration tests for all POST routes.
6. Consider email-based recovery or MFA. Static security questions are weaker than possession-based verification and may be guessable.
7. Add audit-log retention, export, alerting and tamper-resistant external storage for high-assurance deployments.
8. Use a dedicated least-privilege PostgreSQL role, encrypted backups, secret management and dependency scanning.
9. Add a generic response and timing equalization for all recovery branches if the app is exposed to the public internet.
10. Review session revocation and account recovery flows under concurrent requests.

## Validation performed for this package

- `node --check app.js` syntax check.
- EJS POST forms scanned for CSRF hidden fields.
- Package contents inspected after ZIP creation.

No live PostgreSQL integration test or browser-based end-to-end security test has been performed in this environment. Run the test checklist in `docs/SECURITY-HARDENING.md` against your local database before deploying.

## Detailed security documentation

See `docs/SECURITY-HARDENING.md` for architecture, exact limits, CSRF integration, audit events, migration steps, manual tests and production recommendations.

## Project structure

```text
app.js
db.js
init-db.js
schema.sql
migrations/
  004_user_management.sql
  005_security_hardening.sql
views/
public/
docs/
```
