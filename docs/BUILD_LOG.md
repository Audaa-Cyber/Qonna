# Build log

## 2026-12-21 — Farm intelligence and Afaan Oromoo voice reliability

- Added /api/farm-intelligence for Open-Meteo history, Sentinel-2 NDVI, FAO WaPOR v3, MoA-ATI EthioSIS and ISRIC SoilGrids.
- Sentinel-2 NDVI is sampled from red/NIR COG pixels at 10 m after scene-classification masking.
- WaPOR RSM, AETI and NPP are sampled from the nearest 100 m pixel with stale dates disclosed.
- MoA-ATI EthioSIS WMS returns total nitrogen, exchangeable potassium, pH, CEC and organic-matter map values.
- SoilGrids pH, clay, sand and organic carbon are returned as 250 m modelled topsoil estimates.
- Passed the same area context to typed chat, voice streaming, one-shot voice fallback and photo analysis.
- Added explicit Afaan Oromoo session language, 429 handling, MediaRecorder one-utterance fallback and REST TTS fallback.
- Live Afaan Oromoo session ticket returned HTTP 200; voice stream returned text, four audio events and done.
- One-shot audio fallback was tested with an Afaan Oromoo TTS-generated recording: Scribe transcribed the file, chat answered in Afaan Oromoo and TTS returned spoken audio.
- Farm-intelligence API returned Sentinel-2 NDVI, 30-day rainfall/elevation, five EthioSIS values, four SoilGrids values and three WaPOR values. WaPOR observations were 72 days old and flagged stale.
- Typed chat safety test returned soil-map context and declined to invent a teff urea rate without a current soil test.
- npm run lint, npm run build and git diff --check passed.
- Headless Chrome fake-device smoke test passed: camera opened at 640x480 and attached a captured photo; microphone opened the voice modal, received HTTP 200 from the session route and showed the listening state. No page or console errors.
- Physical Android/browser QA, farmer voice-quality tests and field agronomy validation remain outstanding.

## 2026-12-21 — MVP audit and completion pass

- Re-audited the original four MVP pillars: weather, crop-photo assessment, crop/planting intelligence and agricultural assistant.
- Added a seven-day Open-Meteo forecast payload and dashboard forecast strip.
- Added a crop-planning flow for Meher, Belg and irrigated seasons, plus current crop stage.
- Passed saved farm profile and latest weather forecast context to typed and voice assistant requests.
- Tightened chat guidance to avoid presenting national/example crop calendars as exact local dates or inventing input rates.
- Added a service worker with an offline fallback page; API responses are not cached.
- Added product, architecture, research, data, testing, roadmap, decisions and voice setup documentation.
- Smoke-tested weather API (seven forecast days), offline assets and typed chat endpoint. The latest Afaan Oromoo session-ticket test returned HTTP 200 and the voice stream emitted four audio events.

## 2026-12-21 — Photo instruction leak fix

- Removed the internal crop-identification prompt from the visible user message path.
- Photo-only messages display “Photo attached”; the backend retains its default analysis instruction.
- Commit: `926e8c8` — Keep image-analysis instructions out of chat.

## Earlier implementation milestones

- `36b3848` — Route crop photo intent and keep voice chat open.
- `400ea18` — Make crop photo diagnosis farmer-first.
- `6d5c88c` — Add Ethiopian crop coverage for Amhara and Oromia.
- `fb1a125` — Add dedicated crop vision screening service.
- `dd215e5` — Connect Qonna leaf photo visual analysis.
- `e9ced32` — Stream live voice conversations in Qonna.

## Verification note

The current audit pass must be followed by fresh lint/build checks and real browser testing. A successful build does not prove live Addis AI, Gemini, camera, microphone, offline or field performance.

## 2026-12-22 — Searchable farm location and map pin

- Added an Ethiopia-only place-search endpoint backed by OpenStreetMap Nominatim.
- Added an interactive Leaflet/OpenStreetMap picker with click-to-place and draggable pin selection.
- Added separate latitude and longitude fields for exact farm points.
- Added persistent selected-location storage. Existing selected coordinates are restored before requesting GPS, so GPS no longer overwrites a farmer's chosen point on every reload.
- Kept reverse-geocoded place names as labels only; weather and agricultural data use the selected numeric coordinates.
- Improved reverse-geocoding locality/admin ordering and requested a more local map zoom.
- Fixed desktop sidebar scrolling/height behavior and added a responsive location-picker layout.
- Tested place search for Bishoftu, reverse geocoding, invalid-coordinate rejection, and weather/farm-intelligence requests at the same selected coordinate.
- Verification: ESLint passed, TypeScript check passed, production build passed, and git diff --check passed.

## 2026-12-22 — Remove repetitive extension-worker boilerplate

