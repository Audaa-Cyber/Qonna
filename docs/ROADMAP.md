# QONNA roadmap

## Browser MVP release gate

- [x] Weather API and current conditions
- [x] Seven-day forecast data and display
- [x] 30-day historical rainfall and elevation context
- [x] Sentinel-2 NDVI point sampling with cloud/land masking
- [x] FAO WaPOR v3 soil-moisture, evapotranspiration and productivity point samples
- [x] SoilGrids topsoil context
- [x] Ethiopian MoA-ATI EthioSIS soil-fertility map sampling
- [x] Area context passed to typed chat, voice and photo analysis
- [x] Browser location override with Ethiopia coordinate validation
- [x] Farm profile stored locally
- [x] Ethiopian crop catalogue
- [x] Crop planner using saved crop/woreda/season/stage context
- [x] Intent-aware photo analysis route
- [x] Typed conversation and local history
- [x] Voice session, transcript and streamed response routes
- [x] Afaan Oromoo live session language handling, bounded 429 recovery and one-utterance file fallback
- [x] REST TTS fallback when realtime speech connection fails
- [x] PWA shell and offline fallback
- [x] Shared QONNA product identity and capability context in text and voice prompts
- [x] Deterministic app navigation actions in chat
- [x] Regression tests for English, Amharic and Afaan Oromoo capability routing
- [x] Headless Chrome fake-device smoke test for camera capture and microphone session startup
- [ ] Real-device QA on Android for camera, microphone, reconnect and speech playback
- [ ] Verify all three languages with farmers and native speakers
- [x] Production web app deployed to Fly.io with server-side provider secrets
- [ ] Deploy the latest GitHub `main` revision and repeat production smoke tests
- [ ] Agronomist review of crop-plan wording and image-analysis safety
- [ ] Farmer usability pilot and feedback

## Data and trust milestone

- [ ] Collect woreda/kebele calendars with agriculture offices and extension workers
- [ ] Store source and confidence metadata for each local recommendation
- [ ] Build Ethiopian field-photo dataset with expert labels and consent
- [ ] Evaluate per-crop/per-disease precision, recall, calibration and abstention
- [ ] Agronomist review of treatment and input guidance

## Optional pilot infrastructure

- [ ] Decide whether cloud backup/account sync is required for the pilot
- [ ] If required, select an authentication method and implement private per-user storage with access controls
- [ ] Do not add anonymous public writes; current farm profile, location and chats are device-local

## Separate access milestone: basic phones

- [ ] Select a telephony/IVR provider that can serve Ethiopian numbers
- [ ] Confirm Amharic and Afaan Oromoo speech recognition and synthesis over telephone audio
- [ ] Design call-in flow: language selection, farm profile capture, question, optional agent handoff, spoken answer
- [ ] Add call-session storage, consent, rate limiting and abuse controls
- [ ] Field-test call quality, latency, cost and comprehension on basic phones

## Later phase, not browser MVP

- Farm-boundary drawing and field-wide zonal satellite summaries
- Irrigation scheduling and water-balance modelling
- Yield forecasting, market intelligence and advanced farm analytics


## Farm alerts update — 25 December 2026

- [x] In-app heavy-rain, dry-spell and high-temperature alerts from the seven-day forecast.
- [x] Possible weather-related fungal-risk warnings, explicitly not diagnoses.
- [x] Crop-stage reminders and saved planner selections.
- [x] Alert dismissal and optional foreground browser notifications.
- [ ] Server push delivery while the app is closed.
- [ ] Agronomist review and local calibration of thresholds by crop and agroecological zone.
- [ ] Validated woreda-specific crop calendars and date-based planting/harvest reminders.
