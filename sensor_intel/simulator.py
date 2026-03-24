"""
Sensor Data Simulator
Generates realistic synthetic feeds for ADS-B, AIS, and Radar sensors.
Includes deliberate anomalies for demonstration purposes.
"""

import random
import math
import time
from datetime import datetime, timedelta


# ── Base coordinates (Kolkata region) ─────────────────────────
BASE_LAT = 22.5744
BASE_LON = 88.3639

# ── Callsign / vessel pools ──────────────────────────────────
AIRCRAFT_CALLSIGNS = [
    "AI101", "AI202", "UK835", "6E301", "SG417",
    "BA142", "QR576", "EK512", "TG316", "SQ423",
    "AF191", "LH762", "JL003", "CX884", "QF009",
]
VESSEL_NAMES = [
    "MV ORIENT STAR", "SS BENGAL PRIDE", "HMS VIGIL",
    "MV CORAL SEA", "INS KOLKATA", "MV PACIFIC DAWN",
    "SS TRADE WIND", "MV HORIZON", "INS SHIVALIK",
    "MV EMERALD BAY",
]
SQUAWK_CODES = ["1200", "7500", "7600", "7700", "2345", "5501", "0363"]

# ── Track state (persists across calls for continuity) ────────
_tracks = {}


def _get_or_create_track(track_type):
    """Get existing track or create a new one for continuity."""
    # Clean old tracks (keep max 15)
    if len(_tracks) > 15:
        oldest = sorted(_tracks.keys(), key=lambda k: _tracks[k]["updated"])[:5]
        for k in oldest:
            del _tracks[k]

    # Reuse existing track 70% of the time
    type_tracks = [k for k, v in _tracks.items() if v["type"] == track_type]
    if type_tracks and random.random() < 0.7:
        tid = random.choice(type_tracks)
        t = _tracks[tid]
        # Evolve position
        t["lat"] += random.uniform(-0.005, 0.005)
        t["lon"] += random.uniform(-0.005, 0.005)
        if t.get("alt"):
            t["alt"] += random.randint(-500, 500)
            t["alt"] = max(1000, min(45000, t["alt"]))
        t["speed"] += random.uniform(-10, 10)
        t["speed"] = max(0, t["speed"])
        t["heading"] = (t["heading"] + random.uniform(-15, 15)) % 360
        t["updated"] = time.time()
        return t

    # Create new track
    tid = f"TRK-{random.randint(1000,9999)}"
    t = {
        "id":      tid,
        "type":    track_type,
        "lat":     BASE_LAT + random.uniform(-0.5, 0.5),
        "lon":     BASE_LON + random.uniform(-0.5, 0.5),
        "alt":     random.randint(5000, 42000) if track_type == "adsb" else None,
        "speed":   random.uniform(100, 500) if track_type == "adsb"
                   else random.uniform(5, 25) if track_type == "ais"
                   else random.uniform(50, 800),
        "heading": random.uniform(0, 360),
        "updated": time.time(),
    }
    if track_type == "adsb":
        t["callsign"] = random.choice(AIRCRAFT_CALLSIGNS)
        t["squawk"]   = random.choice(SQUAWK_CODES)
    elif track_type == "ais":
        t["vessel"]   = random.choice(VESSEL_NAMES)
        t["mmsi"]     = f"{random.randint(200000000, 799999999)}"
    _tracks[tid] = t
    return t


# ── ADS-B Feed Generator ─────────────────────────────────────
def generate_adsb_feed(count=5, inject_anomaly=True):
    """
    Generate simulated ADS-B transponder data.
    ADS-B (Automatic Dependent Surveillance–Broadcast) is used by aircraft.
    """
    messages = []
    for _ in range(count):
        t = _get_or_create_track("adsb")
        msg = {
            "msg_type":   "ADS-B",
            "timestamp":  datetime.utcnow().isoformat() + "Z",
            "icao_hex":   f"{random.randint(0x400000, 0xFFFFFF):06X}",
            "callsign":   t.get("callsign", "UNKNOWN"),
            "squawk":     t.get("squawk", "1200"),
            "latitude":   round(t["lat"], 6),
            "longitude":  round(t["lon"], 6),
            "altitude_ft": t["alt"],
            "speed_kts":  round(t["speed"], 1),
            "heading_deg": round(t["heading"], 1),
            "vertical_rate_fpm": random.randint(-2000, 2000),
            "on_ground":  False,
            "signal_strength_dbm": round(random.uniform(-85, -30), 1),
            "track_id":   t["id"],
        }

        # Inject anomaly: transponder loss or emergency squawk
        if inject_anomaly and random.random() < 0.15:
            anomaly = random.choice(["transponder_loss", "emergency", "altitude_jump"])
            if anomaly == "transponder_loss":
                msg["signal_strength_dbm"] = round(random.uniform(-120, -100), 1)
                msg["_anomaly"] = "TRANSPONDER_LOSS"
            elif anomaly == "emergency":
                msg["squawk"] = random.choice(["7500", "7600", "7700"])
                msg["_anomaly"] = f"EMERGENCY_SQUAWK_{msg['squawk']}"
            elif anomaly == "altitude_jump":
                msg["altitude_ft"] = t["alt"] + random.choice([-8000, 8000])
                msg["_anomaly"] = "ALTITUDE_ANOMALY"

        messages.append(msg)
    return messages


