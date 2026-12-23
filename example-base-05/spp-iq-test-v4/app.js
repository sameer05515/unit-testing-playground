require("dotenv").config();
const express = require("express");
const session = require("express-session");
const PgSession = require("connect-pg-simple")(session);
const bcrypt = require("bcryptjs");
const path = require("path");
const pool = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.use(session({
  store: new PgSession({
    pool,
    tableName: "user_sessions",
    createTableIfMissing: true
  }),
  secret: process.env.SESSION_SECRET || "development-only-change-this-secret",
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 1000 * 60 * 60 * 8
  }
}));

// Refresh the role from PostgreSQL on every authenticated request.
// This makes role changes (e.g. promoting a user to admin) visible without
// requiring the user to clear cookies or rely on a stale session snapshot.
app.use(async (req, res, next) => {
  try {
    if (req.session.user && req.session.user.id) {
      const result = await pool.query(
        "SELECT id, name, email, role FROM users WHERE id = $1",
        [req.session.user.id]
      );
      if (result.rowCount) {
        req.session.user = safeUser(result.rows[0]);
      } else {
        delete req.session.user;
      }
    }
    res.locals.user = req.session.user || null;
    res.locals.currentPath = req.path;
    next();
  } catch (err) {
    next(err);
  }
});

function requireAuth(req, res, next) {
  if (!req.session.user) return res.redirect("/login");
  next();
}
function safeUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role || "user" };
}
function requireAdmin(req, res, next) {
  if (!req.session.user) return res.redirect("/login");
  if (req.session.user.role !== "admin") return res.status(403).send("Forbidden: administrator access required.");
  next();
}
function validateQuestion(body) {
  const prompt = (body.prompt || "").trim();
  const options = ["A", "B", "C", "D"].map(k => (body["option_" + k.toLowerCase()] || "").trim());
  const correct = (body.correct_option || "").toUpperCase();
  const difficulty = (body.difficulty || "").toLowerCase();
  const category = (body.category || "").trim();
  const explanation = (body.explanation || "").trim();
  if (prompt.length < 8 || options.some(x => !x) || !["A","B","C","D"].includes(correct)
      || !["easy","medium","hard"].includes(difficulty) || !category || !explanation) {
    return { error: "Please complete the question, all four options, correct answer, difficulty, category and explanation." };
  }
  return { values: [prompt, ...options, correct, explanation, difficulty, category] };
}

app.get("/", (req, res) => res.redirect(req.session.user ? "/dashboard" : "/login"));

app.get("/register", (req, res) => res.render("register", { error: null }));
app.post("/register", async (req, res, next) => {
  try {
    const name = (req.body.name || "").trim();
    const email = (req.body.email || "").trim().toLowerCase();
    const password = req.body.password || "";
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
      return res.status(400).render("register", { error: "Name, valid email and password (minimum 8 characters) are required." });
    }
    const existing = await pool.query("SELECT id FROM users WHERE email=$1", [email]);
    if (existing.rowCount) return res.status(409).render("register", { error: "This email is already registered. Please log in." });

    const hash = await bcrypt.hash(password, 12);
    const result = await pool.query(
      "INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) RETURNING id,name,email",
      [name, email, hash]
    );
    req.session.regenerate(err => {
      if (err) return next(err);
      req.session.user = safeUser(result.rows[0]);
      res.redirect("/dashboard");
    });
  } catch (err) { next(err); }
});

app.get("/login", (req, res) => res.render("login", { error: null, message: req.query.message || "" }));
app.post("/login", async (req, res, next) => {
  try {
    const email = (req.body.email || "").trim().toLowerCase();
    const result = await pool.query("SELECT * FROM users WHERE email=$1", [email]);
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(req.body.password || "", user.password_hash))) {
      return res.status(401).render("login", { error: "Invalid email or password." });
    }
    req.session.regenerate(err => {
      if (err) return next(err);
      req.session.user = safeUser(user);
      res.redirect("/dashboard");
    });
  } catch (err) { next(err); }
});
app.post("/logout", requireAuth, (req, res) => req.session.destroy(() => res.redirect("/login")));

