# Feature Mapping: Node v5 to Spring Boot v5

| Feature | Java route | Implementation |
|---|---|---|
| Login / registration | `/login`, `/register` | Spring Security + BCrypt |
| Dashboard analytics | `/dashboard` | JdbcTemplate aggregate queries + Thymeleaf |
| Quiz setup / start / submit | `/quiz/setup`, `/quiz/start`, `/quiz`, `/quiz/submit` | Session-held randomized questions; PostgreSQL attempts |
| Attempt history | `/history` | User-scoped query |
| Security question setup | `/security-questions` | BCrypt-hashed answers |
| Password recovery | `/forgot-password/**` | Persistent PostgreSQL counters + session verification |
| Admin user management | `/admin/users` | Role promotion/demotion and password reset |
| Admin question bank | `/admin/questions/**` | Create, edit, activate/deactivate, search and filters |
| Security audit | `/admin/audit` | PostgreSQL JSONB audit records |
| CSRF | Every POST form | Spring Security CSRF synchronizer token |

## Database reuse
The Java application uses the existing PostgreSQL v5 application tables. It adds Spring Session's own tables for Java session persistence. Node `connect-pg-simple` sessions are not reused.
