// src/App.js
import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./components/Login";
import PersonDashboard from "./components/PersonDashboard";
import MemberDashboard from "./components/MemberDashboard";
import NavBar from "./components/NavBar";

function RequireAuth({ children, roles }) {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");
  if(!token) return <Navigate to="/login" replace />;
  if(roles && roles.length && !roles.includes(role)) return <Navigate to="/login" replace />;
  return children;
}

export default function App(){
  return (
    <BrowserRouter>
      <NavBar />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/person" element={<RequireAuth roles={['person','member']}><PersonDashboard /></RequireAuth>} />
        <Route path="/member" element={<RequireAuth roles={['member']}><MemberDashboard /></RequireAuth>} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
