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
sensor_events_col = db["sensor_events"] if db is not None else None
sensor_alerts_col = db["sensor_alerts"] if db is not None else None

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

# ── Sensor Events ────────────────────────────────────────────
def save_sensor_event(record):
    """Save a translated ASTERIX sensor record."""
    if sensor_events_col is None:
        return None
    try:
        record["saved_at"] = datetime.utcnow()
        result = sensor_events_col.insert_one(record)
        return str(result.inserted_id)
    except Exception as e:
        print(f"[DB] Sensor event save failed: {e}")
        return None

def save_sensor_events_bulk(records):
    """Save multiple sensor records at once."""
    if sensor_events_col is None or not records:
        return 0
    try:
        for r in records:
            r["saved_at"] = datetime.utcnow()
        result = sensor_events_col.insert_many(records)
        return len(result.inserted_ids)
    except Exception as e:
        print(f"[DB] Bulk sensor save failed: {e}")
        return 0

def get_recent_events(limit=50):
    """Get recent sensor events."""
    if sensor_events_col is None:
        return []
    try:
        events = list(
            sensor_events_col.find({}, {"_id": 0})
            .sort("saved_at", -1)
            .limit(limit)
        )
        for e in events:
            if "saved_at" in e:
                e["saved_at"] = e["saved_at"].strftime("%Y-%m-%d %H:%M:%S")
        return events
    except Exception as e:
        print(f"[DB] Sensor events fetch failed: {e}")
        return []

# ── Sensor Alerts ─────────────────────────────────────────────
def save_sensor_alert(alert):
    """Save an anomaly alert."""
    if sensor_alerts_col is None:
        return None
    try:
        alert["saved_at"] = datetime.utcnow()
        result = sensor_alerts_col.insert_one(alert)
        return str(result.inserted_id)
    except Exception as e:
        print(f"[DB] Alert save failed: {e}")
        return None

def save_sensor_alerts_bulk(alerts):
    """Save multiple alerts at once."""
    if sensor_alerts_col is None or not alerts:
        return 0
    try:
        for a in alerts:
            a["saved_at"] = datetime.utcnow()
        result = sensor_alerts_col.insert_many(alerts)
        return len(result.inserted_ids)
    except Exception as e:
        print(f"[DB] Bulk alert save failed: {e}")
        return 0

def get_recent_alerts(limit=30):
    """Get recent anomaly alerts."""
    if sensor_alerts_col is None:
        return []
    try:
        alerts = list(
            sensor_alerts_col.find({}, {"_id": 0})
            .sort("saved_at", -1)
            .limit(limit)
        )
        for a in alerts:
            if "saved_at" in a:
                a["saved_at"] = a["saved_at"].strftime("%Y-%m-%d %H:%M:%S")
        return alerts
    except Exception as e:
        print(f"[DB] Alerts fetch failed: {e}")
        return []

def get_sensor_stats():
    """Get sensor intelligence statistics."""
    stats = {}
    try:
        if sensor_events_col is not None:
            stats["total_events"]  = sensor_events_col.count_documents({})
            stats["adsb_events"]   = sensor_events_col.count_documents({"source_type": "adsb"})
            stats["ais_events"]    = sensor_events_col.count_documents({"source_type": "ais"})
            stats["radar_events"]  = sensor_events_col.count_documents({"source_type": "radar"})
        if sensor_alerts_col is not None:
            stats["total_alerts"]    = sensor_alerts_col.count_documents({})
            stats["critical_alerts"] = sensor_alerts_col.count_documents({"severity": "CRITICAL"})
            stats["high_alerts"]     = sensor_alerts_col.count_documents({"severity": "HIGH"})
    except Exception as e:
        print(f"[DB] Sensor stats failed: {e}")
    return stats

# ── Test ──────────────────────────────────────────────────────
if __name__ == "__main__":
    print("Stats:", get_stats())
    print("Sensor Stats:", get_sensor_stats())