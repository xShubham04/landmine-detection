import { useState } from "react"
import axios from "axios"

const API    = "http://localhost:5000"
const COLORS = { HIGH: "#ef4444", MEDIUM: "#f97316", LOW: "#eab308" }

export default function App() {
  const [dragOver,   setDragOver]   = useState(false)
  const [uploading,  setUploading]  = useState(false)
  const [result,     setResult]     = useState(null)
  const [resultImg,  setResultImg]  = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)

  // ── Handle file ───────────────────────────────────────────
  const handleFile = async (file) => {
    if (!file || !file.type.startsWith("image/")) return
    setPreviewUrl(URL.createObjectURL(file))
    setResult(null)
    setResultImg(null)
    setUploading(true)

    const form = new FormData()
    form.append("image", file)

    try {
      const r = await axios.post(`${API}/upload-detect`, form, {
        headers: { "Content-Type": "multipart/form-data" }
      })
      setResult(r.data)
      setResultImg(`${API}/result-image?t=${Date.now()}`)
    } catch (e) {
      alert("Detection failed — is Flask running on port 5000?")
    }
    setUploading(false)
  }

  const onDrop = (e) => {
    e.preventDefault(); setDragOver(false)
    handleFile(e.dataTransfer.files[0])
  }

  const reset = () => {
    setResult(null); setResultImg(null); setPreviewUrl(null)
  }

  const high   = result?.detections.filter(d => d.risk==="HIGH").length   || 0
  const medium = result?.detections.filter(d => d.risk==="MEDIUM").length || 0
  const low    = result?.detections.filter(d => d.risk==="LOW").length    || 0

  return (
    <div style={{ minHeight:"100vh", background:"#020917",
      color:"#e2e8f0", fontFamily:"'Courier New',monospace" }}>

      {/* Header */}
      <div style={{ background:"#0f172a", borderBottom:"1px solid #1e3a5f",
        padding:"14px 32px", display:"flex",
        alignItems:"center", gap:14 }}>
        <span style={{ fontSize:24 }}>🛰️</span>
        <div>
          <div style={{ fontSize:15, fontWeight:700,
            color:"#38bdf8", letterSpacing:3 }}>
            LANDMINE DETECTION SYSTEM
          </div>
          <div style={{ fontSize:9, color:"#64748b", letterSpacing:1 }}>
            Upload a thermal image · YOLOv8 AI · Instant Detection
          </div>
        </div>
      </div>

      {/* Body */}
      <div style={{ maxWidth:900, margin:"40px auto", padding:"0 24px" }}>

        {/* Upload Zone */}
        {!previewUrl && (
          <div
            onDragOver={e => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            onClick={() => document.getElementById("fileInput").click()}
            style={{
              border:`2px dashed ${dragOver ? "#38bdf8" : "#1e3a5f"}`,
              borderRadius:16, padding:"60px 32px",
              textAlign:"center", cursor:"pointer",
              background: dragOver ? "#0f2340" : "#0f172a",
              transition:"all .2s"
            }}>
            <div style={{ fontSize:48, marginBottom:16 }}>📡</div>
            <div style={{ fontSize:16, color:"#38bdf8",
              fontWeight:700, letterSpacing:2, marginBottom:8 }}>
              DROP THERMAL IMAGE HERE
            </div>
            <div style={{ fontSize:11, color:"#64748b" }}>
              or click to browse · JPG, PNG supported
            </div>
            <input id="fileInput" type="file" accept="image/*"
              style={{ display:"none" }}
              onChange={e => handleFile(e.target.files[0])}/>
          </div>
        )}

        {/* Loading */}
        {uploading && (
          <div style={{ textAlign:"center", padding:"60px 0" }}>
            <div style={{ fontSize:48, marginBottom:16,
              animation:"spin 1s linear infinite" }}>⏳</div>
            <div style={{ fontSize:16, color:"#38bdf8",
              fontWeight:700, letterSpacing:2 }}>
              ANALYZING IMAGE...
            </div>
            <div style={{ fontSize:11, color:"#64748b", marginTop:8 }}>
              Running YOLOv8 detection model
            </div>
          </div>
        )}

        {/* Results */}
        {result && !uploading && (
          <div style={{ display:"flex", flexDirection:"column", gap:20 }}>

            {/* Result Banner */}
            <div style={{
              background: result.has_mine ? "#2d0a0a" : "#0a2010",
              border:`2px solid ${result.has_mine ? "#ef4444" : "#4ade80"}`,
              borderRadius:14, padding:"24px 32px",
              textAlign:"center",
              boxShadow:`0 0 30px ${result.has_mine ? "#ef444430" : "#4ade8030"}`
            }}>
              <div style={{ fontSize:48, marginBottom:10 }}>
                {result.has_mine ? "⚠️" : "✅"}
              </div>
              <div style={{
                fontSize:24, fontWeight:700, letterSpacing:3,
                color: result.has_mine ? "#ef4444" : "#4ade80",
                marginBottom:6
              }}>
                {result.has_mine ? "LANDMINE DETECTED" : "AREA CLEAR"}
              </div>
              <div style={{ fontSize:12, color:"#94a3b8" }}>
                {result.has_mine
                  ? `${result.count} mine${result.count>1?"s":""} found in this image`
                  : "No landmines detected — area appears safe"}
              </div>
            </div>

            {/* Images side by side */}
            <div style={{ display:"grid",
              gridTemplateColumns:"1fr 1fr", gap:12 }}>
              <div style={{ background:"#0f172a",
                borderRadius:12, overflow:"hidden",
                border:"1px solid #1e3a5f" }}>
                <div style={{ padding:"8px 12px", fontSize:9,
                  color:"#64748b", letterSpacing:2,
                  borderBottom:"1px solid #1e3a5f" }}>
                  ORIGINAL IMAGE
                </div>
                <img src={previewUrl} alt="original"
                  style={{ width:"100%", display:"block" }}/>
              </div>

              <div style={{ background:"#0f172a",
                borderRadius:12, overflow:"hidden",
                border:`1px solid ${result.has_mine ? "#ef4444" : "#4ade80"}` }}>
                <div style={{ padding:"8px 12px", fontSize:9,
                  letterSpacing:2, borderBottom:"1px solid #1e3a5f",
                  color: result.has_mine ? "#ef4444" : "#4ade80" }}>
                  AI DETECTION OUTPUT
                </div>
                <img src={resultImg} alt="detection"
                  style={{ width:"100%", display:"block" }}/>
              </div>
            </div>

            {/* Stats */}
            {result.has_mine && (
              <div style={{ display:"grid",
                gridTemplateColumns:"repeat(3,1fr)", gap:12 }}>
                {[
                  { label:"HIGH RISK",   value:high,   color:"#ef4444" },
                  { label:"MEDIUM RISK", value:medium, color:"#f97316" },
                  { label:"LOW RISK",    value:low,    color:"#eab308" },
                ].map(s => (
                  <div key={s.label} style={{
                    background:"#0f172a", borderRadius:10,
                    padding:"16px", textAlign:"center",
                    border:`1px solid ${s.color}40`
                  }}>
                    <div style={{ fontSize:28, fontWeight:700,
                      color:s.color }}>{s.value}</div>
                    <div style={{ fontSize:9, color:"#64748b",
                      letterSpacing:1, marginTop:4 }}>{s.label}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Detection Cards */}
            {result.has_mine && (
              <div style={{ display:"flex",
                flexDirection:"column", gap:8 }}>
                <div style={{ fontSize:10, color:"#64748b",
                  letterSpacing:2, marginBottom:4 }}>
                  DETECTIONS
                </div>
                {result.detections.map((d,i) => (
                  <div key={i} style={{
                    background:"#0f172a", borderRadius:10,
                    padding:"14px 16px",
                    borderLeft:`4px solid ${COLORS[d.risk]}`,
                    display:"flex", justifyContent:"space-between",
                    alignItems:"center"
                  }}>
                    <div>
                      <div style={{ color:COLORS[d.risk],
                        fontWeight:700, fontSize:13, marginBottom:4 }}>
                        ⚠ MINE #{i+1} — {d.risk} RISK
                      </div>
                      <div style={{ fontSize:11, color:"#64748b" }}>
                        Bounding Box: [{d.bbox.join(", ")}]
                      </div>
                    </div>
                    <div style={{
                      background:`${COLORS[d.risk]}20`,
                      border:`1px solid ${COLORS[d.risk]}`,
                      borderRadius:8, padding:"8px 16px",
                      textAlign:"center"
                    }}>
                      <div style={{ fontSize:20, fontWeight:700,
                        color:COLORS[d.risk] }}>
                        {(d.confidence*100).toFixed(1)}%
                      </div>
                      <div style={{ fontSize:9, color:"#64748b" }}>
                        CONFIDENCE
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Upload another */}
            <button onClick={reset} style={{
              background:"transparent", color:"#38bdf8",
              border:"1px solid #38bdf8", borderRadius:8,
              padding:"12px", cursor:"pointer",
              fontFamily:"monospace", fontSize:12,
              fontWeight:700, letterSpacing:2,
              transition:"all .2s"
            }}>
              ↩ ANALYZE ANOTHER IMAGE
            </button>

          </div>
        )}
      </div>
    </div>
  )
}