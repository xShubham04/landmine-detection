import { useState, useEffect, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import axios from "axios"

const API = "http://localhost:5000"

const SOURCE_ICONS = { "ADS-B": "🛩", "AIS": "🚢", "RADAR": "📡", "adsb": "🛩", "ais": "🚢", "radar": "📡" }
const SEVERITY_COLORS = {
  CRITICAL: "#d94f6e", HIGH: "#e45872",
  MEDIUM: "#c9912e", LOW: "#2f80ed", NONE: "#5f6b7c"
}
const SEVERITY_GLOW = {
  CRITICAL: "rgba(255,34,85,0.5)", HIGH: "rgba(228,88,114,0.4)",
  MEDIUM: "rgba(201,145,46,0.3)", LOW: "rgba(0,212,255,0.2)"
}

/* ── Glass Panel ───────────────────────────────────────────── */
function G({ children, style = {}, glow = "rgba(47,128,237,0.08)", border = "rgba(47,128,237,0.15)" }) {
  return (
    <div style={{
      background: "rgba(255,255,255,0.78)", backdropFilter: "blur(20px)",
      border: `1px solid ${border}`, borderRadius: 12,
      boxShadow: `0 8px 32px rgba(34,52,84,0.12), inset 0 1px 0 rgba(255,255,255,0.04), 0 0 40px ${glow}`,
      position: "relative", overflow: "hidden", ...style
    }}>
      <div style={{
        position: "absolute", top: 0, left: 0, right: 0, height: 1,
        background: "linear-gradient(90deg,transparent,rgba(255,255,255,0.06),transparent)",
        pointerEvents: "none"
      }}/>
      {children}
    </div>
  )
}

/* ── Section Header ────────────────────────────────────────── */
function SectionHead({ icon, label, extra }) {
  return (
    <div style={{
      fontSize: 9, color: "#5f6b7c", letterSpacing: 3, marginBottom: 10,
      display: "flex", alignItems: "center", gap: 8
    }}>
      <div style={{ width: 20, height: 1, background: "#5f6b7c" }}/>
      {icon} {label}
      <div style={{ flex: 1, height: 1, background: "rgba(58,96,112,0.3)" }}/>
      {extra}
    </div>
  )
}

/* ── Pulse Dot ─────────────────────────────────────────────── */
function Pulse({ color = "#20b486", size = 6 }) {
  return (
    <motion.div
      animate={{ opacity: [1, 0.3, 1], scale: [1, 1.3, 1] }}
      transition={{ duration: 1.2, repeat: Infinity }}
      style={{
        width: size, height: size, borderRadius: "50%",
        background: color, boxShadow: `0 0 8px ${color}`, flexShrink: 0
      }}/>
  )
}

export default function SensorIntel() {
  const [feedActive, setFeedActive] = useState(false)
  const [source, setSource] = useState("mixed")
  const [rawFeed, setRawFeed] = useState([])
  const [records, setRecords] = useState([])
  const [alerts, setAlerts] = useState([])
  const [sitrep, setSitrep] = useState("")
  const [sitrepLoading, setSitrepLoading] = useState(false)
  const [stats, setStats] = useState(null)
  const [selectedRecord, setSelectedRecord] = useState(null)
  const eventSourceRef = useRef(null)
  const feedRef = useRef(null)

  /* ── Start / Stop SSE feed ────────────────────────────────── */
  const startFeed = () => {
    if (eventSourceRef.current) eventSourceRef.current.close()
    const es = new EventSource(`${API}/sensor/live-feed?source=${source}&interval=3`)
    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data)
        if (data.error) return
        setRawFeed(prev => [...data.raw, ...prev].slice(0, 100))
        setRecords(prev => [...data.records, ...prev].slice(0, 100))
        if (data.alerts?.length) {
          setAlerts(prev => [...data.alerts, ...prev].slice(0, 50))
        }
      } catch {}
    }
    es.onerror = () => { es.close(); setFeedActive(false) }
    eventSourceRef.current = es
    setFeedActive(true)
  }

  const stopFeed = () => {
    if (eventSourceRef.current) eventSourceRef.current.close()
    eventSourceRef.current = null
    setFeedActive(false)
  }

  /* ── One-shot simulate + translate ───────────────────────── */
  const runOnce = async () => {
    try {
      const sim = await axios.get(`${API}/sensor/simulate?source=${source}&count=8`)
      const raw = sim.data.data
      setRawFeed(prev => [...raw, ...prev].slice(0, 100))

      const tr = await axios.post(`${API}/sensor/translate`, { data: raw })
      setRecords(prev => [...tr.data.records, ...prev].slice(0, 100))

      const an = await axios.post(`${API}/sensor/anomaly-check`, { records: tr.data.records })
      if (an.data.alerts?.length) {
        setAlerts(prev => [...an.data.alerts, ...prev].slice(0, 50))
      }
    } catch { alert("Backend error — is Flask running on port 5000?") }
  }

  /* ── Generate SITREP ──────────────────────────────────────── */
  const genSitrep = async () => {
    setSitrepLoading(true)
    try {
      const r = await axios.get(`${API}/sensor/sitrep`)
      setSitrep(r.data.sitrep)
    } catch { setSitrep("⚠ Failed to generate SITREP. Check backend connection.") }
    setSitrepLoading(false)
  }

  /* ── Load stats ────────────────────────────────────────────── */
  useEffect(() => {
    axios.get(`${API}/sensor/stats`).then(r => setStats(r.data)).catch(() => {})
    return () => { if (eventSourceRef.current) eventSourceRef.current.close() }
  }, [])

  /* ── Auto-scroll feed ──────────────────────────────────────── */
  useEffect(() => {
    if (feedRef.current) feedRef.current.scrollTop = 0
  }, [rawFeed])

  const critAlerts = alerts.filter(a => a.severity === "CRITICAL" || a.severity === "HIGH")
  const sourceOpts = [
    { value: "mixed", label: "ALL SENSORS" },
    { value: "adsb",  label: "ADS-B" },
    { value: "ais",   label: "AIS" },
    { value: "radar", label: "RADAR" },
  ]

  return (
    <div style={{ maxWidth: 1200, margin: "0 auto", padding: "24px 24px 80px" }}>

      {/* ── Title ── */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
        style={{ textAlign: "center", marginBottom: 20 }}>
        <h1 style={{
          fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 26, fontWeight: 900,
          background: "linear-gradient(135deg,#2f80ed,#2c9ab7,#e45872)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          letterSpacing: 6, marginBottom: 6
        }}>SENSOR INTELLIGENCE</h1>
        <p style={{ fontSize: 10, color: "#5f6b7c", letterSpacing: 3 }}>
          LLM-POWERED TRANSLATION · ASTERIX FORMAT · REAL-TIME ANOMALY DETECTION
        </p>
      </motion.div>

      {/* ── Controls Bar ── */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
        <G style={{ padding: "14px 20px", marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            {/* Source Selector */}
            <div style={{ display: "flex", gap: 4 }}>
              {sourceOpts.map(o => (
                <motion.button key={o.value} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                  onClick={() => setSource(o.value)}
                  style={{
                    background: source === o.value
                      ? "linear-gradient(135deg,rgba(0,212,255,0.15),rgba(44,154,183,0.1))"
                      : "transparent",
                    color: source === o.value ? "#2f80ed" : "#5f6b7c",
                    border: source === o.value ? "1px solid rgba(0,212,255,0.4)" : "1px solid transparent",
                    padding: "5px 14px", fontSize: 9, letterSpacing: 2,
                    fontFamily: "'Plus Jakarta Sans', sans-serif", cursor: "pointer",
                    borderRadius: 6, transition: "all .2s"
                  }}>{o.label}</motion.button>
              ))}
            </div>

            <div style={{ flex: 1 }}/>

            {/* Action Buttons */}
            <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              onClick={runOnce}
              style={{
                background: "linear-gradient(135deg,rgba(44,154,183,0.15),rgba(0,212,255,0.1))",
                color: "#2c9ab7", border: "1px solid rgba(44,154,183,0.4)",
                padding: "7px 18px", fontSize: 9, letterSpacing: 2,
                fontFamily: "'Plus Jakarta Sans', sans-serif", cursor: "pointer",
                borderRadius: 6
              }}>⚡ SCAN ONCE</motion.button>

            <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              onClick={feedActive ? stopFeed : startFeed}
              style={{
                background: feedActive
                  ? "linear-gradient(135deg,rgba(228,88,114,0.2),rgba(228,88,114,0.1))"
                  : "linear-gradient(135deg,rgba(32,180,134,0.15),rgba(0,212,255,0.1))",
                color: feedActive ? "#e45872" : "#20b486",
                border: `1px solid ${feedActive ? "rgba(228,88,114,0.5)" : "rgba(32,180,134,0.5)"}`,
                padding: "7px 18px", fontSize: 9, letterSpacing: 2,
                fontFamily: "'Plus Jakarta Sans', sans-serif", cursor: "pointer",
                borderRadius: 6
              }}>
              {feedActive ? "■ STOP FEED" : "▶ LIVE FEED"}
            </motion.button>

            <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              onClick={genSitrep}
              style={{
                background: "linear-gradient(135deg,rgba(201,145,46,0.15),rgba(201,145,46,0.05))",
                color: "#c9912e", border: "1px solid rgba(201,145,46,0.4)",
                padding: "7px 18px", fontSize: 9, letterSpacing: 2,
                fontFamily: "'Plus Jakarta Sans', sans-serif", cursor: "pointer",
                borderRadius: 6
              }}>📋 SITREP</motion.button>

            {feedActive && (
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Pulse color="#20b486"/>
                <span style={{ fontSize: 9, color: "#20b486", letterSpacing: 2 }}>STREAMING</span>
              </div>
            )}
          </div>
        </G>
      </motion.div>

      {/* ── Stats Row ── */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}
        style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, marginBottom: 14 }}>
        {[
          { label: "TRACKS", value: records.length, color: "#2f80ed", icon: "📡" },
          { label: "ALERTS", value: alerts.length, color: alerts.length > 0 ? "#e45872" : "#5f6b7c", icon: "⚠" },
          { label: "ADS-B", value: records.filter(r => r.source_type === "adsb").length, color: "#20b486", icon: "🛩" },
          { label: "MARITIME", value: records.filter(r => r.source_type === "ais").length, color: "#2c9ab7", icon: "🚢" },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.05 }}>
            <G glow={`${s.color}20`} border={`${s.color}30`}
              style={{ padding: "14px", textAlign: "center" }}>
              <div style={{ fontSize: 18, marginBottom: 4 }}>{s.icon}</div>
              <div style={{
                fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 28, fontWeight: 900,
                color: s.color, textShadow: `0 0 20px ${s.color}`, lineHeight: 1
              }}>{s.value}</div>
              <div style={{ fontSize: 8, color: "#5f6b7c", letterSpacing: 3, marginTop: 6 }}>{s.label}</div>
            </G>
          </motion.div>
        ))}
      </motion.div>

      {/* ── Main Grid: Feed | Translated | Alerts ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 14 }}>

        {/* ── Raw Feed Column ── */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 }}>
          <SectionHead icon="📶" label="RAW SENSOR FEED"/>
          <G style={{ height: 400, overflow: "hidden" }}>
            <div style={{
              padding: "10px 14px 6px", fontSize: 9, color: "#5f6b7c", letterSpacing: 3,
              borderBottom: "1px solid rgba(47,128,237,0.08)",
              display: "flex", justifyContent: "space-between"
            }}>
              <span>◈ INCOMING DATA</span>
              <span>{rawFeed.length} MSG</span>
            </div>
            <div ref={feedRef} style={{
              height: 355, overflowY: "auto", padding: "6px 8px",
              scrollBehavior: "smooth"
            }}>
              <AnimatePresence initial={false}>
                {rawFeed.slice(0, 40).map((msg, i) => (
                  <motion.div key={`raw-${i}-${msg.timestamp}`}
                    initial={{ opacity: 0, x: -10, height: 0 }}
                    animate={{ opacity: 1, x: 0, height: "auto" }}
                    style={{
                      padding: "6px 8px", marginBottom: 4, borderRadius: 6,
                      background: "rgba(47,128,237,0.03)",
                      border: "1px solid rgba(47,128,237,0.06)",
                      fontSize: 9, fontFamily: "'IBM Plex Mono', monospace",
                      cursor: "pointer"
                    }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
                      <span style={{ color: "#2f80ed" }}>
                        {SOURCE_ICONS[msg.msg_type] || "📡"} {msg.msg_type}
                      </span>
                      <span style={{ color: "#5f6b7c", fontSize: 8 }}>
                        {msg.timestamp?.slice(11, 19)}
                      </span>
                    </div>
                    <div style={{ color: "#6f7f92" }}>
                      {msg.callsign || msg.vessel_name || msg.radar_id || "—"} ·
                      {msg.latitude ? ` ${msg.latitude.toFixed(3)}°` : ""}{msg.longitude ? ` ${msg.longitude.toFixed(3)}°` : ""}
                      {msg.altitude_ft ? ` · FL${Math.round(msg.altitude_ft / 100)}` : ""}
                      {msg.speed_kts ? ` · ${msg.speed_kts}kts` : ""}
                    </div>
                    {msg._anomaly && (
                      <div style={{ color: "#e45872", fontSize: 8, marginTop: 2 }}>
                        ⚠ {msg._anomaly}
                      </div>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
              {rawFeed.length === 0 && (
                <div style={{ textAlign: "center", padding: "60px 20px", color: "#5f6b7c", fontSize: 10, letterSpacing: 2 }}>
                  NO DATA — CLICK SCAN ONCE OR START LIVE FEED
                </div>
              )}
            </div>
          </G>
        </motion.div>

        {/* ── Translated Records Column ── */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <SectionHead icon="🔄" label="ASTERIX TRANSLATED"/>
          <G style={{ height: 400, overflow: "hidden" }} glow="rgba(32,180,134,0.06)" border="rgba(32,180,134,0.12)">
            <div style={{
              padding: "10px 14px 6px", fontSize: 9, color: "#5f6b7c", letterSpacing: 3,
              borderBottom: "1px solid rgba(32,180,134,0.08)",
              display: "flex", justifyContent: "space-between"
            }}>
              <span>◈ STANDARDIZED RECORDS</span>
              <span>{records.length} REC</span>
            </div>
            <div style={{ height: 355, overflowY: "auto", padding: "6px 8px" }}>
              <AnimatePresence initial={false}>
                {records.slice(0, 40).map((rec, i) => {
                  const tc = SEVERITY_COLORS[rec.threat_level] || "#5f6b7c"
                  return (
                    <motion.div key={`rec-${i}-${rec.record_id}`}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      onClick={() => setSelectedRecord(selectedRecord?.record_id === rec.record_id ? null : rec)}
                      style={{
                        padding: "6px 8px", marginBottom: 4, borderRadius: 6,
                        background: rec.threat_level !== "NONE" ? `${tc}08` : "rgba(32,180,134,0.02)",
                        border: `1px solid ${rec.threat_level !== "NONE" ? `${tc}25` : "rgba(32,180,134,0.06)"}`,
                        fontSize: 9, fontFamily: "'IBM Plex Mono', monospace",
                        cursor: "pointer", transition: "all .2s"
                      }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
                        <span style={{ color: "#20b486" }}>
                          {SOURCE_ICONS[rec.source_type] || "📡"} {rec.track_id}
                        </span>
                        <span style={{
                          color: tc, fontSize: 8, fontWeight: 700,
                          padding: "1px 6px", borderRadius: 3,
                          background: rec.threat_level !== "NONE" ? `${tc}15` : "transparent"
                        }}>{rec.threat_level}</span>
                      </div>
                      <div style={{ color: "#6f7f92" }}>
                        {rec.callsign || "—"} · CAT{rec.asterix_cat?.slice(3)} ·
                        {rec.position?.latitude?.toFixed(3)}° {rec.position?.longitude?.toFixed(3)}°
                        {rec.position?.altitude ? ` · ${rec.position.altitude}ft` : ""}
                      </div>
                      {/* Expanded detail */}
                      {selectedRecord?.record_id === rec.record_id && (
                        <motion.div initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          style={{
                            marginTop: 6, padding: "6px 8px", borderRadius: 4,
                            background: "rgba(34,52,84,0.1)", fontSize: 8, color: "#6f7f92",
                            fontFamily: "'IBM Plex Mono', monospace"
                          }}>
                          <div>RECORD: {rec.record_id}</div>
                          <div>SPEED: {rec.kinematics?.speed?.toFixed(1) || "N/A"} kts</div>
                          <div>HEADING: {rec.kinematics?.heading?.toFixed(1) || "N/A"}°</div>
                          <div>ASTERIX: {rec.asterix_cat}</div>
                          <div>TIME: {rec.timestamp}</div>
                        </motion.div>
                      )}
                    </motion.div>
                  )
                })}
              </AnimatePresence>
              {records.length === 0 && (
                <div style={{ textAlign: "center", padding: "60px 20px", color: "#5f6b7c", fontSize: 10, letterSpacing: 2 }}>
                  AWAITING SENSOR DATA
                </div>
              )}
            </div>
          </G>
        </motion.div>

        {/* ── Anomaly Alerts Column ── */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.35 }}>
          <SectionHead icon="🚨" label="ANOMALY ALERTS"
            extra={critAlerts.length > 0 && <Pulse color="#e45872" size={5}/>}/>
          <G style={{ height: 400, overflow: "hidden" }}
            glow={critAlerts.length > 0 ? "rgba(228,88,114,0.1)" : "rgba(47,128,237,0.05)"}
            border={critAlerts.length > 0 ? "rgba(228,88,114,0.2)" : "rgba(47,128,237,0.1)"}>
            <div style={{
              padding: "10px 14px 6px", fontSize: 9, letterSpacing: 3,
              borderBottom: "1px solid rgba(228,88,114,0.08)",
              display: "flex", justifyContent: "space-between",
              color: critAlerts.length > 0 ? "#e45872" : "#5f6b7c"
            }}>
              <span>◈ THREAT ALERTS</span>
              <span>{alerts.length} ALERT{alerts.length !== 1 ? "S" : ""}</span>
            </div>
            <div style={{ height: 355, overflowY: "auto", padding: "6px 8px" }}>
              <AnimatePresence initial={false}>
                {alerts.slice(0, 30).map((a, i) => {
                  const sc = SEVERITY_COLORS[a.severity]
                  return (
                    <motion.div key={`alert-${i}-${a.alert_id}`}
                      initial={{ opacity: 0, x: 20, height: 0 }}
                      animate={{ opacity: 1, x: 0, height: "auto" }}
                      style={{
                        padding: "8px 10px", marginBottom: 6, borderRadius: 8,
                        background: `${sc}08`,
                        border: `1px solid ${sc}30`,
                        boxShadow: `0 0 15px ${SEVERITY_GLOW[a.severity] || "transparent"}`,
                      }}>
                      <div style={{
                        display: "flex", justifyContent: "space-between",
                        alignItems: "center", marginBottom: 4
                      }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <Pulse color={sc} size={5}/>
                          <span style={{
                            fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 9,
                            color: sc, letterSpacing: 2
                          }}>{a.severity}</span>
                        </div>
                        <span style={{
                          fontSize: 8, color: "#5f6b7c",
                          background: "rgba(34,52,84,0.1)", padding: "2px 6px",
                          borderRadius: 3
                        }}>{a.anomaly_type}</span>
                      </div>
                      <div style={{ fontSize: 9, color: "#b0c8d8", marginBottom: 4, lineHeight: 1.4 }}>
                        {a.description}
                      </div>
                      <div style={{ fontSize: 8, color: "#6f7f92", fontStyle: "italic" }}>
                        ▸ {a.recommended_action}
                      </div>
                      {a.affected_tracks?.length > 0 && (
                        <div style={{ fontSize: 8, color: "#5f6b7c", marginTop: 3 }}>
                          TRACKS: {a.affected_tracks.join(", ")}
                        </div>
                      )}
                    </motion.div>
                  )
                })}
              </AnimatePresence>
              {alerts.length === 0 && (
                <div style={{ textAlign: "center", padding: "60px 20px" }}>
                  <div style={{ fontSize: 30, marginBottom: 8 }}>✓</div>
                  <div style={{ color: "#5f6b7c", fontSize: 10, letterSpacing: 2 }}>NO ANOMALIES</div>
                </div>
              )}
            </div>
          </G>
        </motion.div>
      </div>

      {/* ── SITREP Section ── */}
      <AnimatePresence>
        {(sitrep || sitrepLoading) && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }} style={{ marginBottom: 14 }}>
            <SectionHead icon="📋" label="SITUATIONAL REPORT"/>
            <G glow="rgba(201,145,46,0.08)" border="rgba(201,145,46,0.15)"
              style={{ padding: "20px 24px" }}>
              {sitrepLoading ? (
                <div style={{ textAlign: "center", padding: "30px" }}>
                  <motion.div animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    style={{ fontSize: 30, display: "inline-block", marginBottom: 10 }}>📡</motion.div>
                  <div style={{
                    fontFamily: "'Plus Jakarta Sans', sans-serif", fontSize: 11,
                    color: "#c9912e", letterSpacing: 3
                  }}>GENERATING SITREP...</div>
                </div>
              ) : (
                <div style={{
                  fontSize: 11, color: "#b0c8d8", lineHeight: 1.7,
                  fontFamily: "'IBM Plex Mono', monospace",
                  whiteSpace: "pre-wrap"
                }}>{sitrep}</div>
              )}
            </G>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Translation Comparison (selected record) ── */}
      <AnimatePresence>
        {selectedRecord && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }} style={{ marginBottom: 14 }}>
            <SectionHead icon="🔍" label="RECORD DETAIL"/>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <G style={{ padding: "14px 16px" }}>
                <div style={{
                  fontSize: 9, color: "#5f6b7c", letterSpacing: 3, marginBottom: 8,
                  borderBottom: "1px solid rgba(47,128,237,0.08)", paddingBottom: 6
                }}>◈ RAW SENSOR DATA</div>
                <pre style={{
                  fontSize: 9, color: "#6f7f92", fontFamily: "'IBM Plex Mono', monospace",
                  whiteSpace: "pre-wrap", wordBreak: "break-all", margin: 0
                }}>
                  {JSON.stringify(selectedRecord.raw_fields || {}, null, 2)}
                </pre>
              </G>
              <G glow="rgba(32,180,134,0.06)" border="rgba(32,180,134,0.12)"
                style={{ padding: "14px 16px" }}>
                <div style={{
                  fontSize: 9, color: "#20b486", letterSpacing: 3, marginBottom: 8,
                  borderBottom: "1px solid rgba(32,180,134,0.08)", paddingBottom: 6
                }}>◈ ASTERIX TRANSLATED</div>
                <pre style={{
                  fontSize: 9, color: "#6f7f92", fontFamily: "'IBM Plex Mono', monospace",
                  whiteSpace: "pre-wrap", wordBreak: "break-all", margin: 0
                }}>
                  {JSON.stringify({
                    record_id: selectedRecord.record_id,
                    track_id: selectedRecord.track_id,
                    asterix_cat: selectedRecord.asterix_cat,
                    position: selectedRecord.position,
                    kinematics: selectedRecord.kinematics,
                    threat_level: selectedRecord.threat_level,
                    source_type: selectedRecord.source_type,
                    callsign: selectedRecord.callsign,
                  }, null, 2)}
                </pre>
              </G>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
