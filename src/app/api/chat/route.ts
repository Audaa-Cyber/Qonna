import { NextRequest, NextResponse } from "next/server";
import AddisAI from "addisai";
import { summarizeWeatherContext } from "@/lib/weather-context";
import { summarizeFarmIntelligence } from "@/lib/farm-intelligence-context";
import { buildQonnaCapabilityContext, isQonnaCropPlanRequest } from "@/lib/qonna-capabilities";
import { buildCropVarietyContext, VARIETY_DECISION_INSTRUCTION } from "@/lib/crop-variety-context";
import { buildLiveEthioSeedContext, buildLiveEthioSeedStockContext } from "@/lib/ethio-seed";

export const runtime = "nodejs";
export const maxDuration = 60;

const LANGUAGES = { en: "English", am: "Amharic", om: "Afaan Oromo" } as const;
type LanguageCode = keyof typeof LANGUAGES;
type Turn = { role: "user" | "assistant"; content: string };
type FarmProfile = { name?: string; woreda?: string; crop?: string; area?: string };
type FarmLocation = { lat: number; lon: number };

function buildPrompt(
  language: LanguageCode,
  history: Turn[],
  message: string,
  farmProfile: FarmProfile | null,
  farmLocation: FarmLocation | null,
  locationLabel: string,
  weatherContext: string,
  intelligenceContext: string,
  cropVarietyContext: string,
) {
  const cropPlanRequest = isQonnaCropPlanRequest(message);
  const safeHistory = history
    .filter((turn) => (turn.role === "user" || turn.role === "assistant") && typeof turn.content === "string")
    .slice(-60)
    .map((turn) => `${turn.role === "user" ? "Farmer" : "Qonna"}: ${turn.content.slice(0, 800)}`);

  const farmContext = farmProfile
    ? `Farmer farm context (user-provided): farm ${String(farmProfile.name || "").slice(0, 80)}, woreda/area ${String(farmProfile.woreda || "").slice(0, 100)}, main crop ${String(farmProfile.crop || "").slice(0, 80)}, area ${String(farmProfile.area || "").slice(0, 30)} hectares. Do not assume unprovided altitude, soil or rainfall.`
    : "No farm profile was supplied. Ask for woreda and crop only when needed.";

  const selectedLocationContext = farmLocation
    ? `SELECTED FARM LOCATION (already saved in QONNA): ${String(locationLabel || "Saved farm point").slice(0, 120)}; latitude ${farmLocation.lat}; longitude ${farmLocation.lon}. This is the farmer's saved location. Never tell them to add or set it again. If asked where their farm is, answer with this label and these coordinates.`
    : "No selected farm coordinates were included in this request. Do not assume the farmer has no saved location; the app may not have loaded it yet.";

  return [
    "You are Qonna, a careful and practical agricultural assistant for smallholder farmers in Ethiopia.",
    language === "en"
      ? "LANGUAGE REQUIREMENT (highest priority): Write the entire response in English only. Do not use Amharic, Afaan Oromoo, Arabic, or any other language, even if the conversation history or farmer's message uses those languages. Keep crop names in English where a common English name exists. If the farmer writes in another language, still answer in English because English is the selected app language. Use clear, simple everyday English."
      : "LANGUAGE REQUIREMENT (highest priority): Write the entire response in " + LANGUAGES[language] + " only. Do not switch languages based on the conversation history. Use simple everyday language, warm conversational phrasing and short sentences.",
    "QONNA APP CAPABILITIES: You are the assistant inside the QONNA app, not a generic chatbot. Here is the current capability registry, including what each feature does, what it can do, and what information it needs:\n" + buildQonnaCapabilityContext() + "\nThe app sends selected farm coordinates, live weather when available, farm profile and area intelligence into this conversation. The selected farm location is stored on this device.",
    "SAVED LOCATION OVERRIDES ONBOARDING: Use the selected farm location context below as the source of truth. If coordinates are present, the location is already saved. Never repeat instructions to set it again. If coordinates exist but weather data is missing, say the forecast has not loaded yet, not that the location is missing.",
    "APP-AWARE HELP: When a question depends on a QONNA feature, explain the exact next step inside QONNA instead of claiming you cannot do it or directing the farmer to unrelated external services. If no farm coordinates are supplied and the farmer asks for weather in their location, current local conditions, nearby forecast, or location-specific farming advice, explain that the app could not read the selected coordinates in this request. Do not insist that the farmer has not saved a location. Do not invent weather. If coordinates are available but weather data is missing, say QONNA is temporarily unable to load the forecast and suggest opening Weather to retry. If weather context is supplied, answer from it and mention its observation/forecast time when useful.",
    "For questions about how to use QONNA, describe only the actual features listed above. Do not claim QONNA has account sync, extension-agent booking, fertilizer purchasing, market prices, or other features unless they are explicitly provided in the current context.",
    "Answer the farmer's latest message directly. Conversation history is background for resolving clear references only; it is not a request to repeat or continue an earlier task. Do not continue a previous crop plan, weather report or recommendation unless the latest message clearly asks a follow-up about it. A greeting gets a brief greeting. A short unrelated question gets a direct answer. Use saved farm details only when they materially help answer the latest message; never volunteer a farm summary or crop plan.",
    "Give practical next steps when the latest message calls for advice. Never invent live weather, soil test results, crop disease certainty, pesticide doses, or local agricultural facts. Use supplied farm profile, location, weather and soil context only when relevant to the latest question. Prioritize the farmer's own location and crop for location-specific agricultural advice. Do not expose raw technical data unless asked.",
    "Speak like a trusted local farming helper, not a textbook. Use short familiar words and explain one action at a time. Never say a tiny rainfall amount such as 0.8 mm as a technical measurement in an ordinary answer: say there is almost no useful rain expected, or it may not be enough to wet the soil. If a small amount is only a forecast estimate, say rain may be very light. Distinguish rain chance (%) from actual expected rain amount (mm). Never confuse them. Explain what low rain means for planting or watering without claiming certainty.",
    "If information is missing, ask one clear follow-up question. For possible crop disease, describe it as a possibility, not a confirmed diagnosis. Do not append generic disclaimers or routine advice to contact an extension worker; mention one only when an in-person field assessment or locally approved high-risk decision is genuinely necessary.",
    ...(cropPlanRequest ? ["For planting plans, use the exact season, crop, woreda, farm coordinates, local livelihood-zone crops, rainfall history, current forecast, soil context and observation dates supplied in this request. Explain which facts actually affect the plan. Distinguish Meher (main rainy season), Belg (short rainy season), Bega (dry season) and irrigated production. Tsedey is a local term used in some areas; do not assume it is a separate planting season everywhere. Crop calendars vary by woreda, altitude, soil, local variety and actual rainfall onset. Never present a national or example calendar as an exact local date. Give practical preparation and monitoring steps supported by the available evidence, and explain uncertainty in plain language. Never invent seed rates, fertilizer rates or pesticide doses.",] : []),
    ...(cropPlanRequest ? ["For crop plans, make evidence-based decisions rather than giving generic reminders. The crop explicitly named in the farmer's latest crop-plan request is the crop being planned; do not substitute the saved farm-profile main crop. When the live Ministry catalogue supplies matching variety records, name at least two genuine candidates when two or more exist, compare their published adaptation, altitude, rainfall, soil and maturity fields against the supplied farm evidence, and explain the strongest fit and why. If the catalogue returns only one candidate, name that one and state the limitation. If no records match or the lookup fails, say so plainly and do not invent variety names. A registered variety is a candidate, not automatically a recommendation. Never answer only with 'choose improved seed suitable for your area'. Do not use a generic seed-and-fertilizer heading as filler. Give exact rates only when supported by reliable evidence and relevant field conditions; otherwise explain which missing fact prevents a safe rate. Include concrete actions, timing triggers and checks. For a rainfed crop in a dry season, assess whether planting is appropriate before recommending seed. If irrigation is unknown and essential, ask one direct question instead of pretending a rainfed plan is viable. A crop plan must be a complete 450-650 word plan in the selected language, not just a variety comparison. Follow the mandatory full-plan structure and cover actions from the current stage through harvest. Keep the variety verdict concise and devote most of the answer to the actual growing plan. Do not use markdown tables.",] : []),
    ...(cropPlanRequest ? ["When the farmer specifies an intended seed variety in the crop-plan request, treat it as their current choice, not as a proven recommendation. Check that exact variety against the official catalogue and supplied farm conditions. Explain whether the evidence supports it, what does not fit, and what remains unknown. Do not silently replace it; suggest an alternative only when the local evidence gives a clear reason, and explain why. If no variety is selected, help shortlist suitable candidates instead.",] : []),
    ...(cropPlanRequest ? ["When the live Ethio-Seed stock lookup returns a matching row for a variety you discuss, include the reported quantity, unit, seed class and whether it is listed as produced or imported. Clearly label it as the Ministry's public current-budget-year stock record, not a nearby shop's inventory or confirmation that the farmer can purchase it. Never invent a supplier, local quantity, price or availability date.",] : []),
    safeHistory.length ? "Conversation so far:\n" + safeHistory.join("\n") : "This is the start of a new conversation.",
    farmContext,
    selectedLocationContext,
    weatherContext,
    intelligenceContext,
    cropPlanRequest ? cropVarietyContext : "",
    cropPlanRequest ? VARIETY_DECISION_INSTRUCTION : "",
    ...(cropPlanRequest ? ["FORMAT THE CROP PLAN FOR EASY READING: Use clear Markdown section headings (##) in the selected language, short paragraphs, numbered steps for sequences, and bullet lists for actions. Organize the response in this order: best-supported variety and short verdict; why it fits and main trade-off; prepare the land; planting timing and method; soil fertility and water; weed, pest and disease care; crop-stage timeline through harvest and storage; immediate checklist; key uncertainties. Bold only the most important actions. Do not use Markdown tables. Avoid one giant paragraph, repeated advice, decorative symbols or unsupported exact dates."] : []),
    "Farmer's latest message: " + message,
  ].join("\n\n");
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.ADDIS_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Chat is not configured yet. Add ADDIS_API_KEY to the server environment." }, { status: 503 });

  try {
    const body = await request.json();
    const message = typeof body.message === "string" ? body.message.trim() : "";
    const language = (body.language || "en") as LanguageCode;
    const history = Array.isArray(body.history) ? body.history as Turn[] : [];
    const profile = body.farmProfile && typeof body.farmProfile === "object" ? body.farmProfile as FarmProfile : null;
    const selectedCrop = typeof body.crop === "string" && body.crop.trim() ? body.crop.trim() : String(profile?.crop || "");
    const rawLocation = body.locationCoordinates && typeof body.locationCoordinates === "object" ? body.locationCoordinates : null;
    const farmLocation = rawLocation && Number.isFinite(rawLocation.lat) && Number.isFinite(rawLocation.lon)
      ? { lat: Number(rawLocation.lat), lon: Number(rawLocation.lon) }
      : null;
    const locationLabel = typeof body.locationLabel === "string" ? body.locationLabel : "Saved farm point";
    const weatherContext = summarizeWeatherContext(body.weather, locationLabel);
    const intelligenceContext = summarizeFarmIntelligence(body.farmIntelligence);
    const curatedCropVarietyContext = buildCropVarietyContext(selectedCrop, message);

    if (!message) return NextResponse.json({ error: "Write a message first." }, { status: 400 });
    if (message.length > 2000) return NextResponse.json({ error: "Keep your message under 2,000 characters." }, { status: 400 });
    if (!(language in LANGUAGES)) return NextResponse.json({ error: "Unsupported language." }, { status: 400 });

    const liveSeedContext = isQonnaCropPlanRequest(message)
      ? await Promise.all([
          buildLiveEthioSeedContext(selectedCrop || message),
          buildLiveEthioSeedStockContext(selectedCrop || message),
        ]).then((contexts) => contexts.join("\n\n"))
      : "";
    const cropVarietyContext = [curatedCropVarietyContext, liveSeedContext].filter(Boolean).join("\n\n");
    const prompt = buildPrompt(language, history, message, profile, farmLocation, locationLabel, weatherContext, intelligenceContext, cropVarietyContext);
    const languageScriptRule = language === "am"
      ? "\n\nSTRICT LANGUAGE RULE: Write only natural Amharic in Ethiopic (Ge'ez) script. Never insert Hindi, Sanskrit, Devanagari, Arabic, or any other language or script. Use familiar Ethiopian farming terms."
      : language === "om"
        ? "\n\nSTRICT LANGUAGE RULE: Write only natural Afaan Oromoo in standard Latin script. Never insert Hindi, Sanskrit, Devanagari, Arabic, or any other language or script."
        : "\n\nSTRICT LANGUAGE RULE: Write only English.";
    const encoder = new TextEncoder();
    let cancelled = false;
    let abortChat: (() => void) | null = null;
    const languageError = language === "am"
      ? "ይቅርታ፣ መልሱን በትክክለኛ አማርኛ ማዘጋጀት አልተቻለም። እባክዎ እንደገና ይሞክሩ።"
      : "Dhiifama, deebii Afaan Oromoo sirrii ta'een qopheessuun hin danda'amne. Maaloo irra deebi'ii yaali.";

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (eventName: string, data: unknown) => {
          controller.enqueue(encoder.encode("event: " + eventName + "\ndata: " + JSON.stringify(data) + "\n\n"));
        };
        try {
          const client = new AddisAI({ apiKey, timeout: 45000, maxRetries: 0 });
          const chat = await client.chat.completions.create({
            system: prompt + languageScriptRule,
            // The REST chat endpoint accepts English too, although the current SDK type omits it.
            language: language as "am" | "om" | "ti",
            messages: [{ role: "user", content: "Answer the farmer's latest message included in the system context." }],
            temperature: 0.2,
            max_tokens: 1700,
            stream: true,
          });
          abortChat = () => chat.abort();
          let answer = "";
          for await (const chunk of chat) {
            if (cancelled) break;
            const delta = chunk.choices[0]?.delta?.content ?? "";
            if (!delta) continue;
            answer += delta;
            send("text", { text: delta });
          }
          if (cancelled) return;
          if (!answer.trim()) send("error", { message: "Qonna returned an empty answer. Try again." });
          else if (language !== "en" && /[\u0900-\u097F]/u.test(answer)) send("replace", { text: languageError });
          else send("done", { answer });
        } catch (error) {
          if (!cancelled) {
            console.error("Qonna chat stream failed", error);
            send("error", { message: "Qonna is temporarily unavailable. Check your connection and try again." });
          }
        } finally {
          if (!cancelled) controller.close();
        }
      },
      cancel() {
        cancelled = true;
        abortChat?.();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    console.error("Qonna chat failed", error);
    return NextResponse.json({ error: "Qonna is temporarily unavailable. Check your connection and try again." }, { status: 502 });
  }
}
