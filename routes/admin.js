const express = require("express");
const jwt = require("jsonwebtoken");
const pool = require("../db");

const router = express.Router();

function auth(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Token missing" });
  }

  try {
    jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: "Invalid token" });
  }
}

// Admin login
router.post("/login", (req, res) => {
  const { email, password } = req.body;

  if (
    email === process.env.ADMIN_EMAIL &&
    password === process.env.ADMIN_PASSWORD
  ) {
    const token = jwt.sign({ role: "admin" }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    return res.json({ token });
  }

  res.status(401).json({ message: "Wrong email or password" });
});

// Admin: all recipes, pending + approved
router.get("/recipes", auth, async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM recipes ORDER BY id DESC");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin add recipe direct approved
router.post("/recipes", auth, async (req, res) => {
  try {
    const { name, category, image, shortdesc, ingredients, method } = req.body;

    const result = await pool.query(
      `INSERT INTO recipes 
      (name, category, image, shortdesc, ingredients, method, status)
      VALUES ($1, $2, $3, $4, $5, $6, 'approved')
      RETURNING *`,
      [name, category, image, shortdesc, ingredients, method]
    );

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin edit recipe
router.put("/recipes/:id", auth, async (req, res) => {
  try {
    const { name, category, image, shortdesc, ingredients, method } = req.body;

    const result = await pool.query(
      `UPDATE recipes 
       SET name=$1, category=$2, image=$3, shortdesc=$4, ingredients=$5, method=$6
       WHERE id=$7
       RETURNING *`,
      [name, category, image, shortdesc, ingredients, method, req.params.id]
    );

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin approve recipe
router.put("/recipes/:id/approve", auth, async (req, res) => {
  try {
    const result = await pool.query(
      "UPDATE recipes SET status='approved' WHERE id=$1 RETURNING *",
      [req.params.id]
    );

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin delete recipe
router.delete("/recipes/:id", auth, async (req, res) => {
  try {
    await pool.query("DELETE FROM recipes WHERE id=$1", [req.params.id]);
    res.json({ message: "Recipe deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;