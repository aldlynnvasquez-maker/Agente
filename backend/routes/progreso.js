const express = require("express");
const router = express.Router();
const db = require("../db");

// Verificar si el usuario tiene progreso
router.get("/:usuario_id", async (req, res) => {
  const { usuario_id } = req.params;

  try {
    const result = await db.query(
      "SELECT COUNT(*) FROM progreso WHERE usuario_id = $1",
      [usuario_id]
    );

    const count = parseInt(result.rows[0].count);

    res.json({
      tiene_progreso: count > 0
    });

  } catch (error) {
    console.error("Error al consultar progreso:", error);
    res.status(500).json({ error: "Error en el servidor" });
  }
});

module.exports = router;
