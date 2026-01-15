// pages/Leccion.jsx
import { useEffect, useState, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./leccion.css";

export default function Leccion() {
  const navigate = useNavigate();
  const location = useLocation();
  const plan = location.state?.plan;
  const usuario = JSON.parse(localStorage.getItem("usuario"));

  const [selecciones, setSelecciones] = useState({});
  const [descripcionSeleccionada, setDescripcionSeleccionada] = useState(null);
  const [verificando, setVerificando] = useState(false);
  const [resultados, setResultados] = useState({});
  const startTime = useState(Date.now())[0];

  if (!plan || !plan.senas || plan.senas.length === 0) {
    return (
      <h2 style={{ color: "white", textAlign: "center", marginTop: "50px" }}>
        No hay plan cargado ❌
      </h2>
    );
  }

  const senas = plan.senas;

  // Mezclar descripciones UNA SOLA VEZ al cargar la lección
  const descripcionesMezcladas = useMemo(() => {
    return [...senas].sort(() => Math.random() - 0.5);
  }, [senas]);

  const registrarRespuesta = async (senaId, correcto, tiempoRespuesta) => {
    try {
      await fetch("/api/leccion/registrar-respuesta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          usuario_id: usuario?.id,
          sena_id: senaId,
          acierto: correcto,
          tiempo_respuesta: tiempoRespuesta,
        }),
      });
    } catch (err) {
      console.error("Error registrando respuesta individual:", err);
    }
  };

  const finalizarLeccion = async (vistas, correctasIds, incorrectasIds) => {
    try {
      const response = await fetch("/api/leccion/finalizar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          usuario_id: usuario?.id,
          senas_vistas: vistas,
          senas_correctas: correctasIds,
          senas_incorrectas: incorrectasIds,
        }),
      });

      if (!response.ok) {
        console.error("Error al finalizar lección:", await response.text());
      } else {
        console.log("Lección guardada correctamente en BD");
      }
    } catch (err) {
      console.error("Error finalizando lección:", err);
    }
  };

  const seleccionarDescripcion = (senaId) => {
    if (verificando) return;
    setDescripcionSeleccionada(descripcionSeleccionada === senaId ? null : senaId);
  };

  const asignarVideo = (videoSenaId) => {
    if (verificando || !descripcionSeleccionada) return;

    setSelecciones((prev) => ({
      ...prev,
      [descripcionSeleccionada]: videoSenaId,
    }));
    setDescripcionSeleccionada(null);
  };

  const verificarRespuestas = async () => {
    if (Object.keys(selecciones).length < senas.length) {
      alert("¡Debes completar todos los emparejamientos antes de verificar!");
      return;
    }

    setVerificando(true);

    const tiempoTotal = (Date.now() - startTime) / 1000;
    const tiempoPorSena = tiempoTotal / senas.length;

    const nuevosResultados = {};
    const correctasIds = [];
    const incorrectasIds = [];
    const vistas = senas.map((s) => s.id);

    senas.forEach((sena) => {
      const seleccionadoId = selecciones[sena.id];
      const correcto = Number(seleccionadoId) === sena.id;

      nuevosResultados[sena.id] = correcto;

      if (correcto) {
        correctasIds.push(sena.id);
      } else {
        incorrectasIds.push(sena.id);
      }

      registrarRespuesta(sena.id, correcto, tiempoPorSena);
    });

    setResultados(nuevosResultados);

    const aciertos = correctasIds.length;
    const errores = senas.length - aciertos;

    setTimeout(() => {
      if (aciertos === 0) {
        // Falla todo → NO registrar lección aún, ir directo al refuerzo
        navigate("/refuerzo-obligatorio", {
          state: { 
            aciertos, 
            errores,
            falladas: incorrectasIds 
          },
        });
      } else {
        // Tiene al menos 1 acierto → registrar lección y completar
        finalizarLeccion(vistas, correctasIds, incorrectasIds).then(() => {
          navigate("/leccion-completada", {
            state: { aciertos, errores },
          });
        });
      }
    }, 2000);
  };

  const asignados = Object.keys(selecciones).length;

  const obtenerTextoPrincipal = (sena) => {
    return sena.descripcion?.trim() || "Descripción no disponible";
  };

  return (
    <div className="leccion-container">
      <div className="leccion-box">
        <h1 className="leccion-title">¡Empareja las señas correctamente!</h1>
        <p className="leccion-progress">
          Selecciona una descripción y luego haz clic en el video que le corresponde
        </p>

        <div style={{ display: "flex", gap: "40px", flexWrap: "wrap", justifyContent: "center", marginTop: "30px" }}>
          {/* Columna izquierda: Contexto */}
          <div style={{ flex: 1, minWidth: "300px" }}>
            <h3 style={{ color: "#00ffaa", textAlign: "center", marginBottom: "20px" }}>
              Contexto
            </h3>
            {descripcionesMezcladas.map((sena) => {
              const textoPrincipal = obtenerTextoPrincipal(sena);
              const estaAsignada = selecciones[sena.id] !== undefined;
              const esCorrecta = resultados[sena.id] === true;
              const esIncorrecta = resultados[sena.id] === false;

              return (
                <div
                  key={sena.id}
                  onClick={() => seleccionarDescripcion(sena.id)}
                  className={`
                    opcion-btn
                    ${descripcionSeleccionada === sena.id ? "seleccionado" : ""}
                    ${verificando && esCorrecta ? "btn-correcto" : ""}
                    ${verificando && esIncorrecta ? "btn-incorrecto" : ""}
                  `}
                  style={{ marginBottom: "14px" }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <strong style={{ flex: 1, paddingRight: "10px" }}>{textoPrincipal}</strong>
                    {estaAsignada && !verificando && (
                      <span style={{
                        fontSize: "28px",
                        color: "#31ff75",
                        fontWeight: "bold"
                      }}>✓</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Columna derecha: Videos */}
          <div style={{ flex: 1, minWidth: "300px" }}>
            <h3 style={{ color: "#00ffaa", textAlign: "center", marginBottom: "20px" }}>
              ¿Qué seña es?
            </h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "16px" }}>
              {senas.map((sena) => {
                const estaAsignadaComo = Object.keys(selecciones).find(key => selecciones[key] === sena.id);
                const esCorrecta = resultados[sena.id] === true;
                const esIncorrecta = resultados[sena.id] === false;

                return (
                  <div
                    key={sena.id}
                    onClick={() => asignarVideo(sena.id)}
                    style={{
                      cursor: verificando ? "default" : "pointer",
                      border: estaAsignadaComo ? "4px solid #31ff75" : "2px solid rgba(0, 255, 170, 0.5)",
                      borderRadius: "14px",
                      overflow: "hidden",
                      position: "relative",
                      transition: "all 0.3s",
                      boxShadow: estaAsignadaComo ? "0 0 20px rgba(49, 255, 117, 0.5)" : "none"
                    }}
                  >
                    <video
                      src={sena.video_url}
                      autoPlay
                      loop
                      muted
                      className="video-sena"
                      style={{ width: "100%", display: "block" }}
                    />
                    {verificando && (
                      <div style={{
                        position: "absolute",
                        top: "8px",
                        right: "8px",
                        fontSize: "28px",
                        fontWeight: "bold",
                        textShadow: "2px 2px 4px rgba(0,0,0,0.8)"
                      }}>
                        {esCorrecta ? "✓" : esIncorrecta ? "✗" : ""}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <button
          className="btn-primary"
          onClick={verificarRespuestas}
          disabled={verificando || asignados < senas.length}
        >
          {verificando
            ? "Verificando resultados..."
            : `Verificar (${asignados}/${senas.length})`}
        </button>
      </div>
    </div>
  );
}