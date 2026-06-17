const express = require("express");
const pool = require("../db");

const router = express.Router();

// Public: sirf approved recipes
router.get("/", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM recipes WHERE status = 'approved' ORDER BY id DESC"
    );

    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// User recipe submit karega, pending rahegi
router.post("/submit", async (req, res) => {
  try {
    const { name, category, image, shortdesc, ingredients, method } = req.body;

    const result = await pool.query(
      `INSERT INTO recipes 
      (name, category, image, shortdesc, ingredients, method, status)
      VALUES ($1, $2, $3, $4, $5, $6, 'pending')
      RETURNING *`,
      [name, category, image, shortdesc, ingredients, method]
    );

    res.json({
      message: "Recipe submitted. Admin approval ke baad show hogi.",
      recipe: result.rows[0],
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;