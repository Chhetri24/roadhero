// src/components/NavBar.js
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api";
import "./NavBar.css";

export default function NavBar(){
  const nav = useNavigate();
  const [user, setUser] = useState({ name: localStorage.getItem("name") || "Guest", points: Number(localStorage.getItem("points")||0) });

  async function refresh(){
    try {
      const r = await API.get("/api/users/me");
      setUser({ name: r.data.name || "You", points: r.data.points || 0 });
      localStorage.setItem("name", r.data.name || "");
      localStorage.setItem("points", String(r.data.points || 0));
    } catch(e){ /* ignore */ }
  }

  useEffect(()=>{ refresh(); const id = setInterval(refresh,15000); return ()=>clearInterval(id); },[]);

  function logout(){
    localStorage.removeItem("token"); localStorage.removeItem("role"); localStorage.removeItem("name"); localStorage.removeItem("points");
    nav("/login");
  }

  return (
    <div className="rh-navbar">
      <div className="rh-left">
        <div className="rh-brand-badge">RH</div>
        <div className="rh-brand">
          <div className="brand-title">Road Hero</div>
          <div className="brand-sub">Report • Verify • Reward</div>
        </div>
      </div>

      <div className="rh-right">
        <div className="rh-user-info">
          <div className="user-name">{user.name}</div>
          <div className="user-points"><span className="points-bubble">{user.points}</span> points</div>
        </div>
        <button className="rh-logout-btn" onClick={logout}>Logout</button>
      </div>
    </div>
  );
}
