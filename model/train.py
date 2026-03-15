from ultralytics import YOLO
import os

# ── Config ────────────────────────────────────────────────────
DATA_YAML   = "dataset/data.yaml"
MODEL       = "yolov8n.pt"   # nano = fastest to train on CPU
EPOCHS      = 30
IMG_SIZE    = 640
BATCH_SIZE  = 8
OUTPUT_DIR  = "model/weights"

def train():
    print("Loading YOLOv8 model...")
    model = YOLO(MODEL)  # downloads automatically first time

    print(f"Training on {DATA_YAML}...")
    results = model.train(
        data    = DATA_YAML,
        epochs  = EPOCHS,
        imgsz   = IMG_SIZE,
        batch   = BATCH_SIZE,
        project = OUTPUT_DIR,
        name    = "landmine_detector",
        device  = "cpu",        # change to 0 if you have a GPU
        patience= 10,           # stop early if no improvement
        save    = True,
        verbose = True
    )
    print("Training complete!")
    print(f"Best weights saved to: {OUTPUT_DIR}/landmine_detector/weights/best.pt")

if __name__ == "__main__":
    train()