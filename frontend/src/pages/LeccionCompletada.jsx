// pages/LeccionCompletada.jsx
import { useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import "./leccionCompletada.css";

export default function LeccionCompletada() {
  const navigate = useNavigate();
  const location = useLocation();

  // Recibimos aciertos y errores, y si viene del refuerzo
  const { aciertos = 0, errores = 0, fromRefuerzo = false } = location.state || {};

  const totalPreguntas = aciertos + errores;

  const usuario = JSON.parse(localStorage.getItem("usuario"));

  // ============================================================
  // SISTEMA DE XP Y NIVELES
  // ============================================================
  const xpGanado = aciertos * 10;

  const xpActual = parseInt(localStorage.getItem("xp_total") || "0");
  const nuevoXP = xpActual + xpGanado;
  localStorage.setItem("xp_total", nuevoXP.toString());

  const nivel = Math.floor(nuevoXP / 200) + 1;
  const progresoNivel = (nuevoXP % 200) / 2;

  // ============================================================
  // RACHA (STREAK) - COMO LAS ESTRELLAS DE DUOLINGO
  // ============================================================
  let rachaActual = parseInt(localStorage.getItem("racha") || "0");

  if (fromRefuerzo || aciertos === 0) {
    // Si viene del refuerzo obligatorio o falló todo → romper racha
    rachaActual = 0;
    localStorage.setItem("racha", "0");
  } else {
    // Si completó la lección (tiene al menos 1 acierto) → +1 día de racha
    rachaActual = xpGanado+10;
    localStorage.setItem("racha", rachaActual.toString());
  }

  // ============================================================
  // ESTADOS DE CARGA Y MENSAJES
  // ============================================================
  const [cargando, setCargando] = useState(false);
  const [mensajeAgente, setMensajeAgente] = useState("");

  const [animProgreso, setAnimProgreso] = useState(0);

  useEffect(() => {
    setTimeout(() => {
      setAnimProgreso(progresoNivel);
    }, 300);
  }, [progresoNivel]);

  // ============================================================
  // GENERAR SIGUIENTE PLAN
  // ============================================================
  const generarPlanAdaptativo = async () => {
    if (!usuario) return;

    setCargando(true);
    setMensajeAgente("Analizando tu rendimiento✨");

    try {
      const res = await fetch(
        `/api/plan/generar/${usuario.id}`,
        { method: "POST" }
      );

      const data = await res.json();

      setCargando(false);

      if (!data.ok) {
        alert("Hubo un problema generando el siguiente plan.");
        return;
      }

      localStorage.setItem("ultimoPlan", JSON.stringify(data.plan));

      navigate("/welcome", {
        state: {
          nuevoPlan: data.plan,
          meta: data.meta,
        },
      });
    } catch (err) {
      console.error("❌ Error generando plan:", err);
      setCargando(false);
      alert("Error al conectar con el agente ML.");
    }
  };

  return (
    <div className="completada-container">
      <div className="completada-box">
        <img src="/avatar.png" alt="Mascota SingLingo" className="avatar-img" />

        <h1 className="titulo-exito">
          {fromRefuerzo
            ? "¡Refuerzo completado con éxito! 💪"
            : "¡Lección Completada! 🎉"}
        </h1>

        <p className="subtitulo">
          {fromRefuerzo
            ? "¡Genial! Has reforzado las señas que necesitabas. Ahora estás más preparado 🤟"
            : "¡Sigue así! Estás avanzando de manera increíble 🤟💚"}
        </p>

        <div className="stats-box">
          <p><strong>Aciertos:</strong> {aciertos}</p>
          <p><strong>Errores:</strong> {errores}</p>
          <p><strong>XP Ganado:</strong> {xpGanado} ⭐</p>
          <p><strong>Racha actual:</strong> {rachaActual} 🔥</p>
        </div>

        <div className="nivel-box">
          <p className="nivel-txt"><strong>Nivel {nivel}</strong></p>
          <div className="barra-nivel">
            <div
              className="barra-progreso"
              style={{ width: `${animProgreso}%` }}
            />
          </div>
          <p className="xp-info">
            {nuevoXP % 200} / 200 XP para el próximo nivel
          </p>
        </div>

        {mensajeAgente && (
          <div className="meta-box">
            <p>{mensajeAgente}</p>
          </div>
        )}

        <button
          className="btn-dashboard"
          onClick={generarPlanAdaptativo}
          disabled={cargando}
        >
          {cargando
            ? "Dirigiendote al siguiente plan ➡️"
            : "Dirigite al siguiente plan ➡️"}
        </button>
      </div>
    </div>
  );
}