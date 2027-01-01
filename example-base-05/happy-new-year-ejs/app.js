const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  const name = (req.query.name || "Everyone").trim().slice(0, 40);
  res.render("index", { name });
});

app.listen(PORT, () => {
  console.log(`🎉 Happy New Year app running at http://localhost:${PORT}`);
});