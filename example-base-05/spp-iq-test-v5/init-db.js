require("dotenv").config();
const fs = require("fs");
const path = require("path");
const pool = require("./db");
const questions = require("./data/questions");

async function main() {
  const client = await pool.connect();
  try {
    const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
    await client.query(schema);

    const existing = await client.query("SELECT COUNT(*)::int AS count FROM questions");
    if (existing.rows[0].count === 0) {
      for (const q of questions) {
        await client.query(
          `INSERT INTO questions
           (prompt, option_a, option_b, option_c, option_d, correct_option, explanation, difficulty, category)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          [q.prompt, q.a, q.b, q.c, q.d, q.correct, q.explanation, q.difficulty, q.category]
        );
      }
      console.log(`Seeded ${questions.length} questions.`);
    } else {
      console.log(`Question bank already contains ${existing.rows[0].count} questions; seed skipped.`);
    }
    console.log("Database schema is ready.");
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch(async err => {
  console.error("Database initialization failed:", err.message);
  await pool.end();
  process.exit(1);
});
