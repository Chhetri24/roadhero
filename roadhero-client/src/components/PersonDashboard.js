// src/components/PersonDashboard.js
import React, { useEffect, useState } from "react";
import API from "../api";
import MapLeaf from "./MapLeaf";
import "./PersonDashboard.css";

export default function PersonDashboard(){
  const [image, setImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [lat, setLat] = useState(null);
  const [lng, setLng] = useState(null);
  const [accuracy, setAccuracy] = useState(null);
  const [gpsStatus, setGpsStatus] = useState("idle");
  const [description, setDescription] = useState("");
  const [severity, setSeverity] = useState("medium");
  const [me, setMe] = useState({ name: "You", points: 0 });
  const [msg, setMsg] = useState("");

  useEffect(()=>{ (async ()=>{ try{ const r = await API.get("/api/users/me"); setMe(r.data); }catch(e){} })(); },[]);

  useEffect(()=>{ if(image){ const url = URL.createObjectURL(image); setPreviewUrl(url); return ()=>URL.revokeObjectURL(url); } else setPreviewUrl(null); },[image]);

  function acquireGPS(){
    if(!navigator.geolocation){ alert("Geolocation not supported"); return; }
    setGpsStatus("pending");
    navigator.geolocation.getCurrentPosition((pos)=>{
      setLat(pos.coords.latitude);
      setLng(pos.coords.longitude);
      setAccuracy(pos.coords.accuracy || null);
      setGpsStatus("done");
      setMsg(`GPS locked — accuracy ±${Math.round(pos.coords.accuracy||0)} m`);
    }, (err)=>{
      console.error(err);
      setGpsStatus("error");
      setMsg("GPS error — allow location");
      alert("Allow location permission and try again.");
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  }

  async function submitReport(){
    if(!lat || !lng) return alert("Please capture your GPS location and confirm on the map.");
    if(!image) return alert("Attach a photo.");
    if(accuracy && accuracy > 3000){
      if(!window.confirm(`GPS accuracy is ±${Math.round(accuracy)} m (coarse). Submit anyway?`)) return;
    }
    try{
      const form = new FormData();
      form.append("photo", image);
      form.append("lat", lat);
      form.append("lng", lng);
      form.append("description", description);
      form.append("severity", severity);
      const res = await API.post("/api/reports", form, { headers: { "Content-Type": "multipart/form-data" }});
      setMsg("Report submitted: " + (res.data.report?.status || "reported"));
      setImage(null); setDescription("");
      const r = await API.get("/api/users/me"); setMe(r.data);
    }catch(e){
      console.error(e);
      setMsg("Submit failed: " + (e?.response?.data?.error || e.message));
      alert("Submit failed — see console");
    }
  }

  return (
    <div className="container">
      <div className="hero-row">
        <img src="https://images.unsplash.com/photo-1542831371-d531d36971e6?auto=format&fit=crop&w=500&q=60" alt="cleanup-left" className="hero-img" />
        <div className="hero-center card">
          <h3>Road Hero — Report a pothole</h3>
          <p className="sub">Capture your location, attach a clear photo, set severity, and submit. Verified reports earn points.</p>

          <div className="control-row">
            <div className="gps-group">
              <button className="btn-primary" onClick={acquireGPS}>{gpsStatus === "pending" ? "Acquiring..." : "Get My GPS Location"}</button>
              <button className="btn ghost" onClick={()=>{ setLat(null); setLng(null); setAccuracy(null); setGpsStatus("idle"); setMsg(""); }}>Clear</button>
              <div className="gps-info">
                <div>Points: <span className="badge">{me.points}</span></div>
                <div className="accuracy">{gpsStatus === "done" ? `Accuracy ±${Math.round(accuracy||0)} m` : gpsStatus === "pending" ? "Acquiring..." : "No GPS"}</div>
              </div>
            </div>
          </div>
        </div>
        <img src="https://images.unsplash.com/photo-1506784983877-45594efa4cbe?auto=format&fit=crop&w=500&q=60" alt="cleanup-right" className="hero-img" />
      </div>

      <div className="card form-card">
        <h4>Confirm location on the map & upload</h4>
        <MapLeaf center={lat && lng ? {lat,lng} : undefined} marker={lat && lng ? {lat,lng} : null} accuracy={accuracy} zoom={16} onMarkerChange={(pos)=>{ setLat(pos.lat); setLng(pos.lng); setMsg(`Location adjusted to ${pos.lat.toFixed(6)}, ${pos.lng.toFixed(6)}`); }} />

        <div className="form-row">
          <div className="left-col">
            <label className="form-label">Photo (required)</label>
            <input type="file" accept="image/*" onChange={e => setImage(e.target.files[0] || null)} />
            {previewUrl && <div className="preview"><img src={previewUrl} alt="preview" /></div>}
          </div>

          <div className="right-col">
            <label className="form-label">Description</label>
            <textarea className="form-control" value={description} onChange={e => setDescription(e.target.value)} />
            <label className="form-label" style={{marginTop:12}}>Severity</label>
            <select className="form-control" value={severity} onChange={e => setSeverity(e.target.value)}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>

            <div style={{marginTop:12, display:'flex', gap:8}}>
              <button className="btn-primary" onClick={submitReport}>Submit Report</button>
              <button className="btn ghost" onClick={()=>{ setImage(null); setDescription(""); setMsg(""); }}>Clear</button>
            </div>

            {msg && <div style={{marginTop:10}} className="meta">{msg}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
