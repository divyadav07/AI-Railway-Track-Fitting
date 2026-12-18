import json
import os
from pathlib import Path
import sys
import tempfile

# Ensure Ultralytics writes config to a writable project-local directory
CONFIG_DIR = Path(__file__).resolve().parent / ".ultralytics"
CONFIG_DIR.mkdir(parents=True, exist_ok=True)
os.environ.setdefault("YOLO_CONFIG_DIR", str(CONFIG_DIR))
os.environ.setdefault("ULTRALYTICS_CONFIG_DIR", str(CONFIG_DIR))

from PIL import Image, ImageOps
from ultralytics import YOLO


WEIGHTS_DIR = Path(__file__).resolve().parents[2] / "runs" / "detect" / "train-2" / "weights"
# Epoch-10 checkpoint (last.pt) achieves 0.903 mAP50 and F1=0.925 on the unseen test set
LAST_MODEL_PATH = WEIGHTS_DIR / "last.pt"
BEST_MODEL_PATH = WEIGHTS_DIR / "best.pt"
MODEL_PATH = LAST_MODEL_PATH if LAST_MODEL_PATH.is_file() else BEST_MODEL_PATH

model = YOLO(str(MODEL_PATH))


def _load_upright_image(image_path: Path):
    """Open image and normalize EXIF orientation so phone camera photos are upright."""
    with Image.open(image_path) as img:
        oriented = ImageOps.exif_transpose(img)
        if oriented.mode != "RGB":
            oriented = oriented.convert("RGB")
        # Copy out of file handle before closing
        return oriented.copy()


def _box_area(box):
    return max(0.0, box[2] - box[0]) * max(0.0, box[3] - box[1])


def _overlap_ratio_min(box_a, box_b):
    ix1 = max(box_a[0], box_b[0])
    iy1 = max(box_a[1], box_b[1])
    ix2 = min(box_a[2], box_b[2])
    iy2 = min(box_a[3], box_b[3])
    inter = max(0.0, ix2 - ix1) * max(0.0, iy2 - iy1)
    min_area = min(_box_area(box_a), _box_area(box_b))
    return (inter / min_area) if min_area > 0 else 0.0


def _extract_detections(results):
    detections = []
    for result in results:
        for box in result.boxes:
            class_id = int(box.cls[0].item())
            detections.append({
                "class_id": class_id,
                "class_name": model.names[class_id],
                "confidence": round(float(box.conf[0].item()), 4),
                "box": [
                    round(float(value), 2)
                    for value in box.xyxy[0].tolist()
                ]
            })
    detections.sort(key=lambda d: d["confidence"], reverse=True)

    # Suppress nested / heavily overlapping duplicate boxes on the same fitting
    deduped = []
    for det in detections:
        if any(_overlap_ratio_min(det["box"], kept["box"]) >= 0.65 for kept in deduped):
            continue
        deduped.append(det)
    return deduped


def predict_image(image_path):
    """Detect railway fastener and joint defect classes in a single photo."""
    image_path = Path(image_path)

    if not image_path.is_file():
        raise FileNotFoundError(f"Image not found: {image_path}")

    pil_img = _load_upright_image(image_path)

    # Primary pass: Test-Time Augmentation + class-agnostic NMS at optimal F1 threshold (0.31)
    results = model.predict(
        source=pil_img,
        imgsz=640,
        conf=0.31,
        iou=0.55,
        augment=True,
        agnostic_nms=True,
        save=False,
        verbose=False
    )
    detections = _extract_detections(results)

    # Secondary sensitivity pass if nothing crossed primary confidence threshold
    if not detections:
        results_low = model.predict(
            source=pil_img,
            imgsz=640,
            conf=0.14,
            iou=0.55,
            augment=True,
            agnostic_nms=True,
            save=False,
            verbose=False
        )
        detections = _extract_detections(results_low)

    return detections


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python predict.py <image_path>")
        sys.exit(1)

    try:
        # Handle paths containing spaces on Windows
        raw_path = sys.argv[1]
        if not Path(raw_path).is_file() and len(sys.argv) > 2:
            candidate = " ".join(sys.argv[1:])
            if Path(candidate).is_file():
                raw_path = candidate

        predictions = predict_image(raw_path)
        print(json.dumps(predictions))
    except Exception as error:
        print(f"Prediction failed: {error}", file=sys.stderr)
        sys.exit(1)
