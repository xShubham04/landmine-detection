from pymongo import MongoClient
from datetime import datetime
from dotenv import load_dotenv
import os

load_dotenv()

# ── Connection ────────────────────────────────────────────────
MONGO_URI = os.getenv("MONGO_URI")

try:
    client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)
    client.server_info()
    print("[DB] MongoDB Atlas connected successfully!")
except Exception as e:
    print(f"[DB] Connection failed: {e}")
    client = None

db             = client["sentinel_ai"] if client is not None else None
missions_col   = db["missions"]        if db is not None else None
detections_col = db["detections"]      if db is not None else None

# ── Save Mission ──────────────────────────────────────────────
def save_mission(filename, detection_count, has_mine, detections):
    if missions_col is None:
        print("[DB] No database connection")
        return None
    try:
        mission = {
            "filename":        filename,
            "detection_count": detection_count,
            "has_mine":        has_mine,
            "timestamp":       datetime.utcnow(),
            "detections": [
                {
                    "bbox":       d.get("bbox"),
                    "confidence": d.get("confidence"),
                    "risk":       d.get("risk"),
                    "class":      d.get("class"),
                    "cx":         d.get("cx"),
                    "cy":         d.get("cy"),
                }
                for d in detections
            ]
        }
        result = missions_col.insert_one(mission)
        print(f"[DB] Mission saved: {result.inserted_id}")
        return str(result.inserted_id)
    except Exception as e:
        print(f"[DB] Save failed: {e}")
        return None

# ── Get All Missions ──────────────────────────────────────────
def get_all_missions():
    if missions_col is None:
        return []
    try:
        missions = list(
            missions_col.find({}, {"_id": 0})
            .sort("timestamp", -1)
            .limit(50)
        )
        for m in missions:
            if "timestamp" in m:
                m["timestamp"] = m["timestamp"].strftime("%Y-%m-%d %H:%M:%S")
        return missions
    except Exception as e:
        print(f"[DB] Fetch failed: {e}")
        return []

# ── Get Stats ─────────────────────────────────────────────────
def get_stats():
    if missions_col is None:
        return {}
    try:
        return {
            "total_missions": missions_col.count_documents({}),
            "mines_found":    missions_col.count_documents({"has_mine": True}),
            "areas_clear":    missions_col.count_documents({"has_mine": False}),
            "high_risk":      missions_col.count_documents(
                                {"detections.risk": "HIGH"}),
        }
    except Exception as e:
        print(f"[DB] Stats failed: {e}")
        return {}

# ── Test ──────────────────────────────────────────────────────
if __name__ == "__main__":
    print("Stats:", get_stats())