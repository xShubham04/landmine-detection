import cv2
import numpy as np

def classify_image(image_path):
    """
    Auto-classify image type to route to correct detector.

    Returns:
        "thermal"   → grayscale/low color variance (landmine detector)
        "rgb"       → color image (vehicle/personnel detector)
    """
    img = cv2.imread(image_path)
    if img is None:
        return "rgb"

    # Check color variance — thermal images have very low color variance
    hsv        = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    saturation = hsv[:,:,1].mean()

    print(f"[CLASSIFIER] Saturation: {saturation:.2f}")

    if saturation < 20:
        print("[CLASSIFIER] → THERMAL image detected")
        return "thermal"
    else:
        print("[CLASSIFIER] → RGB image detected")
        return "rgb"