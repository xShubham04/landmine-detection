const COLORS = { HIGH:"#ef4444", MEDIUM:"#f97316", LOW:"#eab308" }
const ICONS  = {
  landmine:  "💣",
  personnel: "👤",
  vehicle:   "🚗"
}

export default function ThreatCard({ detection: d, index }) {
  const color = COLORS[d.risk]
  const icon  = ICONS[d.class] || "⚠️"

  return (
    <div style={{
      background:"#0f172a", borderRadius:10,
      padding:"14px 16px",
      borderLeft:`4px solid ${color}`,
      display:"flex", justifyContent:"space-between",
      alignItems:"center"
    }}>
      <div>
        <div style={{ color, fontWeight:700,
          fontSize:13, marginBottom:4 }}>
          {icon} THREAT #{index+1} — {d.class?.toUpperCase()} · {d.risk} RISK
        </div>
        <div style={{ fontSize:11, color:"#64748b" }}>
          Bounding Box: [{d.bbox?.join(", ")}]
        </div>
      </div>
      <div style={{
        background:`${color}20`,
        border:`1px solid ${color}`,
        borderRadius:8, padding:"8px 16px",
        textAlign:"center", minWidth:80
      }}>
        <div style={{ fontSize:20, fontWeight:700, color }}>
          {(d.confidence*100).toFixed(1)}%
        </div>
        <div style={{ fontSize:9, color:"#64748b" }}>CONFIDENCE</div>
      </div>
    </div>
  )
}