import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./welcome.css";

export default function Welcome() {
  const navigate = useNavigate();

  const [usuario, setUsuario] = useState(null);
  const [tieneProgreso, setTieneProgreso] = useState(false);
  const [lecciones, setLecciones] = useState([]);
  const [mensajeMascota, setMensajeMascota] = useState("");

  const mensajes = [
    "¡Buen ritmo! 🤟",
    "Tu progreso es real 🧠✨",
    "Cada día mejoras un poco más 🚀",
    "Tu agente está atento a ti 🤖",
  ];

  /* =========================
     CARGAR USUARIO Y PROGRESO
  ========================= */
  useEffect(() => {
    const u = JSON.parse(localStorage.getItem("usuario"));
    if (!u) {
      navigate("/login");
      return;
    }

    setUsuario(u);

    fetch(`/api/usuario/progreso/${u.id}`)
      .then(res => res.json())
      .then(async data => {
        setTieneProgreso(data.tiene_progreso);

        if (data.tiene_progreso) {
          const res = await fetch(
            `/api/leccion/ultimas/${u.id}`
          );
          const json = await res.json();
          if (json.ok) setLecciones(json.lecciones);
        }
      })
      .catch(err => console.error("Error cargando progreso:", err));
  }, [navigate]);

  /* =========================
     UTILIDADES
  ========================= */
  const cerrarSesion = () => {
    localStorage.clear();
    navigate("/login");
  };

  const tocarMascota = () => {
    const msg = mensajes[Math.floor(Math.random() * mensajes.length)];
    setMensajeMascota(msg);
    setTimeout(() => setMensajeMascota(""), 2500);
  };

  if (!usuario) return null;

  /* =========================
     MÉTRICAS
  ========================= */
  const promedioAciertos =
    lecciones.length > 0
      ? Math.round(
          lecciones.reduce(
            (acc, l) => acc + (l.aciertos / l.total) * 100,
            0
          ) / lecciones.length
        )
      : 0;

  /* =========================
     RENDER
  ========================= */
  return (
    <div className="welcome-container">
      <div className="welcome-box">

        {/* CERRAR SESIÓN */}
        <div className="logout-box" onClick={cerrarSesion}>
          <span className="logout-icon">🔒</span>
          <span className="logout-text">Cerrar sesión</span>
        </div>

        {/* SALUDO */}
        <h1 className="welcome-title">
          ¡Hola, {usuario.nombre}!
        </h1>
        <p className="welcome-subtitle">👋 Bienvenido a SingLingo</p>

        {/* MASCOTA */}
        <img
          src="/avatar.png"
          alt="Mascota SingLingo"
          className="avatar"
          onClick={tocarMascota}
        />

        {mensajeMascota && (
          <p className="welcome-subtitle">🐾 {mensajeMascota}</p>
        )}

        {/* =========================
            USUARIO NUEVO
        ========================= */}
        {!tieneProgreso && (
          <>
            <p className="welcome-subtitle">
              Empecemos con tu primera lección 🚀
            </p>

            <button
              className="btn-next"
              onClick={() => navigate("/dashboard")}
            >
              Empieza tu primera lección
            </button>
          </>
        )}

        {/* =========================
            USUARIO CON PROGRESO
        ========================= */}
        {tieneProgreso && (
          <>
            {/* RESUMEN */}
            <p className="welcome-subtitle">
              Tu progreso hasta ahora 🏁
            </p>

            <div className="resumen-box">
              <div>
                <strong>{lecciones.length}</strong>
                <span>Lecciones hechas</span>
              </div>

              <div>
                <strong>{promedioAciertos}%</strong>
                <span>Promedio de aciertos</span>
              </div>
            </div>

            {/* HISTORIAL */}
            <p className="welcome-subtitle">
              Historial de lecciones 📘
            </p>

            <div className="lecciones-scroll">
              <div className="lecciones-grid">
                {lecciones.map((l, i) => {
                  const porcentaje = Math.round(
                    (l.aciertos / l.total) * 100
                  );

                  let clase = "leccion-media";
                  if (porcentaje >= 80) clase = "leccion-alta";
                  else if (porcentaje < 50) clase = "leccion-baja";

                  return (
                    <div key={l.id} className="leccion-card">
                      <h4>Lección {i + 1}</h4>
                      <span className={clase}>
                        PORCENTAJE DE ACIERTOS: {porcentaje}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="agente-box">
              Tu siguiente lección está lista. Presiona el botón para empezar. 🙊🏳️
            </div>

            <button
              className="btn-next"
              onClick={() => navigate("/dashboard")}
            >
              Hacer siguiente lección 🚀
            </button>
          </>
        )}
      </div>
    </div>
  );
}
