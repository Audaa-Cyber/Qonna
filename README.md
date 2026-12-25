# QONNA

**A voice-first agricultural assistant for Ethiopian farmers.**

QONNA helps farmers ask questions, understand local conditions, plan crop activities, and assess crop photos through one multilingual conversation. It supports **Amharic, Afaan Oromoo, and English**, with a phone-first web experience.

**Live app:** https://qonna.fly.dev  
**Repository:** https://github.com/Audaa-Cyber/Qonna

---

## What it does

- **Talk or type:** Continue agricultural conversations in Amharic, Afaan Oromoo, or English, with spoken responses where supported.
- **Work with answers:** Copy or regenerate an assistant reply, stop an answer while it is generating, and play supported replies aloud.
- **Ask about a crop photo:** Upload or capture a leaf photo and ask QONNA to identify the crop or describe visible plant-health symptoms.
- **Check the weather:** View current conditions and a seven-day forecast for the selected farm location.
- **Understand the farm's surroundings:** Combine rainfall history, satellite vegetation signals, soil-map estimates, and FAO water/productivity data as context for the assistant.
- **Plan crop activities:** Use the farm's crop, woreda, season, and crop stage to get practical next steps.
- **Receive farm alerts:** See forecast-based heavy-rain, dry-spell, heat, possible fungal-risk, and crop-stage reminders.
- **Use it as an installable web app:** The PWA caches the app shell and an offline fallback. Live AI, weather, and image analysis still need an internet connection.

## Technology

| Layer | Technology |
|---|---|
| Web application | Next.js App Router, React, TypeScript |
| AI conversation and voice | Addis AI |
| Image understanding | Google Gemini |
| Weather and rainfall history | Open-Meteo |
| Satellite vegetation data | Sentinel-2 L2A via Microsoft Planetary Computer |
| Water and productivity indicators | FAO WaPOR v3 |
| Ethiopian soil-fertility maps | MoA-ATI EthioSIS / NSIS |
| Soil properties | ISRIC SoilGrids |
| Geographic and raster processing | OpenStreetMap Nominatim, GeoTIFF, proj4 |
| Hosting | Fly.io |

## Run locally

**Requirements:** Node.js 20 or newer and npm.

1. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/Audaa-Cyber/Qonna.git
   cd Qonna
   npm install
   ```

2. Create a local environment file:

   ```bash
   cp .env.example .env.local
   ```

   On Windows Command Prompt, use `copy .env.example .env.local`.

3. Add the required server-side keys to `.env.local`:

   ```env
   ADDIS_API_KEY=your_addis_ai_api_key
   GEMINI_API_KEY=your_gemini_api_key
   ```

   Optional variables for the separate experimental image-classifier service are documented in `.env.example`.

4. Start the development server:

   ```bash
   npm run dev
   ```

   Open http://localhost:3000.

Never commit `.env.local`, expose provider keys with a `NEXT_PUBLIC_` prefix, or paste secrets into issues and logs.

## Verification

Run these checks before submitting changes:

```bash
npm run lint
npx tsc --noEmit
npm test
npm run build
git diff --check
```

The automated regression suite currently contains 13 tests covering multilingual weather intent, app navigation, crop-plan routing, farm alerts, crop-variety guidance, Ethio-Seed catalogue/stock handling, and QONNA product/capability context. TypeScript and production-build checks are also part of release verification. The current ESLint run still reports nine `react-hooks/set-state-in-effect` diagnostics in `src/app/page.tsx`, mostly around localStorage hydration and effect-driven resource state. Lint is not yet a clean release check. API smoke tests and headless browser checks are recorded in the build log. None of these checks replace real-device, farmer, native-speaker, or agronomist validation.

## Deployment

The production web app is hosted on Fly.io at https://qonna.fly.dev. The last known deployed revision is older than the current GitHub `main` branch; the latest source changes still need a separate Fly.io deployment and production smoke test. Deployment configuration is in `fly.toml` and the root `Dockerfile`.

Deploy from an authenticated Fly.io CLI session:

```bash
fly deploy -a qonna
```

Configure `ADDIS_API_KEY` and `GEMINI_API_KEY` as Fly secrets before deploying:

```bash
fly secrets set ADDIS_API_KEY=... GEMINI_API_KEY=... -a qonna
```

Do not put secret values in source control. A GitHub push does not automatically deploy this app; deployment is currently a separate Fly.io action.

## Project documentation

The `docs/` directory contains the detailed project record:

- [Product requirements](docs/PRD.md)
- [Architecture and API boundaries](docs/ARCHITECTURE.md)
- [Farm-intelligence data sources and limitations](docs/FARM_INTELLIGENCE.md)
- [Agricultural data and crop catalogue rules](docs/AGRICULTURAL_DATA.md)
- [Research and localization considerations](docs/RESEARCH.md)
- [Voice configuration and fallback behavior](docs/VOICE_SETUP.md)
- [Farm-alert logic](docs/ALERTS.md)
- [Testing and acceptance plan](docs/TESTING.md)
- [Current MVP audit](docs/MVP_AUDIT.md)
- [Technical decisions](docs/DECISIONS.md)
- [Development history](docs/BUILD_LOG.md)
- [Roadmap](docs/ROADMAP.md)

## Important limitations

QONNA is a **decision-support tool**, not a substitute for a trained agronomist or field diagnosis.

- Farm profile, selected location, and conversation history are stored in the current browser. There is no account-based cloud sync or cross-device backup.
- Weather and historical rainfall are gridded estimates, not measurements from the farmer's field.
- Satellite and soil datasets are sampled or modelled observations. A single coordinate does not represent an entire farm, and mapped soil values are not laboratory tests.
- WaPOR observations can be delayed; stale data must be treated as historical context.
- Gemini can describe visible symptoms, but crop-disease assessments have not been validated against an Ethiopian field-photo dataset.
- Crop calendars vary by woreda, altitude, variety, soil, and rainfall onset. QONNA does not claim exact local planting dates without validated local evidence.
- Farm-alert thresholds are initial screening rules and need local agronomic calibration.
- Browser voice requires a supported device, microphone permission, and internet. Feature-phone calling/IVR is not implemented.
- Offline support is limited to the app shell and fallback page.

Before authoritative agricultural recommendations are made, QONNA needs physical-device testing, native-speaker and farmer evaluation, and review by Ethiopian agronomists.

## Safety and privacy

Provider credentials stay on the server. Photos are sent to the configured image-analysis provider for processing. Do not upload private or identifying material without the farmer's informed consent. QONNA should communicate uncertainty, avoid unsupported chemical or fertilizer rates, and recommend local expert assessment for severe or rapidly spreading crop problems.
