# Local development (Windows PowerShell)

Open three terminals from the repository root.

## Terminal 1 — PostgreSQL

```powershell
docker compose -f infrastructure/docker-compose.yml up -d
docker ps
```

## Terminal 2 — Backend

Install JDK 21 and Maven 3.9+ first.

```powershell
cd backend
mvn spring-boot:run
```

Check:

```powershell
Invoke-RestMethod http://localhost:8080/api/actuator/health
```

## Terminal 3 — Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Quick API smoke test

Register a personal profile:

```powershell
$registerBody = @{
  fullName = "Prem"
  email = "prem@example.com"
  password = "ChangeThisPassword123"
} | ConvertTo-Json

$auth = Invoke-RestMethod `
  -Method Post `
  -Uri http://localhost:8080/api/v1/auth/register `
  -ContentType "application/json" `
  -Body $registerBody

$token = $auth.accessToken
```

Create an account:

```powershell
$accountBody = @{
  name = "Primary Savings"
  accountType = "BANK"
  currency = "INR"
  openingBalance = 25000.00
  notes = "Main savings account"
} | ConvertTo-Json

Invoke-RestMethod `
  -Method Post `
  -Uri http://localhost:8080/api/v1/accounts `
  -Headers @{ Authorization = "Bearer $token" } `
  -ContentType "application/json" `
  -Body $accountBody
```

List accounts:

```powershell
Invoke-RestMethod `
  -Method Get `
  -Uri http://localhost:8080/api/v1/accounts `
  -Headers @{ Authorization = "Bearer $token" }
```

Use a unique email for each registration test. This smoke test is for local development only.


## Phase 4/5 smoke checks

After the backend starts, sign in and call `GET /api/v1/categories` to create starter categories, then create an account transaction from the UI. Check `GET /api/v1/dashboard/summary` and `GET /api/v1/reports/summary?from=2026-12-01&to=2026-12-31`. Flyway should apply V4 and V5 automatically.
