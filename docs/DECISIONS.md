# Product and technical decisions

## 2026-12-20 — Voice is the primary interaction

QONNA prioritizes voice because farmers may have limited literacy or find typing inconvenient. Text and photo remain supporting channels. The web implementation is not a substitute for feature-phone access.

## 2026-12-20 — Start with Amharic, Afaan Oromoo and English

These are the MVP languages. All three require native-speaker and real-device QA; provider support does not guarantee equal accuracy across dialects.

## 2026-12-20 — Farm profile stays local for the first build

Farm name, woreda, crop and area are stored in browser localStorage. This avoids adding account friction before a backend is configured, but it means no backup or cross-device sync.

## 2026-12-20 — Gemini for image understanding, experimental classifier optional

Gemini handles intent-aware visual questions. The separate PlantVillage model is an optional weak signal for a small supported crop subset. It is not presented as a validated Ethiopian disease model.

## 2026-12-21 — No generic national crop dates

Crop calendars must be localized by woreda, altitude, agro-ecology, season and rainfall onset. The planner gives practical steps and asks for missing local context rather than inventing exact dates.

## 2026-12-21 — Offline support is shell-first

The service worker caches the app shell/offline fallback and selected static assets. It does not cache personal API responses or pretend AI/photo analysis works offline.
