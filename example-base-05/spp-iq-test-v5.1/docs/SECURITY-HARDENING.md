# SPP IQ Test v5 — Security Hardening & Java Migration

## 1. Scope
This document describes the Spring Boot + Thymeleaf port of SPP IQ Test v5. The Java app retains the Node v5 PostgreSQL data model for users, questions, attempts, security questions, recovery throttling and audit logs. Server-side rendering uses Thymeleaf; authorization and CSRF are enforced by Spring Security.

## 2. Architecture

```text
Browser
  | HTTPS (recommended)
  v
Spring Boot MVC + Thymeleaf
  |-- Spring Security filter chain
  |     |-- BCrypt authentication
  |     |-- Role authorization (USER / ADMIN)
  |     |-- CSRF synchronizer token
  |     |-- Session fixation protection
  |
  |-- WebController
  |     |-- Quiz and history
  |     |-- Admin users and questions
  |     |-- Recovery workflow
  |     |-- Audit events
  |
  v
PostgreSQL
  |-- users / questions / attempts / attempt_questions
  |-- security_question_catalog / user_security_answers
  |-- security_rate_limits / security_audit_logs
  |-- SPRING_SESSION / SPRING_SESSION_ATTRIBUTES
```

## 3. Authentication and authorization
- Spring Security authenticates using the `users.email` column and existing `password_hash` values.
- BCryptPasswordEncoder uses strength 12. Existing Node v5 bcrypt hashes are compatible.
- Database roles `user` and `admin` map to Spring authorities `ROLE_USER` and `ROLE_ADMIN`.
- `/admin/**` requires `ROLE_ADMIN`; other application pages require authentication.
- Passwords are never stored in plaintext.
- Registration requires a syntactically valid email and an eight-character minimum password.

## 4. CSRF protection
Spring Security's CSRF protection remains enabled (default synchronizer token repository). All state-changing operations use POST and Thymeleaf `th:action` forms, which integrate with Spring Security's Thymeleaf request-data-value processor to include the CSRF token. Requests without a valid token are rejected with HTTP 403.

Do not add `csrf.disable()`. For custom JavaScript/fetch forms, explicitly send the CSRF token and header configured by the application. GET requests must remain read-only.

## 5. Recovery throttling and lockout
Limits are persisted in `security_rate_limits`, so they survive application restarts.

| Scope | Key prefix | Limit | Window / lockout |
|---|---|---:|---|
| Recovery by email | `recovery:email:` | 5 | 15 minutes |
| Recovery by source IP | `recovery:ip:` | 10 | 15 minutes |
| Security-answer failures | `recovery:answers:` | 5 | 30-minute lockout |

The answer key combines account ID and source IP. A successful answer verification clears the corresponding answer-failure counter. Recovery verification is held in the HTTP session for five minutes. The user-facing recovery request response is generic to reduce account enumeration.

### Operational notes
- The application uses `X-Forwarded-For` when present. Only trust this header when a trusted reverse proxy overwrites it; otherwise configure the proxy correctly or use the remote address.
- For multi-instance deployments, PostgreSQL-backed counters are shared across instances.
- Configure edge/WAF throttling as an additional layer.
- Consider adding email OTP or WebAuthn/MFA. Security questions are weaker than possession-based factors.

## 6. Security questions
- Users select three distinct questions from the catalog.
- Answers are trimmed, whitespace-normalized and lowercased before BCrypt hashing.
- Only answer hashes are stored; plaintext answers are not retained.
- Reconfiguring questions replaces the user's existing three answers.
- The current baseline permits an authenticated user to replace their own questions. A production deployment may require re-authentication or MFA before changing recovery factors.

## 7. Audit logging
Events are stored in `security_audit_logs` with actor, target, event type, IP, user-agent, JSON details and timestamp. Current events include:

