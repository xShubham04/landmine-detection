from flask import Flask, jsonify, request, send_file, Response
from flask_cors import CORS
from werkzeug.utils import secure_filename
from dotenv import load_dotenv
import os, sys, uuid, json, time

load_dotenv()

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from backend.detectors.landmine   import detect as detect_landmine,  draw as draw_landmine
from backend.detectors.personnel  import detect as detect_personnel, draw as draw_personnel
from backend.detectors.vehicle    import detect as detect_military,  draw as draw_military
from backend.detectors.classifier import classify_image
from database.db import (
    save_mission, get_all_missions, get_stats,
    save_sensor_events_bulk, save_sensor_alerts_bulk,
    get_recent_events, get_recent_alerts, get_sensor_stats,
)
from sensor_intel.simulator import (
    generate_adsb_feed, generate_ais_feed,
    generate_radar_feed, generate_mixed_feed,
)
from sensor_intel.translator import (
    translate_sensor_data, detect_anomalies, generate_sitrep,
)

app = Flask(__name__)
CORS(app)

# ── Config ────────────────────────────────────────────────────
OUTPUT        = "output_detected.jpg"
UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# ── Health ────────────────────────────────────────────────────
@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "running",
        "models": {
            "landmine":  os.path.exists("models/landmine/best.pt"),
            "military":  os.path.exists("models/military/best.pt"),
            "personnel": True,
        },
        "modules": {
            "sensor_intel": True,
        }
    })

# ── Upload & Detect ───────────────────────────────────────────
@app.route("/upload-detect", methods=["POST"])
def upload_detect():
    if "image" not in request.files:
        return jsonify({"error": "No image uploaded"}), 400

    file = request.files["image"]
    if file.filename == "":
        return jsonify({"error": "Empty filename"}), 400

    # Save uploaded file
    filename = str(uuid.uuid4()) + "_" + secure_filename(file.filename)
    filepath = os.path.join(UPLOAD_FOLDER, filename)
    file.save(filepath)

    # ── Auto classify image type ──────────────────────────────
    image_type = classify_image(filepath)
    print(f"[APP] Image type: {image_type}")

    # ── Route to correct detector ─────────────────────────────
    detections    = []
    detector_used = ""

    if image_type == "thermal":
        # Thermal image → landmine detector
        detections    = detect_landmine(filepath)
        draw_landmine(filepath, detections, OUTPUT)
        detector_used = "landmine"

    else:
        # RGB image → run BOTH military + personnel detectors
        mil_dets = detect_military(filepath)
        per_dets = detect_personnel(filepath)
        detections = mil_dets + per_dets

        # Draw all detections on one image
        if mil_dets:
            draw_military(filepath, mil_dets, OUTPUT)
        if per_dets:
            draw_personnel(
                OUTPUT if mil_dets else filepath,
                per_dets,
                OUTPUT
            )
        if not detections:
            draw_military(filepath, [], OUTPUT)

        detector_used = "military"

    # ── Save to MongoDB ───────────────────────────────────────
    mission_id = save_mission(
        filename        = file.filename,
        detection_count = len(detections),
        has_mine        = len(detections) > 0,
        detections      = detections
    )

    return jsonify({
        "filename":      file.filename,
        "image_type":    image_type,
        "detector_used": detector_used,
        "detections":    detections,
        "count":         len(detections),
        "has_mine":      len(detections) > 0,
        "mission_id":    mission_id
    })

# ── Serve result image ────────────────────────────────────────
@app.route("/result-image", methods=["GET"])
def result_image():
    if os.path.exists(OUTPUT):
        return send_file(
            os.path.abspath(OUTPUT),
            mimetype="image/jpeg",
            max_age=0
        )
    return jsonify({"error": "No result yet"}), 404

# ── Mission history ───────────────────────────────────────────
@app.route("/history", methods=["GET"])
def history():
    return jsonify({"missions": get_all_missions()})

# ── Stats ─────────────────────────────────────────────────────
@app.route("/stats", methods=["GET"])
def stats():
    return jsonify(get_stats())

# ══════════════════════════════════════════════════════════════
# ── SENSOR INTELLIGENCE ENDPOINTS ─────────────────────────────
# ══════════════════════════════════════════════════════════════

