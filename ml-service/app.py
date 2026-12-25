import io
import os
from contextlib import asynccontextmanager

import torch
from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile
from PIL import Image, UnidentifiedImageError
from transformers import AutoImageProcessor, AutoModelForImageClassification

MODEL_ID = os.getenv("QONNA_MODEL_ID", "yanami3/agri-plant-disease-resnet50")
API_KEY = os.getenv("QONNA_VISION_API_KEY")
MAX_IMAGE_BYTES = 10 * 1024 * 1024
ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}

model = None
processor = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global model, processor
    processor = AutoImageProcessor.from_pretrained(MODEL_ID)
    model = AutoModelForImageClassification.from_pretrained(MODEL_ID)
    model.eval()
    yield
    model = None
    processor = None


app = FastAPI(
    title="QONNA Vision Service",
    version="0.1.0",
    description="Experimental crop-leaf screening model. Not a confirmed diagnosis.",
    lifespan=lifespan,
)


@app.get("/health")
def health():
    return {
        "status": "ok" if model is not None else "loading",
        "model": MODEL_ID,
        "device": "cpu",
    }


@app.post("/predict")
async def predict(
    image: UploadFile = File(...),
    crop: str = Form(""),
    authorization: str | None = Header(default=None),
):
    if not API_KEY:
        raise HTTPException(status_code=503, detail="Vision service is not configured with an API key.")
    if authorization != f"Bearer {API_KEY}":
        raise HTTPException(status_code=401, detail="Unauthorized")

    if image.content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=415, detail="Use a JPG, PNG, or WebP image.")

    raw = await image.read()
    if not raw or len(raw) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image must be between 1 byte and 10 MB.")

    try:
        with Image.open(io.BytesIO(raw)) as opened:
            opened.verify()
        with Image.open(io.BytesIO(raw)) as opened:
            photo = opened.convert("RGB")
    except (UnidentifiedImageError, OSError, ValueError):
        raise HTTPException(status_code=400, detail="The uploaded file is not a valid image.")

    if model is None or processor is None:
        raise HTTPException(status_code=503, detail="Vision model is still loading.")

    crop_aliases = {
        "maize": "corn_(maize)",
        "maize (corn)": "corn_(maize)",
        "tomato": "tomato",
        "potato": "potato",
        "orange": "orange",
    }
    crop_key = crop.strip().lower()
    expected_prefix = crop_aliases.get(crop_key)
    if not expected_prefix:
        return {
            "status": "unsupported_crop",
            "model": MODEL_ID,
            "crop": crop,
            "candidates": [],
            "needs_review": True,
            "limitations": [
                "No crop-specific classifier is currently available for this crop.",
                "The visual assistant may still describe visible symptoms, but must not present a model prediction.",
            ],
        }

    inputs = processor(images=photo, return_tensors="pt")
    with torch.inference_mode():
        logits = model(**inputs).logits[0]
        matching_indices = [
            int(index) for index, label in model.config.id2label.items()
            if label.split("___", 1)[0].lower() == expected_prefix
        ]
        if not matching_indices:
            return {
                "status": "unsupported_crop",
                "model": MODEL_ID,
                "crop": crop,
                "candidates": [],
                "needs_review": True,
                "limitations": ["This model has no classes for the selected crop."],
            }
        selected_logits = logits[matching_indices]
        scores = torch.softmax(selected_logits, dim=-1)
        values, positions = torch.topk(scores, k=min(3, scores.shape[-1]))
        indices = [matching_indices[position] for position in positions.tolist()]

    candidates = []
    for score, index in zip(values.tolist(), indices):
        label = model.config.id2label.get(index, str(index))
        candidates.append({
            "label": label,
            "model_score": round(float(score), 4),
        })

    top_score = candidates[0]["model_score"]
    margin = top_score - (candidates[1]["model_score"] if len(candidates) > 1 else 0)
    return {
        "status": "screened",
        "model": MODEL_ID,
        "candidates": candidates,
        "needs_review": top_score < 0.65 or margin < 0.15,
        "limitations": [
            "This model was trained on PlantVillage images, not a validated Ethiopian field dataset.",
            "Model scores are not calibrated diagnostic probabilities.",
            "The model may confidently misclassify unfamiliar crops, field backgrounds, or local disease variants.",
            "Use results as a screening signal only; confirm important decisions with an agricultural extension worker.",
        ],
    }