- `LOGIN_SUCCESS`, `LOGIN_FAILED`, `LOGOUT`
- `RECOVERY_REQUESTED`, `RECOVERY_ANSWER_FAILED`, `PASSWORD_RECOVERED`
- `SECURITY_QUESTIONS_UPDATED`
- `USER_ROLE_CHANGED`, `ADMIN_PASSWORD_RESET`

The admin audit page is `/admin/audit` and is protected by `ROLE_ADMIN`. Never put passwords, security answers, session IDs, CSRF tokens or other secrets into audit details. Retention, export, tamper-evident storage and alerting should be configured for production.

## 8. Database compatibility and migration
The Java application reuses the Node v5 tables. Startup schema initialization uses `CREATE TABLE IF NOT EXISTS`, `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` and indexes. It does not drop or truncate application data. Spring Session JDBC creates separate `SPRING_SESSION` tables.

Before switching:
1. Stop the Node v5 app.
2. Take a PostgreSQL backup (`pg_dump`).
3. Keep the existing `.env` password private; configure `DB_PASSWORD` in the Java process environment.
4. Start the Java app and verify the schema.
5. Users log in again because Node and Spring session stores are not compatible.

### Backup example

```powershell
pg_dump -h localhost -p 5432 -U expense_user -d spp_iq_test -F c -f spp_iq_test_before_java.dump
```

### Restore example

```powershell
pg_restore -h localhost -p 5432 -U expense_user -d spp_iq_test --clean --if-exists spp_iq_test_before_java.dump
```

Only restore into the intended database after reviewing the command.

## 9. Manual verification checklist

### Authentication
- [ ] Register with valid details.
- [ ] Duplicate email is rejected.
- [ ] Incorrect login fails; successful login reaches dashboard.
- [ ] Logout invalidates the session.

### Authorization and administration
- [ ] Normal user cannot open `/admin/users`, `/admin/questions` or `/admin/audit` (403).
- [ ] Admin can promote/demote another account.
- [ ] Admin can reset another user's password.
- [ ] Admin cannot change their own role through the user-management endpoint.
- [ ] Question create/edit/activate/deactivate works.

### Recovery and throttling
- [ ] Configure three distinct security questions.
- [ ] Request recovery; response does not reveal whether email exists.
- [ ] Correct answers allow password reset.
- [ ] Wrong answers increment persistent counters.
- [ ] Fifth failed answer triggers the configured lockout.
- [ ] Email/IP recovery thresholds are enforced.
- [ ] Recovery verification expires after five minutes.
- [ ] New password works; old password fails.

### CSRF and audit
- [ ] Submit a POST without CSRF token; expect HTTP 403.
- [ ] Submit a valid Thymeleaf form; operation succeeds.
- [ ] Login, logout, recovery, role change and admin reset create audit events.
- [ ] Audit page is admin-only and contains no passwords or answers.

### Quiz
- [ ] Start tests at all three difficulty levels.
- [ ] Questions are randomized and inactive questions are excluded.
- [ ] Score and explanations are correct.
- [ ] History only shows the signed-in user's attempts.

## 10. Production deployment checklist
- [ ] Use HTTPS and set `COOKIE_SECURE=true`.
- [ ] Store DB credentials in a secret manager or protected environment variables.
- [ ] Restrict PostgreSQL network access and use a least-privilege DB account.
- [ ] Configure trusted proxy headers; never accept arbitrary client-supplied forwarding headers.
- [ ] Add login throttling, MFA/email OTP, password reset notifications and alerting.
- [ ] Add audit retention/backup policy and database monitoring.
- [ ] Enable dependency scanning and regular Spring Boot/security updates.
- [ ] Run automated integration tests against a disposable PostgreSQL database.
- [ ] Review error pages and logs to ensure they do not expose stack traces or secrets.

## 11. Known scope limitations
This is a conversion baseline, not a security certification. It should receive a full code review and PostgreSQL integration test before public deployment. In particular, configure proxy trust carefully, consider transaction-safe atomic throttling for high-concurrency attacks, add notifications for admin password resets, and use MFA rather than relying solely on knowledge-based recovery.
