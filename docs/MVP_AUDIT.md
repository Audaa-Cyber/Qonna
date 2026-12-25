# MVP implementation audit

**Audited:** 26 December 2026

## Status key

- **Implemented:** code exists and automated checks pass.
- **Partial:** core path exists, but real-device, coverage or field verification is incomplete.
- **Blocked:** requires external credentials, local data, deployment access or expert validation.

| Capability | Status | Evidence / remaining work |
|---|---|---|
| Weather current conditions | Implemented | Open-Meteo API route with selected-coordinate override |
| Seven-day forecast | Implemented | Local API smoke test returned seven days; invalid coordinates returned HTTP 400 |
| Historical area weather | Implemented | 30-day gridded rainfall, mean temperature and elevation via archive API |
| Satellite vegetation signal | Partial | Sentinel-2 L2A point sample and NDVI; one 10 m pixel, not a field polygon |
| FAO water/productivity data | Partial | WaPOR v3 RSM, AETI and NPP samples; stale data is flagged |
| Mapped soil context | Partial | EthioSIS and SoilGrids map values; modelled layers, not fresh soil tests |
| AI area context | Implemented | Weather, rainfall, Sentinel-2, WaPOR, EthioSIS and SoilGrids summaries passed to chat, voice and photo routes |
| Farm location | Implemented | Ethiopia place search, map pin, coordinate entry and optional GPS; stored on device |
| Farm profile | Partial | Stored locally in browser; no cloud sync or cross-device identity |
| Ethiopian crop catalogue | Implemented as catalogue | Does not constitute a validated local crop calendar |
| Crop planning | Partial | Season/stage planner uses farm profile, weather and available area context; local dates need validation |
| Typed agricultural Q&A | Partial | Context-aware chat route; answer quality and three-language field testing remain |
| Product knowledge / app awareness | Implemented | Shared capability and product-truth context is included in typed chat and voice prompts |
| App navigation actions | Implemented | Deterministic chat action routing; weather without a saved location offers a Farm location action |
| Capability regression tests | Implemented | 13 tests cover multilingual intent, crop-plan routing, farm alerts, variety guidance, seed catalogue/stock handling and product truth |
| Afaan Oromoo live STT/TTS | Partial | Provider smoke tests passed previously; human-speaker and physical-device testing remain |
| Browser microphone/camera | Partial | Headless Chrome fake-device test passed; physical Android testing remains |
| Photo identification | Partial | Gemini intent-aware photo assessment; accuracy is not field-validated |
| Disease/pest assessment | Blocked for authoritative use | Screening is not a validated Ethiopian diagnostic model |
| Conversation continuity | Partial | Browser history and API history work; no cloud sync |
| PWA install metadata | Implemented | Manifest and service worker exist; HTTPS installability needs production-browser QA |
| Offline support | Partial | App shell/fallback only; AI, weather and imagery require internet |
| Button-phone voice access | Not implemented | Separate telephony/IVR milestone, not part of browser MVP |
| Production deployment | Partial | Fly.io production app is live; the latest GitHub `main` revision has not yet been deployed and smoke-tested |

## Remaining release blockers

1. Deploy the latest GitHub `main` revision to the existing Fly.io app and run production smoke tests.
2. Confirm server-side provider secrets are present without exposing their values.
3. Run microphone, camera, playback, permission-denial and reconnect tests on physical Android Chrome and desktop Chrome.
4. Verify all three languages with native speakers and farmers. Synthetic TTS samples do not count as human-speaker validation.
5. Have Ethiopian agronomists/extension workers review crop-plan wording and photo-screening safety.
6. Obtain woreda/kebele calendars before presenting exact local planting dates.
7. Decide separately whether cloud sync is required for the pilot. Current data is local to the device; do not add anonymous public writes.
8. Keep feature-phone IVR as a separate access milestone unless it is explicitly required for the first pilot.

## Automated checks

Run before each release:

```bash
npm run lint
npx tsc --noEmit
npm test
npm run build
git diff --check
```

The 13 automated tests cover intent routing, crop-plan routing, farm-alert rules, variety-context guardrails, seed-catalogue/stock handling and product-truth context. They do not test provider response quality, speech accuracy, physical devices, farmer comprehension or agronomic correctness. ESLint currently reports nine `react-hooks/set-state-in-effect` diagnostics in `src/app/page.tsx`; do not treat lint as passing until those are resolved.

## MVP definition

The browser MVP is feature-complete enough for a controlled pilot once production deployment and physical-device QA pass. It is not yet farmer-validated or production-released. Cloud sync and feature-phone IVR are not required for a single-device browser pilot; validated crop calendars and authoritative disease diagnosis must remain explicitly out of scope until evidence is available.

## Live smoke-test evidence — 25 December 2026

- Typed AI product-awareness request returned HTTP 200 in English, Amharic and Afaan Oromoo and explained the Farm location setup step when no location context was supplied.
- Weather endpoint returned HTTP 200 with seven forecast days; invalid coordinates returned HTTP 400.
- Ethiopia place search returned HTTP 200 for a Bishoftu query.
- Voice session creation returned HTTP 200 for English, Amharic and Afaan Oromoo. This verifies ticket creation only, not a complete spoken conversation on a physical device.
- Farm-intelligence endpoint returned HTTP 200 with satellite, rainfall, soil, Ethiopian soil, local-agriculture and FAO sections.
- Live smoke tests do not establish farmer comprehension, native-speaker quality, agronomic correctness or production deployment readiness.
- Afaan Oromoo voice stream returned HTTP 200 with text, a complete audio event and a done event. This is a provider/server test, not physical microphone or speaker QA.


## Farm alerts (implemented locally, 25 December 2026)

The notification center now generates forecast-based heavy-rain, dry-spell, heat and possible fungal-risk alerts, plus stage-based crop reminders. It uses the selected farm coordinates and the locally saved crop profile/planner stage. Farmers can dismiss alerts and optionally enable browser notifications while QONNA is open. The thresholds are initial screening rules, not locally validated agronomic models. Background push while the app is closed and validated woreda-specific crop calendars remain out of scope. See [ALERTS.md](./ALERTS.md).


## Chat and voice interaction update: 26 December 2026

- Added Markdown/GFM rendering for assistant answers, including readable headings, lists and horizontally scrollable tables.
- Added copy, regenerate, stop-generation and on-demand read-aloud actions to assistant messages. Regeneration is intentionally unavailable for photo messages because the original image payload is not retained for replay.
- Added `/api/voice/read-aloud` using Addis AI REST TTS for Amharic, Afaan Oromoo and English voice IDs. Provider behavior still needs end-to-end browser and native-speaker verification.
- Simplified the voice modal, removed its duplicate language selector and redundant bottom microphone button, and connected the geometric orb to listening/processing/speaking states.
- Refined the chat composer and assistant action controls; adjusted the sidebar farm icon to be a direct, vertically centered SVG child.
- Verification on current local source: `npx tsc --noEmit` passed, `npm test` passed all 13 tests, and `npm run build` passed. `npm run lint` did not pass: nine `react-hooks/set-state-in-effect` diagnostics remain in `src/app/page.tsx`, mostly for localStorage hydration and effect-driven resource state. The orb animation buffers were moved into refs and unused code was removed during this cleanup.
- GitHub `main` was updated at commit `ec7b43f`; production deployment was not performed.
