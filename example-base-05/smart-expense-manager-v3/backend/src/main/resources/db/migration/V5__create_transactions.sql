CREATE TABLE transactions (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES app_users(id),
    type VARCHAR(20) NOT NULL CHECK (type IN ('INCOME', 'EXPENSE', 'TRANSFER')),
    amount NUMERIC(19, 2) NOT NULL CHECK (amount > 0),
    currency VARCHAR(3) NOT NULL,
    account_id UUID NOT NULL REFERENCES accounts(id),
    destination_account_id UUID REFERENCES accounts(id),
    category_id UUID REFERENCES categories(id),
    transaction_date DATE NOT NULL,
    description VARCHAR(150) NOT NULL,
    notes VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    CONSTRAINT chk_transaction_accounts CHECK (destination_account_id IS NULL OR destination_account_id <> account_id),
    CONSTRAINT chk_transfer_destination CHECK ((type = 'TRANSFER' AND destination_account_id IS NOT NULL AND category_id IS NULL) OR (type <> 'TRANSFER' AND destination_account_id IS NULL AND category_id IS NOT NULL))
);

CREATE INDEX idx_transactions_user_date ON transactions(user_id, transaction_date DESC);
CREATE INDEX idx_transactions_account ON transactions(account_id);
CREATE INDEX idx_transactions_destination_account ON transactions(destination_account_id);
CREATE INDEX idx_transactions_category ON transactions(category_id);
