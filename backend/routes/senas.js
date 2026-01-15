const express = require("express");
const router = express.Router();
const db = require("../db");

/* ============================================================
   OBTENER TODAS LAS SEÑAS
============================================================ */
router.get("/", async (req, res) => {
  try {
    const result = await db.query("SELECT * FROM senas ORDER BY id");
    res.json(result.rows);
  } catch (error) {
    console.error("Error obteniendo señas:", error);
    res.status(500).json({ error: "Error en el servidor" });
  }
});

/* ============================================================
   OBTENER SEÑAS POR IDS (REFUERZO EXACTO)
============================================================ */
router.post("/por-ids", async (req, res) => {
  const { ids } = req.body;

  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({
      ok: false,
      error: "IDs requeridos",
    });
  }

  try {
    const result = await db.query(
      "SELECT * FROM senas WHERE id = ANY($1)",
      [ids]
    );

    return res.json({
      ok: true,
      senas: result.rows,
    });
  } catch (err) {
    console.error("Error obteniendo señas por IDs:", err);
    return res.status(500).json({ ok: false });
  }
});

module.exports = router;