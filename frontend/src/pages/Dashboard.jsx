import { useState, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import axios from "axios"

const API = "http://localhost:5000"
const RISK_COLORS = { HIGH: "#e45872", MEDIUM: "#c9912e", LOW: "#2f80ed" }
const RISK_GLOW   = { HIGH: "rgba(228,88,114,0.4)", MEDIUM: "rgba(201,145,46,0.4)", LOW: "rgba(0,212,255,0.3)" }
const THREAT_ICONS = {
  landmine: "💣", Artillery: "🔫", Missile: "🚀",
  Radar: "📡", "Rocket Launcher": "🚀",
  Soldier: "👤", Tank: "🛡", Vehicle: "🚗", personnel: "👤"
}

// ── Reusable glass panel ──────────────────────────────────────
function GlassPanel({ children, style = {}, glow = "rgba(47,128,237,0.08)", border = "rgba(47,128,237,0.15)" }) {
  return (
    <div style={{
      background: "rgba(255,255,255,0.78)",
      backdropFilter: "blur(20px)",
      border: `1px solid ${border}`,
      borderRadius: 12,
      boxShadow: `0 8px 32px rgba(34,52,84,0.12), inset 0 1px 0 rgba(255,255,255,0.04), 0 0 40px ${glow}`,
      position: "relative",
      overflow: "hidden",
      ...style
    }}>
      {/* Shine effect */}
      <div style={{
        position: "absolute", top: 0, left: 0, right: 0,
        height: 1, background: "linear-gradient(90deg,transparent,rgba(255,255,255,0.06),transparent)",
        pointerEvents: "none"
      }}/>
      {children}
    </div>
  )
}

// ── Animated radar ────────────────────────────────────────────
function Radar() {
  return (
    <div style={{ position: "relative", width: 100, height: 100,
      margin: "0 auto 28px" }}>
      {[100, 70, 40].map((s, i) => (
        <motion.div key={i}
          animate={{ opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 2, repeat: Infinity, delay: i * 0.3 }}
          style={{
            position: "absolute",
            width: s, height: s,
            border: "1px solid rgba(0,212,255,0.3)",
            borderRadius: "50%",
            top: (100-s)/2, left: (100-s)/2
          }}/>
      ))}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
        style={{
          position: "absolute", inset: 0,
          display: "flex", alignItems: "center", justifyContent: "center"
        }}>
        <div style={{
          width: 2, height: 50,
          background: "linear-gradient(transparent, #2f80ed)",
          transformOrigin: "bottom center",
          transform: "translateY(-50%)"
        }}/>
      </motion.div>
      <motion.div
        animate={{ scale: [1, 1.4, 1], opacity: [1, 0.5, 1] }}
        transition={{ duration: 2, repeat: Infinity }}
        style={{
          position: "absolute", top: "50%", left: "50%",
          transform: "translate(-50%,-50%)",
          width: 8, height: 8, borderRadius: "50%",
          background: "#2f80ed",
          boxShadow: "0 0 15px #2f80ed"
        }}/>
    </div>
  )
}

// ── Scanning animation ────────────────────────────────────────
function ScanOverlay() {
  return (
    <div style={{ position: "absolute", inset: 0,
      overflow: "hidden", pointerEvents: "none", borderRadius: 12 }}>
      <motion.div
        animate={{ y: ["-100%", "200%"] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: "linear" }}
        style={{
          position: "absolute", left: 0, right: 0,
          height: 3,
          background: "linear-gradient(90deg,transparent,#2f80ed,#20b486,#2f80ed,transparent)",
          boxShadow: "0 0 20px #2f80ed, 0 0 40px rgba(0,212,255,0.5)"
        }}/>
    </div>
  )
}

export default function Dashboard() {
  const [dragOver,   setDragOver]   = useState(false)
  const [uploading,  setUploading]  = useState(false)
  const [result,     setResult]     = useState(null)
  const [resultImg,  setResultImg]  = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)

  const handleFile = async (file) => {
    if (!file || !file.type.startsWith("image/")) return
    setPreviewUrl(URL.createObjectURL(file))
    setResult(null); setResultImg(null); setUploading(true)
    const form = new FormData()
    form.append("image", file)
    try {
      const r = await axios.post(`${API}/upload-detect`, form, {
        headers: { "Content-Type": "multipart/form-data" }
      })
      setResult(r.data)
      setResultImg(`${API}/result-image?t=${Date.now()}`)
    } catch {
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

  const high   = result?.detections.filter(d => d.risk === "HIGH").length   || 0
  const medium = result?.detections.filter(d => d.risk === "MEDIUM").length || 0
  const low    = result?.detections.filter(d => d.risk === "LOW").length    || 0

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "28px 28px 80px" }}>
      <AnimatePresence mode="wait">

        {/* ── Upload Zone ── */}
        {!previewUrl && (
          <motion.div key="upload"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}>

            <div style={{ textAlign: "center", marginBottom: 28 }}>
              <motion.h1
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                style={{
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  fontSize: 28, fontWeight: 900,
                  background: "linear-gradient(135deg,#20b486,#2f80ed,#ffffff)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  letterSpacing: 6, marginBottom: 8
                }}>
                UPLOAD INTELLIGENCE IMAGE
              </motion.h1>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
                style={{ fontSize: 11, color: "#5f6b7c", letterSpacing: 3 }}>
                THERMAL · RGB · SATELLITE · AERIAL IMAGERY
              </motion.p>
            </div>

            <motion.div
              onDragOver={e => { e.preventDefault(); setDragOver(true) }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              onClick={() => document.getElementById("fi").click()}
              whileHover={{ scale: 1.005 }}
              style={{
                background: dragOver
                  ? "rgba(32,180,134,0.05)"
                  : "rgba(255,255,255,0.72)",
                backdropFilter: "blur(20px)",
                border: `2px dashed ${dragOver ? "#20b486" : "rgba(47,128,237,0.2)"}`,
                borderRadius: 20,
                padding: "70px 40px",
                textAlign: "center", cursor: "pointer",
                transition: "all .3s",
                boxShadow: dragOver
                  ? "0 0 60px rgba(32,180,134,0.1), inset 0 0 60px rgba(32,180,134,0.03)"
                  : "0 0 40px rgba(34,52,84,0.1)"
              }}>

              <Radar />

              <motion.div
                animate={{ opacity: [0.7, 1, 0.7] }}
                transition={{ duration: 2, repeat: Infinity }}
                style={{
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  fontSize: 16, letterSpacing: 5,
                  color: dragOver ? "#20b486" : "#2f80ed",
                  marginBottom: 10
                }}>
                DROP IMAGE TO ANALYZE
              </motion.div>
              <div style={{ fontSize: 11, color: "#5f6b7c",
                letterSpacing: 2, marginBottom: 28 }}>
                or click to browse files
              </div>

              <div style={{ display: "flex", justifyContent: "center",
                gap: 10, flexWrap: "wrap" }}>
                {[
                  { icon: "💣", label: "LANDMINE THERMAL" },
                  { icon: "🛡", label: "MILITARY THREAT" },
                  { icon: "👤", label: "PERSONNEL" }
                ].map(t => (
                  <motion.div key={t.label}
                    whileHover={{ scale: 1.05, borderColor: "#2f80ed" }}
                    style={{
                      background: "rgba(47,128,237,0.04)",
                      border: "1px solid rgba(47,128,237,0.12)",
                      borderRadius: 20, padding: "6px 16px",
                      fontSize: 9, letterSpacing: 2,
                      color: "#5f6b7c", transition: "all .2s",
                      display: "flex", alignItems: "center", gap: 6
                    }}>
                    <span>{t.icon}</span> {t.label}
                  </motion.div>
                ))}
              </div>

              <input id="fi" type="file" accept="image/*"
                style={{ display: "none" }}
                onChange={e => handleFile(e.target.files[0])} />
            </motion.div>
          </motion.div>
        )}

        {/* ── Loading ── */}
        {uploading && (
          <motion.div key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}>
            <GlassPanel style={{ padding: "80px 40px",
              textAlign: "center" }}>
              <ScanOverlay />
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                style={{ fontSize: 50, marginBottom: 24,
                  display: "inline-block" }}>
                🛰
              </motion.div>
              <div style={{
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                fontSize: 18, letterSpacing: 5,
                background: "linear-gradient(90deg,#2f80ed,#20b486)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                marginBottom: 10
              }}>ANALYZING TARGET</div>
              <motion.div
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 1, repeat: Infinity }}
                style={{ fontSize: 10, color: "#5f6b7c", letterSpacing: 3 }}>
                RUNNING AI DETECTION PIPELINE...
              </motion.div>
              {/* Progress dots */}
              <div style={{ display: "flex", justifyContent: "center",
                gap: 8, marginTop: 24 }}>
                {[0,1,2,3,4].map(i => (
                  <motion.div key={i}
                    animate={{ opacity: [0.2, 1, 0.2], scale: [0.8, 1.2, 0.8] }}
                    transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
                    style={{
                      width: 6, height: 6, borderRadius: "50%",
                      background: "#2f80ed"
                    }}/>
                ))}
              </div>
            </GlassPanel>
          </motion.div>
        )}

        {/* ── Results ── */}
        {result && !uploading && (
          <motion.div key="results"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{ display: "flex", flexDirection: "column", gap: 16 }}>

            {/* Status Banner */}
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}>
              <GlassPanel
                glow={result.has_mine ? "rgba(228,88,114,0.15)" : "rgba(32,180,134,0.1)"}
                border={result.has_mine ? "rgba(228,88,114,0.4)" : "rgba(32,180,134,0.4)"}
                style={{ padding: "24px 32px" }}>
                {result.has_mine && (
                  <motion.div
                    animate={{ opacity: [0.03, 0.08, 0.03] }}
                    transition={{ duration: 1, repeat: Infinity }}
                    style={{
                      position: "absolute", inset: 0, borderRadius: 12,
                      background: "radial-gradient(ellipse at center,rgba(228,88,114,0.1),transparent)",
                      pointerEvents: "none"
                    }}/>
                )}
                <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                  <motion.div
                    animate={result.has_mine
                      ? { boxShadow: ["0 0 20px rgba(228,88,114,0.5)", "0 0 40px rgba(228,88,114,0.8)", "0 0 20px rgba(228,88,114,0.5)"] }
                      : { boxShadow: ["0 0 20px rgba(32,180,134,0.3)", "0 0 40px rgba(32,180,134,0.5)", "0 0 20px rgba(32,180,134,0.3)"] }
                    }
                    transition={{ duration: 1.5, repeat: Infinity }}
                    style={{
                      width: 64, height: 64, borderRadius: 12,
                      border: `2px solid ${result.has_mine ? "#e45872" : "#20b486"}`,
                      display: "flex", alignItems: "center",
                      justifyContent: "center", fontSize: 28,
                      background: result.has_mine ? "rgba(228,88,114,0.1)" : "rgba(32,180,134,0.1)",
                      flexShrink: 0
                    }}>
                    {result.has_mine ? "⚠" : "✓"}
                  </motion.div>
                  <div>
                    <div style={{
                      fontFamily: "'Plus Jakarta Sans', sans-serif",
                      fontSize: 26, fontWeight: 900,
                      background: result.has_mine
                        ? "linear-gradient(135deg,#e45872,#ff8800)"
                        : "linear-gradient(135deg,#20b486,#2f80ed)",
                      WebkitBackgroundClip: "text",
                      WebkitTextFillColor: "transparent",
                      letterSpacing: 4, marginBottom: 6
                    }}>
                      {result.has_mine ? "⚡ THREAT DETECTED" : "✓ AREA CLEAR"}
                    </div>
                    <div style={{ fontSize: 11, color: "#5f6b7c",
                      letterSpacing: 2 }}>
                      {result.has_mine
                        ? `${result.count} THREAT${result.count > 1 ? "S" : ""} IDENTIFIED · ${result.image_type?.toUpperCase()} SENSOR · ${result.detector_used?.toUpperCase()} MODULE`
                        : `NO THREATS DETECTED · ${result.image_type?.toUpperCase()} SENSOR · AREA IS SAFE TO PROCEED`}
                    </div>
                  </div>
                </div>
              </GlassPanel>
            </motion.div>

            {/* Images */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              style={{ display: "grid",
                gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <GlassPanel style={{ padding: 0, overflow: "hidden" }}>
                <div style={{ padding: "10px 14px 8px",
                  fontSize: 9, color: "#5f6b7c", letterSpacing: 3,
                  borderBottom: "1px solid rgba(47,128,237,0.08)" }}>
                  ◈ ORIGINAL IMAGE
                </div>
                <img src={previewUrl} alt="original"
                  style={{ width: "100%", display: "block",
                    maxHeight: 320, objectFit: "contain",
                    background: "#edf3fb" }}/>
              </GlassPanel>
              <GlassPanel
                glow={result.has_mine ? "rgba(228,88,114,0.1)" : "rgba(32,180,134,0.08)"}
                border={result.has_mine ? "rgba(228,88,114,0.25)" : "rgba(32,180,134,0.25)"}
                style={{ padding: 0, overflow: "hidden" }}>
                <div style={{
                  padding: "10px 14px 8px", fontSize: 9,
                  letterSpacing: 3,
                  color: result.has_mine ? "#e45872" : "#20b486",
                  borderBottom: "1px solid rgba(47,128,237,0.08)"
                }}>
                  ◈ AI DETECTION OUTPUT
                </div>
                <img src={resultImg} alt="detection"
                  style={{ width: "100%", display: "block",
                    maxHeight: 320, objectFit: "contain",
                    background: "#edf3fb" }}/>
              </GlassPanel>
            </motion.div>

            {/* Stats */}
            {result.has_mine && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                style={{ display: "grid",
                  gridTemplateColumns: "repeat(3,1fr)", gap: 12 }}>
                {[
                  { label: "HIGH RISK",   value: high,   color: "#e45872", glow: "rgba(228,88,114,0.2)" },
                  { label: "MEDIUM RISK", value: medium, color: "#c9912e", glow: "rgba(201,145,46,0.2)" },
                  { label: "LOW RISK",    value: low,    color: "#2f80ed", glow: "rgba(0,212,255,0.2)" },
                ].map((s, i) => (
                  <motion.div key={s.label}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.35 + i * 0.08 }}>
                    <GlassPanel glow={s.glow}
                      border={`${s.color}40`}
                      style={{ padding: "20px", textAlign: "center" }}>
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.4 + i * 0.08, type: "spring" }}
                        style={{
                          fontFamily: "'Plus Jakarta Sans', sans-serif",
                          fontSize: 42, fontWeight: 900,
                          color: s.color,
                          textShadow: `0 0 30px ${s.color}`,
                          lineHeight: 1
                        }}>{s.value}</motion.div>
                      <div style={{ fontSize: 9, color: "#5f6b7c",
                        letterSpacing: 3, marginTop: 8 }}>
                        {s.label}
                      </div>
                    </GlassPanel>
                  </motion.div>
                ))}
              </motion.div>
            )}

            {/* Threat Cards */}
            {result.has_mine && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}>
                <div style={{ fontSize: 9, color: "#5f6b7c",
                  letterSpacing: 3, marginBottom: 10,
                  display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 20, height: 1,
                    background: "#5f6b7c" }}/>
                  THREAT ASSESSMENT REPORT
                  <div style={{ flex: 1, height: 1,
                    background: "rgba(58,96,112,0.3)" }}/>
                </div>
                <div style={{ display: "flex",
                  flexDirection: "column", gap: 8 }}>
                  {result.detections.map((d, i) => {
                    const col  = RISK_COLORS[d.risk]
                    const glow = RISK_GLOW[d.risk]
                    const icon = THREAT_ICONS[d.class] || "⚠"
                    return (
                      <motion.div key={i}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.45 + i * 0.07 }}>
                        <GlassPanel glow={glow}
                          border={`${col}30`}
                          style={{ padding: "14px 20px" }}>
                          <div style={{ display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center" }}>
                            <div style={{ display: "flex",
                              alignItems: "center", gap: 14 }}>
                              <div style={{
                                width: 44, height: 44, borderRadius: 8,
                                border: `1px solid ${col}50`,
                                background: `${col}10`,
                                display: "flex", alignItems: "center",
                                justifyContent: "center", fontSize: 20,
                                boxShadow: `0 0 20px ${glow}`
                              }}>{icon}</div>
                              <div>
                                <div style={{
                                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                                  fontSize: 11, color: col,
                                  letterSpacing: 2, marginBottom: 4
                                }}>
                                  TARGET #{i + 1} · {d.class?.toUpperCase()}
                                </div>
                                <div style={{ fontSize: 10,
                                  color: "#5f6b7c", letterSpacing: 1 }}>
                                  RISK LEVEL: {d.risk} &nbsp;·&nbsp;
                                  BOX [{d.bbox?.join(", ")}]
                                </div>
                              </div>
                            </div>
                            <div style={{ textAlign: "center" }}>
                              <div style={{
                                fontFamily: "'Plus Jakarta Sans', sans-serif",
                                fontSize: 28, fontWeight: 900,
                                color: col,
                                textShadow: `0 0 20px ${col}`,
                                lineHeight: 1
                              }}>
                                {(d.confidence * 100).toFixed(1)}
                                <span style={{ fontSize: 13 }}>%</span>
                              </div>
                              <div style={{ fontSize: 8,
                                color: "#5f6b7c", letterSpacing: 2,
                                marginTop: 3 }}>CONFIDENCE</div>
                            </div>
                          </div>
                        </GlassPanel>
                      </motion.div>
                    )
                  })}
                </div>
              </motion.div>
            )}

            {/* Reset */}
            <motion.button
              onClick={reset}
              whileHover={{ scale: 1.01,
                boxShadow: "0 0 30px rgba(0,212,255,0.1)" }}
              whileTap={{ scale: 0.99 }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              style={{
                background: "rgba(255,255,255,0.72)",
                backdropFilter: "blur(10px)",
                color: "#5f6b7c",
                border: "1px solid rgba(47,128,237,0.1)",
                borderRadius: 8, padding: "14px",
                cursor: "pointer", width: "100%",
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                fontSize: 10, letterSpacing: 4,
                transition: "all .2s"
              }}>
              ← NEW ANALYSIS
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}