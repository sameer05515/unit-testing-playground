# SPP IQ Test v3 — PostgreSQL + Admin Question Builder

## Features
- User registration/login with bcrypt password hashing
- PostgreSQL persistence for users, questions, attempts and answers
- PostgreSQL-backed sessions
- Random question selection by Easy / Medium / Hard
- Test history, result explanations and dashboard analytics
- **Admin Question Management:** create, edit, search, filter, activate/deactivate questions
- Question editor supports prompt, four options, correct answer, difficulty, category and explanation
- Soft deactivation preserves historical attempt references

## Requirements
- Node.js 18+
- PostgreSQL 14+

## 1. Create the database (if not already created)
```sql
CREATE DATABASE spp_iq_test;
```

## 2. Configure `.env`
Copy `.env.example` to `.env` and set your PostgreSQL password and a long random session secret:
```env
PORT=3000
SESSION_SECRET=replace-with-a-long-random-secret
DATABASE_URL=postgresql://expense_user:YOUR_PASSWORD@localhost:5432/spp_iq_test
DB_SSL=false
```
If the password contains URL-reserved characters (`@`, `#`, `%`, `/`, `:`), URL-encode the password portion.

## 3. Install and initialize / migrate
```bash
npm install
npm run db:init
```
The initializer creates missing tables and applies safe `role` and `is_active` column migrations to an existing v2 database. It inserts the 15 sample questions only if the question table is empty.

## 4. Promote your registered account to admin
First register through the app. Then run this SQL in pgAdmin Query Tool, replacing the email:
```sql
UPDATE users
SET role = 'admin'
WHERE email = 'your-email@example.com';
```
The app now refreshes the role from PostgreSQL on each request, so the **Question bank** navigation link appears automatically after the SQL update. If the page was already open, refresh the browser. You can also run the included `admin-setup.sql` after replacing the email.

## 5. Run
```bash
npm run dev
```
Open http://localhost:3000

## Admin module
The navigation header displays the application version as **v3.0**. Admin routes are protected by a database-backed role check.
- `/admin/questions` — question bank list, search and difficulty filter
- `/admin/questions/new` — create a question
- Edit an existing question
- Activate/deactivate questions (deactivated questions are excluded from new quizzes)
- Questions already used in attempts are not hard-deleted, so analytics/history remain valid.

## Important
This is an informal reasoning practice tool, not a standardized or clinically validated IQ assessment. Before public deployment, add CSRF protection, rate limiting, email verification, password reset, HTTPS and secure production configuration.


## v3.0.2 database compatibility fix
If an existing v2 database has a `questions` table without `created_at`, run:
```bash
npm run db:init
```
The schema migration now adds `questions.created_at` safely with `IF NOT EXISTS` and backfills existing rows using the current timestamp. No questions or attempts are deleted.


## v4.0 — User management and account recovery

### Database migration
Run:
```bash
npm run db:init
```
This creates `security_question_catalog` and `user_security_answers`. Existing accounts and quiz history are retained.

### Admin user management
- Open `/admin/users`.
- Promote/demote other users between `user` and `admin`.
- Set a new password for another user (minimum 8 characters).
- Admins cannot change their own role through this screen.
- Passwords are stored using bcrypt hashes.

### User security questions
- Login and open `/security-questions`.
- Select three different questions and enter answers.
- Answers are normalized to lowercase and stored as bcrypt hashes.
- Forgot password link is available on the login page.
- Recovery requires all three correct answers, then allows a new password.

### Security notes
Security-question recovery is a convenience feature and is weaker than email/OTP or passkeys because answers may be guessable. Use unique, non-obvious answers; do not reuse public information. Production deployment should add rate limiting, CSRF protection, recovery attempt throttling/temporary lockout, audit logging, email verification and secure password reset notifications. Admins should communicate a temporary password through a separate trusted channel.