app.get("/dashboard", requireAuth, async (req, res, next) => {
  try {
    const uid = req.session.user.id;
    const summaryResult = await pool.query(`
      SELECT COUNT(*)::int AS attempts,
      COALESCE(ROUND(AVG(score * 100.0 / total_questions),1),0) AS avg_percent,
      COALESCE(MAX(score * 100.0 / total_questions),0) AS best_percent,
      COALESCE(SUM(total_questions),0)::int AS questions_seen
      FROM attempts WHERE user_id=$1`, [uid]);
    const recentResult = await pool.query(
      "SELECT * FROM attempts WHERE user_id=$1 ORDER BY created_at DESC LIMIT 8", [uid]);
    const difficultyResult = await pool.query(`
      SELECT difficulty, COUNT(*)::int AS attempts,
      ROUND(AVG(score * 100.0 / total_questions),1) AS avg_percent
      FROM attempts WHERE user_id=$1 GROUP BY difficulty
      ORDER BY CASE difficulty WHEN 'easy' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END`, [uid]);
    const trendResult = await pool.query(`
      SELECT TO_CHAR(DATE(created_at),'YYYY-MM-DD') AS day,
      ROUND(AVG(score * 100.0 / total_questions),1) AS percent
      FROM attempts WHERE user_id=$1 GROUP BY DATE(created_at)
      ORDER BY DATE(created_at) DESC LIMIT 7`, [uid]);
    const categoryResult = await pool.query(`
      SELECT q.category,
      COUNT(*) FILTER (WHERE aq.is_correct)::int AS correct,
      COUNT(*)::int AS total,
      ROUND(100.0 * COUNT(*) FILTER (WHERE aq.is_correct) / NULLIF(COUNT(*),0),1) AS accuracy
      FROM attempt_questions aq
      JOIN attempts a ON a.id=aq.attempt_id
      JOIN questions q ON q.id=aq.question_id
      WHERE a.user_id=$1 GROUP BY q.category ORDER BY accuracy DESC`, [uid]);

    res.render("dashboard", {
      summary: summaryResult.rows[0],
      recent: recentResult.rows,
      byDifficulty: difficultyResult.rows,
      trend: trendResult.rows.reverse(),
      category: categoryResult.rows
    });
  } catch (err) { next(err); }
});

app.get("/quiz/setup", requireAuth, (req, res) => res.render("setup", { error: null }));
app.post("/quiz/start", requireAuth, async (req, res, next) => {
  try {
    const difficulty = req.body.difficulty;
    const count = Math.min(20, Math.max(5, Number(req.body.count) || 10));
    if (!["easy", "medium", "hard"].includes(difficulty)) {
      return res.status(400).render("setup", { error: "Select a valid difficulty." });
    }
    const questionResult = await pool.query(
      "SELECT id, prompt, option_a, option_b, option_c, option_d, category FROM questions WHERE difficulty=$1 AND is_active=TRUE ORDER BY RANDOM() LIMIT $2",
      [difficulty, count]
    );
    const questions = questionResult.rows;
    if (questions.length < 5) {
      return res.status(400).render("setup", { error: "Not enough questions for this level yet. Add at least five questions." });
    }
    const attemptResult = await pool.query(
      "INSERT INTO attempts(user_id,difficulty,total_questions) VALUES($1,$2,$3) RETURNING id",
      [req.session.user.id, difficulty, questions.length]
    );
    req.session.activeAttempt = {
      id: attemptResult.rows[0].id,
      questionIds: questions.map(q => q.id),
      startedAt: Date.now()
    };
    res.redirect("/quiz");
  } catch (err) { next(err); }
});

app.get("/quiz", requireAuth, async (req, res, next) => {
  try {
    const active = req.session.activeAttempt;
    if (!active) return res.redirect("/quiz/setup");
    const result = await pool.query(
      "SELECT id,prompt,option_a,option_b,option_c,option_d,category FROM questions WHERE id=ANY($1::bigint[])",
      [active.questionIds]
    );
    const byId = new Map(result.rows.map(q => [String(q.id), q]));
    const questions = active.questionIds.map(id => byId.get(String(id))).filter(Boolean);
    const attempt = await pool.query("SELECT difficulty FROM attempts WHERE id=$1 AND user_id=$2",
      [active.id, req.session.user.id]);
    if (!attempt.rowCount || !questions.length) return res.redirect("/quiz/setup");
    res.render("quiz", { questions, difficulty: attempt.rows[0].difficulty });
  } catch (err) { next(err); }
});

