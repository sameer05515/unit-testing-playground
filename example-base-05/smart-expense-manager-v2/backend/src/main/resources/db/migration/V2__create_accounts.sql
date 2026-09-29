CREATE TABLE accounts (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL,
    name VARCHAR(100) NOT NULL,
    account_type VARCHAR(30) NOT NULL,
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    opening_balance NUMERIC(19, 2) NOT NULL DEFAULT 0,
    notes VARCHAR(500),
    archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_accounts_user FOREIGN KEY (user_id)
        REFERENCES app_users(id) ON DELETE CASCADE,
    CONSTRAINT ck_accounts_type CHECK (
        account_type IN ('CASH', 'BANK', 'WALLET', 'CREDIT_CARD', 'INVESTMENT')
    ),
    CONSTRAINT ck_accounts_currency CHECK (currency ~ '^[A-Z]{3}$')
);

CREATE INDEX idx_accounts_user_active ON accounts(user_id, archived);

CREATE UNIQUE INDEX uk_accounts_user_name_active ON accounts(user_id, lower(name)) WHERE archived = FALSE;
