import React from "react";
export default function Footer(){ return (
  <footer className="site-footer">
    <div className="container">
      <div><strong>RoadHero</strong><div style={{fontSize:12,marginTop:6}}>© {new Date().getFullYear()} RoadHero</div></div>
      <div style={{display:"flex",gap:14,alignItems:"center"}}><a href="#" onClick={e=>e.preventDefault()}>Privacy</a><a href="#" onClick={e=>e.preventDefault()}>Terms</a><a href="#" onClick={e=>e.preventDefault()}>Help</a></div>
    </div>
  </footer>
); }
