import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import Dashboard from "./pages/Dashboard"
import History from "./pages/History"
import Stats from "./pages/Stats"
import SensorIntel from "./pages/SensorIntel"

export default function App() {
  const [page, setPage] = useState("dashboard")
  const [time, setTime] = useState("")

  useEffect(() => {
    const tick = () => setTime(new Date().toUTCString().slice(5, 25))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  const nav = [
    { id: "dashboard", label: "Detect", icon: "◈" },
    { id: "sensor", label: "Sensor Intel", icon: "◈" },
    { id: "history", label: "History", icon: "◈" },
    { id: "stats", label: "Stats", icon: "◈" },
  ]

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      background: "var(--bg-base)",
      color: "var(--text-main)",
      fontFamily: "'Manrope', sans-serif",
      overflow: "hidden",
      position: "relative"
    }}>
      <div style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        background: "linear-gradient(160deg, #f8fbff 0%, #edf3fb 48%, #f9fafc 100%)"
      }}/>

      <motion.div
        animate={{ x: [-20, 30, -20], y: [0, -30, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        style={{
          position: "fixed",
          top: -120,
          left: -120,
          width: 420,
          height: 420,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(47,128,237,0.18), rgba(47,128,237,0.02) 65%, transparent 75%)",
          filter: "blur(2px)",
          zIndex: 0,
          pointerEvents: "none"
        }}
      />
      <motion.div
        animate={{ x: [20, -40, 20], y: [10, 35, 10] }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
        style={{
          position: "fixed",
          bottom: -180,
          right: -160,
          width: 520,
          height: 520,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(32,180,134,0.16), rgba(32,180,134,0.02) 68%, transparent 78%)",
          zIndex: 0,
          pointerEvents: "none"
        }}
      />

      <div style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        opacity: 0.4,
        backgroundImage: "linear-gradient(rgba(47,128,237,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(47,128,237,0.07) 1px, transparent 1px)",
        backgroundSize: "44px 44px",
        maskImage: "radial-gradient(circle at 50% 35%, black 45%, transparent 90%)"
      }} />

      <motion.header
        initial={{ y: -60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        style={{
          position: "sticky",
          top: 0,
          zIndex: 10,
          background: "rgba(255,255,255,0.72)",
          backdropFilter: "blur(18px)",
          borderBottom: "1px solid rgba(47,128,237,0.16)",
          boxShadow: "0 10px 30px rgba(34,52,84,0.08)",
          padding: "0 24px",
          minHeight: 72,
          display: "flex",
          gap: 16,
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between"
        }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <motion.div
            animate={{ rotateY: [0, 360] }}
            transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
            style={{
              width: 42,
              height: 42,
              border: "1px solid rgba(47,128,237,0.24)",
              borderRadius: 12,
              display: "flex",
              alignItems: "center", justifyContent: "center",
              boxShadow: "0 10px 24px rgba(47,128,237,0.2), inset 0 0 0 1px rgba(255,255,255,0.55)",
              background: "linear-gradient(145deg, rgba(47,128,237,0.18), rgba(32,180,134,0.18))",
              transformStyle: "preserve-3d",
              fontSize: 17
            }}>🛰</motion.div>
          <div>
            <div style={{
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              fontSize: 18,
              fontWeight: 800,
              background: "linear-gradient(135deg, #1d3f72, #2f80ed)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              letterSpacing: 1
            }}>SENTINEL</div>
            <div style={{ fontSize: 10, color: "#5f6b7c", letterSpacing: 0.8 }}>
              AI Threat Detection System
            </div>
          </div>
        </div>

        <nav style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
          {nav.map((item, i) => (
            <motion.button
              key={item.id}
              onClick={() => setPage(item.id)}
              whileHover={{ scale: 1.03, y: -2 }}
              whileTap={{ scale: 0.95 }}
              style={{
                background: page === item.id
                  ? "linear-gradient(145deg, rgba(47,128,237,0.2), rgba(32,180,134,0.18))"
                  : "rgba(255,255,255,0.7)",
                color: page === item.id ? "#1d3f72" : "#5f6b7c",
                border: page === item.id
                  ? "1px solid rgba(47,128,237,0.42)"
                  : "1px solid rgba(47,128,237,0.16)",
                padding: "8px 16px",
                borderRadius: 999,
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                fontWeight: 700,
                fontSize: 12,
                letterSpacing: 0.2,
                cursor: "pointer", transition: "all .2s",
                boxShadow: page === item.id ? "0 10px 22px rgba(47,128,237,0.22)" : "0 6px 12px rgba(31,41,55,0.06)"
              }}>
              {item.label}
            </motion.button>
          ))}
        </nav>

        <div style={{ textAlign: "right", minWidth: 170 }}>
          <div style={{ fontSize: 10, color: "#5f6b7c", letterSpacing: 1.2, fontWeight: 700 }}>UTC</div>
          <div style={{
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: 12,
            color: "#2f80ed"
          }}>{time}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, justifyContent: "flex-end", marginTop: 2 }}>
            <motion.div
              animate={{ opacity: [1, 0.3, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              style={{ width: 7, height: 7, borderRadius: "50%", background: "#20b486", boxShadow: "0 0 12px rgba(32,180,134,0.9)" }}/>
            <span style={{ fontSize: 10, color: "#20b486", letterSpacing: 1.2, fontWeight: 700 }}>
              ONLINE
            </span>
          </div>
        </div>
      </motion.header>

      <main style={{
        flex: 1,
        overflowY: "auto",
        position: "relative",
        zIndex: 1,
        paddingTop: 8
      }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={page}
            initial={{ opacity: 0, y: 18, rotateX: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.35 }}
            style={{ transformStyle: "preserve-3d" }}>
            {page === "dashboard" && <Dashboard />}
            {page === "sensor" && <SensorIntel />}
            {page === "history" && <History />}
            {page === "stats" && <Stats />}
          </motion.div>
        </AnimatePresence>
      </main>

      <div style={{
        position: "relative",
        zIndex: 10,
        background: "rgba(255,255,255,0.76)",
        borderTop: "1px solid rgba(47,128,237,0.14)",
        padding: "10px 20px",
        display: "flex",
        justifyContent: "space-between",
        flexWrap: "wrap",
        rowGap: 6
      }}>
        <span style={{ fontSize: 10, color: "#8391a3", letterSpacing: 0.5 }}>
          SENTINEL AI © 2026 · KIIT UNIVERSITY
        </span>
        <span style={{ fontSize: 10, color: "#8391a3", letterSpacing: 0.5 }}>
          YOLOv8 · MONGODB ATLAS · REACT + FLASK
        </span>
      </div>
    </div>
  )
}
