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

function AnimatedNumber({ value, color }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 200 }}
      style={{
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        fontSize: 48, fontWeight: 900, color,
        textShadow: `0 0 30px ${color}`, lineHeight: 1
      }}>
      {value}
    </motion.div>
  )
}

export default function Stats() {
  const [stats,   setStats]   = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    axios.get(`${API}/stats`)
      .then(r => { setStats(r.data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const detectionRate = stats?.total_missions > 0
    ? ((stats.mines_found / stats.total_missions) * 100).toFixed(1)
    : 0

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
        }}>SYSTEM STATISTICS</h1>
        <p style={{ fontSize: 10, color: "#5f6b7c", letterSpacing: 3 }}>
          REAL-TIME PERFORMANCE METRICS FROM MONGODB ATLAS
        </p>
      </motion.div>

      {loading ? (
        <GlassPanel style={{ padding: "60px", textAlign: "center" }}>
          <motion.div animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            style={{ fontSize: 32, display: "inline-block", marginBottom: 16 }}>📡</motion.div>
          <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif",
            fontSize: 12, color: "#2f80ed", letterSpacing: 4 }}>
            LOADING STATS...
          </div>
        </GlassPanel>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

          {/* Stat Cards */}
          <div style={{ display: "grid",
            gridTemplateColumns: "repeat(2,1fr)", gap: 12 }}>
            {[
              { icon:"🛰️", label:"TOTAL MISSIONS",       value: stats?.total_missions || 0, color:"#2f80ed", glow:"rgba(0,212,255,0.15)" },
              { icon:"⚠️", label:"THREATS DETECTED",     value: stats?.mines_found    || 0, color:"#e45872", glow:"rgba(228,88,114,0.15)" },
              { icon:"✅", label:"AREAS CLEAR",           value: stats?.areas_clear    || 0, color:"#20b486", glow:"rgba(32,180,134,0.12)" },
              { icon:"🔴", label:"HIGH RISK DETECTIONS", value: stats?.high_risk      || 0, color:"#c9912e", glow:"rgba(201,145,46,0.15)" },
            ].map((s, i) => (
              <motion.div key={s.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}>
                <GlassPanel glow={s.glow} border={`${s.color}30`}
                  style={{ padding: "28px", textAlign: "center" }}>
                  <div style={{ fontSize: 32, marginBottom: 12 }}>{s.icon}</div>
                  <AnimatedNumber value={s.value} color={s.color} />
                  <div style={{ fontSize: 9, color: "#5f6b7c",
                    letterSpacing: 3, marginTop: 10 }}>{s.label}</div>
                </GlassPanel>
              </motion.div>
            ))}
          </div>

          {/* Detection Rate Bar */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}>
            <GlassPanel style={{ padding: "24px 28px" }}>
              <div style={{ fontSize: 9, color: "#5f6b7c",
                letterSpacing: 3, marginBottom: 16 }}>
                THREAT DETECTION RATE
              </div>
              <div style={{ display: "flex",
                alignItems: "center", gap: 16 }}>
                <div style={{ flex: 1, height: 8, background: "rgba(47,128,237,0.08)",
                  borderRadius: 4, overflow: "hidden",
                  border: "1px solid rgba(47,128,237,0.1)" }}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${detectionRate}%` }}
                    transition={{ duration: 1.5, delay: 0.5, ease: "easeOut" }}
                    style={{
                      height: "100%", borderRadius: 4,
                      background: "linear-gradient(90deg,#2f80ed,#e45872)",
                      boxShadow: "0 0 10px rgba(0,212,255,0.5)"
                    }}/>
                </div>
                <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif",
                  fontSize: 18, fontWeight: 900, color: "#2f80ed",
                  textShadow: "0 0 20px #2f80ed", minWidth: 70,
                  textAlign: "right" }}>
                  {detectionRate}%
                </div>
              </div>
              <div style={{ fontSize: 9, color: "#5f6b7c",
                letterSpacing: 2, marginTop: 10 }}>
                {stats?.mines_found} THREATS FOUND IN {stats?.total_missions} TOTAL MISSIONS
              </div>
            </GlassPanel>
          </motion.div>

          {/* Model Status */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}>
            <GlassPanel style={{ padding: "24px 28px" }}>
              <div style={{ fontSize: 9, color: "#5f6b7c",
                letterSpacing: 3, marginBottom: 16 }}>
                ACTIVE AI MODELS
              </div>
              {[
                { name: "Landmine Detector",  tech: "YOLOv8n · Thermal Imaging · Northumbria Dataset", status: true,  color: "#e45872" },
                { name: "Military Detector",  tech: "YOLOv8n · KIIT-MiTA · 7 Threat Classes",         status: true,  color: "#c9912e" },
                { name: "Personnel Detector", tech: "YOLOv8n · COCO Pretrained · Person Class",        status: true,  color: "#2f80ed" },
              ].map((m, i) => (
                <motion.div key={m.name}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.55 + i * 0.08 }}
                  style={{
                    display: "flex", justifyContent: "space-between",
                    alignItems: "center", padding: "14px 0",
                    borderBottom: i < 2 ? "1px solid rgba(47,128,237,0.06)" : "none"
                  }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={{
                      width: 8, height: 8, borderRadius: "50%",
                      background: m.status ? "#20b486" : "#e45872",
                      boxShadow: `0 0 10px ${m.status ? "#20b486" : "#e45872"}`
                    }}/>
                    <div>
                      <div style={{ fontFamily: "'Plus Jakarta Sans', sans-serif",
                        fontSize: 11, color: "#1f2937",
                        letterSpacing: 2, marginBottom: 3 }}>
                        {m.name}
                      </div>
                      <div style={{ fontSize: 9, color: "#5f6b7c",
                        letterSpacing: 1 }}>{m.tech}</div>
                    </div>
                  </div>
                  <motion.div
                    animate={{ opacity: [0.7, 1, 0.7] }}
                    transition={{ duration: 2, repeat: Infinity, delay: i * 0.3 }}
                    style={{
                      background: m.status ? "rgba(32,180,134,0.1)" : "rgba(228,88,114,0.1)",
                      border: `1px solid ${m.status ? "rgba(32,180,134,0.4)" : "rgba(228,88,114,0.4)"}`,
                      borderRadius: 6, padding: "4px 14px",
                      fontFamily: "'Plus Jakarta Sans', sans-serif",
                      fontSize: 8, letterSpacing: 3,
                      color: m.status ? "#20b486" : "#e45872"
                    }}>
                    {m.status ? "ONLINE" : "OFFLINE"}
                  </motion.div>
                </motion.div>
              ))}
            </GlassPanel>
          </motion.div>
        </div>
      )}
    </div>
  )
}