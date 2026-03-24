"""
LLM-powered Sensor Data Translator & Anomaly Detector.
Uses Google Gemini for intelligent translation, with rule-based fallback.
"""

import json
import os
import re
from datetime import datetime
from dotenv import load_dotenv

load_dotenv()

from sensor_intel.schemas import asterix_record, anomaly_alert, new_id
from sensor_intel.prompts import TRANSLATE_PROMPT, ANOMALY_PROMPT, SITREP_PROMPT

# ── Gemini setup ──────────────────────────────────────────────
GEMINI_KEY = os.getenv("GEMINI_API_KEY", "")
_model = None


def _get_model():
    """Lazy-load Gemini model."""
    global _model
    if _model is not None:
        return _model
    if not GEMINI_KEY:
        print("[TRANSLATOR] No GEMINI_API_KEY found — using rule-based fallback")
        return None
    try:
        import google.generativeai as genai
        genai.configure(api_key=GEMINI_KEY)
        _model = genai.GenerativeModel("gemini-2.0-flash")
        print("[TRANSLATOR] Gemini model loaded successfully")
        return _model
    except Exception as e:
        print(f"[TRANSLATOR] Failed to load Gemini: {e}")
        return None


def _call_llm(prompt):
    """Send prompt to Gemini and return parsed JSON."""
    model = _get_model()
    if model is None:
        return None
    try:
        response = model.generate_content(prompt)
        text = response.text.strip()
        # Strip markdown code fences if present
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
        return json.loads(text)
    except Exception as e:
        print(f"[TRANSLATOR] LLM call failed: {e}")
        return None


# ── LLM Translation ──────────────────────────────────────────
def translate_sensor_data(raw_messages, source_type="auto"):
    """
    Translate raw sensor messages into standardized ASTERIX records.
    Uses LLM if available, otherwise falls back to rule-based parsing.
    """
    if not raw_messages:
        return []

    # Auto-detect source type from first message
    if source_type == "auto":
        source_type = raw_messages[0].get("msg_type", "unknown").lower()

    # Try LLM translation first
    prompt = TRANSLATE_PROMPT.format(
        source_type=source_type,
        raw_data=json.dumps(raw_messages, indent=2),
    )
    llm_result = _call_llm(prompt)

    if llm_result and isinstance(llm_result, list):
        # Convert LLM output to proper ASTERIX records
        records = []
        for item in llm_result:
            rec = asterix_record(
                track_id=item.get("track_id", f"TRK-{new_id()}"),
                latitude=item.get("latitude", 0),
                longitude=item.get("longitude", 0),
                altitude=item.get("altitude"),
                speed=item.get("speed"),
                heading=item.get("heading"),
                source_type=source_type,
                callsign=item.get("callsign"),
                threat_level=item.get("threat_level", "NONE"),
                raw_fields={"notes": item.get("notes", "")},
            )
            records.append(rec)
        print(f"[TRANSLATOR] LLM translated {len(records)} records")
        return records

    # Fallback to rule-based translation
    print("[TRANSLATOR] Using rule-based fallback")
    return _rule_based_translate(raw_messages, source_type)


def _rule_based_translate(messages, source_type):
    """Rule-based fallback translation when LLM is not available."""
    records = []
    for msg in messages:
        threat = _assess_threat_rules(msg)
        rec = asterix_record(
            track_id=msg.get("track_id", f"TRK-{new_id()}"),
            latitude=msg.get("latitude",
                        msg.get("estimated_lat", 0)),
            longitude=msg.get("longitude",
                         msg.get("estimated_lon", 0)),
            altitude=msg.get("altitude_ft"),
            speed=msg.get("speed_kts",
                     msg.get("doppler_speed_kts")),
            heading=msg.get("heading_deg",
                       msg.get("course_deg",
                          msg.get("azimuth_deg"))),
            source_type=source_type,
            callsign=msg.get("callsign",
                        msg.get("vessel_name")),
            threat_level=threat,
            raw_fields={
                k: v for k, v in msg.items()
                if k not in ("latitude", "longitude", "estimated_lat",
                             "estimated_lon", "track_id", "timestamp")
            },
        )
        records.append(rec)
    return records


