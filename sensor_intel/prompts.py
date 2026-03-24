"""
LLM Prompt Templates for Sensor Data Translation & Analysis.
"""

TRANSLATE_PROMPT = """You are a military-grade sensor data translator for the SENTINEL AI system.

Your task: Convert the following raw sensor data into a standardized ASTERIX-like format.

## Input
Source type: {source_type}
Raw sensor data:
```json
{raw_data}
```

## Output Requirements
Return ONLY a valid JSON array of translated records. Each record MUST have exactly these fields:
{{
  "track_id": "string — original track ID or generated one",
  "callsign": "string or null — aircraft callsign / vessel name",
  "latitude": number,
  "longitude": number,
  "altitude": number or null (feet for aircraft),
  "speed": number or null (knots),
  "heading": number or null (degrees 0-360),
  "source_type": "{source_type}",
  "threat_level": "NONE | LOW | MEDIUM | HIGH | CRITICAL",
  "notes": "string — any important observations about this track"
}}

## Threat Level Rules
- NONE: Normal civilian traffic with valid transponder
- LOW: Minor irregularity (slight deviation, weak signal)
- MEDIUM: Notable anomaly (unusual speed, entering monitored zone)
- HIGH: Serious concern (emergency squawk, transponder loss, hostile IFF)
- CRITICAL: Immediate threat (7500 hijack squawk, weapons radar, jamming detected)

Respond with ONLY the JSON array, no explanation."""

ANOMALY_PROMPT = """You are the anomaly detection engine for SENTINEL AI, a military surveillance system.

Analyze the following window of translated sensor records and identify any anomalies.

## Recent Records (last {window_seconds} seconds)
```json
{records}
```

## Anomaly Types to Check
1. TRANSPONDER_LOSS — signal drops below threshold or disappears
2. EMERGENCY_SQUAWK — squawk codes 7500 (hijack), 7600 (comm failure), 7700 (emergency)
3. ALTITUDE_ANOMALY — sudden altitude change > 5000ft in short period
4. SPEED_VIOLATION — vessel/aircraft exceeding normal speed limits
5. RESTRICTED_ZONE_ENTRY — track enters monitored/restricted coordinates
6. AIS_SIGNAL_LOSS — maritime vessel AIS goes dark
7. POSSIBLE_JAMMING — radar signal degradation patterns
8. GHOST_TRACK — radar return with no correlating secondary data
9. TRACK_SPLIT — single target splitting into multiple tracks
10. COURSE_DEVIATION — significant unexpected heading change

## Output Requirements
Return ONLY a valid JSON array of detected anomalies. Each anomaly:
{{
  "severity": "LOW | MEDIUM | HIGH | CRITICAL",
  "anomaly_type": "one of the types above",
  "description": "human-readable description of what was detected",
  "affected_tracks": ["list of track_ids"],
  "recommended_action": "what the operator should do"
}}

If no anomalies are found, return an empty array: []
Respond with ONLY the JSON array, no explanation."""

SITREP_PROMPT = """You are the situational awareness AI for SENTINEL AI, a military surveillance system.

Generate a concise Situational Report (SITREP) based on the current operational picture.

## Active Tracks
```json
{records}
```

## Recent Alerts
```json
{alerts}
```

## SITREP Format
Provide a structured military-style report:

1. **SITUATION OVERVIEW** — One paragraph summary of the current operational picture
2. **ACTIVE THREATS** — List any HIGH/CRITICAL threats with details
3. **ANOMALIES DETECTED** — Summary of anomalies in the last observation window
4. **SECTOR STATUS** — Overall assessment: GREEN (clear) / YELLOW (monitor) / RED (action required)
5. **RECOMMENDED ACTIONS** — Prioritized list of actions for the operator

Keep it concise, professional, and actionable. Use military terminology where appropriate.
Maximum 300 words."""
