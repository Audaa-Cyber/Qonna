# Product and agronomy research notes

## Farmer access

The product is voice-first because written interfaces and smartphone-only workflows exclude some intended users. However, browser voice still requires a smartphone or computer, internet and microphone permission. Button-phone users need a separate telecom path such as IVR/call-in voice or a carefully designed SMS/USSD flow. Do not describe the current PWA as feature-phone compatible.

## Crop calendar localization

Ethiopia has Meher and Belg production systems, but Belg is not equally important or available in every area. Crop calendars vary with woreda, altitude, soil, local variety, irrigation and actual rainfall onset. A national calendar is useful for orientation, not for telling a specific farmer an exact sowing date.

The Ministry of Agriculture small-scale irrigation guidelines explicitly recommend collecting the existing cropping calendar through community consultation or kebele-level secondary data. Their sample mid-highland calendar is an example, not a nationwide schedule.

## Photo diagnosis evidence limits

A general vision model can describe visible features and suggest possible causes, but it is not a substitute for a locally evaluated diagnostic model. PlantVillage-trained classifiers are not automatically reliable on Ethiopian field images, where lighting, cultivar, growth stage, mixed infections and camera quality differ.

A safe product must:

- Identify the farmer's intent before choosing crop identification vs disease assessment.
- State when the image is unclear or the crop is outside model coverage.
- Avoid treating raw classifier scores as calibrated probabilities.
- Ask for a clear close-up and relevant field context when needed.
- Have Ethiopian agronomists validate disease labels and any treatment guidance.

## Research sources

1. Ethiopian Ministry of Agriculture, *National Guidelines for Small Scale Irrigation Development*, section 4.7.4, “Mapping of current cropping calendar”. The guidelines recommend community consultation/kebele data for local calendars and provide a mid-highland example. https://www.moa.gov.et/wp-content/uploads/2024/11/201811_SSIGL-8-Irrigation-Agronomy-and-Agricultural-Development-Plan-compressed-1.pdf
2. FEWS NET, *Ethiopia Food Security Outlook, October 2026*, Annex 3 seasonal calendar. Shows regional/seasonal variation and distinguishes Belg and Kiremt periods. https://fews.net/east-africa/ethiopia/food-security-outlook/october-2026/print
3. Ethiopian Statistical Service, *Ethiopia Agriculture Census: Key Findings Report 2024/25 (2017 E.C.)*, regional crop tables for Amhara and Oromia. Use as a crop-catalogue source, not a sowing-calendar source.
4. Ethiopian Ministry of Agriculture regional/project agronomy reports contain site-specific calendars. Reuse them only when their woreda, agro-ecology, season and date basis match the farmer's location.

## Research gaps

- Woreda/kebele crop calendars with source date and confidence metadata
- Elevation/agro-ecological zone and rainfall-onset observations
- Local crop variety and seed availability information
- Expert-labelled crop and disease photos from Ethiopian farms
- Farmer language comprehension and voice recognition evaluation by dialect, age and device
- Field-phone/IVR feasibility, language routing, call costs and network coverage
