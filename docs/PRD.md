# Product requirements document

**Product:** QONNA
**Version:** MVP 1.0 scope
**Audience:** Ethiopian smallholder farmers, initially Amhara and Oromia
**Primary interaction:** voice, with text and photo as supporting inputs

## 1. Problem

Farmers need timely, understandable and locally relevant help with weather, crop health, planting decisions and day-to-day agricultural questions. Advice is often difficult to access, especially when smartphone access, literacy, connectivity and local-language digital services are limited.

A web app alone does not solve access for farmers who use button phones. The first web MVP can validate the core assistant, but a phone-line/IVR channel is required to reach those users without smartphones.

## 2. Product outcome

A farmer can tell QONNA where the farm is, which crop they grow and what stage it is at, then ask a question by voice or text, share a crop photo, receive a clear answer and continue the same conversation.

## 3. Users and constraints

- Smallholder farmers in Ethiopia, with initial product emphasis on Amhara and Oromia.
- Primary languages: Amharic and Afaan Oromoo, with English also supported.
- Voice is the primary web interaction; photo and text are supporting channels.
- Assume intermittent connectivity and low-end devices. Keep interactions short and do not require large media for ordinary Q&A.
- Do not assume all farmers have smartphones, reliable data, exact GPS, formal farm records or agronomic training.

## 4. MVP pillars

### 4.1 Weather intelligence

- Show current conditions and a seven-day forecast for a default location or farmer-selected coordinates.
- Show temperature, rain probability, humidity and wind.
- Label forecasts as modelled nearby conditions, not field sensor readings.
- Avoid pretending a forecast is a guaranteed planting or irrigation decision.

### 4.2 Crop-photo assessment

- Accept JPG, PNG and WebP images within the upload size limit.
- Understand the farmer's question before deciding whether to identify a crop, describe an image or assess plant health.
- Provide concise visible evidence and uncertainty.
- Do not claim confirmed disease diagnosis or prescribe unsupported chemical rates.
- Use the optional dedicated classifier only as a weak screening signal when supported and configured.

### 4.3 Crop and planting intelligence

- Maintain a useful catalogue of major Ethiopian crops.
- Collect crop, woreda, season and current crop stage.
- Produce a practical plan with preparation, planting checks, weather considerations and monitoring steps.
- Treat Meher, Belg and irrigated production separately.
- Do not return exact local sowing dates or input rates without validated woreda/altitude-specific evidence.

### 4.4 Agricultural assistant

- Continue a single conversation across follow-up questions.
- Support typed and voice questions in English, Amharic and Afaan Oromoo.
- Use saved farm context when the farmer has supplied it.
- Speak replies where provider/browser capabilities support it.
- Ask one useful follow-up question when required information is missing.

## 5. MVP acceptance criteria

1. A farmer can save and edit a farm name, woreda, main crop and optional area.
2. Farm context is included in typed and voice assistant requests.
3. Weather displays current conditions and up to seven forecast days for selected coordinates.
4. Uploading a photo without a question does not display hidden system instructions as a user message.
5. Crop identification does not automatically trigger disease diagnosis.
6. Disease assessment is only used when the farmer asks about plant health or visible symptoms.
7. Conversation history persists on the current browser and follow-up references remain understandable.
8. Voice UI communicates listening, processing, speaking and error states.
9. English, Amharic and Afaan Oromoo paths are tested on supported browsers and real devices.
10. Offline mode explains which saved content remains available and which services require connectivity.
11. No feature claims a validated Ethiopian disease model or exact local crop calendar without field evidence.

## 6. Explicitly out of scope for this MVP

- Laboratory soil testing and automated soil scoring
- Field-boundary and field-wide satellite monitoring (the current MVP only samples a point)
- Predictive irrigation scheduling or validated water-balance recommendations
- Yield prediction and automated market-price trading
- Full farm management/ERP features

## 7. Release blocker beyond the web MVP

**Button-phone access:** a phone-line/IVR or equivalent telecom channel is required before QONNA can honestly claim to serve farmers without smartphones. This needs a provider, local number/route, language-capable speech flow, call-session management and field testing. The current browser microphone does not satisfy this requirement.