def _assess_threat_rules(msg):
    """Rule-based threat assessment."""
    anomaly = msg.get("_anomaly", "")

    if anomaly in ("EMERGENCY_SQUAWK_7500",):
        return "CRITICAL"
    if anomaly in ("EMERGENCY_SQUAWK_7700", "POSSIBLE_JAMMING"):
        return "HIGH"
    if anomaly in ("EMERGENCY_SQUAWK_7600", "TRANSPONDER_LOSS",
                   "AIS_SIGNAL_LOSS", "ALTITUDE_ANOMALY"):
        return "HIGH"
    if anomaly in ("SPEED_VIOLATION", "RESTRICTED_ZONE_ENTRY",
                   "GHOST_TRACK", "TRACK_SPLIT"):
        return "MEDIUM"

    # Check IFF
    if msg.get("iff_response") == "hostile":
        return "CRITICAL"
    if msg.get("iff_response") == "unknown":
        return "MEDIUM"

    # Check signal strength
    sig = msg.get("signal_strength_dbm")
    if sig is not None and sig < -100:
        return "MEDIUM"

    # Check squawk
    squawk = msg.get("squawk", "")
    if squawk in ("7500",):
        return "CRITICAL"
    if squawk in ("7600", "7700"):
        return "HIGH"

    return "NONE"


# ── Anomaly Detection ────────────────────────────────────────
def detect_anomalies(records, window_seconds=60):
    """
    Analyze a window of translated records for anomalies.
    Uses LLM if available, rule-based fallback otherwise.
    """
    if not records:
        return []

    # Try LLM anomaly detection
    prompt = ANOMALY_PROMPT.format(
        window_seconds=window_seconds,
        records=json.dumps(records, indent=2, default=str),
    )
    llm_result = _call_llm(prompt)

    if llm_result and isinstance(llm_result, list):
        alerts = []
        for item in llm_result:
            alert = anomaly_alert(
                severity=item.get("severity", "MEDIUM"),
                anomaly_type=item.get("anomaly_type", "UNKNOWN"),
                description=item.get("description", "Anomaly detected"),
                affected_tracks=item.get("affected_tracks", []),
                recommended_action=item.get("recommended_action",
                                            "Monitor closely"),
            )
            alerts.append(alert)
        print(f"[TRANSLATOR] LLM detected {len(alerts)} anomalies")
        return alerts

    # Rule-based fallback
    return _rule_based_anomalies(records)


def _rule_based_anomalies(records):
    """Rule-based anomaly detection fallback."""
    alerts = []
    for rec in records:
        raw = rec.get("raw_fields", {})
        anomaly_tag = raw.get("_anomaly", "")
        threat = rec.get("threat_level", "NONE")

        if not anomaly_tag and threat == "NONE":
            continue

        # Map anomaly tags to alerts
        severity_map = {
            "TRANSPONDER_LOSS":      ("HIGH",     "Transponder signal lost"),
            "EMERGENCY_SQUAWK_7500": ("CRITICAL", "HIJACK squawk code 7500 detected"),
            "EMERGENCY_SQUAWK_7600": ("HIGH",     "Radio failure squawk 7600"),
            "EMERGENCY_SQUAWK_7700": ("HIGH",     "Emergency squawk 7700"),
            "ALTITUDE_ANOMALY":      ("HIGH",     "Sudden altitude deviation detected"),
            "SPEED_VIOLATION":       ("MEDIUM",   "Speed exceeds normal operating limits"),
            "RESTRICTED_ZONE_ENTRY": ("MEDIUM",   "Track entering restricted zone"),
            "AIS_SIGNAL_LOSS":       ("HIGH",     "Maritime AIS signal lost — vessel dark"),
            "POSSIBLE_JAMMING":      ("HIGH",     "Possible electronic jamming detected"),
            "GHOST_TRACK":           ("MEDIUM",   "Ghost radar return — no secondary correlation"),
            "TRACK_SPLIT":           ("MEDIUM",   "Single target splitting into multiple tracks"),
        }

        if anomaly_tag in severity_map:
            sev, desc = severity_map[anomaly_tag]
            tid = rec.get("track_id", "UNKNOWN")
            callsign = rec.get("callsign", "")
            full_desc = f"{desc} — Track {tid}"
            if callsign:
                full_desc += f" ({callsign})"

            actions = {
                "CRITICAL": "Escalate immediately to command. Initiate intercept protocol.",
                "HIGH":     "Alert watch officer. Begin close monitoring and attempt contact.",
                "MEDIUM":   "Flag for review. Increase sensor coverage on this track.",
            }

            alert = anomaly_alert(
                severity=sev,
                anomaly_type=anomaly_tag,
                description=full_desc,
                affected_tracks=[rec.get("track_id", "UNKNOWN")],
                recommended_action=actions.get(sev, "Monitor closely"),
            )
            alerts.append(alert)

    return alerts