app.post("/quiz/submit", requireAuth, async (req, res, next) => {
  const active = req.session.activeAttempt;
  if (!active) return res.redirect("/dashboard");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const attemptCheck = await client.query(
      "SELECT id FROM attempts WHERE id=$1 AND user_id=$2 FOR UPDATE",
      [active.id, req.session.user.id]
    );
    if (!attemptCheck.rowCount) {
      await client.query("ROLLBACK");
      delete req.session.activeAttempt;
      return res.redirect("/dashboard");
    }

    const answers = req.body.answers || {};
    const questionResult = await client.query(
      "SELECT id,prompt,correct_option,explanation FROM questions WHERE id=ANY($1::bigint[])",
      [active.questionIds]
    );
    const questionMap = new Map(questionResult.rows.map(q => [String(q.id), q]));
    const results = [];
    let score = 0;
    for (const id of active.questionIds) {
      const q = questionMap.get(String(id));
      if (!q) continue;
      const selected = String(answers[id] || "").toUpperCase();
      const validSelected = ["A","B","C","D"].includes(selected) ? selected : null;
      const correct = validSelected === q.correct_option;
      if (correct) score++;
      await client.query(
        `INSERT INTO attempt_questions(attempt_id,question_id,selected_option,is_correct)
         VALUES($1,$2,$3,$4) ON CONFLICT (attempt_id,question_id) DO NOTHING`,
        [active.id, id, validSelected, correct]
      );
      results.push({
        prompt: q.prompt,
        selected: validSelected,
        correctOption: q.correct_option,
        explanation: q.explanation,
        isCorrect: correct
      });
    }
    await client.query(
      "UPDATE attempts SET score=$1,duration_seconds=$2 WHERE id=$3",
      [score, Math.max(0, Math.round((Date.now() - active.startedAt) / 1000)), active.id]
    );
    await client.query("COMMIT");
    delete req.session.activeAttempt;
    res.render("result", {
      score, total: results.length, results,
      percent: Math.round(score * 100 / results.length)
    });
  } catch (err) {
    await client.query("ROLLBACK");
    next(err);
  } finally {
    client.release();
  }
});

app.get("/history", requireAuth, async (req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT * FROM attempts WHERE user_id=$1 ORDER BY created_at DESC",
      [req.session.user.id]
    );
    res.render("history", { attempts: result.rows });
  } catch (err) { next(err); }
});



// -------------------- ACCOUNT SECURITY QUESTIONS --------------------
const SECURITY_QUESTIONS = [
  "What was the name of your first school?",
  "What was the name of your childhood best friend?",
  "What was the name of the first city you lived in?",
  "What was your childhood nickname?",
  "What is the first name of your oldest cousin?",
  "What was the name of your first pet?"
];

app.get("/security-questions", requireAuth, async (req, res, next) => {
  try {
    const result = await pool.query("SELECT COUNT(*)::int AS count FROM user_security_answers WHERE user_id=$1", [req.session.user.id]);
    res.render("security-questions", { questions: SECURITY_QUESTIONS, configured: result.rows[0].count >= 3, error: null, message: req.query.message || "" });
  } catch (err) { next(err); }
});

app.post("/security-questions", requireAuth, async (req, res, next) => {
  const ids = ["1","2","3"];
  const selected = ids.map(i => req.body["question_" + i]);
  const answers = ids.map(i => (req.body["answer_" + i] || "").trim().toLowerCase());
  if (new Set(selected).size !== 3 || selected.some(x => !x || !SECURITY_QUESTIONS[Number(x)-1]) || answers.some(x => x.length < 2)) {
    return res.status(400).render("security-questions", { questions: SECURITY_QUESTIONS, configured: false, error: "Choose three different questions and provide all answers (at least 2 characters).", message: "" });
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM user_security_answers WHERE user_id=$1", [req.session.user.id]);
    for (let i=0; i<3; i++) {
      const hash = await bcrypt.hash(answers[i], 12);
      await client.query("INSERT INTO user_security_answers(user_id, question_id, answer_hash) VALUES($1,$2,$3)", [req.session.user.id, Number(selected[i]), hash]);
    }
    await client.query("COMMIT");
    res.redirect("/security-questions?message=" + encodeURIComponent("Security questions saved."));
  } catch (err) {
    await client.query("ROLLBACK"); next(err);
  } finally { client.release(); }
});

// -------------------- PASSWORD RECOVERY --------------------
app.get("/forgot-password", (req, res) => res.render("forgot-password", { error: null, email: "" }));

