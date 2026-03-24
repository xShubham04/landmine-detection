from ultralytics import YOLO
import cv2
import os

# Uses pretrained COCO weights — detects people out of the box
WEIGHTS = "models/personnel/best.pt"
CONF    = 0.55

def get_risk(confidence):
    if confidence >= 0.85:   return "HIGH"
    elif confidence >= 0.60: return "MEDIUM"
    else:                    return "LOW"

def detect(image_path):
    """
    Detect personnel/people in an image.
    Downloads pretrained weights automatically if not present.
    """
    # Download pretrained yolov8n if weights don't exist
    weights = WEIGHTS if os.path.exists(WEIGHTS) else "yolov8n.pt"

    model   = YOLO(weights)
    results = model(image_path, conf=CONF,
                    classes=[0],   # class 0 = person in COCO
                    verbose=False)

    detections = []
    for result in results:
        for box in result.boxes:
            x1,y1,x2,y2 = [int(v) for v in box.xyxy[0].tolist()]
            conf         = round(float(box.conf[0]), 4)
            detections.append({
                "bbox":        [x1, y1, x2, y2],
                "confidence":  conf,
                "risk":        get_risk(conf),
                "class":       "personnel",
                "cx":          (x1+x2)//2,
                "cy":          (y1+y2)//2,
                "threat_type": "PERSONNEL"
            })
            print(f"  [PERSONNEL] conf:{conf} risk:{get_risk(conf)}")

    return detections

def draw(image_path, detections, output_path="output_detected.jpg"):
    """Draw bounding boxes for personnel detections."""
    img    = cv2.imread(image_path)
    colors = {"HIGH":(255,0,0), "MEDIUM":(255,165,0), "LOW":(255,255,0)}

    for d in detections:
        x1,y1,x2,y2 = d["bbox"]
        color        = colors[d["risk"]]
        cv2.rectangle(img, (x1,y1), (x2,y2), color, 2)
        label = f"PERSON {int(d['confidence']*100)}%"
        cv2.putText(img, label, (x1, y1-10),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 2)

    cv2.imwrite(output_path, img)
    return output_path