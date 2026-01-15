const express = require("express");
const cors = require("cors");
const path = require("path");
const leccionRoutes = require("./routes/leccion");
const authRoutes = require("./routes/auth");
const senasRoutes = require("./routes/senas");
const progresoRoutes = require("./routes/progreso"); // SOLO UNA VEZ
const db = require("./db");
const planRoutes = require("./routes/plan");
const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// ============================
//  SERVIR VIDEOS ESTÁTICOS
// ============================
app.use("/videos", express.static(path.join(__dirname, "videos")));

// ============================
//   RUTA PRINCIPAL
// ============================
app.get("/", async (req, res) => {
  try {
    const now = await db.query("SELECT NOW()");
    res.json({
      message: "API de SingLingo funcionando",
      time: now.rows[0],
    });
  } catch (error) {
    console.error("Error al conectar a PostgreSQL:", error);
    res.status(500).json({ error: "Error con la BD" });
  }
});

// ============================
//   RUTAS
// ============================
app.use("/api", authRoutes);
app.use("/api/senas", senasRoutes);
app.use("/api/usuario/progreso", progresoRoutes);
app.use("/api/plan", planRoutes);
app.use("/api/leccion", leccionRoutes);
// ============================
//   SERVIDOR
// ============================
app.listen(PORT, () => {
  console.log(`Servidor backend corriendo en http://localhost:${PORT}`);
});