- Removed blanket extension-worker recommendations from the typed chat, live voice, and recorded voice system prompts.
- Reframed planting guidance to provide useful preparation and monitoring steps first, while clearly explaining only the uncertainty that matters.
- Removed extension advice from the EthioSIS soil-map context. A soil test is now mentioned only when a farmer asks for a fertilizer or lime rate.
- Kept extension-worker referrals for genuinely exceptional cases: in-person field assessment, serious or rapidly spreading crop threats, locally approved high-risk input decisions, or evidence unavailable to QONNA.


## 2026-12-22 · Private farm intelligence and dedicated workspaces
- Kept satellite, soil, rainfall and livelihood-zone observations in QONNA's internal AI context; added explicit instructions to translate evidence into farmer-friendly guidance instead of exposing raw technical values.
- Removed automatic GPS selection on first visit and invalidated previously saved GPS-derived points. Farmers can enter exact latitude/longitude directly or place a pin on the map; device GPS remains optional.
- Split Overview, Chat, Weather, My farm, Crop planner and Farm location into separate workspace sections.
- Added a ChatGPT-style chat history sidebar, new-chat action, locally persisted conversation threads, conversation switching and scroll-follow behavior that respects manual upward scrolling.
- Validation: ESLint, TypeScript and production build passed.

## 2026-12-25 — MVP capability regression coverage and live endpoint smoke tests

- Added a Node test runner command (`npm test`) and four regression tests for weather intent in English, Amharic and Afaan Oromoo; explicit app navigation; non-navigation agricultural questions; and QONNA product-truth context.
- The tests caught an Afaan Oromoo rain-intent gap for forms such as “Roobni boru ni jiraa?”. Expanded the matcher to recognize the `roob-` word family and confirmed the Amharic/Oromo navigation phrases still pass.
- Rewrote the MVP audit, roadmap and acceptance plan to separate implemented code from real-device, farmer, agronomist and deployment release gates.
- Live production-build API smoke checks: typed AI QONNA identity/location-help responses returned HTTP 200 in English, Amharic and Afaan Oromoo; weather returned HTTP 200 with seven forecast days; invalid coordinates returned HTTP 400; Bishoftu place search returned HTTP 200; voice session creation returned HTTP 200 for all three language codes; farm intelligence returned HTTP 200 with satellite, rainfall, soil, Ethiopian soil, local agriculture and FAO sections.
- Live AI replies were checked for language and app-awareness only. Native-speaker comprehension, voice audio quality, crop advice safety and photo accuracy remain unverified.
- Local verification: ESLint, TypeScript, four regression tests, Next.js production build and git diff --check passed.
- Deployment was not started: the QONNA repository is not linked to a Vercel project in the connected team, and the current local changes have not been pushed to GitHub.
- Additional live voice-stream check: Afaan Oromoo `/api/voice/stream` returned HTTP 200, emitted text events, a complete audio event and a done event; the returned answer was in Afaan Oromoo. This verifies provider-backed server streaming, not microphone recognition or playback on a physical phone.


## 2026-12-25 — Farm alerts and crop reminders

- Added local farm-alert rules for heavy rainfall, multi-day dry spells, high temperatures and possible weather-related fungal disease risk using Open-Meteo seven-day precipitation, humidity and temperature data.
- Added stage-based crop reminders for land preparation, seed selection, planting, crop establishment, growing-crop checks and harvest preparation. Crop stage and season selections now persist on the device.
- Replaced the notification placeholder with an actionable alert center, severity styling, dismiss controls and an active-alert count.
- Added opt-in browser notifications with duplicate suppression. They are delivered while QONNA is open; background push while closed is not implemented.
- Alerts use the saved farm location and crop profile. No backend, database or account dependency was added.
- Added regression coverage for heavy rain, dry spells, heat, possible disease conditions, crop-stage reminders and dismissals.
- Validation: ESLint passed, TypeScript passed, all 6 tests passed, production build passed, and live weather endpoint returned seven days including precipitation, humidity and ET0.
- Limitations: thresholds are initial screening rules and need local agronomist review; disease warnings are not diagnoses; reminders are stage-based, not validated woreda-specific calendar dates. No physical-device/browser visual QA was performed.


## 2026-12-26 - Chat, voice and repository documentation refresh

- Added assistant-message Markdown/GFM rendering, copy/regenerate/stop controls, and read-aloud playback through the new Addis AI REST TTS route.
- Simplified voice UI and connected the geometric orb to the live voice state; refined the composer and response action layout.
- Updated the sidebar farm icon markup so the sprout is directly aligned in the farm row rather than centered inside an extra wrapper.
- Refreshed README, architecture, voice setup, PRD, roadmap and MVP audit to match current implementation and distinguish the live Fly.io deployment from the newer, not-yet-deployed GitHub revision.
- Verification: TypeScript passed; all 13 automated tests passed; Next.js production build passed. ESLint currently reports nine `react-hooks/set-state-in-effect` diagnostics in `src/app/page.tsx` and remains a cleanup item. The geometric orb now keeps mutable animation buffers in refs, and unused imports/functions were removed.
- Starting GitHub `main` revision for this maintenance pass: `ec7b43f`. No deployment was performed.
