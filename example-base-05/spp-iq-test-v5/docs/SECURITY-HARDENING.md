# SPP IQ Test v5 — Security Hardening Guide

**Version:** 5.0.0  
**Database:** PostgreSQL  
**Application:** Express 4 + EJS + express-session

This document describes the security controls introduced in v5, their database structures, operational behavior, verification steps, and known limitations. It is intended for developers maintaining this project.

---

## 1. Security architecture

```text
Browser
  |
  | HTTPS (required in production)
  v
Express middleware
  |-- URL-encoded body parser
  |-- Session backed by PostgreSQL
  |-- CSRF token validation for every POST
  |-- User-role refresh from PostgreSQL
  |
  +--> Authentication / Admin authorization
  |
  +--> Password recovery
  |      |-- Hashed email + IP request throttles
  |      |-- Account + IP answer-verification throttles
  |      |-- Temporary lockout
  |      +-- Security question answer verification
  |
  +--> Audit events
         |
         v
     PostgreSQL
       |-- security_rate_limits
       |-- security_audit_logs
       +-- users / user_security_answers / user_sessions
```

Security controls are server-side. Hiding a link in EJS is not authorization; protected routes continue to use `requireAuth` or `requireAdmin`.

## 2. CSRF protection

### Threat addressed

Cross-Site Request Forgery can cause a browser that is already authenticated to submit an unwanted state-changing request to this application.

### Implementation

- A random 32-byte token is generated using Node's `crypto.randomBytes(32)`.
- The token is stored in the server-side session.
- The token is exposed to EJS as `csrfToken`.
- Every POST request must submit `_csrf`.
- Token comparison uses `crypto.timingSafeEqual`.
- Missing or invalid tokens receive HTTP `403`.

Every existing POST form has the hidden field:

```ejs
<input type="hidden" name="_csrf" value="<%= csrfToken %>">
```

When creating another form with `method="post"`, add the same field. Do not place the token in a URL or log it.

### Cookie settings

The session cookie uses:

```js
cookie: {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  maxAge: 1000 * 60 * 60 * 8
}
```

`httpOnly` prevents ordinary client-side JavaScript from reading the cookie. `sameSite=lax` is defense in depth, not a replacement for CSRF validation. Production must use HTTPS so `secure` cookies are transmitted.

## 3. Recovery rate limiting and lockout

### Database persistence

The `security_rate_limits` table stores counters independently of the Node process. Restarting the application does not reset active lockouts.

| Column | Purpose |
|---|---|
| `scope_key` | Opaque scope identifier (primary key) |
| `attempts` | Number of requests/attempts in the current window |
| `window_started_at` | Start of the rolling fixed window |
| `locked_until` | Timestamp until which the scope is blocked |
| `updated_at` | Last update timestamp |

Email addresses are SHA-256 fingerprinted before being used in the scope key. The raw email is not stored in the limiter table. User verification uses the numeric account ID. IP scopes are also hashed in the scope key.

### Limits

| Endpoint | Scope | Maximum | Window | Lockout |
|---|---|---:|---:|---:|
| `POST /forgot-password` | Email fingerprint | 5 | 15 minutes | 30 minutes |
| `POST /forgot-password` | IP fingerprint | 10 | 15 minutes | 30 minutes |
| `POST /forgot-password/verify` | Account ID | 5 | 15 minutes | 30 minutes |
| `POST /forgot-password/verify` | IP fingerprint | 15 | 15 minutes | 30 minutes |

The request reaching the threshold is allowed to finish; later attempts are rejected while the lock is active. The application returns HTTP `429` for throttled requests.

### Concurrency

The limiter takes a PostgreSQL advisory transaction lock derived from the scope key before reading and updating a counter. This prevents concurrent requests for the same scope from racing and overwriting each other's increments.

### Recovery enumeration

The initial recovery endpoint uses a generic response for an unknown email and for an account that has not configured recovery questions. This avoids directly confirming account existence in the page response.

### Recovery lifecycle

1. User submits the registered email.
2. Email and IP scopes are checked and incremented.
3. If account exists and has exactly three configured security answers, a recovery user ID is placed in the session.
4. User answers all three configured questions.
5. Account and IP verification scopes are checked.
6. Each submitted answer is compared with its bcrypt hash.
7. After successful verification, the account's answer-attempt counter is cleared and the session is marked verified.
8. User sets a new password (minimum eight characters).
9. Password is bcrypt-hashed with cost 12 and saved.
10. Existing sessions for that user are revoked where the session table is available.
11. Recovery limiter records for the account and email fingerprint are cleared.

## 4. Audit logging

### Table structure

`security_audit_logs` records:

- Actor user ID, nullable for anonymous/system events.
- Target user ID, nullable when there is no specific target.
- Event type.
- IP address.
- User-agent string.
- JSONB details.
- Timestamp.

Indexes support recent-event, event-type and target-user queries. Foreign keys use `ON DELETE SET NULL`, preserving audit rows if an account is deleted.

### Events currently recorded

