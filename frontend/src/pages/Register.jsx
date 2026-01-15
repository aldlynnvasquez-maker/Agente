import { useState } from "react";
import { Link } from "react-router-dom";
import { COLORS } from "../styles/colors";
import "./auth.css";

export default function Register() {
  const [form, setForm] = useState({
    nombre: "",
    email: "",
    password: "",
  });

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    const data = await res.json();

    if (res.ok) {
      alert("¡ Registro exitoso !");

      // LIMPIAR INPUTS
      setForm({
        nombre: "",
        email: "",
        password: "",
      });
    } else {
      alert(data.error);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-box">
        <h1 className="auth-title">Crear cuenta ✨</h1>
        <p className="auth-subtitle">Únete a SingLingo</p>

        <form onSubmit={handleSubmit} className="auth-form">
          <label>Nombre completo:</label>
          <input
            name="nombre"
            type="text"
            placeholder="Juan Pérez"
            value={form.nombre}
            onChange={handleChange}
          />

          <label>Email:</label>
          <input
            name="email"
            type="email"
            placeholder="correo@ejemplo.com"
            value={form.email}
            onChange={handleChange}
          />

          <label>Contraseña:</label>
          <input
            name="password"
            type="password"
            placeholder="••••••••"
            value={form.password}
            onChange={handleChange}
          />

          <button className="auth-btn" type="submit">
            Registrarme
          </button>
        </form>

        <p className="auth-link">
          ¿Ya tienes una cuenta?{" "}
          <Link to="/login">Iniciar sesión</Link>
        </p>
      </div>
    </div>
  );
}