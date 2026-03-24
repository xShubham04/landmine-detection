// ============================================================
// History.jsx
// ============================================================
import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import axios from "axios"

const API = "http://localhost:5000"

function GlassPanel({ children, style = {}, glow = "rgba(47,128,237,0.05)", border = "rgba(47,128,237,0.12)" }) {
  return (
    <div style={{
      background: "rgba(255,255,255,0.78)", backdropFilter: "blur(20px)",
      border: `1px solid ${border}`, borderRadius: 12,
      boxShadow: `0 8px 32px rgba(34,52,84,0.12), 0 0 40px ${glow}`,
      position: "relative", overflow: "hidden", ...style
    }}>
      <div style={{
        position: "absolute", top: 0, left: 0, right: 0, height: 1,
        background: "linear-gradient(90deg,transparent,rgba(255,255,255,0.05),transparent)",
        pointerEvents: "none"
      }}/>
      {children}
    </div>
  )
}

export default function History() {
  const [missions, setMissions] = useState([])
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    axios.get(`${API}/history`)
      .then(r => { setMissions(r.data.missions); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "28px 28px 80px" }}>

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
        style={{ marginBottom: 28 }}>
        <h1 style={{
          fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 22, fontWeight: 900,
          background: "linear-gradient(135deg,#20b486,#2f80ed)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          letterSpacing: 5, marginBottom: 6
        }}>MISSION HISTORY</h1>
        <p style={{ fontSize: 10, color: "#5f6b7c", letterSpacing: 3 }}>
          {missions.length} MISSIONS STORED IN MONGODB ATLAS
        </p>
      </motion.div>

      {loading && (
        <GlassPanel style={{ padding: "60px", textAlign: "center" }}>
          <motion.div animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            style={{ fontSize: 32, marginBottom: 16, display: "inline-block" }}>🛰</motion.div>
          <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontSize: 12, color: "#2f80ed", letterSpacing: 4 }}>
            LOADING MISSIONS...
          </div>
        </GlassPanel>
      )}

      {!loading && missions.length === 0 && (
        <GlassPanel style={{ padding: "60px", textAlign: "center" }}>
          <div style={{ fontSize: 40, marginBottom: 16 }}>📭</div>
          <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontSize: 12, color: "#5f6b7c", letterSpacing: 3 }}>
            NO MISSIONS YET
          </div>
          <div style={{ fontSize: 10, color: "#8391a3",
            letterSpacing: 2, marginTop: 8 }}>
            Run a detection to see results here
          </div>
        </GlassPanel>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {missions.map((m, i) => {
          const high = m.detections?.filter(d => d.risk === "HIGH").length || 0
          const col  = m.has_mine ? "#e45872" : "#20b486"
          return (
            <motion.div key={i}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}>
              <GlassPanel
                glow={m.has_mine ? "rgba(228,88,114,0.06)" : "rgba(32,180,134,0.05)"}
                border={`${col}25`}
                style={{ padding: "16px 22px" }}>
                <div style={{ display: "flex",
                  justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: 8,
                      border: `1px solid ${col}40`,
                      background: `${col}10`, fontSize: 20,
                      display: "flex", alignItems: "center", justifyContent: "center"
                    }}>{m.has_mine ? "⚠️" : "✅"}</div>
                    <div>
                      <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif",
                        fontSize: 11, color: col, letterSpacing: 2, marginBottom: 4 }}>
                        {m.has_mine ? "THREAT DETECTED" : "AREA CLEAR"}
                      </div>
                      <div style={{ fontSize: 10, color: "#94a3b8", marginBottom: 2 }}>
                        📁 {m.filename}
                      </div>
                      <div style={{ fontSize: 9, color: "#5f6b7c", letterSpacing: 1 }}>
                        🕒 {m.timestamp}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                    {m.has_mine && (
                      <>
                        <div style={{ textAlign: "center" }}>
                          <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif",
                            fontSize: 22, color: "#e45872",
                            textShadow: "0 0 15px rgba(228,88,114,0.5)" }}>
                            {m.detection_count}
                          </div>
                          <div style={{ fontSize: 8, color: "#5f6b7c",
                            letterSpacing: 2 }}>THREATS</div>
                        </div>
                        <div style={{ textAlign: "center" }}>
                          <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif",
                            fontSize: 22, color: "#e45872" }}>{high}</div>
                          <div style={{ fontSize: 8, color: "#5f6b7c",
                            letterSpacing: 2 }}>HIGH RISK</div>
                        </div>
                      </>
                    )}
                    <div style={{
                      background: `${col}15`, border: `1px solid ${col}50`,
                      borderRadius: 6, padding: "5px 14px",
                      fontFamily: "'Plus Jakarta Sans', sans-serif",
                      fontSize: 9, letterSpacing: 2, color: col
                    }}>
                      {m.has_mine ? "THREAT" : "CLEAR"}
                    </div>
                  </div>
                </div>
              </GlassPanel>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}