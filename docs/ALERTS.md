# QONNA Farm Alerts

The notification center generates alerts locally from the farmer's saved farm location, seven-day Open-Meteo forecast, crop profile and saved crop-planner stage.

## Weather alerts

- Heavy rainfall: daily forecast precipitation of at least 30 mm, or at least 20 mm with an 85% or higher precipitation probability.
- Dry spell: five or more consecutive forecast days with less than 1 mm precipitation and less than 25% precipitation probability.
- Heat: forecast daytime maximum of 35°C or higher.
- Possible fungal disease conditions: at least three consecutive days with mean relative humidity of 80% or higher, at least 1 mm precipitation and a daily maximum between 18°C and 32°C.

These are screening thresholds, not locally calibrated agronomic models. They should be reviewed with Ethiopian agronomists and adjusted by crop and agroecological zone. A disease-risk alert is not a diagnosis.

## Crop reminders

The reminder follows the farmer's saved crop stage:
- Preparing land: field preparation and drainage.
- Choosing seed: seed suitability and quality checks.
- Ready to plant: soil moisture and planting conditions.
- Already planted: establishment, emergence and waterlogging checks.
- Growing crop: field scouting, weeds, crop water needs and leaf inspection.
- Near harvest: maturity, rainfall, drying and storage preparation.

These are stage-based prompts, not calendar-based reminders. QONNA does not yet have validated planting dates or a sowing-date schedule for every woreda and crop.

## Delivery and privacy

- Alerts are generated in the browser from the current forecast and local farm settings.
- Dismissals and notification de-duplication are stored in browser local storage.
- Browser notifications are opt-in and appear while QONNA is open.
- Background push notifications while the app is closed are not implemented. That requires a push subscription service and server-side delivery.
- No new account, database table or external notification provider is required.
