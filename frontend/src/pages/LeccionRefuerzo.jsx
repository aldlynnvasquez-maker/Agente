// pages/LeccionRefuerzo.jsx
import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "./leccion-refuerzo.css";

export default function LeccionRefuerzo() {
  const navigate = useNavigate();
  const location = useLocation();

  // 👉 IDs exactos fallados en la lección anterior
  const falladasIds = location.state?.falladas;

  const [usuario, setUsuario] = useState(null);
  const [falladas, setFalladas] = useState([]);
  const [cargando, setCargando] = useState(true);

  const [index, setIndex] = useState(0);
  const [mostrarVideo, setMostrarVideo] = useState(true);
  const [opciones, setOpciones] = useState([]);

  const [aciertos, setAciertos] = useState(0);
  const [feedback, setFeedback] = useState(null); // "correcto" | "incorrecto"

  // fuerza replay del video
  const [repetir, setRepetir] = useState(0);

  /* =========================
     CARGAR USUARIO
  ========================= */
  useEffect(() => {
    const u = JSON.parse(localStorage.getItem("usuario"));
    if (!u) {
      navigate("/login");
      return;
    }
    setUsuario(u);
  }, [navigate]);

  /* =========================
     CARGAR SEÑAS FALLADAS (SIN MEZCLA)
  ========================= */
  useEffect(() => {
    if (!falladasIds || falladasIds.length === 0) {
      navigate("/dashboard");
      return;
    }

    const cargarSenas = async () => {
      try {
        const res = await fetch(
          "/api/senas/por-ids",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ids: falladasIds }),
          }
        );

        const data = await res.json();

        if (!data.senas || data.senas.length === 0) {
          navigate("/dashboard");
          return;
        }

        setFalladas(data.senas);
        setCargando(false);
      } catch (err) {
        console.error("Error cargando señas de refuerzo:", err);
        navigate("/dashboard");
      }
    };

    cargarSenas();
  }, [falladasIds, navigate]);

  /* =========================
     GENERAR VIDEO Y OPCIONES
  ========================= */
  useEffect(() => {
    if (falladas.length === 0) return;

    const sena = falladas[index];

    const incorrectas = falladas
      .filter((s) => s.id !== sena.id)
      .map((s) => s.palabra)
      .sort(() => Math.random() - 0.5)
      .slice(0, 2);

    setOpciones(
      [sena.palabra, ...incorrectas].sort(() => Math.random() - 0.5)
    );

    setMostrarVideo(true);
    setFeedback(null);

    const t = setTimeout(() => setMostrarVideo(false), 5000);
    return () => clearTimeout(t);
  }, [index, falladas, repetir]);

  /* =========================
     REGISTRAR RESPUESTA
  ========================= */
  const registrarRespuesta = async (senaId, correcto) => {
    try {
      await fetch("/api/leccion/registrar-respuesta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          usuario_id: usuario.id,
          sena_id: senaId,
          acierto: correcto,
        }),
      });
    } catch (err) {
      console.error("Error registrando respuesta:", err);
    }
  };

  /* =========================
     FINALIZAR REFUERZO
  ========================= */
  const finalizarLeccion = async () => {
    const vistas = falladas.map((s) => s.id);

    try {
      await fetch("/api/leccion/finalizar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          usuario_id: usuario.id,
          senas_vistas: vistas,
          senas_correctas: vistas,
          senas_incorrectas: [],
        }),
      });
    } catch (err) {
      console.error("Error finalizando refuerzo:", err);
    }
  };

  /* =========================
     RESPONDER
  ========================= */
  const responder = async (opcion) => {
    const sena = falladas[index];
    const correcto = opcion === sena.palabra;

    setFeedback(correcto ? "correcto" : "incorrecto");
    await registrarRespuesta(sena.id, correcto);

    if (correcto) {
      setAciertos((a) => a + 1);

      setTimeout(() => {
        if (index === falladas.length - 1) {
          finalizarLeccion();
          navigate("/leccion-completada", {
            state: {
              aciertos: falladas.length,
              errores: 0,
              fromRefuerzo: true,
            },
          });
        } else {
          setIndex((i) => i + 1);
        }
      }, 1500);
    } else {
      setTimeout(() => setRepetir((r) => r + 1), 1500);
    }
  };

  if (cargando) {
    return (
      <h2 style={{ color: "white", textAlign: "center", marginTop: "100px" }}>
        Cargando refuerzo…
      </h2>
    );
  }

  const senaActual = falladas[index];

  return (
    <div className="leccion-refuerzo-container">
      <div className="leccion-refuerzo-box">
        <h1 className="leccion-refuerzo-title">Refuerzo obligatorio 🔁</h1>

        <p className="leccion-refuerzo-progress">
          Seña {index + 1} de {falladas.length} | Aciertos: {aciertos}
        </p>

        {mostrarVideo ? (
          <div className="video-refuerzo-wrapper">
            <video
              src={senaActual.video_url}
              autoPlay
              className="video-refuerzo"
            />
          </div>
        ) : (
          <>
            <h2 className="pregunta-refuerzo">
              ¿Qué significaba esta seña?
            </h2>

            <div className="opciones-refuerzo-grid">
              {opciones.map((op, i) => (
                <button
                  key={i}
                  onClick={() => responder(op)}
                  className="opcion-refuerzo-btn"
                  disabled={feedback !== null}
                >
                  {op}
                </button>
              ))}
            </div>

            {feedback && (
              <div className={`feedback-overlay ${feedback}`}>
                <span className="feedback-icon">
                  {feedback === "correcto" ? "✓" : "✗"}
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}