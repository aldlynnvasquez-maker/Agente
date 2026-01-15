import { useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import "./refuerzo.css";

export default function RefuerzoObligatorio() {
  const navigate = useNavigate();
  const location = useLocation();

  const { aciertos, errores, falladas } = location.state || {};

  const usuario = JSON.parse(localStorage.getItem("usuario"));
  const [cargando, setCargando] = useState(false);

  const handleReforzar = async () => {
    if (!usuario) return;

    setCargando(true);

    try {
      const res = await fetch(
        `/api/leccion/refuerzo/${usuario.id}`
      );

      const data = await res.json();

      // Aceptamos ambas estructuras
      const lista = data.senas || data.falladas || [];

      if (lista.length === 0) {
        alert("No hay señas falladas registradas. Intentaremos de nuevo.");
        setCargando(false);
        return;
      }

      // Enviar la lista directamente a LeccionRefuerzo
      navigate("/leccion-refuerzo", {
        state: { falladas}
      });

    } catch (error) {
      console.error("Error obteniendo falladas:", error);
      alert("Error cargando señas falladas.");
    }

    setCargando(false);
  };

  return (
    <div className="refuerzo-container">
      <div className="refuerzo-box">

        <h1 className="ref-title">Necesitamos reforzar un poco 🧠</h1>

        <p className="ref-subtitle">
          En esta lección no lograste identificar correctamente las señas.
        </p>

        <div className="ref-card">
          <p className="ref-info">✔ Aciertos: {aciertos}</p>
          <p className="ref-info">❌ Errores: {errores}</p>
        </div>

        <p className="ref-msg">
          ¡No te preocupes! Vamos a repetir las señas que necesitas mejorar 💪
        </p>

        <button
          className="btn-reforzar"
          onClick={handleReforzar}
          disabled={cargando}
        >
          {cargando ? "Cargando..." : "Reforzar ahora 🔁"}
        </button>

      </div>
    </div>
  );
}