# ── AIS Feed Generator ────────────────────────────────────────
def generate_ais_feed(count=4, inject_anomaly=True):
    """
    Generate simulated AIS maritime data.
    AIS (Automatic Identification System) is used by vessels.
    """
    nav_statuses = [
        "Under way using engine", "At anchor", "Moored",
        "Restricted manoeuvrability", "Not under command",
    ]
    vessel_types = [
        "Cargo", "Tanker", "Fishing", "Passenger",
        "Military", "Tug", "Pilot Vessel",
    ]

    messages = []
    for _ in range(count):
        t = _get_or_create_track("ais")
        msg = {
            "msg_type":     "AIS",
            "timestamp":    datetime.utcnow().isoformat() + "Z",
            "mmsi":         t.get("mmsi", "000000000"),
            "vessel_name":  t.get("vessel", "UNKNOWN"),
            "vessel_type":  random.choice(vessel_types),
            "nav_status":   random.choice(nav_statuses),
            "latitude":     round(t["lat"], 6),
            "longitude":    round(t["lon"], 6),
            "speed_kts":    round(t["speed"], 1),
            "course_deg":   round(t["heading"], 1),
            "true_heading": round(t["heading"] + random.uniform(-5, 5), 1) % 360,
            "draught_m":    round(random.uniform(2, 15), 1),
            "destination":  random.choice(["KOLKATA", "CHENNAI", "MUMBAI", "SINGAPORE", "DUBAI"]),
            "track_id":     t["id"],
        }

        if inject_anomaly and random.random() < 0.12:
            anomaly = random.choice(["ais_off", "speed_violation", "zone_intrusion"])
            if anomaly == "ais_off":
                msg["signal_lost"] = True
                msg["_anomaly"] = "AIS_SIGNAL_LOSS"
            elif anomaly == "speed_violation":
                msg["speed_kts"] = round(random.uniform(35, 60), 1)
                msg["_anomaly"] = "SPEED_VIOLATION"
            elif anomaly == "zone_intrusion":
                msg["_anomaly"] = "RESTRICTED_ZONE_ENTRY"

        messages.append(msg)
    return messages


# ── Radar Feed Generator ──────────────────────────────────────
def generate_radar_feed(count=6, inject_anomaly=True):
    """
    Generate simulated radar returns.
    Raw radar produces range/azimuth/elevation + signal data.
    """
    messages = []
    for _ in range(count):
        t = _get_or_create_track("radar")
        rng = random.uniform(5, 200)  # nautical miles
        msg = {
            "msg_type":         "RADAR",
            "timestamp":        datetime.utcnow().isoformat() + "Z",
            "radar_id":         f"RDR-{random.choice(['ALPHA','BRAVO','CHARLIE','DELTA'])}",
            "scan_number":      random.randint(10000, 99999),
            "range_nm":         round(rng, 2),
            "azimuth_deg":      round(random.uniform(0, 360), 2),
            "elevation_deg":    round(random.uniform(-2, 45), 2),
            "signal_strength":  round(random.uniform(0.1, 1.0), 3),
            "doppler_speed_kts": round(t["speed"], 1),
            "estimated_lat":    round(t["lat"], 6),
            "estimated_lon":    round(t["lon"], 6),
            "plot_type":        random.choice(["primary", "secondary", "combined"]),
            "iff_response":     random.choice(["friendly", "hostile", "unknown", "none"]),
            "track_id":         t["id"],
        }

        if inject_anomaly and random.random() < 0.10:
            anomaly = random.choice(["jamming", "ghost_track", "track_split"])
            if anomaly == "jamming":
                msg["signal_strength"] = round(random.uniform(0.001, 0.02), 4)
                msg["_anomaly"] = "POSSIBLE_JAMMING"
            elif anomaly == "ghost_track":
                msg["_anomaly"] = "GHOST_TRACK"
                msg["signal_strength"] = round(random.uniform(0.05, 0.15), 3)
            elif anomaly == "track_split":
                msg["_anomaly"] = "TRACK_SPLIT"

        messages.append(msg)
    return messages


# ── Combined feed ─────────────────────────────────────────────
def generate_mixed_feed(count=8, inject_anomaly=True):
    """Generate a mixed feed from all sensor types."""
    adsb_count = max(1, count // 3)
    ais_count  = max(1, count // 3)
    radar_count = count - adsb_count - ais_count

    feed  = generate_adsb_feed(adsb_count, inject_anomaly)
    feed += generate_ais_feed(ais_count, inject_anomaly)
    feed += generate_radar_feed(radar_count, inject_anomaly)
    random.shuffle(feed)
    return feed


# ── Test ──────────────────────────────────────────────────────
if __name__ == "__main__":
    import json
    print("=== ADS-B Feed ===")
    print(json.dumps(generate_adsb_feed(2), indent=2))
    print("\n=== AIS Feed ===")
    print(json.dumps(generate_ais_feed(2), indent=2))
    print("\n=== Radar Feed ===")
    print(json.dumps(generate_radar_feed(2), indent=2))
