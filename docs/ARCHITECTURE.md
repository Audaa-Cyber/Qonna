# QONNA architecture

## Current request flow

```text
Browser / PWA
  ├─ Dashboard + local farm profile + local conversation history
  ├─ /api/weather ── Open-Meteo
  ├─ /api/chat ───── Addis AI chat + English translation path
  ├─ /api/voice/session ─ Addis AI Scribe session ticket
  ├─ /api/voice/stream ── Addis AI chat + streamed speech/translation
  └─ /api/plant/analyze ─ Gemini image understanding
                             └─ optional QONNA_VISION_API_URL
                                  └─ FastAPI / PyTorch PlantVillage baseline
```

## API route inventory

- `/api/weather`: current conditions and seven-day forecast.
- `/api/location` and `/api/location/search`: location lookup and Ethiopia-scoped place search.
- `/api/farm-intelligence`: rainfall history, elevation, satellite, soil and local-agriculture context.
- `/api/chat` and `/api/title`: text conversation and conversation-title generation.
- `/api/seed-varieties`: Ethiopian variety catalogue and public stock context.
- `/api/plant/analyze`: intent-aware crop-photo assessment.
- `/api/voice/session`, `/api/voice/stream` and `/api/voice/turn`: live session, streamed response and recorded-utterance fallback.
- `/api/voice/read-aloud`: on-demand REST text-to-speech for assistant messages.

## Frontend

- Next.js App Router, React and TypeScript.
- Main dashboard and conversation experience in `src/app/page.tsx`.
- Global design and responsive behavior in `src/app/globals.css`.
- Crop options in `src/lib/ethiopian-crops.ts`.
- PWA metadata in `src/app/layout.tsx` and `public/manifest.webmanifest`.
- Service worker caches the shell and offline fallback only. API requests are deliberately not cached.

## Area intelligence

GET /api/farm-intelligence?lat=...&lon=... retrieves 30-day Open-Meteo rainfall/temperature/elevation history, Sentinel-2 L2A nearest-pixel NDVI from Microsoft Planetary Computer, FAO WaPOR v3 relative soil moisture/AETI/NPP samples, MoA-ATI EthioSIS WMS soil-fertility map values (N, K, pH, CEC and organic matter), and ISRIC SoilGrids topsoil pH/texture/organic-carbon estimates. Raster data is sampled server-side with geotiff, proj4 and WMS GetFeatureInfo. Dates, stale flags and data limitations are returned with each observation.

The same summarized context is passed to typed chat, voice chat and photo analysis. A coordinate sample is not a field polygon; SoilGrids is not a lab test; NDVI is not a disease diagnosis.

## API boundaries

### Weather

`GET /api/weather?lat=...&lon=...` validates Ethiopia-bounded coordinates and requests current plus daily forecast data from Open-Meteo. Default fallback is Bishoftu. Weather is forecast output, not a sensor reading.

### Chat

`POST /api/chat` accepts message, language, history, farm profile, latest weather forecast and the shared farm-intelligence summary. Server helpers sanitize source values and limitations before adding them to the prompt. The server calls Addis AI. Provider credentials remain server-side. English output uses a translation step.

### Voice

`POST /api/voice/session` creates an Addis Scribe live session ticket and explicitly passes the selected language. It returns a localized 429 message and Retry-After when the provider is at capacity. The browser streams microphone frames to the provider WebSocket. If live STT is unavailable, MediaRecorder captures one utterance and sends it to `POST /api/voice/turn` for file transcription, chat and TTS. The streaming route falls back to REST TTS if realtime speech setup fails. Assistant messages also support on-demand read-aloud through `/api/voice/read-aloud`, which requests REST TTS audio for the selected language. All voice routes receive farm profile, weather and area context where relevant.

This is a turn-based streaming conversation, not full-duplex interruption. The browser pauses listening while QONNA speaks and restarts after the answer.

### Plant photo analysis

`POST /api/plant/analyze` accepts an image, optional farmer question, language, crop, history, weather and farm-intelligence context. It calls Gemini for intent-aware visual analysis. If a separate vision service is configured, it may add candidate screening for supported crops. The baseline model is not validated for Ethiopian field conditions.

## Data and privacy

- Farm profile and chat history are stored in browser localStorage.
- No account or server-side farm database is currently configured.
- Provider API keys are read only by server routes.
- Uploaded photos are sent to the configured image-analysis provider for the request; do not claim on-device/private inference.
- Avoid logging credentials, full audio, or unnecessary farm-identifying data.

## Current production and release state

The app is deployed on Fly.io (`qonna.fly.dev`). GitHub pushes do not trigger deployment; the latest `main` revision must be deployed separately and smoke-tested. The last known production revision predates the current chat/voice UI updates.

## Missing production components

- Authenticated cloud profile/history storage and cross-device sync
- A proper telephony/IVR gateway for feature phones
- Validated local crop calendar and disease datasets
- Deployed dedicated vision service with authentication and monitoring
- Production observability, rate limits, retention policy and provider cost controls