# ── SITREP Generation ─────────────────────────────────────────
def generate_sitrep(records, alerts):
    """
    Generate a Situational Report from current data.
    Uses LLM if available, template-based fallback otherwise.
    """
    prompt = SITREP_PROMPT.format(
        records=json.dumps(records[-20:], indent=2, default=str),
        alerts=json.dumps(alerts[-10:], indent=2, default=str),
    )
    model = _get_model()
    if model:
        try:
            response = model.generate_content(prompt)
            return response.text.strip()
        except Exception as e:
            print(f"[TRANSLATOR] SITREP LLM failed: {e}")

    # Template fallback
    return _rule_based_sitrep(records, alerts)


def _rule_based_sitrep(records, alerts):
    """Template-based SITREP when LLM is unavailable."""
    now = datetime.utcnow().strftime("%d %b %Y %H:%M:%S UTC")

    # Count stats
    total_tracks = len(set(r.get("track_id", "") for r in records))
    source_counts = {}
    for r in records:
        st = r.get("source_type", "unknown")
        source_counts[st] = source_counts.get(st, 0) + 1

    threat_counts = {}
    for r in records:
        tl = r.get("threat_level", "NONE")
        threat_counts[tl] = threat_counts.get(tl, 0) + 1

    critical_alerts = [a for a in alerts if a.get("severity") == "CRITICAL"]
    high_alerts     = [a for a in alerts if a.get("severity") == "HIGH"]

    # Determine sector status
    if critical_alerts:
        sector = "🔴 RED — IMMEDIATE ACTION REQUIRED"
    elif high_alerts:
        sector = "🟡 YELLOW — ELEVATED MONITORING"
    else:
        sector = "🟢 GREEN — NORMAL OPERATIONS"

    sources_str = ", ".join(f"{v} {k.upper()}" for k, v in source_counts.items())

    sitrep = f"""## SENTINEL AI — SITUATIONAL REPORT
**Generated:** {now}

### 1. SITUATION OVERVIEW
Monitoring {total_tracks} active tracks across {len(source_counts)} sensor types ({sources_str}). {len(alerts)} anomalies detected in current observation window.

### 2. ACTIVE THREATS
"""
    if critical_alerts or high_alerts:
        for a in critical_alerts + high_alerts:
            sitrep += f"- **[{a['severity']}]** {a['anomaly_type']}: {a['description']}\n"
    else:
        sitrep += "- No active HIGH/CRITICAL threats at this time.\n"

    sitrep += f"""
### 3. ANOMALIES DETECTED
Total anomalies: {len(alerts)}
- CRITICAL: {len(critical_alerts)}
- HIGH: {len(high_alerts)}
- MEDIUM: {len([a for a in alerts if a.get('severity') == 'MEDIUM'])}
- LOW: {len([a for a in alerts if a.get('severity') == 'LOW'])}

### 4. SECTOR STATUS
**{sector}**

### 5. RECOMMENDED ACTIONS
"""
    if critical_alerts:
        sitrep += "1. ESCALATE critical alerts to command immediately\n"
        sitrep += "2. Initiate intercept/response protocols\n"
        sitrep += "3. Increase sensor coverage on affected sectors\n"
    elif high_alerts:
        sitrep += "1. Alert watch officer for HIGH-priority anomalies\n"
        sitrep += "2. Attempt radio contact with flagged tracks\n"
        sitrep += "3. Continue routine monitoring\n"
    else:
        sitrep += "1. Continue routine monitoring\n"
        sitrep += "2. No immediate action required\n"

    return sitrep


# ── Test ──────────────────────────────────────────────────────
if __name__ == "__main__":
    from sensor_intel.simulator import generate_mixed_feed

    # Generate sample data
    raw = generate_mixed_feed(6)
    print("=== Raw Feed ===")
    print(json.dumps(raw[:2], indent=2))

    # Translate
    records = translate_sensor_data(raw)
    print(f"\n=== Translated {len(records)} records ===")
    print(json.dumps(records[:2], indent=2, default=str))

    # Detect anomalies
    alerts = detect_anomalies(records)
    print(f"\n=== Detected {len(alerts)} anomalies ===")
    for a in alerts:
        print(f"  [{a['severity']}] {a['anomaly_type']}: {a['description']}")

    # Generate SITREP
    sitrep = generate_sitrep(records, alerts)
    print(f"\n=== SITREP ===\n{sitrep}")
