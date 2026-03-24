import { useState } from "react"

export default function UploadZone({ onFile }) {
  const [dragOver, setDragOver] = useState(false)

  const onDrop = (e) => {
    e.preventDefault(); setDragOver(false)
    onFile(e.dataTransfer.files[0])
  }

  return (
    <div
      onDragOver={e => { e.preventDefault(); setDragOver(true) }}
      onDragLeave={() => setDragOver(false)}
      onDrop={onDrop}
      onClick={() => document.getElementById("fileInput").click()}
      style={{
        border:`2px dashed ${dragOver ? "#38bdf8" : "#1e3a5f"}`,
        borderRadius:16, padding:"80px 32px",
        textAlign:"center", cursor:"pointer",
        background: dragOver ? "#0f2340" : "#0f172a",
        transition:"all .2s"
      }}>
      <div style={{ fontSize:52, marginBottom:16 }}>📡</div>
      <div style={{ fontSize:16, color:"#38bdf8",
        fontWeight:700, letterSpacing:2, marginBottom:8 }}>
        DROP IMAGE HERE TO ANALYZE
      </div>
      <div style={{ fontSize:11, color:"#64748b",
        marginBottom:16 }}>
        or click to browse · JPG, PNG supported
      </div>
      <div style={{ display:"flex", justifyContent:"center",
        gap:12, flexWrap:"wrap" }}>
        {["💣 Thermal Landmine", "👤 Personnel", "🚗 Vehicle"].map(t => (
          <span key={t} style={{
            background:"#1e293b", border:"1px solid #334155",
            borderRadius:20, padding:"4px 12px",
            fontSize:10, color:"#94a3b8"
          }}>{t}</span>
        ))}
      </div>
      <input id="fileInput" type="file" accept="image/*"
        style={{ display:"none" }}
        onChange={e => onFile(e.target.files[0])}/>
    </div>
  )
}