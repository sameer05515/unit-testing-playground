# Phase 3 — Account management

## Account types

- `CASH`
- `BANK`
- `WALLET`
- `CREDIT_CARD`
- `INVESTMENT`

## Data model

Each account belongs to one `app_users` record. The authenticated principal's UUID is used by the service layer for all reads and writes. A client cannot submit or override `userId`.

## API

- `GET /v1/accounts`
- `GET /v1/accounts/{accountId}`
- `POST /v1/accounts`
- `PUT /v1/accounts/{accountId}`
- `DELETE /v1/accounts/{accountId}` (archives the account)

## Design decisions

- Money uses PostgreSQL `NUMERIC(19,2)` and Java `BigDecimal`.
- Currency is a 3-character uppercase ISO-style code.
- Account deletion is soft deletion (`archived = true`) to preserve future transaction history.
- Active account names are unique per user (case-insensitive partial unique index).
- Current balance is derived from the opening balance and all posted income, expense, and transfer transactions. No independently mutable balance column is stored; edits and deletions automatically flow through the calculation.
