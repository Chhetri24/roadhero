// src/components/Login.js
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api";

export default function Login(){
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const nav = useNavigate();

  async function login(e){
    e.preventDefault();
    try{
      const res = await API.post("/api/auth/login", { email, password });
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("role", res.data.role);
      if(res.data.name) localStorage.setItem("name", res.data.name);
      if(typeof res.data.points !== "undefined") localStorage.setItem("points", String(res.data.points));
      if(res.data.role === "member") nav("/member"); else nav("/person");
    }catch(err){ console.error(err); alert("Invalid login"); }
  }

  return (
    <div className="container" style={{ display:'flex', justifyContent:'center', paddingTop:30 }}>
      <div className="card" style={{ maxWidth:520, width:'100%', padding:20 }}>
        <h2 style={{textAlign:'center'}}>Road Hero — Login</h2>
        <p style={{textAlign:'center', color:'#555'}}>Login as person or member. sample: person@example.com / pass123</p>
        <form onSubmit={login} style={{ display:'grid', gap:10 }}>
          <input className="form-control" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} />
          <input className="form-control" placeholder="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
          <div style={{ display:'flex', gap:8 }}>
            <button className="btn-primary" type="submit" style={{ flex:1 }}>Login</button>
            <button className="btn ghost" type="button" onClick={() => { setEmail('person@example.com'); setPassword('pass123'); }}>Fill person</button>
            <button className="btn ghost" type="button" onClick={() => { setEmail('member@example.com'); setPassword('memberpass'); }}>Fill member</button>
          </div>
        </form>
      </div>
    </div>
  );
}
