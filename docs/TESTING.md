# Testing and acceptance plan

## Automated release checks

From the repository root:

```bash
npm run lint
npx tsc --noEmit
npm test
npm run build
git diff --check
```

The capability regression suite currently checks:
- Weather intent in English, Amharic and Afaan Oromoo.
- Explicit navigation to Farm location, My farm, Crop planner and leaf-photo upload.
- Normal crop questions are not incorrectly intercepted as navigation.
- Product context states current features and important limitations.

These tests do not prove live model quality, provider availability or agronomic accuracy.

## Farm intelligence API

- Call GET /api/farm-intelligence?lat=8.75&lon=38.98.
- Confirm Sentinel-2 returns NDVI only for a valid clear land pixel and distinguishes latest scene from latest usable scene.
- Confirm Open-Meteo returns 30-day rainfall, mean temperature and elevation.
- Confirm EthioSIS returns total nitrogen, exchangeable potassium, pH, CEC and organic matter map values where covered.
- Confirm SoilGrids returns pH, clay, sand and organic carbon with 0-5 cm / 250 m metadata.
- Do not present map layers as fresh field samples or calculate fertilizer rates from one point.
- Confirm WaPOR returns RSM, AETI and NPP with dates and stale flags.
- Confirm unavailable sources return unavailable, not invented zero values; out-of-country coordinates return HTTP 400.
- Ask typed chat, voice and photo analysis a location-specific question and verify the same context reaches each route.

## Manual browser tests

### Chat responses

- Send a response containing headings, nested lists and a Markdown table; confirm formatting is readable and wide tables scroll horizontally.
- Copy a response and confirm the clipboard contains the full plain-text/Markdown answer.
- Regenerate a text-only answer and confirm the previous assistant answer is replaced without duplicating the user prompt.
- Confirm regenerate is not offered for photo messages, because the original photo payload is not retained for replay.
- Stop a response while it is streaming; confirm the partial answer remains and the composer becomes usable again.
- Play a response aloud in Amharic, Afaan Oromoo and English; verify audio playback, stop behavior and localized errors.
- Scroll upward while a response streams; confirm the chat does not force-scroll away from older messages.

### Weather and app awareness

- Open with no saved farm location.
- Ask in each supported language how the weather is in the farmer's area.
- Confirm QONNA explains that Farm location must be set and displays a working action link.
- Activate the link and confirm it opens the location picker.
- Save a location and confirm weather loads for those exact coordinates.
- Ask a weather question again and confirm the answer uses loaded weather, not invented conditions.
- Simulate unavailable weather and confirm QONNA offers the Weather screen to retry.
- Confirm current conditions and seven forecast days render.
- Reject out-of-range coordinates and show a useful error.

### Crop planner

- Save a farm profile with crop and woreda.
- Choose Meher, Belg and Irrigated; change crop stage.
- Build a plan and confirm chat receives the saved crop/woreda/area and selected season/stage.
- Confirm the response does not invent exact local sowing dates, seed rates or fertilizer rates.
- Repeat without a profile and confirm QONNA asks for missing crop/woreda context.

### Photo analysis

- Upload a clear healthy teff photo and ask for crop identification.
- Upload a visibly affected leaf and explicitly ask what is wrong.
- Ask a general question about an agricultural image.
- Send a photo without text and confirm no internal instruction appears as a visible user message.
- Confirm the app does not assume every photo shows disease.
- Test invalid formats and files over 10 MB.
- Keep possible causes clearly labelled as screening, not confirmed diagnosis.

### Voice

- Headless Chrome fake-device smoke test passed for camera capture and microphone session startup; repeat on physical Android Chrome and desktop Chrome.
- Confirm microphone permission, listening animation, live transcript, processing state, spoken reply and automatic restart.
- Add a photo while voice mode is open, send it, and continue speaking.
- Test denied microphone, network loss, provider error and closing the modal while listening.
- Force a live-session 429 and confirm MediaRecorder captures one utterance and submits it to /api/voice/turn.
- Confirm fallback response appears in chat and audio plays when TTS is available.
- Verify selected language matches spoken response. Record recognition and pronunciation issues with native speakers.

### PWA/offline

- Serve over HTTPS and confirm installability in supported browsers.
- Load once online, then disable network and reload.
- Confirm offline page explains limitations.
- Confirm API requests are not served from stale caches.
- Reconnect and confirm weather/chat/photo requests recover.

## Farmer and agronomist validation

Do not release disease or planting recommendations as authoritative until Ethiopian agronomists/extension workers review them. Record crop, woreda, altitude when known, season, variety, date, source and outcome for every validation case. Obtain informed consent before retaining farmer photos or recordings.
