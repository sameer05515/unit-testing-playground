# Migration from Node.js v5 to Java v5

1. Stop Node.js v5 so both applications do not serve writes concurrently.
2. Back up `spp_iq_test` with `pg_dump`.
3. Keep the same database. The Java application reuses the PostgreSQL application tables and does not import/export records.
4. Set Java environment variables: `DATABASE_URL=jdbc:postgresql://...`, `DB_USERNAME`, and `DB_PASSWORD`.
5. Start the Spring Boot app. Idempotent schema initialization creates missing tables and indexes; it does not drop existing tables.
6. The app seeds the original 15 sample questions only if the `questions` table is empty.
7. Promote an existing user to admin using the SQL statement in README if needed.
8. All users must authenticate again. `connect-pg-simple` sessions are not compatible with Spring Session JDBC.

Password and security-answer BCrypt hashes are compatible. Audit and recovery-throttle records are retained. The Java app writes new sessions to Spring Session's `SPRING_SESSION` and `SPRING_SESSION_ATTRIBUTES` tables.
