import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import App from "./App.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Welcome from "./pages/Welcome.jsx";
import Dashboard from "./pages/Dashboard.jsx";

// NUEVAS VISTAS
import Leccion from "./pages/Leccion.jsx";
import LeccionCompletada from "./pages/LeccionCompletada.jsx";
import RefuerzoObligatorio from "./pages/RefuerzoObligatorio.jsx";
import LeccionRefuerzo from "./pages/LeccionRefuerzo.jsx";
import "./styles/global.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        {/* Ruta inicial */}
        <Route path="/" element={<Navigate to="/login" />} />

        {/* Autenticación */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Usuario nuevo */}
        <Route path="/welcome" element={<Welcome />} />

        {/* Dashboard */}
        <Route path="/dashboard" element={<Dashboard />} />

        {/* LECCIÓN (videos + preguntas) */}
        <Route path="/leccion" element={<Leccion />} />

        {/* FIN DE LECCIÓN */}
        <Route path="/leccion-completada" element={<LeccionCompletada />} />

        {/* SI FALLA TODO */}
        <Route path="/refuerzo-obligatorio" element={<RefuerzoObligatorio />} />

        <Route path="/leccion-refuerzo" element={<LeccionRefuerzo />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);