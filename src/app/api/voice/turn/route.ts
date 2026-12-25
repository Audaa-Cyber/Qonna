import { NextRequest, NextResponse } from "next/server";
import { summarizeFarmIntelligence } from "@/lib/farm-intelligence-context";
import { summarizeWeatherContext } from "@/lib/weather-context";
import { buildQonnaCapabilityContext } from "@/lib/qonna-capabilities";

export const runtime = "nodejs";
export const maxDuration = 60;

const LANGUAGES = {
  en: { label: "English", tts: "en-emma" },
  am: { label: "Amharic", tts: "am-hamen" },
  om: { label: "Afaan Oromo", tts: "om-bikila" },
} as const;
type LanguageCode = keyof typeof LANGUAGES;
type Turn = { role: "user" | "assistant"; content: string };

function error(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.ADDIS_API_KEY;
  if (!apiKey) return error("Addis AI is not configured. Add ADDIS_API_KEY to the server environment.", 503);
  try {
    const form = await request.formData();
    const audio = form.get("audio");
    const language = String(form.get("language") || "en") as LanguageCode;
    const historyRaw = form.get("history");
    const history: Turn[] = typeof historyRaw === "string" ? JSON.parse(historyRaw) : [];
    const locationLabel = String(form.get("locationLabel") || "the selected farm area").slice(0, 80);
    let weather: unknown = null;
    let farmIntelligence: unknown = null;
    let farmProfile: Record<string, unknown> | null = null;
    try { const value = form.get("weather"); if (typeof value === "string") weather = JSON.parse(value); } catch { /* Ignore invalid optional weather data. */ }
    try { const value = form.get("farmIntelligence"); if (typeof value === "string") farmIntelligence = JSON.parse(value); } catch { /* Ignore invalid optional satellite data. */ }
    try { const value = form.get("farmProfile"); if (typeof value === "string") farmProfile = JSON.parse(value); } catch { /* Ignore invalid optional farm profile. */ }
    const areaContext = [summarizeWeatherContext(weather, locationLabel), summarizeFarmIntelligence(farmIntelligence)].join("\n\n");
    if (!(audio instanceof File)) return error("Please record or upload an audio message.");
    if (!(language in LANGUAGES)) return error("Unsupported language.");
    if (audio.size === 0) return error("The recording is empty.");
    if (audio.size > 15 * 1024 * 1024) return error("Recording is too large. Keep it under 15 MB.");

    const transcriptionForm = new FormData();
    transcriptionForm.append("audio", audio, audio.name || "qonna-voice.webm");
    const transcriptionUrl = new URL("https://api.addisassistant.com/api/v1/scribe/transcribe");
    transcriptionUrl.searchParams.set("language", language);
    transcriptionUrl.searchParams.set("backend", "turbo");
    transcriptionUrl.searchParams.set("request_id", crypto.randomUUID());
    const sttResponse = await fetch(transcriptionUrl, { method: "POST", headers: { "x-api-key": apiKey }, body: transcriptionForm, cache: "no-store" });
    const sttPayload = await sttResponse.json();
    if (!sttResponse.ok) return error(sttPayload?.detail || sttPayload?.message || "Speech recognition failed. Please try again.", sttResponse.status);
    const transcript = sttPayload?.data?.text;
    if (typeof transcript !== "string" || !transcript.trim()) return error("We couldn't understand that recording. Please try again.");

    const previous = history.filter((turn) => (turn.role === "user" || turn.role === "assistant") && typeof turn.content === "string").slice(-60).map((turn) => `${turn.role === "user" ? "Farmer" : "Qonna"}: ${turn.content.slice(0, 800)}`);
    const prompt = [
      "You are Qonna, a careful and practical agricultural assistant for smallholder farmers in Ethiopia.",
      language === "en"
        ? "LANGUAGE REQUIREMENT (highest priority): Reply entirely in English only. Do not use Amharic, Afaan Oromoo, Arabic, or any other language, even if the transcript or previous conversation uses another language. The selected app language is English. Use simple everyday English."
        : "LANGUAGE REQUIREMENT (highest priority): Reply entirely in " + LANGUAGES[language].label + " only. Do not switch languages based on the transcript or conversation history. Use simple everyday language and short spoken-friendly sentences.",
      "QONNA APP CAPABILITIES: You are the voice assistant inside QONNA, not a generic chatbot. Current feature registry:\n" + buildQonnaCapabilityContext() + "\nThe app supplies selected farm coordinates, weather, farm profile and area intelligence when available. Farm location is saved on this device.",
      "APP-AWARE HELP: Explain how to use QONNA's actual features. If no farm coordinates are supplied and the farmer asks about weather in their location or local farming advice, tell them to set their farm location in QONNA first. Never claim you cannot access weather when QONNA has a Weather feature, never invent weather, and do not send them to an unrelated external forecast. If weather context is supplied, answer from it. If coordinates exist but forecast context is missing, say the forecast is temporarily unavailable in QONNA and suggest opening Weather to retry. Do not claim features QONNA does not have.",
      "This is one continuing conversation. Use previous turns to understand follow-up questions. Do not reset context.",
      "Give practical next steps. Never invent live weather, soil test results, crop disease certainty, pesticide doses, or local agricultural facts. Always use relevant supplied farm profile, location, local agriculture, rainfall, soil, satellite and forecast context before advising. Speak in short, familiar words a rural farmer understands. Do not expose technical data unless asked. For tiny rain amounts such as 0.8 mm, say there is almost no useful rain expected or it may not wet the soil; do not read out technical measurements. Distinguish chance of rain from the amount of rain.",
      "For crop plans, use the exact selected crop, season, woreda, coordinates, local crop patterns, rainfall history, current forecast, soil context and dates. Distinguish Meher, Belg, Bega (dry season) and irrigated production. Never give a generic national planting date as a local fact. Never invent input rates.",
      "If information is missing, ask one clear follow-up question. For possible crop disease, describe it as a possibility, not a confirmed diagnosis. Do not append generic advice to contact an extension worker; mention one only when an in-person field assessment or locally approved high-risk decision is genuinely necessary.",
      "Keep the answer concise, ideally under 90 words. Do not use markdown tables or long lists.",
      previous.length ? "Conversation so far:\n" + previous.join("\n") : "This is the start of the conversation.",
      farmProfile ? `Farmer farm context: woreda/area ${String(farmProfile.woreda || "").slice(0,100)}, crop ${String(farmProfile.crop || "").slice(0,80)}, area ${String(farmProfile.area || "").slice(0,30)} hectares. Do not assume unprovided soil or altitude.` : "No saved farm profile was supplied.",
      areaContext,
      "Farmer's latest message: " + transcript,
    ].join("\n\n");

    const chatResponse = await fetch("https://api.addisassistant.com/api/v1/chat_generate", {
      method: "POST", headers: { "Content-Type": "application/json", "x-api-key": apiKey },
      body: JSON.stringify({ prompt, target_language: language, generation_config: { temperature: 0.2, maxOutputTokens: 240 } }), cache: "no-store",
    });
    const chatPayload = await chatResponse.json();
    if (!chatResponse.ok) return error(chatPayload?.detail || chatPayload?.message || "Qonna couldn't prepare an answer. Please try again.", chatResponse.status);
    const answer = chatPayload?.response_text || chatPayload?.data?.response_text || chatPayload?.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) return error("Qonna returned an empty answer. Please try again.", 502);

    let audioUrl: string | null = null;
    let voiceError: string | null = null;
    const voiceId = LANGUAGES[language].tts;
    if (voiceId) {
      try {
        const ttsResponse = await fetch("https://api.addisassistant.com/api/v1/voice/generations", {
          method: "POST", headers: { "Content-Type": "application/json", "x-api-key": apiKey },
          body: JSON.stringify({ text: answer, voice_id: voiceId, language, output_format: "mp3_44100", client_request_id: crypto.randomUUID() }), cache: "no-store",
        });
        const ttsPayload = await ttsResponse.json();
        if (ttsResponse.ok) {
          audioUrl = ttsPayload?.data?.audio_url || ttsPayload?.audio_url || null;
          if (audioUrl) {
            const audioResponse = await fetch(audioUrl, { cache: "no-store" });
            if (!audioResponse.ok) throw new Error("Generated speech could not be downloaded.");
            const audioBytes = Buffer.from(await audioResponse.arrayBuffer());
            if (audioBytes.length > 8 * 1024 * 1024) throw new Error("Generated speech is too large to play.");
            const mime = audioResponse.headers.get("content-type")?.split(";")[0] || "audio/mpeg";
            const audioDataUrl = `data:${mime};base64,${audioBytes.toString("base64")}`;
            return NextResponse.json({ transcript, answer, audioUrl, audioDataUrl, language, voiceAvailable: true, voiceError: null });
          }
          voiceError = "Speech generation returned no playable audio URL.";
        } else voiceError = ttsPayload?.detail || ttsPayload?.message || "Speech generation failed.";
      } catch { voiceError = "Speech generation is temporarily unavailable."; }
    }
    return NextResponse.json({ transcript, answer, audioUrl, language, voiceAvailable: Boolean(audioUrl), voiceError });
  } catch (cause) {
    console.error("Qonna voice turn failed", cause);
    return error("Voice service is temporarily unavailable. Check your connection and try again.", 502);
  }
}