app.post("/forgot-password", async (req, res, next) => {
  try {
    const email = (req.body.email || "").trim().toLowerCase();
    const user = await pool.query("SELECT id FROM users WHERE email=$1", [email]);
    if (!user.rowCount) return res.status(400).render("forgot-password", { error: "Account not found.", email });
    const result = await pool.query(
      "SELECT question_id FROM user_security_answers WHERE user_id=$1 ORDER BY question_id",
      [user.rows[0].id]
    );
    if (result.rowCount !== 3) return res.status(400).render("forgot-password", { error: "Security questions are not configured for this account. Contact an administrator.", email });
    req.session.passwordRecoveryUserId = user.rows[0].id;
    res.redirect("/forgot-password/verify");
  } catch (err) { next(err); }
});

app.get("/forgot-password/verify", async (req, res, next) => {
  try {
    if (!req.session.passwordRecoveryUserId) return res.redirect("/forgot-password");
    const result = await pool.query(
      `SELECT s.question_id, q.question_text
       FROM user_security_answers s JOIN security_question_catalog q ON q.id=s.question_id
       WHERE s.user_id=$1 ORDER BY s.question_id`,
      [req.session.passwordRecoveryUserId]
    );
    if (result.rowCount !== 3) return res.redirect("/forgot-password");
    res.render("forgot-password-verify", { questions: result.rows, error: null });
  } catch (err) { next(err); }
});

app.post("/forgot-password/verify", async (req, res, next) => {
  try {
    const uid = req.session.passwordRecoveryUserId;
    if (!uid) return res.redirect("/forgot-password");
    const result = await pool.query("SELECT question_id, answer_hash FROM user_security_answers WHERE user_id=$1", [uid]);
    let valid = result.rowCount === 3;
    for (const row of result.rows) {
      const answer = (req.body["answer_" + row.question_id] || "").trim().toLowerCase();
      if (!answer || !(await bcrypt.compare(answer, row.answer_hash))) valid = false;
    }
    if (!valid) return res.status(400).render("forgot-password-verify", {
      questions: (await pool.query(
        `SELECT s.question_id, q.question_text FROM user_security_answers s
         JOIN security_question_catalog q ON q.id=s.question_id WHERE s.user_id=$1 ORDER BY s.question_id`, [uid]
      )).rows,
      error: "One or more answers are incorrect."
    });
    req.session.passwordRecoveryVerified = true;
    res.redirect("/forgot-password/reset");
  } catch (err) { next(err); }
});

app.get("/forgot-password/reset", (req, res) => {
  if (!req.session.passwordRecoveryUserId || !req.session.passwordRecoveryVerified) return res.redirect("/forgot-password");
  res.render("forgot-password-reset", { error: null });
});

app.post("/forgot-password/reset", async (req, res, next) => {
  try {
    if (!req.session.passwordRecoveryUserId || !req.session.passwordRecoveryVerified) return res.redirect("/forgot-password");
    const password = req.body.password || "";
    if (password.length < 8 || password !== req.body.confirm_password) {
      return res.status(400).render("forgot-password-reset", { error: "Passwords must match and contain at least 8 characters." });
    }
    const hash = await bcrypt.hash(password, 12);
    await pool.query("UPDATE users SET password_hash=$1 WHERE id=$2", [hash, req.session.passwordRecoveryUserId]);
    delete req.session.passwordRecoveryUserId;
    delete req.session.passwordRecoveryVerified;
    res.redirect("/login?message=" + encodeURIComponent("Password reset successful. Please log in."));
  } catch (err) { next(err); }
});

