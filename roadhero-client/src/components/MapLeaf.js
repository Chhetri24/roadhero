// src/components/MapLeaf.js
import React from "react";
import { MapContainer, TileLayer, Marker, Circle, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// fix icon paths
try {
  delete L.Icon.Default.prototype._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png",
    iconUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
    shadowUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
  });
} catch (e) {}

function ClickHandler({ onClick }) {
  useMapEvents({
    click(e) { if(onClick) onClick(e.latlng); }
  });
  return null;
}

export default function MapLeaf({ center={lat:20.5937,lng:78.9629}, marker=null, accuracy=null, zoom=13, onMarkerChange }) {
  const safeCenter = center && center.lat && center.lng ? center : { lat: 20.5937, lng: 78.9629 };
  return (
    <div style={{ width:'100%', height:240, borderRadius:8, overflow:'hidden' }}>
      <MapContainer center={[safeCenter.lat, safeCenter.lng]} zoom={zoom} style={{ height:'100%', width:'100%' }}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='© OpenStreetMap contributors' />
        <ClickHandler onClick={(latlng)=> onMarkerChange && onMarkerChange({ lat: latlng.lat, lng: latlng.lng })} />
        { marker && (
          <>
            <Marker position={[marker.lat, marker.lng]} draggable={!!onMarkerChange} eventHandlers={{
              dragend: (e) => {
                const pos = e.target.getLatLng();
                if(onMarkerChange) onMarkerChange({ lat: pos.lat, lng: pos.lng });
              }
            }} />
            {accuracy && <Circle center={[marker.lat, marker.lng]} radius={accuracy} pathOptions={{ color:'#1976d2', fillOpacity:0.06 }} />}
          </>
        )}
      </MapContainer>
    </div>
  );
}
