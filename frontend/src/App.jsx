import { useEffect, useState } from 'react';

function App() {
  const [mensaje, setMensaje] = useState("");

  useEffect(() => {
    fetch("http://localhost:3000/")
      .then(res => res.text())
      .then(data => setMensaje(data));
  }, []);

  return (
    <div style={{ padding: 20 }}>
      <h1>Frontend de Singlingo</h1>
      <p>Mensaje del backend:</p>
      <strong>{mensaje}</strong>
    </div>
  );
}

export default App;