| Event | Description |
|---|---|
| `login_success` | Successful login |
| `login_failed` | Failed login; email is stored only as a SHA-256 fingerprint in details |
| `logout` | User logout |
| `recovery_started` | Recovery started for a configured account |
| `recovery_unknown_account` | Recovery submitted for an unknown email |
| `recovery_request_throttled` | Recovery initiation blocked |
| `recovery_answer_failed` | Security answers did not match |
| `recovery_locked` | Verification blocked by lockout |
| `recovery_answers_verified` | All answers verified |
| `password_recovered` | Password successfully changed through recovery |
| `security_questions_updated` | User changed their recovery questions |
| `admin_role_changed` | Admin changed another user's role |
| `admin_password_reset` | Admin reset another user's password |

Passwords, password hashes, security answers, answer hashes, CSRF tokens and session IDs must never be added to audit details.

### Admin viewer

An administrator can open `/admin/audit`. The page shows the latest 200 records, newest first. It is intentionally read-only in this release.

## 5. Migration and deployment

### Upgrade an existing v4 installation

1. Stop the v4 server.
2. Back up the PostgreSQL database.
3. Copy the existing `.env` file to the v5 project folder.
4. Install dependencies:

```powershell
npm install
```

5. Apply the complete schema/migrations:

```powershell
npm run db:init
```

6. Start the application:

```powershell
npm run dev
```

`schema.sql` creates the two v5 tables if they do not exist. The standalone SQL migration is `migrations/005_security_hardening.sql`.

### Verify database objects

Run in pgAdmin or `psql`:

```sql
SELECT to_regclass('public.security_rate_limits');
SELECT to_regclass('public.security_audit_logs');

SELECT event_type, COUNT(*)
FROM security_audit_logs
GROUP BY event_type
ORDER BY COUNT(*) DESC;

SELECT scope_key, attempts, locked_until, updated_at
FROM security_rate_limits
ORDER BY updated_at DESC;
```

Do not publish query output if it contains IP addresses or operational metadata.

## 6. Manual security test plan

Use a non-production test account and a local/test database.

### CSRF

- [ ] Open login page and submit valid credentials; login should work.
- [ ] In browser dev tools, remove `_csrf` from a POST form and submit; expect HTTP 403.
- [ ] Change `_csrf` to a random value and submit; expect HTTP 403.
- [ ] Confirm every POST form in the app includes `_csrf`.

### Recovery throttling

- [ ] Configure three security questions for a test account.
- [ ] Submit recovery requests repeatedly for the same email.
- [ ] Confirm the threshold behavior and HTTP 429 after the allowed attempts.
- [ ] Repeat from another email to verify the email scope is independent.
- [ ] Verify a different IP is not blocked by the original IP scope (test behind a setup where client IP is known).
- [ ] Confirm restarting Node does not clear the lockout.

### Answer lockout

- [ ] Start recovery for the test account.
- [ ] Submit incorrect answers up to the configured threshold.
- [ ] Confirm further requests are blocked and the page displays a temporary lock message.
- [ ] Wait until lock expiry or delete the test limiter row in the test database.
- [ ] Submit correct answers and reset the password.
- [ ] Confirm the new password works and previous sessions are revoked.

### Audit logs

- [ ] Perform a successful login and logout.
- [ ] Submit an incorrect login.
- [ ] Start a recovery flow and submit incorrect answers.
- [ ] Complete a successful password recovery.
- [ ] As admin, change a user's role and reset another user's password.
- [ ] Confirm corresponding event types appear at `/admin/audit`.
- [ ] Confirm no password, security answer, password hash or CSRF token is present in `details`.

## 7. Operational recommendations

Before public deployment:

1. Use HTTPS and set `NODE_ENV=production`.
2. Configure `app.set("trust proxy", ...)` only when the app is behind a trusted reverse proxy. Incorrect proxy trust can make IP throttling ineffective or allow spoofed client IPs.
3. Add login and registration throttling. v5 specifically hardens password recovery; it does not implement a complete global abuse-prevention policy.
4. Add Helmet/security headers, request body-size limits and dependency vulnerability scanning.
5. Add automated integration tests for every security-sensitive route.
6. Consider MFA or email possession verification. Security questions are not strong authentication factors and may be guessed or discovered.
7. Define retention, alerting, access controls and off-host backups for audit records.
8. Restrict database permissions and encrypt backups.
9. Use a high-entropy `SESSION_SECRET` from a secret manager. Do not commit `.env`.
10. Conduct an independent security review before using real user accounts or sensitive information.

## 8. Known scope and limitations

- This is a baseline hardening release, not a formal security certification.
- Login and registration endpoints do not yet have their own rate limiter.
- Security-question answers remain a weaker recovery method than MFA or verified email.
- IP throttling depends on correct network/proxy configuration.
- Audit viewer is limited to the latest 200 records and has no export/filter UI yet.
- There is no automated live PostgreSQL or browser-based end-to-end test in the build environment. Run the checklist above locally.
