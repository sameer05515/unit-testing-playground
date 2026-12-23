# SPP IQ Test v2.1 — PostgreSQL edition

## Requirements
- Node.js 18+
- PostgreSQL 14+ (local installation or Docker)

## 1. Create database
Using pgAdmin Query Tool or psql, run:
```sql
CREATE DATABASE spp_iq_test;
```

## 2. Configure environment
Copy `.env.example` to `.env` and update `DATABASE_URL` with your PostgreSQL username and password.
Set a long random `SESSION_SECRET`.

Example:
`DATABASE_URL=postgresql://postgres:your_password@localhost:5432/spp_iq_test`

## 3. Install and initialize
```bash
npm install
npm run db:init
```
The initialization command creates tables and inserts the 15 sample questions if the question table is empty.

## 4. Start
```bash
npm run dev
```
Open http://localhost:3000

## Features
- Registration/login with bcrypt password hashing
- PostgreSQL persistence for users, question bank, attempts and answers
- PostgreSQL-backed session storage
- Random question selection per attempt
- Easy / Medium / Hard difficulty
- 5, 10, 15 or 20 question test configuration
- Dashboard analytics by difficulty and question category
- Attempt history, answer review and explanations

## Notes
- `better-sqlite3` and all SQLite dependencies have been removed.
- This is an informal reasoning practice tool, not a standardized or clinically validated IQ test.
- Before public deployment, add CSRF protection, rate limiting, email verification, password reset, HTTPS and secure production configuration.
