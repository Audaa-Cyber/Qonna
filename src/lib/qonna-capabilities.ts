export type QonnaCapabilityId = "weather" | "farm-location" | "farm-profile" | "crop-planner" | "leaf-photo";

export type QonnaCapability = {
  id: QonnaCapabilityId;
  title: string;
  purpose: string;
  entryPoint: string;
  requiredContext: readonly string[];
  availableActions: readonly string[];
  whenUnavailable: string;
  match: RegExp;
};

export const QONNA_CAPABILITIES: readonly QonnaCapability[] = [
  {
    id: "weather",
    title: "Local weather",
    purpose: "Current conditions and the seven-day forecast for the farmer's selected farm location.",
    entryPoint: "Weather in the main navigation, or the weather action shown in chat.",
    requiredContext: ["A farmer-selected farm location", "A successfully loaded weather response for that location"],
    availableActions: ["Read current conditions", "Read the seven-day forecast", "Explain rain chance, expected rain, humidity and wind", "Open the Weather screen"],
    whenUnavailable: "If no farm location is selected, direct the farmer to Farm location. If a location exists but weather failed to load, explain that QONNA could not load the forecast and offer the Weather screen to retry. Never invent conditions.",
    match: /\b(weather|forecast|temperature|rain|raining|rainfall|humidity|wind)\b|የ?አየር\s*ሁኔታ|ዝናብ|haala\s+qilleensaa|roob\w*/i,
  },
  {
    id: "farm-location",
    title: "Farm location",
    purpose: "Choose or update the map point QONNA uses for local weather and location-based farm information.",
    entryPoint: "Farm location in the main navigation, or the Set farm location action shown in chat.",
    requiredContext: [],
    availableActions: ["Search Ethiopian places", "Choose or drag a map pin", "Enter coordinates", "Optionally use device GPS with permission"],
    whenUnavailable: "The farmer can open Farm location at any time. GPS is optional; they can search or place a map pin instead.",
    match: /\b(farm location|field location|set my location|add my location|change my location|update my location|location settings|where is my farm located)\b|የእርሻ\s*ቦታ|የእርሻ\s*አካባቢ|bakka\s+qonnaa/i,
  },
  {
    id: "farm-profile",
    title: "My farm",
    purpose: "Save and edit the farmer's farm name, woreda, main crop and farm size.",
    entryPoint: "My farm in the main navigation.",
    requiredContext: [],
    availableActions: ["Create or edit the farm profile"],
    whenUnavailable: "Open My farm and ask only for the details needed for the task. Do not invent missing farm details.",
    match: /\b(my farm|farm profile|farm details|edit farm|farm information)\b|የእርሻ\s*መረጃ|qonna\s+koo/i,
  },
  {
    id: "crop-planner",
    title: "Crop planner",
    purpose: "Prepare a practical crop and planting plan using the selected season, crop stage and available local context.",
    entryPoint: "Crop planner in the main navigation.",
    requiredContext: ["Farm profile and crop", "Growing season and current crop stage", "Farm location for location-specific guidance"],
    availableActions: ["Choose Meher, Belg, Bega or irrigated production", "Choose crop stage", "Generate a practical plan in chat"],
    whenUnavailable: "Open Crop planner. If the farm profile is missing, ask the farmer to add the crop and woreda first. Never invent an exact local planting date.",
    match: /\b(crop planner|planting plan|crop plan|plan my planting|when should i plant|planting schedule)\b|የሰብል\s*ዕቅድ|karoora\s+midhaanii/i,
  },
  {
    id: "leaf-photo",
    title: "Leaf photo check",
    purpose: "Screen a crop or leaf photo for visible symptoms. This is an experimental screening result, not a confirmed diagnosis.",
    entryPoint: "The attachment button in the chat composer, then Take photo or Upload photo.",
    requiredContext: ["A clear crop or leaf photo", "Crop name when known"],
    availableActions: ["Open the camera or photo picker", "Send a photo for symptom screening"],
    whenUnavailable: "Ask the farmer to attach a clear photo using the chat's plus button. Explain that screening suggests possible causes and does not confirm a diagnosis.",
    match: /\b(leaf photo|crop photo|scan a leaf|photo analysis|upload.*photo|take.*photo|check.*leaf|disease.*photo)\b|የቅጠል\s*ፎቶ|suuraa\s+baalaa/i,
  },
] as const;

const WEATHER_TERMS = /\b(weather|forecast|temperature|rain|raining|rainfall|humidity|wind)\b|የ?አየር\s*ሁኔታ|ዝናብ|haala\s+qilleensaa|roob\w*/i;
const WEATHER_INTENT = /\b(what|how|when|will|is|can|today|tomorrow|now|my|near|area|location|chance|much|expect|going|show|check|tell)\b|ዛሬ|ነገ|አሁን|በአካባቢ|naannoo|har'a|boru/i;

export function isQonnaCropPlanRequest(message: string): boolean {
  const value = message.trim();
  if (!value) return false;
  return /\b(?:create|build|prepare|make|generate|give me|write)\b.{0,70}\b(?:kiremt|meher|belg|bega|crop|planting|season)\b.{0,45}\b(?:plan|schedule|calendar)\b/i.test(value)
    || /\b(?:kiremt|meher|belg|bega)\s+(?:season\s+)?plan\b/i.test(value)
    || /\b(?:crop|planting)\s+plan\b/i.test(value)
    || /\bplan\s+(?:my|the|for)\s+(?:crop|planting|kiremt|meher|belg|bega)\b/i.test(value)
    || /የሰብል\s*ዕቅድ|karoora\s+midhaanii/i.test(value);
}

