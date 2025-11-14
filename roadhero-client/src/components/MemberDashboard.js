// src/components/MemberDashboard.js
import React, { useEffect, useState } from "react";
import API from "../api";
import MapLeaf from "./MapLeaf";
import "./MemberDashboard.css";

export default function MemberDashboard(){
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  async function loadReports(){
    try{
      setLoading(true);
      setErr("");
      const res = await API.get("/api/reports");
      const normalized = (res.data || []).map(r => ({
        ...r,
        photoUrl: r.photoUrl && r.photoUrl.startsWith("http") ? r.photoUrl : (r.photoUrl ? `${window.location.protocol}//${window.location.hostname}:${window.location.port}${r.photoUrl}` : null),
        lat: typeof r.lat === "number" ? r.lat : parseFloat(r.lat),
        lng: typeof r.lng === "number" ? r.lng : parseFloat(r.lng),
      }));
      setReports(normalized);
    }catch(e){
      console.error(e);
      setErr(e?.response?.data?.error || "Failed to load reports");
    }finally{
      setLoading(false);
    }
  }

  useEffect(()=>{ loadReports(); },[]);

  async function changeStatus(id, status){
    try{
      await API.put(`/api/reports/${id}/status`, { status });
      await loadReports();
    }catch(e){
      console.error(e);
      alert("Status change failed");
    }
  }

  async function giveReward(userId){
    const pts = prompt("Give how many points?", "10");
    if(!pts) return;
    try{
      const res = await API.post("/api/rewards/give", { userId, points: Number(pts) });
      alert("Points given. User now has: " + res.data.points);
      await loadReports();
    }catch(e){
      console.error(e);
      alert("Give reward failed");
    }
  }

  function severityClass(sev){
    if(sev === 'high') return "sev-blue";
    if(sev === 'medium') return "sev-yellow";
    return "sev-green";
  }

  return (
    <div className="container">
      <div className="header-row">
        <h2>Member — Reports</h2>
        <div className="total-count">Total: {reports.length}</div>
      </div>

      {loading && <div className="card">Loading...</div>}
      {err && <div className="card error">{err}</div>}

      <div className="reports-grid">
        {reports.map(r => (
          <div key={r._id} className="report-card">
            <div className="report-left">
              <img
                src={r.photoUrl || "/placeholder.png"}
                alt="pothole"
                className="report-photo"
                onError={(e)=>{ e.target.onerror=null; e.target.src="/placeholder.png"; }}
                onClick={() => window.open(r.photoUrl || "/placeholder.png", "_blank")}
              />
            </div>

            <div className="report-right">
              <div className="card-head-row">
                <div>
                  <h4 className="report-title">{r.description || "No description"}</h4>
                  <div className="report-sub">Reporter: {r.reportedBy?.name || "Unknown"}</div>
                </div>
                <div className="card-severity">
                  <span className={`sev-dot ${severityClass(r.severity)}`} title={r.severity}></span>
                  <div className="sev-badge">{r.severity}</div>
                </div>
              </div>

              <div className="report-meta">Lat: {Number(r.lat).toFixed(6)} • Lng: {Number(r.lng).toFixed(6)}</div>
              <div className="report-meta">Status: <strong>{r.status}</strong></div>

              <div className="map-area">
                { (r.lat && r.lng) ? (
                  <MapLeaf
                    center={{lat: r.lat, lng: r.lng}}
                    marker={{lat: r.lat, lng: r.lng}}
                    zoom={15}
                    accuracy={Math.min(200, r.pointsAwarded ? r.pointsAwarded * 5 : 20)}
                    onMarkerChange={()=>{}}
                  />
                ) : <div className="no-map">No location</div>}
              </div>

              <div className="report-actions">
                {r.status !== 'verified' ? (
                  <button className="btn" onClick={()=>changeStatus(r._id,'verified')}>Mark Verified</button>
                ) : (
                  <button className="btn" onClick={()=>changeStatus(r._1d,'reported')}>Unmark Verified</button>
                )}
                <button className="btn ghost" onClick={()=>giveReward(r.reportedBy?._id || r.reportedBy)}>Give Reward</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
