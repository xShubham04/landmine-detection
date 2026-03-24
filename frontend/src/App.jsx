import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import Dashboard from "./pages/Dashboard"
import History from "./pages/History"
import Stats from "./pages/Stats"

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
    { id: "dashboard", label: "DETECT",  icon: "◈" },
    { id: "history",   label: "HISTORY", icon: "◈" },
    { id: "stats",     label: "STATS",   icon: "◈" },
  ]

  return (
    <div style={{
      height: "100vh", display: "flex", flexDirection: "column",
      background: "#020c14", color: "#e0f0ff",
      fontFamily: "'Share Tech Mono', monospace", overflow: "hidden",
      position: "relative"
    }}>
      {/* Animated background */}
      <div style={{
        position: "fixed", inset: 0, zIndex: 0,
        background: `
          radial-gradient(ellipse at 20% 20%, rgba(0,180,255,0.06) 0%, transparent 60%),
          radial-gradient(ellipse at 80% 80%, rgba(0,255,120,0.04) 0%, transparent 60%),
          radial-gradient(ellipse at 50% 50%, rgba(255,50,50,0.03) 0%, transparent 70%)
        `
      }}/>
      {/* Grid */}
      <div style={{
        position: "fixed", inset: 0, zIndex: 0, opacity: 0.4,
        backgroundImage: `
          linear-gradient(rgba(0,180,255,0.04) 1px, transparent 1px),
          linear-gradient(90deg, rgba(0,180,255,0.04) 1px, transparent 1px)
        `,
        backgroundSize: "50px 50px"
      }}/>

      {/* Header */}
      <motion.header
        initial={{ y: -60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        style={{
          position: "relative", zIndex: 10,
          background: "rgba(2,15,28,0.95)",
          backdropFilter: "blur(20px)",
          borderBottom: "1px solid rgba(0,180,255,0.15)",
          padding: "0 32px", height: 60,
          display: "flex", alignItems: "center",
          justifyContent: "space-between"
        }}>

        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            style={{
              width: 38, height: 38,
              border: "2px solid #00ff87",
              borderRadius: "50%", display: "flex",
              alignItems: "center", justifyContent: "center",
              boxShadow: "0 0 20px rgba(0,255,135,0.3)",
              fontSize: 16
            }}>🛰</motion.div>
          <div>
            <div style={{
              fontFamily: "'Orbitron', sans-serif",
              fontSize: 18, fontWeight: 900,
              background: "linear-gradient(135deg, #00ff87, #00d4ff)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              letterSpacing: 5
            }}>SENTINEL</div>
            <div style={{ fontSize: 8, color: "#3a6070", letterSpacing: 3 }}>
              AI THREAT DETECTION SYSTEM v2.0
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ display: "flex", gap: 4 }}>
          {nav.map((item, i) => (
            <motion.button
              key={item.id}
              onClick={() => setPage(item.id)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              style={{
                background: page === item.id
                  ? "linear-gradient(135deg,rgba(0,212,255,0.15),rgba(0,255,135,0.08))"
                  : "transparent",
                color: page === item.id ? "#00d4ff" : "#3a6070",
                border: page === item.id
                  ? "1px solid rgba(0,212,255,0.4)"
                  : "1px solid transparent",
                padding: "7px 22px",
                fontFamily: "'Orbitron', sans-serif",
                fontSize: 9, letterSpacing: 3,
                cursor: "pointer", transition: "all .2s",
                clipPath: "polygon(10px 0%,100% 0%,calc(100% - 10px) 100%,0% 100%)",
                boxShadow: page === item.id ? "0 0 20px rgba(0,212,255,0.1)" : "none"
              }}>
              {item.label}
            </motion.button>
          ))}
        </nav>

        {/* Clock */}
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 8, color: "#3a6070", letterSpacing: 2 }}>UTC</div>
          <div style={{
            fontFamily: "'Orbitron', sans-serif",
            fontSize: 11, color: "#00d4ff"
          }}>{time}</div>
          <div style={{ display: "flex", alignItems: "center",
            gap: 5, justifyContent: "flex-end", marginTop: 2 }}>
            <motion.div
              animate={{ opacity: [1, 0.3, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              style={{ width: 5, height: 5, borderRadius: "50%",
                background: "#00ff87",
                boxShadow: "0 0 8px #00ff87" }}/>
            <span style={{ fontSize: 8, color: "#00ff87", letterSpacing: 2 }}>
              ONLINE
            </span>
          </div>
        </div>
      </motion.header>

      {/* Page */}
      <main style={{ flex: 1, overflowY: "auto", position: "relative", zIndex: 1 }}>
        <AnimatePresence mode="wait">
          <motion.div
            key={page}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}>
            {page === "dashboard" && <Dashboard />}
            {page === "history"   && <History />}
            {page === "stats"     && <Stats />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer */}
      <div style={{
        position: "relative", zIndex: 10,
        background: "rgba(2,12,20,0.9)",
        borderTop: "1px solid rgba(0,180,255,0.08)",
        padding: "5px 32px",
        display: "flex", justifyContent: "space-between"
      }}>
        <span style={{ fontSize: 8, color: "#1a3040", letterSpacing: 2 }}>
          SENTINEL AI © 2026 · KIIT UNIVERSITY
        </span>
        <span style={{ fontSize: 8, color: "#1a3040", letterSpacing: 2 }}>
          YOLOv8 · MONGODB ATLAS · REACT + FLASK
        </span>
      </div>
    </div>
  )
}