// -------------------- ADMIN: USER MANAGEMENT --------------------
app.get("/admin/users", requireAdmin, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.role, u.created_at,
       (SELECT COUNT(*)::int FROM user_security_answers s WHERE s.user_id=u.id) AS security_questions_count
       FROM users u ORDER BY u.created_at DESC`
    );
    res.render("admin-users", { users: result.rows, message: req.query.message || "" });
  } catch (err) { next(err); }
});

app.post("/admin/users/:id/role", requireAdmin, async (req, res, next) => {
  try {
    const targetId = Number(req.params.id);
    const role = req.body.role;
    if (!Number.isSafeInteger(targetId) || !["admin","user"].includes(role)) return res.status(400).send("Invalid request.");
    if (targetId === Number(req.session.user.id)) return res.status(400).send("You cannot change your own role.");
    const result = await pool.query("UPDATE users SET role=$1 WHERE id=$2 RETURNING id", [role, targetId]);
    if (!result.rowCount) return res.status(404).send("User not found.");
    res.redirect("/admin/users?message=" + encodeURIComponent("User role updated."));
  } catch (err) { next(err); }
});

app.post("/admin/users/:id/reset-password", requireAdmin, async (req, res, next) => {
  try {
    const targetId = Number(req.params.id);
    const password = req.body.password || "";
    if (!Number.isSafeInteger(targetId) || password.length < 8) return res.status(400).send("Password must contain at least 8 characters.");
    const hash = await bcrypt.hash(password, 12);
    const result = await pool.query("UPDATE users SET password_hash=$1 WHERE id=$2 RETURNING id", [hash, targetId]);
    if (!result.rowCount) return res.status(404).send("User not found.");
    // Revoke all sessions for this user after an administrator password reset.
    await pool.query("DELETE FROM user_sessions WHERE sess::jsonb->'user'->>'id'=$1", [String(targetId)]).catch(() => {});
    res.redirect("/admin/users?message=" + encodeURIComponent("Password reset. Share the new password securely with the user."));
  } catch (err) { next(err); }
});


// -------------------- ADMIN: QUESTION BANK --------------------
app.get("/admin/questions", requireAdmin, async (req, res, next) => {
  try {
    const difficulty = ["easy", "medium", "hard"].includes(req.query.difficulty) ? req.query.difficulty : "";
    const search = (req.query.search || "").trim();
    const result = await pool.query(`
      SELECT id, prompt, difficulty, category, correct_option, is_active, created_at
      FROM questions
      WHERE ($1 = '' OR difficulty = $1)
        AND ($2 = '' OR prompt ILIKE '%' || $2 || '%' OR category ILIKE '%' || $2 || '%')
      ORDER BY id DESC`, [difficulty, search]);
    res.render("admin-questions", { questions: result.rows, difficulty, search, message: req.query.message || "" });
  } catch (err) { next(err); }
});

app.get("/admin/questions/new", requireAdmin, (req, res) => {
  res.render("admin-question-form", { question: null, error: null, pageTitle: "Create question" });
});

app.post("/admin/questions", requireAdmin, async (req, res, next) => {
  try {
    const validated = validateQuestion(req.body);
    if (validated.error) return res.status(400).render("admin-question-form", { question: req.body, error: validated.error, pageTitle: "Create question" });
    const v = validated.values;
    await pool.query(
      `INSERT INTO questions
       (prompt, option_a, option_b, option_c, option_d, correct_option, explanation, difficulty, category)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      v
    );
    res.redirect("/admin/questions?message=" + encodeURIComponent("Question created successfully."));
  } catch (err) { next(err); }
});

app.get("/admin/questions/:id/edit", requireAdmin, async (req, res, next) => {
  try {
    const result = await pool.query("SELECT * FROM questions WHERE id=$1", [req.params.id]);
    if (!result.rowCount) return res.status(404).send("Question not found.");
    res.render("admin-question-form", { question: result.rows[0], error: null, pageTitle: "Edit question" });
  } catch (err) { next(err); }
});

app.post("/admin/questions/:id", requireAdmin, async (req, res, next) => {
  try {
    const validated = validateQuestion(req.body);
    if (validated.error) return res.status(400).render("admin-question-form", { question: { ...req.body, id: req.params.id }, error: validated.error, pageTitle: "Edit question" });
    const v = validated.values;
    const result = await pool.query(
      `UPDATE questions SET prompt=$1, option_a=$2, option_b=$3, option_c=$4, option_d=$5,
       correct_option=$6, explanation=$7, difficulty=$8, category=$9
       WHERE id=$10`,
      [...v, req.params.id]
    );
    if (!result.rowCount) return res.status(404).send("Question not found.");
    res.redirect("/admin/questions?message=" + encodeURIComponent("Question updated successfully."));
  } catch (err) { next(err); }
});

// Soft-delete: historical attempts keep their question references intact.
app.post("/admin/questions/:id/toggle", requireAdmin, async (req, res, next) => {
  try {
    await pool.query("UPDATE questions SET is_active = NOT is_active WHERE id=$1", [req.params.id]);
    res.redirect("/admin/questions?message=" + encodeURIComponent("Question status updated."));
  } catch (err) { next(err); }
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send("Something went wrong. Check the server console for details.");
});

async function start() {
  await pool.query("SELECT 1");
  app.listen(PORT, () => console.log(`SPP IQ Test v2.1 running at http://localhost:${PORT}`));
}
start().catch(err => {
  console.error("Could not connect to PostgreSQL. Check DATABASE_URL and database status.", err.message);
  process.exit(1);
});
