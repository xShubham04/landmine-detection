from ultralytics import YOLO
import cv2
import os

WEIGHTS = "models/military/best.pt"
CONF    = 0.50

# Military threat classes from KIIT-MiTA dataset
THREAT_CLASSES = {
    0: "Artillery",
    1: "Missile",
    2: "Radar",
    3: "Rocket Launcher",
    4: "Soldier",
    5: "Tank",
    6: "Vehicle"
}

# Risk level per class
CLASS_RISK = {
    "Artillery":       "HIGH",
    "Missile":         "HIGH",
    "Radar":           "MEDIUM",
    "Rocket Launcher": "HIGH",
    "Soldier":         "MEDIUM",
    "Tank":            "HIGH",
    "Vehicle":         "LOW"
}

def get_risk(class_name, confidence):
    base_risk = CLASS_RISK.get(class_name, "LOW")
    if confidence >= 0.85: return "HIGH"
    if confidence >= 0.60: return base_risk
    return "LOW"

def detect(image_path):
    """
    Detect military threats in an image.
    Returns list of detections with class, confidence, risk.
    """
    if not os.path.exists(WEIGHTS):
        print(f"[MILITARY] Weights not found: {WEIGHTS}")
        return []

    if not os.path.exists(image_path):
        print(f"[MILITARY] Image not found: {image_path}")
        return []

    model   = YOLO(WEIGHTS)
    results = model(image_path, conf=CONF, verbose=False)

    detections = []
    for result in results:
        for box in result.boxes:
            x1,y1,x2,y2 = [int(v) for v in box.xyxy[0].tolist()]
            conf         = round(float(box.conf[0]), 4)
            class_id     = int(box.cls[0])
            class_name   = THREAT_CLASSES.get(class_id, "Unknown")
            risk         = get_risk(class_name, conf)

            detections.append({
                "bbox":        [x1, y1, x2, y2],
                "confidence":  conf,
                "risk":        risk,
                "class":       class_name,
                "cx":          (x1+x2)//2,
                "cy":          (y1+y2)//2,
                "threat_type": "MILITARY"
            })
            print(f"  [MILITARY] {class_name} conf:{conf} risk:{risk}")

    return detections

def draw(image_path, detections, output_path="output_detected.jpg"):
    """Draw bounding boxes for military detections."""
    img    = cv2.imread(image_path)
    colors = {"HIGH":(0,0,255), "MEDIUM":(0,165,255), "LOW":(0,255,255)}

    for d in detections:
        x1,y1,x2,y2 = d["bbox"]
        color        = colors[d["risk"]]
        cv2.rectangle(img, (x1,y1), (x2,y2), color, 2)
        label = f"{d['class']} {int(d['confidence']*100)}%"
        cv2.putText(img, label, (x1, y1-10),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 2)

    cv2.imwrite(output_path, img)
    return output_path