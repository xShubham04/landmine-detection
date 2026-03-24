"""
Standardized sensor data schemas (ASTERIX-like format).
Defines output structures for translated sensor data and anomaly alerts.
"""

from datetime import datetime
import uuid


def new_id():
    return str(uuid.uuid4())[:8].upper()


def asterix_record(
    track_id,
    latitude,
    longitude,
    altitude=None,
    speed=None,
    heading=None,
    source_type="unknown",
    callsign=None,
    threat_level="NONE",
    raw_fields=None,
    timestamp=None,
):
    """
    Create a standardized ASTERIX-like track record.
    Maps sensor data to a common format for unified analysis.

    ASTERIX Categories modeled:
      CAT048 — Radar track
      CAT021 — ADS-B report
      CAT001 — AIS maritime
    """
    return {
        "record_id":    new_id(),
        "track_id":     track_id,
        "timestamp":    timestamp or datetime.utcnow().isoformat() + "Z",
        "source_type":  source_type,        # adsb | ais | radar | satellite
        "callsign":     callsign,
        "position": {
            "latitude":  round(latitude, 6),
            "longitude": round(longitude, 6),
            "altitude":  altitude,           # feet (aircraft) or None
        },
        "kinematics": {
            "speed":   speed,                # knots
            "heading": heading,              # degrees
        },
        "threat_level": threat_level,        # NONE | LOW | MEDIUM | HIGH | CRITICAL
        "raw_fields":   raw_fields or {},    # original sensor-specific fields
        "asterix_cat":  _infer_category(source_type),
    }


def anomaly_alert(
    severity,
    anomaly_type,
    description,
    affected_tracks=None,
    recommended_action=None,
):
    """
    Create an anomaly alert record.
    """
    return {
        "alert_id":           f"ALT-{new_id()}",
        "timestamp":          datetime.utcnow().isoformat() + "Z",
        "severity":           severity,            # LOW | MEDIUM | HIGH | CRITICAL
        "anomaly_type":       anomaly_type,        # e.g. TRANSPONDER_LOSS, SPEED_VIOLATION
        "description":        description,
        "affected_tracks":    affected_tracks or [],
        "recommended_action": recommended_action or "Monitor closely",
    }


def _infer_category(source_type):
    """Map source type to ASTERIX category."""
    return {
        "adsb":      "CAT021",
        "radar":     "CAT048",
        "ais":       "CAT001",
        "satellite": "CAT062",
    }.get(source_type, "CAT255")


# ── Sample generators for testing ─────────────────────────────
def sample_asterix():
    """Return a sample ASTERIX record for testing."""
    return asterix_record(
        track_id="TRK-001",
        latitude=22.5744,
        longitude=88.3639,
        altitude=35000,
        speed=450,
        heading=270,
        source_type="adsb",
        callsign="AI101",
        threat_level="NONE",
    )


def sample_alert():
    """Return a sample anomaly alert for testing."""
    return anomaly_alert(
        severity="HIGH",
        anomaly_type="TRANSPONDER_LOSS",
        description="Aircraft TRK-001 transponder signal lost at FL350",
        affected_tracks=["TRK-001"],
        recommended_action="Attempt radar-only tracking, alert ATC",
    )
