import cv2
import numpy as np
import json
import os
import random
from datetime import datetime

BASE_LAT = 22.5744
BASE_LON = 88.3639
IMG_W, IMG_H = 640, 640
NUM_IMAGES = 10

def generate_terrain():
    t = np.random.randint(60, 130, (IMG_H, IMG_W, 3), dtype=np.uint8)
    t[:,:,1] = np.random.randint(80, 160, (IMG_H, IMG_W), dtype=np.uint8)
    for _ in range(random.randint(5, 15)):
        x, y = random.randint(0, 580), random.randint(0, 580)
        cv2.rectangle(t, (x,y), (x+40, y+40), (100,90,80), -1)
    return cv2.GaussianBlur(t, (3,3), 0)

def place_mines(image):
    img = image.copy()
    mines = []
    for _ in range(random.randint(1, 4)):
        cx = random.randint(40, IMG_W-40)
        cy = random.randint(40, IMG_H-40)
        r  = random.randint(10, 25)
        cv2.circle(img, (cx,cy), r, (30,30,30), -1)
        cv2.circle(img, (cx,cy), r+5, (90,80,60), 2)
        mines.append({"cx": cx, "cy": cy, "r": r})
    return img, mines

def simulate():
    os.makedirs("dataset/images", exist_ok=True)
    meta = []
    print(f"Generating {NUM_IMAGES} drone frames...")
    for i in range(1, NUM_IMAGES+1):
        img_id = f"img{i:03d}.jpg"
        terrain = generate_terrain()
        annotated, mines = place_mines(terrain)
        cv2.imwrite(f"dataset/images/{img_id}", annotated)
        meta.append({
            "image_id":  img_id,
            "latitude":  round(BASE_LAT + i*0.0005, 6),
            "longitude": round(BASE_LON + i*0.0003, 6),
            "mines":     mines
        })
        print(f"  ✓ {img_id} — {len(mines)} mines planted")
    with open("dataset/metadata.json", "w") as f:
        json.dump(meta, f, indent=2)
    print("\nDone! Check dataset/images/ folder")

if __name__ == "__main__":
    simulate()