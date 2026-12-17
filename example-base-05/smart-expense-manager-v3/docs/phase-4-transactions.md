# Phase 4 — Categories and Transaction Management

## Features
- User-scoped income and expense categories with create, update, list, and soft archive.
- Starter categories are created lazily on the first unfiltered category-list request.
- Transactions support `INCOME`, `EXPENSE`, and `TRANSFER`.
- Create, list, update, delete, and filters by type, account, category, and date range.
- Income/expense transactions require a category whose type matches the transaction type. Transfers do not have a category and require a different destination account with the same currency.
- Account current balance is derived from opening balance plus income minus expenses and outgoing transfers plus incoming transfers. No mutable balance column is maintained, so editing/deleting a transaction recalculates balances automatically.

## Endpoints
- `/api/v1/categories` (GET, POST), `/api/v1/categories/{id}` (PUT, DELETE)
- `/api/v1/transactions` (GET, POST), `/api/v1/transactions/{id}` (PUT, DELETE)

## Migration
`V4__create_categories.sql` creates category records and active-name uniqueness. `V5__create_transactions.sql` creates transactions, checks, foreign keys, and indexes.
