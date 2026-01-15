export default function LeccionPregunta({ sena }) {
  const [mostrarVideo, setMostrarVideo] = useState(true);
  const [opciones, setOpciones] = useState([]);

  useEffect(() => {
    // Ocultar el video después de 5 segundos
    setTimeout(() => setMostrarVideo(false), 5000);

    // Generar opciones aleatorias
    const opcionesDesorden = generarOpciones(sena);
    setOpciones(opcionesDesorden);
  }, []);

  return (
    <div className="pregunta-container">
      {mostrarVideo ? (
        <video src={sena.video_url} autoPlay />
      ) : (
        <>
          <h2>¿Qué significaba esta seña?</h2>

          {opciones.map((op, i) => (
            <button
              key={i}
              onClick={() => responder(op === sena.palabra)}
            >
              {op}
            </button>
          ))}
        </>
      )}
    </div>
  );
}