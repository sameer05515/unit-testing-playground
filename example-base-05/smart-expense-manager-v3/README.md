# Smart Expense Manager

Personal finance management starter built with React + TypeScript, Spring Boot, and PostgreSQL.

## Implemented

### Phase 1 — Project foundation
- React + TypeScript + Vite frontend
- Spring Boot modular-monolith backend
- PostgreSQL Docker Compose
- Flyway migrations
- Development API proxy

### Phase 2 — Authentication
- Registration and login
- BCrypt password hashing
- Short-lived signed JWT access tokens
- Opaque refresh tokens stored as SHA-256 hashes
- Refresh-token rotation and logout revocation
- Current-user endpoint (`GET /api/v1/auth/me`)
- Protected frontend routes and automatic access-token refresh

### Phase 3 — Account management
- Create, list, view, update, and archive accounts
- Account types: cash, bank, wallet, credit card, investment
- Currency and opening balance
- User ownership enforced in every account query
- Current balances are calculated from opening balances and posted transactions

### Phase 4 — Categories and transaction management
- Income and expense category CRUD (soft archive)
- Default categories are created the first time categories are requested
- Income, expense, and account-to-account transfer transactions
- Transaction create, list, update, delete, and filters (type, account, category, date range)
- Account balances recalculate from transactions; transfers debit the source and credit the destination
- Transfers require two different accounts with the same currency

### Phase 5 — Dashboard and analytics
- Current INR account balance, current-month income and expense, net cash flow
- Six-month income vs expense trend
- Current-month category-wise expense breakdown
- Date-range reports with monthly breakdown and category totals
- Dashboard and report totals exclude non-INR accounts to avoid mixing currencies

## Prerequisites

- JDK 21
- Maven 3.9+
- Node.js 22.12+ and npm
- Docker Desktop
- Git

## Run locally

### 1. Start PostgreSQL

From the repository root:

```powershell
docker compose -f infrastructure/docker-compose.yml up -d
```

### 2. Start backend

```powershell
cd backend
mvn spring-boot:run
```

API base path: `http://localhost:8080/api`

Health: `http://localhost:8080/api/actuator/health`

### 3. Start frontend

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Authentication API

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/v1/auth/register` | Public |
| POST | `/api/v1/auth/login` | Public |
| POST | `/api/v1/auth/refresh` | Public (refresh token required) |
| POST | `/api/v1/auth/logout` | Public (revokes supplied refresh token) |
| GET | `/api/v1/auth/me` | JWT required |

Register example:

```json
{
  "fullName": "Prem",
  "email": "prem@example.com",
  "password": "change-this-password"
}
```

## Account API

All account endpoints require `Authorization: Bearer <accessToken>`.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/accounts` | List active accounts |
| GET | `/api/v1/accounts/{id}` | Get one owned account |
| POST | `/api/v1/accounts` | Create account |
| PUT | `/api/v1/accounts/{id}` | Update account |
| DELETE | `/api/v1/accounts/{id}` | Archive account (soft delete) |

Create account example:

```json
{
  "name": "Primary Savings",
  "accountType": "BANK",
  "currency": "INR",
  "openingBalance": 25000.00,
  "notes": "Main savings account"
}
```

Supported `accountType` values: `CASH`, `BANK`, `WALLET`, `CREDIT_CARD`, `INVESTMENT`.

## Important security notes

- The included JWT secret and PostgreSQL password are **local-development defaults only**.
- Set a strong random `JWT_SECRET` (Base64-encoded, at least 32 bytes) and database credentials before deployment.
- This starter stores access and refresh tokens in browser `localStorage` for development simplicity. For production, prefer secure, HttpOnly, SameSite cookies for refresh tokens and review the complete XSS/CSRF threat model.
- Use HTTPS in every deployed environment.
- Account records are scoped to the authenticated user's UUID. This is still a personal-use application; registration currently allows a single personal profile per account, not organization or multi-tenant administration.

## Database migrations

Flyway scripts are in `backend/src/main/resources/db/migration`:

- `V1`: app users and refresh tokens
- `V2`: accounts

Hibernate schema auto-update is disabled (`ddl-auto: validate`).

## Phase 4 and 5 APIs

All endpoints below require `Authorization: Bearer <accessToken>`.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/categories` | List categories (creates starter defaults on first empty list) |
| POST | `/api/v1/categories` | Create category |
| PUT | `/api/v1/categories/{id}` | Update category |
| DELETE | `/api/v1/categories/{id}` | Archive category |
| GET | `/api/v1/transactions` | List transactions; supports `type`, `accountId`, `categoryId`, `from`, `to` filters |
| POST | `/api/v1/transactions` | Create income, expense, or transfer |
| PUT | `/api/v1/transactions/{id}` | Update transaction |
| DELETE | `/api/v1/transactions/{id}` | Delete transaction |
| GET | `/api/v1/dashboard/summary` | Current-month dashboard and six-month trend |
| GET | `/api/v1/reports/summary?from=YYYY-MM-DD&to=YYYY-MM-DD` | Date-range report |

Transaction request example (expense):

```json
{
  "type": "EXPENSE",
  "amount": 450.00,
  "accountId": "YOUR_ACCOUNT_UUID",
  "categoryId": "YOUR_EXPENSE_CATEGORY_UUID",
  "transactionDate": "2026-12-17",
  "description": "Groceries",
  "notes": "Weekly shopping"
}
```

Transfer request example:

```json
{
  "type": "TRANSFER",
  "amount": 1000.00,
  "accountId": "SOURCE_ACCOUNT_UUID",
  "destinationAccountId": "DESTINATION_ACCOUNT_UUID",
  "transactionDate": "2026-12-17",
  "description": "Move to savings"
}
```

Database migrations:
- `V1`: users and refresh tokens
- `V2`: accounts
- `V3`: change account currency from `CHAR(3)` to `VARCHAR(3)`
- `V4`: categories
- `V5`: transactions

Do not edit an already-applied migration. Add a new versioned migration for subsequent schema changes.

## SPP UI integration

The existing SPP UI package is not bundled or linked yet because its local filesystem path is not part of this project archive. Once you provide/confirm the sibling package path, add it with `npm install ../spp-ui` (adjust the path as needed).

See [`docs/local-development.md`](docs/local-development.md) for Windows PowerShell run commands and API smoke tests.

## Verification status for this archive

Static checks performed for this archive: Maven POM XML parsing, migration ordering/content review, frontend JSON parsing, and ZIP integrity. Full Maven compilation and frontend dependency installation/build could not be completed in the archive-generation environment. Run `mvn test` and `npm install && npm run build` locally. The ZIP also carries forward the previously corrected `import type` Axios import and the AccountsPage escaped-newline fix.