@app.route("/sensor/simulate", methods=["GET"])
def sensor_simulate():
    """Generate simulated sensor data."""
    source = request.args.get("source", "mixed")
    count  = min(int(request.args.get("count", 8)), 50)

    generators = {
        "adsb":  lambda: generate_adsb_feed(count),
        "ais":   lambda: generate_ais_feed(count),
        "radar": lambda: generate_radar_feed(count),
        "mixed": lambda: generate_mixed_feed(count),
    }
    gen = generators.get(source, generators["mixed"])
    data = gen()
    return jsonify({"source": source, "count": len(data), "data": data})


@app.route("/sensor/translate", methods=["POST"])
def sensor_translate():
    """Translate raw sensor data into ASTERIX-like format."""
    body = request.get_json(silent=True)
    if not body or "data" not in body:
        return jsonify({"error": "Provide {data: [...], source_type?: '...'}"}), 400

    raw_data    = body["data"]
    source_type = body.get("source_type", "auto")

    records = translate_sensor_data(raw_data, source_type)
    save_sensor_events_bulk([r.copy() for r in records])

    return jsonify({
        "translated_count": len(records),
        "records":          records,
    })


@app.route("/sensor/anomaly-check", methods=["POST"])
def sensor_anomaly_check():
    """Run anomaly detection on translated records."""
    body = request.get_json(silent=True)
    if not body or "records" not in body:
        return jsonify({"error": "Provide {records: [...]}"}), 400

    records = body["records"]
    window  = int(body.get("window_seconds", 60))

    alerts = detect_anomalies(records, window)
    save_sensor_alerts_bulk([a.copy() for a in alerts])

    return jsonify({
        "anomaly_count": len(alerts),
        "alerts":        alerts,
    })


@app.route("/sensor/live-feed", methods=["GET"])
def sensor_live_feed():
    """
    SSE endpoint streaming simulated sensor data with
    translations and anomaly alerts in real time.
    """
    source   = request.args.get("source", "mixed")
    interval = max(1, min(int(request.args.get("interval", 3)), 10))

    def stream():
        generators = {
            "adsb":  lambda: generate_adsb_feed(3),
            "ais":   lambda: generate_ais_feed(3),
            "radar": lambda: generate_radar_feed(3),
            "mixed": lambda: generate_mixed_feed(5),
        }
        gen = generators.get(source, generators["mixed"])

        while True:
            try:
                raw      = gen()
                records  = translate_sensor_data(raw)
                alerts   = detect_anomalies(records)

                # Persist
                save_sensor_events_bulk([r.copy() for r in records])
                if alerts:
                    save_sensor_alerts_bulk([a.copy() for a in alerts])

                payload = json.dumps({
                    "timestamp": time.time(),
                    "raw":       raw,
                    "records":   records,
                    "alerts":    alerts,
                }, default=str)

                yield f"data: {payload}\n\n"
                time.sleep(interval)
            except GeneratorExit:
                break
            except Exception as e:
                err = json.dumps({"error": str(e)})
                yield f"data: {err}\n\n"
                time.sleep(interval)

    return Response(
        stream(),
        mimetype="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive",
        },
    )


@app.route("/sensor/sitrep", methods=["GET"])
def sensor_sitrep():
    """Generate a situational awareness report."""
    events = get_recent_events(30)
    alerts = get_recent_alerts(15)
    sitrep = generate_sitrep(events, alerts)
    return jsonify({"sitrep": sitrep})


@app.route("/sensor/stats", methods=["GET"])
def sensor_stats():
    """Get sensor intelligence statistics."""
    return jsonify(get_sensor_stats())


@app.route("/sensor/history", methods=["GET"])
def sensor_history():
    """Get recent sensor events and alerts."""
    events = get_recent_events(int(request.args.get("limit", 50)))
    alerts = get_recent_alerts(int(request.args.get("alert_limit", 30)))
    return jsonify({"events": events, "alerts": alerts})


if __name__ == "__main__":
    print("Starting SENTINEL AI API...")
    print("API running at http://localhost:5000")
    print("Sensor Intel module loaded ✓")
    app.run(debug=True, port=5000)