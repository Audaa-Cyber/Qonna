import { NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import AddisAI from "addisai";
import { summarizeWeatherContext } from "@/lib/weather-context";
import { buildQonnaCapabilityContext, isQonnaCropPlanRequest } from "@/lib/qonna-capabilities";
import { buildLiveEthioSeedContext, buildLiveEthioSeedStockContext } from "@/lib/ethio-seed";
import { buildCropVarietyContext, VARIETY_DECISION_INSTRUCTION } from "@/lib/crop-variety-context";
import { summarizeFarmIntelligence } from "@/lib/farm-intelligence-context";

export const runtime = "nodejs";
export const maxDuration = 60;

type Language = "en" | "am" | "om";
type Turn = { role: "user" | "assistant"; content: string };
type FarmProfile = { name?: string; woreda?: string; crop?: string; area?: string };

const languageNames: Record<Language, string> = { en: "English", am: "Amharic", om: "Afaan Oromoo" };
const voices = { am: "am-nejat", om: "om-bikila" } as const;

function sentenceParts(value: string) {
  const sentences: string[] = [];
  let rest = value;
  let match: RegExpMatchArray | null;
  while ((match = rest.match(/^[\s\S]*?(?:\u1362|[.!?\u061F]|\n)/))) {
    const sentence = match[0].trim();
    if (sentence) sentences.push(sentence);
    rest = rest.slice(match[0].length);
  }
  return { sentences, rest };
}

function event(controller: ReadableStreamDefaultController<Uint8Array>, encoder: TextEncoder, name: string, data: unknown) {
  controller.enqueue(encoder.encode(`event: ${name}\ndata: ${JSON.stringify(data)}\n\n`));
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.ADDIS_API_KEY;
  if (!apiKey) return new Response("Missing ADDIS_API_KEY", { status: 503 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.transcript !== "string" || !body.transcript.trim()) return new Response("Missing transcript", { status: 400 });
  const language = (["en", "am", "om"].includes(body.language) ? body.language : "en") as Language;
  const history = (Array.isArray(body.history) ? body.history : [])
    .filter((turn: Turn) => turn && (turn.role === "user" || turn.role === "assistant") && typeof turn.content === "string")
    .slice(-40)
    .map((turn: Turn) => ({ role: turn.role, content: turn.content.slice(0, 1200) }));
  const transcript = body.transcript.trim().slice(0, 2000);
  const farmProfile = body.farmProfile && typeof body.farmProfile === "object" ? body.farmProfile as FarmProfile : null;
  const weatherContext = summarizeWeatherContext(body.weather, body.locationLabel);
  const intelligenceContext = summarizeFarmIntelligence(body.farmIntelligence);
  const client = new AddisAI({ apiKey, timeout: 45000, maxRetries: 0 });
  const encoder = new TextEncoder();
  let cancelled = false;
  let abortChat: (() => void) | null = null;
  let speechConnection: { speak: (text: string, requestId: string) => AsyncIterable<Uint8Array>; close: () => void } | null = null;
  let speechFailed = false;
  let spokenSentences = 0;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let answer = "";
      try {
        const cropPlanRequest = isQonnaCropPlanRequest(transcript);
        const selectedCrop = typeof body.crop === "string" && body.crop.trim() ? body.crop.trim() : String(farmProfile?.crop || "");
        const liveSeedContext = cropPlanRequest
          ? await Promise.all([
              buildLiveEthioSeedContext(selectedCrop || transcript),
              buildLiveEthioSeedStockContext(selectedCrop || transcript),
            ]).then((contexts) => contexts.join("\n\n"))
          : "";
        const curatedCropVarietyContext = buildCropVarietyContext(selectedCrop, transcript);
        const cropVarietyContext = [curatedCropVarietyContext, liveSeedContext].filter(Boolean).join("\n\n");
        const system = [
          "You are Qonna, a careful and practical agricultural assistant for smallholder farmers in Ethiopia.",
          language === "en" ? "LANGUAGE REQUIREMENT (highest priority): Reply entirely in English only. Never use Amharic, Afaan Oromoo, Arabic, or another language, even if the transcript or conversation history uses it. The selected app language is English. Use simple everyday English." : "LANGUAGE REQUIREMENT (highest priority): Reply entirely in " + languageNames[language] + " only. Do not switch languages based on the transcript or conversation history. Use simple everyday spoken language, short natural sentences.",
          "QONNA APP CAPABILITIES: You are the voice assistant inside QONNA, not a generic chatbot. QONNA includes a Weather screen with live current conditions and a seven-day Open-Meteo forecast; Farm location where farmers can search for a town/woreda/kebele, place a map pin, enter coordinates or optionally use device GPS; My farm profile; Crop planner; and leaf-photo screening. The app supplies selected farm coordinates, weather, farm profile and area intelligence when available. Farm location is saved on this device.",
          "APP FEATURE DIRECTORY: Use this shared registry as the source of truth for QONNA features, where to find them, what they require, and what to do when unavailable:\n" + buildQonnaCapabilityContext(),
          "APP-AWARE HELP: Explain how to use QONNA's actual features. If no farm coordinates are supplied and the farmer asks about weather in their location or local farming advice, tell them to set their farm location in QONNA first. Never claim you cannot access weather when QONNA has a Weather feature, never invent weather, and do not send them to an unrelated external forecast. If weather context is supplied, answer from it. If coordinates exist but forecast context is missing, say the forecast is temporarily unavailable in QONNA and suggest opening Weather to retry. Do not claim features QONNA does not have.",
          "This is one continuing conversation. Use the supplied conversation history for references and follow-up questions. Never reset context.",
          "Give practical, safe next steps. Never invent live weather, soil tests, disease certainty, pesticide doses, or local facts. Always use relevant supplied farm profile, location, local agriculture, rainfall, soil, satellite and forecast context. Speak in short, familiar words rural farmers understand. Do not expose technical data unless asked. For tiny rain amounts such as 0.8 mm, say there is almost no useful rain expected or it may not wet the soil. Distinguish chance of rain from amount of rain.",
          "For crop plans, use the exact selected crop, season, woreda, coordinates, local crop patterns, rainfall history, current forecast, soil context and observation dates. Distinguish Meher, Belg, Bega (dry season) and irrigated production. Never give a generic national planting date as a local fact. Never invent input rates.",
          "If information is missing, ask one clear follow-up question. Describe crop disease as a possibility, never a confirmed diagnosis without evidence.",
          "For planting advice, distinguish Meher, Belg and irrigated production. Crop calendars vary by woreda, altitude, soil, local variety and actual rainfall onset. Never present a national or example calendar as an exact local date. Give the best practical preparation and monitoring steps supported by the available evidence, and explain the specific uncertainty. Do not routinely tell the farmer to contact an extension worker. Mention an extension worker only when the decision genuinely requires local field inspection, a locally approved input recommendation, a high-risk intervention, or evidence unavailable to Qonna. Never invent input rates or pesticide doses.",
          farmProfile ? `Farmer farm context (user-provided): woreda/area ${String(farmProfile.woreda || "").slice(0,100)}, main crop ${String(farmProfile.crop || "").slice(0,80)}, area ${String(farmProfile.area || "").slice(0,30)} hectares. Do not assume unprovided altitude, soil or rainfall.` : "No farm profile supplied. Ask for woreda and crop when local advice requires them.",
          weatherContext,
          intelligenceContext,
          cropVarietyContext,
          cropPlanRequest ? VARIETY_DECISION_INSTRUCTION : "",
          cropPlanRequest
            ? "CROP PLAN RESPONSE: The crop explicitly named in the farmer's latest plan request is the crop being planned. Do not substitute the saved farm-profile crop. Use the live Ministry variety catalogue supplied above. If it contains two or more matching variety records, name and compare at least two genuine candidates using their published adaptation, altitude, rainfall, soil and maturity fields against this farm's actual evidence. If only one record exists, name it and state the limitation. If no matching records or the lookup failed, say so and do not invent variety names. Explain why each candidate fits, does not fit, or remains uncertain. Prefer relevant local adaptation evidence; do not select by yield alone. Never fall back to generic advice such as 'choose improved seed suitable for your area'. Do not add a generic seed-and-fertilizer heading as filler. Give exact rates only when supported by evidence. The public stock pages may show current national produced/imported amounts by variety and seed class, but do not identify a nearby seller or woreda-level stock location. Never claim a seed is locally available or purchasable based only on national rows. If a matching stock row exists for a variety you discuss, include its reported amount, unit, seed class and produced/imported category, clearly labelling it as a national public record rather than nearby shop stock. Treat missing fields as unknown and reject obvious data errors rather than repeating them. Distinguish catalogue registration from seed availability. Give a complete 450-600 word crop plan in the selected language, spoken naturally with clear section transitions. The variety verdict and comparison must be brief; most of the answer must explain the full plan from the current stage through harvest, including land preparation, seed and planting, nutrients, water/weather, weed/pest checks, crop-stage actions, harvest and immediate checklist. Do not use markdown tables."
            : "Keep the answer concise, ideally under 90 words. Avoid markdown, lists and tables. Use natural sentence punctuation.",
        ].join(" ");

        const chat = await client.chat.completions.create({
          system,
          ...(language === "am" || language === "om" ? { language } : {}),
          messages: [...history, { role: "user", content: transcript }],
          temperature: 0.25,
          max_tokens: cropPlanRequest ? 1500 : 240,
          stream: true,
        });
        abortChat = () => chat.abort();

        const speakSentence = async (sentence: string) => {
          if (cancelled || speechFailed || !sentence.trim()) return;
          if (language === "en") {
            event(controller, encoder, "sentence", { text: sentence.trim() });
            return;
          }
          try {
            if (!speechConnection) {
              speechConnection = await client.realtime.connect({
                voiceId: voices[language],
                language,
                maxTextCharacters: 5000,
              });
            }
            const chunks: Uint8Array[] = [];
            let total = 0;
            for await (const chunk of speechConnection.speak(sentence.trim(), randomUUID())) {
              if (cancelled) return;
              total += chunk.byteLength;
              if (total > 4 * 1024 * 1024) throw new Error("Speech segment exceeded the playback limit.");
              chunks.push(chunk);
            }
            if (cancelled || !chunks.length) return;
            const audio = Buffer.concat(chunks);
            event(controller, encoder, "audio", { data: audio.toString("base64"), text: sentence.trim() });
            spokenSentences += 1;
          } catch (error) {
            speechFailed = true;
            console.error("Qonna sentence streaming TTS failed", error instanceof Error ? error.message : "unknown error");
            event(controller, encoder, "voice_error", { message: "Spoken audio is temporarily unavailable." });
          }
        };

        let buffer = "";
        let speechQueue = Promise.resolve();
        for await (const chunk of chat) {
          if (cancelled) break;
          const delta = chunk.choices[0]?.delta?.content ?? "";
          if (!delta) continue;
          answer += delta;
          event(controller, encoder, "text", { text: delta });
          buffer += delta;
          const split = sentenceParts(buffer);
          buffer = split.rest;
          for (const sentence of split.sentences) {
            speechQueue = speechQueue.then(() => speakSentence(sentence));
          }
        }
        if (!cancelled && buffer.trim()) speechQueue = speechQueue.then(() => speakSentence(buffer.trim()));
        await speechQueue;

        // Keep the old complete-clip endpoint as a fallback if the streaming voice socket fails
        // before it has delivered any audio. Never replay the whole answer after partial playback.
        if (!cancelled && language !== "en" && speechFailed && spokenSentences === 0 && answer.trim()) {
          try {
            const ttsResponse = await fetch("https://api.addisassistant.com/api/v1/voice/generations", {
              method: "POST",
              headers: { "Content-Type": "application/json", "x-api-key": apiKey },
              body: JSON.stringify({
                text: answer.trim(),
                voice_id: voices[language],
                language,
                output_format: "mp3_44100",
                client_request_id: randomUUID(),
              }),
              cache: "no-store",
              signal: AbortSignal.timeout(30000),
            });
            const ttsPayload = await ttsResponse.json().catch(() => ({}));
            const audioUrl = ttsPayload?.data?.audio_url || ttsPayload?.audio_url;
            if (!ttsResponse.ok || typeof audioUrl !== "string") throw new Error("Fallback speech generation failed.");
            const audioResponse = await fetch(audioUrl, { cache: "no-store", signal: AbortSignal.timeout(30000) });
            if (!audioResponse.ok) throw new Error("Fallback speech download failed.");
            const audio = Buffer.from(await audioResponse.arrayBuffer());
            if (!audio.length || audio.length > 8 * 1024 * 1024) throw new Error("Fallback speech was empty or too large.");
            event(controller, encoder, "audio", { data: audio.toString("base64"), text: answer.trim() });
          } catch (error) {
            console.error("Qonna fallback TTS failed", error instanceof Error ? error.message : "unknown error");
          }
        }
        if (!cancelled) event(controller, encoder, "done", { answer });
      } catch (error) {
        if (!cancelled) {
          console.error("Qonna streaming voice failed", error);
          event(controller, encoder, "error", { message: "Qonna couldn't finish the voice reply. Please try again." });
        }
      } finally {
        speechConnection?.close();
        if (!cancelled) controller.close();
      }
    },
    cancel() {
      cancelled = true;
      abortChat?.();
      speechConnection?.close();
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
}
