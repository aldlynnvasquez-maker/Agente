const express = require("express");
const router = express.Router();
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../db");
const SECRET = "#clavescreta#!@";

// ===========================
//  REGISTRO
// ===========================
router.post("/register", async (req, res) => {
  try {
    const { nombre, email, password } = req.body;

    // validar campos
    if (!nombre || !email || !password)
      return res.status(400).json({ error: "Faltan datos" });

    // verificar usuario existente
    const userExist = await db.query(
      "SELECT * FROM usuarios WHERE email = $1",
      [email]
    );

    if (userExist.rows.length > 0)
      return res.status(400).json({ error: "El email ya está registrado" });

    // encriptar contraseña
    const hashedPassword = await bcrypt.hash(password, 10);

    // guardar usuario
    const result = await db.query(
      `INSERT INTO usuarios (nombre, email, password)
       VALUES ($1, $2, $3) RETURNING id, nombre, email`,
      [nombre, email, hashedPassword]
    );

    res.json({ message: "Usuario registrado", user: result.rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error en el servidor" });
  }
});

// ===========================
//  LOGIN
// ===========================
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // validar datos
    if (!email || !password)
      return res.status(400).json({ error: "Faltan datos" });

    // buscar usuario
    const result = await db.query(
      "SELECT * FROM usuarios WHERE email = $1",
      [email]
    );

    if (result.rows.length === 0)
      return res.status(400).json({ error: "Credenciales incorrectas" });

    const user = result.rows[0];

    // comparar contraseñas
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword)
      return res.status(400).json({ error: "Credenciales incorrectas" });

    // generar token
    const token = jwt.sign(
      { id: user.id, email: user.email },
      SECRET,
      { expiresIn: "7d" }
    );

    res.json({ message: "Login exitoso", token, user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error en el servidor" });
  }
});

module.exports = router;