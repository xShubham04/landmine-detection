from ultralytics import YOLO

DATA_YAML  = "dataset/military/KIIT-MiTA/KIIT-MiTA.yml"
MODEL      = "yolov8n.pt"
EPOCHS     = 50
IMG_SIZE   = 640
BATCH_SIZE = 8
OUTPUT_DIR = "models/military"

def train():
    print("Loading YOLOv8 model...")
    model = YOLO(MODEL)

    print("Training SENTINEL military detector...")
    model.train(
        data    = DATA_YAML,
        epochs  = EPOCHS,
        imgsz   = IMG_SIZE,
        batch   = BATCH_SIZE,
        project = OUTPUT_DIR,
        name    = "military_detector",
        device  = "cpu",
        patience= 15,
        save    = True,
        verbose = True
    )
    print("Training complete!")
    print(f"Weights: models/military/military_detector/weights/best.pt")

if __name__ == "__main__":
    train()