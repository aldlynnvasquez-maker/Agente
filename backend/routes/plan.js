// backend/routes/plan.js
const express = require("express");
const router = express.Router();
const { spawn } = require("child_process");
const db = require("../db");

// =====================================================
// GENERAR PLAN ADAPTATIVO (Node -> Python -> Node -> BD)
// =====================================================
router.post("/generar/:usuarioId", async (req, res) => {
  const usuarioId = parseInt(req.params.usuarioId, 10);

  if (!usuarioId) {
    return res.status(400).json({ error: "usuarioId inválido" });
  }

  try {
    // 1. Obtener usuario
    const userResult = await db.query(
      "SELECT id, nombre, email, fecha_registro FROM usuarios WHERE id = $1",
      [usuarioId]
    );
    const usuario = userResult.rows[0];

    if (!usuario) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    // 2. Obtener progreso
    const progresoResult = await db.query(
      `SELECT * FROM progreso WHERE usuario_id = $1`,
      [usuarioId]
    );
    const progreso = progresoResult.rows;

    // 3. Obtener señas (CON descripcion)
    const senasResult = await db.query(
      `SELECT id, palabra, categoria, video_url, descripcion FROM senas ORDER BY id`
    );
    const senas = senasResult.rows;

    // 4. Armar input para Python (solo lo que necesita para calcular)
    const inputData = {
      usuario_id: usuario.id,
      progreso,
      senas: senas.map(s => ({
        id: s.id,
        palabra: s.palabra,
        categoria: s.categoria,
        video_url: s.video_url
      }))
    };

    console.log("Enviando datos al agente ML:", inputData);

    // 5. Ejecutar Python
    const py = spawn("python", ["./agente_ml/app.py"]);

    let output = "";
    let errorOutput = "";

    py.stdout.on("data", (data) => (output += data.toString()));
    py.stderr.on("data", (data) => (errorOutput += data.toString()));

    py.on("close", async (code) => {
      console.log("Código de salida del agente ML:", code);

      if (errorOutput.trim().length > 0) {
        console.warn("Warnings del agente ML:", errorOutput);
      }

      if (code !== 0) {
        return res.status(500).json({
          error: "Error del agente ML",
          detalle: errorOutput,
        });
      }

      // ============================================================
      // LIMPIAR OUTPUT Y EXTRAER SOLO JSON
      // ============================================================
      let clean = output.trim().replace(/^[\uFEFF\u200B]+/, "");
      const jsonMatch = clean.match(/\{[\s\S]*\}$/);

      if (!jsonMatch) {
        console.error("No se encontró JSON válido:", clean);
        return res.status(500).json({
          error: "Salida inválida del agente ML",
          raw: clean,
        });
      }

      clean = jsonMatch[0];

      let result;
      try {
        result = JSON.parse(clean);
      } catch (err) {
        console.error("JSON inválido incluso después de limpiar:", clean);
        return res.status(500).json({
          error: "No se pudo interpretar la salida del agente",
          raw: clean,
        });
      }

      console.log("Respuesta limpia del agente ML:", result);

      // ============================================================
      // RECONSTRUIR PLAN CON DESCRIPCION
      // ============================================================
      const planFinal = result.plan.map(item => {
        const senaCompleta = senas.find(s => s.id === item.id);
        return {
          id: item.id,
          palabra: item.palabra,
          categoria: item.categoria,
          video_url: item.video_url,
          descripcion: senaCompleta ? senaCompleta.descripcion : item.palabra,  // Garantizado
          tipo_seleccion: item.tipo_seleccion
        };
      });

      console.log("Plan final enviado al frontend:", planFinal);

      // 6. Guardar plan completo en BD
      await db.query(
        `INSERT INTO planes_diarios (usuario_id, fecha, plan)
         VALUES ($1, CURRENT_DATE, $2::jsonb)`,
        [usuarioId, JSON.stringify(planFinal)]
      );

      // 7. Responder al frontend con plan completo
      return res.json({
        ok: true,
        usuario,
        plan: planFinal,
        meta: result.meta,
      });
    });

    // 7. Enviar datos a Python
    py.stdin.write(JSON.stringify(inputData));
    py.stdin.end();
  } catch (err) {
    console.error("Error generando plan:", err);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
});

// =====================================================
// OBTENER EL ÚLTIMO PLAN
// =====================================================
router.get("/plan/ultimo/:usuarioId", async (req, res) => {
  const usuarioId = parseInt(req.params.usuarioId, 10);

  if (!usuarioId) {
    return res.status(400).json({ error: "usuarioId inválido" });
  }

  try {
    const result = await db.query(
      `SELECT id, fecha, plan
       FROM planes_diarios
       WHERE usuario_id = $1
       ORDER BY fecha DESC, id DESC
       LIMIT 1`,
      [usuarioId]
    );

    if (result.rows.length === 0) {
      return res.json({
        ok: false,
        mensaje: "No hay planes generados todavía",
        plan: null,
      });
    }

    return res.json({
      ok: true,
      plan_id: result.rows[0].id,
      fecha: result.rows[0].fecha,
      plan: result.rows[0].plan,
    });
  } catch (err) {
    console.error("Error obteniendo último plan:", err);
    return res.status(500).json({ error: "Error interno del servidor" });
  }
});

module.exports = router;