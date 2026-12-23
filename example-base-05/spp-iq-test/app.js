const express = require("express");
const session = require("express-session");
const questions = require("./data/questions");

const app = express();
app.set("view engine", "ejs");
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));
app.use(session({
  secret: process.env.SESSION_SECRET || "change-this-development-secret",
  resave: false,
  saveUninitialized: false
}));

app.get("/", (req, res) => res.render("index"));

app.post("/start", (req, res) => {
  req.session.startTime = Date.now();
  res.redirect("/quiz");
});

app.get("/quiz", (req, res) => {
  if (!req.session.startTime) return res.redirect("/");
  res.render("quiz", { questions });
});

app.post("/submit", (req, res) => {
  if (!req.session.startTime) return res.redirect("/");
  const answers = req.body.answers || {};
  const results = questions.map(q => {
    const selectedAnswer = answers[q.id] === undefined ? -1 : Number(answers[q.id]);
    return { ...q, selectedAnswer, isCorrect: selectedAnswer === q.answer };
  });
  const score = results.filter(r => r.isCorrect).length;
  req.session.startTime = null;
  res.render("result", { score, total: questions.length, results });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`SPP IQ Test running at http://localhost:${PORT}`));