export function isQonnaWeatherQuestion(message: string): boolean {
  const value = message.trim();
  if (isQonnaCropPlanRequest(value)) return false;
  return WEATHER_TERMS.test(value) && (WEATHER_INTENT.test(value) || /[?？]$/.test(value));
}

export function resolveQonnaCapability(message: string): QonnaCapabilityId | null {
  const value = message.trim();
  if (!value || isQonnaCropPlanRequest(value)) return null;
  if (isQonnaWeatherQuestion(value)) return "weather";

  const explicitNavigation = /\b(open|go to|show me|take me to|where do i|how do i|how can i|navigate to|help me (find|open|set|add|change)|set up|add|change|update|upload|take|capture)\b/i.test(value)
    || /የት\s*ነው|ክፈት|አስገባ|አክል|ቀይር|na\s+eessa|bani|galchi/i.test(value);

  for (const capability of QONNA_CAPABILITIES) {
    if (capability.match.test(value) && explicitNavigation) return capability.id;
  }
  return null;
}

export function getQonnaCapability(id: QonnaCapabilityId): QonnaCapability {
  return QONNA_CAPABILITIES.find((capability) => capability.id === id)!;
}

/**
 * Product truth used by text and voice assistants. Keep this aligned with
 * shipped features; planned or experimental capabilities must never be sold
 * as fully supported.
 */
export function buildQonnaAboutContext(): string {
  return [
    "PRODUCT IDENTITY: QONNA (also written Qonna) is a voice-first agricultural assistant designed to help smallholder farmers in Ethiopia understand farm conditions and make more informed crop decisions. It combines an AI chat/voice assistant with practical tools inside one app. It is not a government service, a human agronomist, or a replacement for local field expertise.",
    "WHO IT IS FOR: Farmers and people supporting farmers in Ethiopia, especially users who prefer simple explanations and local-language voice interaction. Explain things in plain everyday language, one step at a time.",
    "WHAT QONNA DOES TODAY: It can answer agricultural questions in chat; support voice conversations; provide current weather and a seven-day forecast for a selected farm location when the weather service responds; let a farmer search for an Ethiopian place, place or move a map pin, enter coordinates, or optionally use device GPS; store a basic farm profile on the current device; provide a crop planner for practical planning with available context; screen an uploaded crop/leaf photo for possible visible symptoms; and use available farm-area context to make answers more relevant.",
    "LANGUAGES: The app offers English, Amharic and Afaan Oromoo. The selected app language controls the assistant's reply language. Do not claim additional languages.",
    "WEATHER AND LOCATION: QONNA uses Open-Meteo for weather information. A farmer must select a farm location before QONNA can give weather for that farm. Location can be selected by place search, map pin or coordinates; GPS is optional and requires browser permission. The saved farm point is a map location, not a surveyed farm boundary.",
    "FARM AND AGRICULTURAL DATA: Depending on availability, QONNA can use weather history, Sentinel-2 vegetation observations, FAO WaPOR, SoilGrids and Ethiopia soil information layers. These are regional, satellite-derived or modelled sources with different update dates and coverage. A nearby map pixel is not a laboratory soil test and may not represent the whole farm. Always explain dates and uncertainty when relevant. Never calculate exact fertilizer or lime rates from map layers alone.",
    "PHOTO SCREENING LIMIT: Photo analysis is a screening aid and may suggest possible causes from visible symptoms. It is not a confirmed diagnosis and can be wrong. Image quality, crop variety, lighting and overlapping symptoms affect results. Do not prescribe hazardous chemical use or invent a treatment certainty.",
    "SAVING AND PRIVACY: Farm profile, chosen location and chat history are currently stored in the user's browser/device. They are not automatically synced to a cloud account or across devices. Do not promise cloud backup or cross-device sync. Do not ask for passwords or unnecessary personal information.",
    "INTERNET AND OFFLINE: QONNA is a progressive web app that can be installed on a supported device. Its offline support is limited to the app shell; AI chat, voice, weather fetching, photo analysis and live farm-data requests need an internet connection. Do not claim full offline AI or offline weather.",
    "LIMITATIONS: QONNA cannot guarantee crop yields, diagnose every disease, replace laboratory soil tests, provide guaranteed local planting dates without validated local calendars, or guarantee live data when an external service is unavailable. It does not currently provide guaranteed market prices, input purchasing, extension-agent booking, or cloud-synced accounts unless a future release explicitly adds them.",
    "FUTURE IDEAS ARE NOT CURRENT FEATURES: Feature-phone IVR and broader validated woreda/kebele crop-calendar coverage are future goals, not capabilities to claim as available now.",
    "HOW TO ANSWER ABOUT QONNA: For questions beginning with what, who, why, how, where, when or can QONNA, answer directly about the product. Separate current features from limitations and future plans. If a feature is relevant, explain where to find it in the app and offer the appropriate in-app action when available. Never make the farmer discover app navigation by guessing."
  ].join("\n");
}

export function buildQonnaCapabilityContext(): string {
  return [
    buildQonnaAboutContext(),
    "CURRENT FEATURE DIRECTORY:",
    ...QONNA_CAPABILITIES.map((capability) => [
      capability.title + ": " + capability.purpose,
      "Where to find it: " + capability.entryPoint,
      "What it can do: " + capability.availableActions.join("; ") + ".",
      capability.requiredContext.length
        ? "What it needs: " + capability.requiredContext.join("; ") + "."
        : "No extra farmer information is required to open this feature.",
      "If unavailable: " + capability.whenUnavailable,
    ].join(" ")),
  ].join("\n");
}
