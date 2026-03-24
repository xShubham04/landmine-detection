from flask import Flask, jsonify, request, send_file
from flask_cors import CORS
from werkzeug.utils import secure_filename
from dotenv import load_dotenv
import os, sys, uuid

load_dotenv()

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from backend.detectors.landmine   import detect as detect_landmine,  draw as draw_landmine
from backend.detectors.personnel  import detect as detect_personnel, draw as draw_personnel
from backend.detectors.vehicle    import detect as detect_military,  draw as draw_military
from backend.detectors.classifier import classify_image
from database.db import save_mission, get_all_missions, get_stats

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

if __name__ == "__main__":
    print("Starting SENTINEL AI API...")
    print("API running at http://localhost:5000")
    app.run(debug=True, port=5000)