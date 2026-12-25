# QONNA Vision Service (experimental)

A separate CPU inference service for the first dedicated plant-image classifier.

## Why this is separate

The model and PyTorch are too large for a normal Next.js/Vercel function. This service runs independently and exposes a small HTTP API. QONNA's Next.js server calls it when `QONNA_VISION_API_URL` is configured.

## Model

Default: `yanami3/agri-plant-disease-resnet50` (Apache-2.0 model card; PlantVillage-trained ResNet50).

This is an experimental baseline, not a Plantix-equivalent model. Its reported performance is on PlantVillage test images, not Ethiopian farm photos. It does not cover teff and has not been validated on Ethiopian field conditions. Never present its score as a probability or confirmed diagnosis.

## Run locally

Python 3.11 is recommended.

```powershell
cd ml-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install --index-url https://download.pytorch.org/whl/cpu --extra-index-url https://pypi.org/simple -r requirements.txt
$env:QONNA_MODEL_ID = "yanami3/agri-plant-disease-resnet50"
$env:QONNA_VISION_API_KEY = "set-a-long-random-secret"
uvicorn app:app --host 127.0.0.1 --port 7860
```

First startup downloads the model (about 95 MB) and initializes PyTorch. Check `http://127.0.0.1:7860/health`.

## Connect QONNA

Set these server-side variables in the Next.js environment and restart it:

```env
QONNA_VISION_API_URL=http://127.0.0.1:7860
QONNA_VISION_API_KEY=same-secret-as-the-vision-service
```

For production, deploy this service separately on a container host, then set `QONNA_VISION_API_URL` to its HTTPS base URL. Do not expose the key in browser code.

## API

`POST /predict` with multipart field `image`, and header `Authorization: Bearer <key>`.

Returns up to three model candidates, a review flag, and explicit limitations. It does not return pesticide or treatment instructions.

## Ethiopian crop coverage

QONNA's farm profile now includes a crop catalogue based on the Ethiopian Statistical Service 2024/25 Agricultural Census regional crop tables, with emphasis on Amhara and Oromia. It covers cereals (teff, bread/durum wheat, food/malt barley, maize, sorghum, finger millet, rice), pulses (faba bean, field pea, chickpea, lentil, haricot bean, soybean), oilseeds (sesame, noug/niger seed, linseed, sunflower, groundnut), vegetables, roots/tubers, coffee, chat, sugarcane and fruit crops.

The catalogue is an advisory/product-coverage list, NOT a claim that the current image classifier recognizes every crop.

The current PlantVillage baseline only runs crop-filtered predictions for maize, tomato, potato and orange. It returns no classifier candidates for teff, wheat, barley, sorghum, pulses, coffee, chat, enset, sesame or other unsupported crops. For those crops Gemini can still describe visible symptoms, but this is not a dedicated validated disease classifier.

Reference: Ethiopian Statistical Service, *Ethiopia Agriculture Census: Key Findings Report 2024/25 (2017 E.C.)*, regional crop tables for Amhara and Oromia.

## Before production

1. Evaluate with real field photos from Ethiopia, split by farm/plant rather than random near-duplicate images.
2. Prioritize expert-labelled local datasets for teff, wheat, barley, sorghum, faba bean, chickpea, sesame, coffee and enset.
3. Measure per-crop precision/recall and calibration; choose abstention thresholds from validation data.
4. Add an explicit unknown/out-of-scope path and a crop-identification check.
5. Have Ethiopian agronomists validate all treatment guidance separately.
