# DroneVehicle Dataset (YOLOv11-OBB Format)

[![License](https://img.shields.io/badge/License-CC%20BY--NC--SA%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc-sa/4.0/)  
[![Format](https://img.shields.io/badge/Format-YOLOv11--OBB-%2344aa11)](https://github.com/ultralytics/ultralytics)

A class‑merged, oriented‑bounding‑box version of the **DroneVehicle Dataset**, originally introduced by Yiming Sun _et al._ (2020) and modified by Mridankan Mandal for YOLOv11‑OBB training.

---

## Authors

- **Authors**: Yiming Sun, Bing Cao, Pengfei Zhu, Qin G. Hu  

---

## Dataset Overview

- **Task**: Aerial/drone‑based vehicle detection with rotated/oriented bounding boxes  
- **Classes**:  
  - `0`: small‑vehicle (car, and van)  
  - `1`: large‑vehicle (bus, truck and freight car)  
- **Splits & Counts**:  
  - Train: 12,118 images  
  - Validation: 2,599 images  
  - Test: 2,608 images  
- **Total Images**: 17,325  

---

## Directory Structure
    DroneVehicleYOLOv11OBB/
    ├── train/
    │ ├── images/ #12,118 .jpg/.png
    │ └── labels/ #12,118 .txt (YOLOv11‑OBB)
    ├── val/
    │ ├── images/ #2,599 images
    │ └── labels/ #2,599 labels
    ├── test/
    │ ├── images/ #2,608 images
    │ └── labels/ #2,608 labels
    ├── data.yaml #Dataset configuration
    ├── license.md #License terms
    └── ReadMe.md #This file


---

## Annotation Format

Each `.txt` label file contains one or more lines, with each line representing a single object in the YOLOv11-OBB format:

`class_id x1 y1 x2 y2 x3 y3 x4 y4`

  * `class_id`: An integer representing the object class (`0` for small-vehicle, `1` for large-vehicle).
  * `(x1, y1)...(x4, y4)`: The four corner points of the oriented bounding box, with coordinates normalized between 0 and 1.
---

## Example `data.yaml`

```yaml
path: DroneVehiclesDatasetYOLO/ 
train: train/images
val: val/images
test: test/images

nc: 2
names:
  0: small-vehicle
  1: large-vehicle
```

---

## License & Attribution

1. **Original License**:

   * [Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International (CC BY-NC-SA 4.0)](https://creativecommons.org/licenses/by-nc-sa/4.0/)

2. **Proper Attribution**:

   * Drone-based RGB-Infrared Cross-Modality Vehicle Detection via Uncertainty-Aware Learning by Yiming Sun, Bing Cao, Pengfei Zhu, and Qin G. Hu, licensed under CC BY-NC-SA 4.0.
   * Modified DroneVehicle Dataset (YOLOv11-OBB Format) by Mridankan Mandal, licensed under CC BY-NC-SA 4.0.

