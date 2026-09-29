# SPP IQ Test v5.0 — Java + Spring Boot + Thymeleaf

A server-rendered Java conversion of the Node.js/EJS SPP IQ Test v5. The application uses Java 21, Spring Boot 3.5, Spring Security, Thymeleaf, JDBC, PostgreSQL and BCrypt. It keeps the v5 user management, question management, recovery controls, CSRF protection and audit trail.

## Requirements
- JDK 21+
- Maven 3.9+
- PostgreSQL 14+

## Configure PostgreSQL
The default database name is `spp_iq_test`. Create it and grant access to your existing PostgreSQL user. Example:

```sql
CREATE DATABASE spp_iq_test;
```

The app uses the same logical tables and database as the Node v5 version. Take a database backup before the first Java startup. Schema initialization is idempotent and does not drop existing data.

### Environment variables (PowerShell)

```powershell
$env:DATABASE_URL = "jdbc:postgresql://localhost:5432/spp_iq_test"
$env:DB_USERNAME = "expense_user"
$env:DB_PASSWORD = "YOUR_EXISTING_PASSWORD"
$env:PORT = "3000"
$env:COOKIE_SECURE = "false" # set true behind HTTPS
```

Do not commit credentials. `DATABASE_URL` must be a JDBC URL, not the Node `postgresql://` URL.

## Run

```powershell
mvn clean spring-boot:run
```

Open `http://localhost:3000`.

## First administrator
Register a normal account through the UI, then promote it using PostgreSQL:

```sql
UPDATE users SET role = 'admin' WHERE lower(email) = lower('your-admin-email@example.com');
```
Log out and log in again. Never ship a hard-coded default admin password.

## Included features
- Registration, login, logout, dashboard and attempt history
- Randomized reasoning questions by Easy / Medium / Hard difficulty
- Quiz submission, scoring and answer explanations
- Admin question CRUD and activate/deactivate
- Admin user list, promote/demote and password reset
- User-configured three security questions; answers stored using BCrypt
- Password recovery with security-answer verification
- Persistent recovery throttling and temporary lockout in PostgreSQL
- Spring Security CSRF token protection on POST forms
- Audit trail for login success/failure, logout, recovery, role/password changes and security-question updates
- JDBC-backed HTTP sessions

## Security controls
| Control | Default |
|---|---:|
| Recovery requests per email | 5 / 15 minutes |
| Recovery requests per IP | 10 / 15 minutes |
| Failed security-answer attempts | 5, then 30-minute lockout |
| Recovery verification session | 5 minutes |
| Minimum password length | 8 characters |
| BCrypt strength | 12 |
| Session timeout | 30 minutes |

See [`docs/SECURITY-HARDENING.md`](docs/SECURITY-HARDENING.md) for the security design, operations and test checklist.

## Important migration notes
- Existing v5 PostgreSQL data is retained. The Java app reuses the `users`, `questions`, `attempts`, `attempt_questions`, `security_question_catalog`, `user_security_answers`, `security_rate_limits` and `security_audit_logs` tables.
- Node.js `connect-pg-simple` sessions and Spring Session JDBC sessions are different formats. Users should log in again after switching runtimes. The Java app creates its own `SPRING_SESSION` tables.
- Existing bcrypt password hashes are compatible with Spring Security BCryptPasswordEncoder. Existing security answer hashes are compatible too.
- Existing rate-limit and audit records remain in PostgreSQL.
- The Java version intentionally uses Spring Security's synchronizer-token CSRF protection. Do not disable it.

## Validation status
Source and templates are provided as a project ZIP. Build and integration tests must be run in an environment with Maven and PostgreSQL. This generated package has not been connected to a live PostgreSQL server in this session. The quiz is an informal reasoning quiz, not a validated clinical IQ assessment.
