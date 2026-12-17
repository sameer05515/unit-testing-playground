# Smart Expense Manager

A personal finance management application built with React + TypeScript, Spring Boot, and PostgreSQL.

## Architecture

This project starts as a **modular monolith**. Each business capability owns its API, service, repository, DTOs, and persistence model.

## Repository layout

```text
smart-expense-manager/
├── frontend/          # React + TypeScript + Vite
├── backend/           # Spring Boot REST API
├── infrastructure/    # Local infrastructure (Docker Compose)
└── docs/              # Architecture and development notes
```

## Prerequisites

- JDK 21
- Node.js 22.12+ and npm
- Docker Desktop
- Git

## 1. Start PostgreSQL

From the repository root:

```powershell
docker compose -f infrastructure/docker-compose.yml up -d
```

The local development database is available at `localhost:5432`.

> The credentials in `docker-compose.yml` are for local development only. Replace them with secrets before deploying anywhere.

## 2. Start the backend

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

The API base path is `/api`. This starter does not include the Maven Wrapper JAR; use an installed Maven 3.9+ command. Health endpoint:

`http://localhost:8080/api/actuator/health`

To add the Maven Wrapper later, run `mvn wrapper:wrapper` from the backend directory.

## 3. Start the frontend

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Configuration

Backend environment variables:

- `DB_URL` (default: `jdbc:postgresql://localhost:5432/expense_manager`)
- `DB_USERNAME` (default: `expense_user`)
- `DB_PASSWORD` (default: `expense_password`)

Frontend API calls should use the relative `/api` path; Vite proxies it to `http://localhost:8080`.

## Next milestones

1. Database design and Flyway migrations
2. Account and category modules
3. Transaction module
4. Dashboard and reports
5. Budgets and savings goals
6. Authentication and security hardening
7. Tests, containerization, and deployment
