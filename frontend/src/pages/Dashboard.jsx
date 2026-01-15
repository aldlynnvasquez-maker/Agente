import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./dashboard.css";

export default function Dashboard() {
  const navigate = useNavigate();

  const [usuario, setUsuario] = useState(null);
  const [planActual, setPlanActual] = useState(null);
  const [cargandoPlan, setCargandoPlan] = useState(true);
  const [generando, setGenerando] = useState(false);

  const [meta, setMeta] = useState(null);
  const [mensajeAgente, setMensajeAgente] = useState("");

  useEffect(() => {
    const data = localStorage.getItem("usuario");
    if (!data) {
      navigate("/login");
      return;
    }

    const user = JSON.parse(data);
    setUsuario(user);
    obtenerUltimoPlan(user.id);
  }, []);

  const obtenerUltimoPlan = async (usuarioId) => {
    try {
      const res = await fetch(
        `/api/plan/ultimo/${usuarioId}`
      );
      const data = await res.json();

      if (data.ok && data.plan) {
        setPlanActual(data.plan);
      } else {
        setPlanActual(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCargandoPlan(false);
    }
  };

  const generarNuevoPlan = async () => {
    if (!usuario) return;
    setGenerando(true);

    try {
      const res = await fetch(
        `/api/plan/generar/${usuario.id}`,
        { method: "POST" }
      );

      const data = await res.json();

      if (data.plan) setPlanActual(data.plan);
      if (data.meta) {
        setMeta(data.meta);

        let msg = "";
        if (data.meta.motivo === "retencion_baja_plan_ligero")
          msg = "Hoy reforzaremos contenido clave con un plan ligero.";
        if (data.meta.motivo === "retencion_media_plan_estandar")
          msg = "Buen equilibrio. Hoy seguimos con un plan estándar.";
        if (data.meta.motivo === "retencion_alta_plan_extendido")
          msg = "Excelente rendimiento. Hoy vamos con un plan extendido 🎉";
        if (data.meta.motivo === "usuario_nuevo")
          msg = "Empezamos con las señas fundamentales 👋";

        setMensajeAgente(msg);
      }
    } catch (err) {
      alert("Error generando plan");
    } finally {
      setGenerando(false);
    }
  };

  const iniciarLeccion = () => {
    if (!planActual) return;
    navigate("/leccion", { state: { plan: { senas: planActual } } });
  };

  if (!usuario) return null;

  return (
    <div className="dashboard-container">
      <div className="dashboard-box">

        <img src="/avatar.png" className="dash-avatar" />

        <h1 className="dash-title">¡Hola, {usuario.nombre}! 👋</h1>
        <p className="dash-subtitle">
          Tu espacio de aprendizaje está listo para hoy 🧠✨
        </p>

        {/* ===== AGENTE ===== */}
        {(mensajeAgente || meta) && (
          <div className="agente-box">
            <h3>🤖 Decisión del agente</h3>
            <p>{mensajeAgente}</p>

            {meta && (
              <div className="meta-grid">
                <div className="meta-item">
                  <span className="meta-label">Retención</span>
                  <span className="meta-value">
                    {meta.retencion != null
                      ? (meta.retencion * 100).toFixed(1)
                      : "0.0"}%
                  </span>
                </div>

                <div className="meta-item">
                  <span className="meta-label">Dificultad global</span>
                  <span className="meta-value">
                    {meta.nivel_dificultad} / 3
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ===== PLAN ===== */}
        {planActual && (
          <>
            <h2 className="plan-title">📘 TU PLAN ACTUAL</h2>

            <div className="plan-grid">
              {planActual.map((s) => (
                <div key={s.id} className="plan-card">
                  <strong>{s.palabra}</strong>
                  <span>{s.categoria}</span>
                </div>
              ))}
            </div>

            <button className="btn-primary" onClick={iniciarLeccion}>
              Comenzar lección 🚀
            </button>
          </>
        )}

        {!planActual && (
          <button
            className="btn-primary"
            disabled={generando}
            onClick={generarNuevoPlan}
          >
            {generando ? "Empezando...🐵" : "Empieza ahora 🙉✨"}
          </button>
        )}
      </div>
    </div>
  );
}