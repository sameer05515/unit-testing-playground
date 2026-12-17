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
- Database-level constraints and indexes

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

## Next

Phase 4: categories and transaction management, with transaction-safe account balance updates.

## SPP UI integration

The existing SPP UI package is not bundled or linked yet because its local filesystem path is not part of this project archive. Once you provide/confirm the sibling package path, add it with `npm install ../spp-ui` (adjust the path as needed).

See [`docs/local-development.md`](docs/local-development.md) for Windows PowerShell run commands and API smoke tests.

## Verification status for this archive

The ZIP structure, frontend JSON configuration, and Maven POM XML were checked. Dependency installation and full application compilation were not completed in the archive-generation environment. Run `npm install` / `npm run build` and `mvn test` locally after starting PostgreSQL to verify against your machine's installed toolchain.
