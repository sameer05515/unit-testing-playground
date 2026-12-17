-- Align the PostgreSQL column type with Account.currency (String, length = 3).
-- V2 is intentionally left unchanged because Flyway records its checksum
-- after execution. This forward-only migration is safe for existing databases.
ALTER TABLE accounts
    ALTER COLUMN currency TYPE VARCHAR(3)
    USING BTRIM(currency);
