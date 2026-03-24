from ultralytics import YOLO
import cv2
import os

WEIGHTS = "models/landmine/best.pt"
CONF    = 0.25

def get_risk(confidence):
    if confidence >= 0.85:   return "HIGH"
    elif confidence >= 0.60: return "MEDIUM"
    else:                    return "LOW"

def detect(image_path):
    """
    Run landmine detection on an image.
    Returns list of detections.
    """
    if not os.path.exists(WEIGHTS):
        print(f"[LANDMINE] Weights not found: {WEIGHTS}")
        return []

    if not os.path.exists(image_path):
        print(f"[LANDMINE] Image not found: {image_path}")
        return []

    model   = YOLO(WEIGHTS)
    results = model(image_path, conf=CONF, verbose=False)

    detections = []
    for result in results:
        for box in result.boxes:
            x1,y1,x2,y2 = [int(v) for v in box.xyxy[0].tolist()]
            conf         = round(float(box.conf[0]), 4)
            detections.append({
                "bbox":       [x1, y1, x2, y2],
                "confidence": conf,
                "risk":       get_risk(conf),
                "class":      "landmine",
                "cx":         (x1+x2)//2,
                "cy":         (y1+y2)//2,
                "threat_type": "LANDMINE"
            })
            print(f"  [LANDMINE] conf:{conf} risk:{get_risk(conf)}")

    return detections

def draw(image_path, detections, output_path="output_detected.jpg"):
    """Draw bounding boxes and save annotated image."""
    img    = cv2.imread(image_path)
    colors = {"HIGH":(0,0,255), "MEDIUM":(0,165,255), "LOW":(0,255,255)}

    for d in detections:
        x1,y1,x2,y2 = d["bbox"]
        color        = colors[d["risk"]]
        cv2.rectangle(img, (x1,y1), (x2,y2), color, 2)
        label = f"MINE {d['risk']} {int(d['confidence']*100)}%"
        cv2.putText(img, label, (x1, y1-10),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 2)

    cv2.imwrite(output_path, img)
    return output_path