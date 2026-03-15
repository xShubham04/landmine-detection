from ultralytics import YOLO
import cv2
import os

# ── Config ────────────────────────────────────────────────────
WEIGHTS     = "model/weights/best.pt"
CONF_THRESH = 0.25  # minimum confidence to show detection

def get_risk(confidence):
    if confidence >= 0.85:   return "HIGH"
    elif confidence >= 0.60: return "MEDIUM"
    else:                    return "LOW"

def run_detection(image_path):
    """
    Run landmine detection on a single image.
    Returns list of detections with bbox, confidence, risk level.
    """
    if not os.path.exists(WEIGHTS):
        print(f"[ERROR] Weights not found at {WEIGHTS}")
        return []

    if not os.path.exists(image_path):
        print(f"[ERROR] Image not found: {image_path}")
        return []

    print(f"[DETECT] Running on: {image_path}")
    model   = YOLO(WEIGHTS)
    results = model(image_path, conf=CONF_THRESH, verbose=False)

    detections = []
    for result in results:
        for box in result.boxes:
            x1,y1,x2,y2 = [int(v) for v in box.xyxy[0].tolist()]
            conf         = round(float(box.conf[0]), 4)
            cx           = (x1 + x2) // 2
            cy           = (y1 + y2) // 2

            detections.append({
                "bbox":       [x1, y1, x2, y2],
                "confidence": conf,
                "risk":       get_risk(conf),
                "cx":         cx,
                "cy":         cy,
                "class":      "landmine"
            })
            print(f"  Mine detected | conf: {conf} | risk: {get_risk(conf)} | box: [{x1},{y1},{x2},{y2}]")

    print(f"[DETECT] Total detections: {len(detections)}")
    return detections

def draw_detections(image_path, detections, output_path="output_detected.jpg"):
    """
    Draw bounding boxes on image and save it.
    """
    img = cv2.imread(image_path)
    colors = {"HIGH": (0,0,255), "MEDIUM": (0,165,255), "LOW": (0,255,255)}

    for d in detections:
        x1,y1,x2,y2 = d["bbox"]
        color        = colors[d["risk"]]
        cv2.rectangle(img, (x1,y1), (x2,y2), color, 2)
        label = f"{d['risk']} {d['confidence']}"
        cv2.putText(img, label, (x1, y1-10),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 2)

    cv2.imwrite(output_path, img)
    print(f"[DETECT] Saved result to {output_path}")
    return output_path

if __name__ == "__main__":
    # Test on first val image
    test_img = "dataset/images/val/" + os.listdir("dataset/images/val/")[0]
    dets     = run_detection(test_img)
    if dets:
        draw_detections(test_img, dets)
        print("Check output_detected.jpg in your project folder!")