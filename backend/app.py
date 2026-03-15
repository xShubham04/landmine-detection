from flask import Flask, jsonify, request, send_file
from flask_cors import CORS
from werkzeug.utils import secure_filename
import os, sys, uuid

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from model.detect import run_detection, draw_detections
from routing.astar import build_grid, astar, path_to_pixels

app = Flask(__name__)
CORS(app)

# ── Config ────────────────────────────────────────────────────
WEIGHTS       = "model/weights/best.pt"
VAL_DIR       = "dataset/images/val"
OUTPUT        = "output_detected.jpg"
UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# ── Health Check ──────────────────────────────────────────────
@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "running",
        "model":  os.path.exists(WEIGHTS)
    })

# ── List val images ───────────────────────────────────────────
@app.route("/images", methods=["GET"])
def list_images():
    images = os.listdir(VAL_DIR)
    return jsonify({"images": images, "count": len(images)})

# ── Detect from val folder image ──────────────────────────────
@app.route("/detect", methods=["POST"])
def detect():
    data     = request.json
    img_name = data.get("image")

    if not img_name:
        return jsonify({"error": "No image provided"}), 400

    img_path = os.path.join(VAL_DIR, img_name)
    if not os.path.exists(img_path):
        return jsonify({"error": "Image not found"}), 404

    detections = run_detection(img_path)
    draw_detections(img_path, detections, OUTPUT)

    return jsonify({
        "image":      img_name,
        "detections": detections,
        "count":      len(detections),
        "has_mine":   len(detections) > 0
    })

# ── Upload & Detect ───────────────────────────────────────────
@app.route("/upload-detect", methods=["POST"])
def upload_detect():
    if "image" not in request.files:
        return jsonify({"error": "No image uploaded"}), 400

    file     = request.files["image"]
    if file.filename == "":
        return jsonify({"error": "Empty filename"}), 400

    filename = str(uuid.uuid4()) + "_" + secure_filename(file.filename)
    filepath = os.path.join(UPLOAD_FOLDER, filename)
    file.save(filepath)

    detections = run_detection(filepath)
    draw_detections(filepath, detections, OUTPUT)

    return jsonify({
        "filename":   filename,
        "detections": detections,
        "count":      len(detections),
        "has_mine":   len(detections) > 0
    })

# ── Serve annotated result image ──────────────────────────────
@app.route("/result-image", methods=["GET"])
def result_image():
    if os.path.exists(OUTPUT):
        return send_file(
            os.path.abspath(OUTPUT),   # ← use absolute path
            mimetype="image/jpeg",
            max_age=0                  # ← no caching
        )
    return jsonify({"error": "No result yet"}), 404

# ── Safe Route ────────────────────────────────────────────────
@app.route("/route", methods=["POST"])
def route():
    data       = request.json
    detections = data.get("detections", [])

    grid, rows, cols = build_grid(640, 640, detections)
    path             = astar(grid, (0, 0), (rows-1, cols-1))
    pixels           = path_to_pixels(path)

    return jsonify({
        "path":  pixels,
        "steps": len(pixels),
        "found": len(pixels) > 0
    })

if __name__ == "__main__":
    print("Starting Landmine Detection API...")
    print("API running at http://localhost:5000")
    app.run(debug=True, port=5000)