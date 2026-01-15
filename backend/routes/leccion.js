const express = require("express");
const router = express.Router();
const db = require("../db");

/* ============================================================
   REGISTRAR RESPUESTA DE UNA SEÑA
============================================================ */
router.post("/registrar-respuesta", async (req, res) => {
  const { usuario_id, sena_id, acierto, tiempo_respuesta } = req.body;

  if (!usuario_id || !sena_id) {
    return res.status(400).json({ error: "Datos incompletos" });
  }

  try {
    const existe = await db.query(
      `SELECT aciertos, errores 
       FROM progreso 
       WHERE usuario_id = $1 AND sena_id = $2`,
      [usuario_id, sena_id]
    );

    const nuevoAcierto = acierto ? 1 : 0;
    const nuevoError = acierto ? 0 : 1;

    if (existe.rows.length === 0) {
      const dificultadNueva =
        nuevoError / (nuevoAcierto + nuevoError || 1);

      await db.query(
        `INSERT INTO progreso 
          (usuario_id, sena_id, aciertos, errores, repeticiones, ultima_practica, ultima_correcta, tiempo_respuesta, dificultad_estimada)
         VALUES ($1,$2,$3,$4,1,CURRENT_DATE,$5,$6,$7)`,
        [
          usuario_id,
          sena_id,
          nuevoAcierto,
          nuevoError,
          acierto,
          tiempo_respuesta || null,
          dificultadNueva
        ]
      );

    } else {
      const prev = existe.rows[0];

      const aciertosTot = prev.aciertos + nuevoAcierto;
      const erroresTot = prev.errores + nuevoError;

      const dificultadNueva =
        erroresTot / (aciertosTot + erroresTot || 1);

      await db.query(
        `UPDATE progreso 
         SET aciertos = $1,
             errores = $2,
             repeticiones = repeticiones + 1,
             ultima_practica = CURRENT_DATE,
             ultima_correcta = $3,
             tiempo_respuesta = $4,
             dificultad_estimada = $5
         WHERE usuario_id = $6 AND sena_id = $7`,
        [
          aciertosTot,
          erroresTot,
          acierto,
          tiempo_respuesta || null,
          dificultadNueva,
          usuario_id,
          sena_id
        ]
      );
    }

    res.json({ success: true });

  } catch (err) {
    console.error("Error registrando respuesta:", err);
    res.status(500).json({ error: "Error registrando respuesta" });
  }
});


/* ============================================================
   TODAS LAS FALLADAS (UNIFICADO: SIEMPRE DEVUELVE { senas: [...] })
============================================================ */
router.get("/falladas/:usuario_id", async (req, res) => {
  const { usuario_id } = req.params;

  try {
    const result = await db.query(`
      SELECT s.id, s.palabra, s.categoria, s.video_url,
             p.errores, p.aciertos
      FROM progreso p
      JOIN senas s ON s.id = p.sena_id
      WHERE p.usuario_id = $1 AND p.errores > p.aciertos
      ORDER BY p.errores DESC
    `, [usuario_id]);

    // unificado
    res.json({ senas: result.rows });

  } catch (err) {
    console.error("Error obteniendo falladas:", err);
    res.status(500).json({ error: "Error obteniendo señas falladas" });
  }
});


/* ============================================================
   REFUERZO PRO — SEÑAS FALLADAS RECIENTES
============================================================ */
router.get("/refuerzo/:usuario_id", async (req, res) => {
  const { usuario_id } = req.params;

  try {
    const falladas = await db.query(`
      SELECT s.id, s.palabra, s.categoria, s.video_url,
             p.aciertos, p.errores, p.ultima_practica
      FROM progreso p
      JOIN senas s ON s.id = p.sena_id
      WHERE p.usuario_id = $1
        AND p.errores > p.aciertos
      ORDER BY p.ultima_practica DESC
      LIMIT 5
    `, [usuario_id]);

    if (falladas.rows.length > 0) {
      return res.json({
        ok: true,
        senas: falladas.rows
      });
    }

    // si no hay falladas → devolver básicas
    const iniciales = await db.query(`
      SELECT id, palabra, categoria, video_url
      FROM senas 
      ORDER BY id 
      LIMIT 5
    `);

    return res.json({
      ok: true,
      senas: iniciales.rows
    });

  } catch (err) {
    console.error("Error refuerzo:", err);
    res.status(500).json({ error: "Error obteniendo señas para refuerzo" });
  }
});


/* ============================================================
   FINALIZAR LECCIÓN
============================================================ */
router.post("/finalizar", async (req, res) => {
  const { usuario_id, senas_vistas, senas_correctas, senas_incorrectas } = req.body;

  if (!usuario_id || !senas_vistas) {
    return res.status(400).json({ error: "Datos incompletos" });
  }

  try {
    const result = await db.query(
      `INSERT INTO lecciones 
       (usuario_id, fecha, senas_vistas, senas_correctas, senas_incorrectas)
       VALUES ($1, CURRENT_DATE, $2, $3, $4)
       RETURNING *`,
      [
        usuario_id,
        senas_vistas,
        senas_correctas || [],
        senas_incorrectas || []
      ]
    );

    res.json({
      ok: true,
      mensaje: "Lección finalizada correctamente",
      leccion: result.rows[0],
    });

  } catch (err) {
    console.error("Error finalizando lección:", err);
    res.status(500).json({ error: "Error al finalizar lección" });
  }
});


module.exports = router;

/* ============================================================
   ÚLTIMAS LECCIONES DEL USUARIO (RESUMEN)
============================================================ */
router.get("/ultimas/:usuario_id", async (req, res) => {
  const { usuario_id } = req.params;

  try {
    const result = await db.query(
      `
      SELECT 
        id,
        fecha,
        array_length(senas_correctas, 1) AS aciertos,
        array_length(senas_vistas, 1) AS total
      FROM lecciones
      WHERE usuario_id = $1
      ORDER BY fecha ASC, id ASC
      `,
      [usuario_id]
    );

    res.json({
      ok: true,
      lecciones: result.rows
    });
  } catch (err) {
    console.error("Error obteniendo últimas lecciones:", err);
    res.status(500).json({ error: "Error obteniendo lecciones" });
  }
});