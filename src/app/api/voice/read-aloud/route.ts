import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

export const runtime = "nodejs";
export const maxDuration = 45;

const VOICES = {
  en: { voiceId: "en-emma", language: "en" },
  am: { voiceId: "am-hamen", language: "am" },
  om: { voiceId: "om-bikila", language: "om" },
} as const;

type Language = keyof typeof VOICES;

export async function POST(request: NextRequest) {
  const apiKey = process.env.ADDIS_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Voice playback is temporarily unavailable." }, { status: 503 });

  const body = await request.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  const language = (typeof body?.language === "string" && body.language in VOICES ? body.language : "en") as Language;

  if (!text) return NextResponse.json({ error: "There is no text to read." }, { status: 400 });
  if (text.length > 6000) return NextResponse.json({ error: "This response is too long to read aloud at once." }, { status: 413 });

  try {
    const voice = VOICES[language];
    const generated = await fetch("https://api.addisassistant.com/api/v1/voice/generations", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": apiKey },
      body: JSON.stringify({
        text,
        voice_id: voice.voiceId,
        language: voice.language,
        output_format: "mp3_44100",
        client_request_id: randomUUID(),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(35000),
    });
    const payload = await generated.json().catch(() => ({}));
    const audioUrl = payload?.data?.audio_url || payload?.audio_url;
    if (!generated.ok || typeof audioUrl !== "string") {
      console.error("QONNA read-aloud generation failed", { status: generated.status });
      return NextResponse.json({ error: "QONNA couldn't prepare the spoken version. Please try again." }, { status: 502 });
    }

    const audioResponse = await fetch(audioUrl, {
      cache: "no-store",
      signal: AbortSignal.timeout(30000),
    });
    if (!audioResponse.ok) throw new Error("Generated audio could not be downloaded.");
    const audio = Buffer.from(await audioResponse.arrayBuffer());
    if (!audio.length || audio.length > 10 * 1024 * 1024) throw new Error("Generated audio is empty or too large.");

    const mime = audioResponse.headers.get("content-type")?.split(";")[0] || "audio/mpeg";
    return NextResponse.json({
      audioDataUrl: `data:${mime};base64,${audio.toString("base64")}`,
      language,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("QONNA read-aloud request failed", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "Spoken playback is temporarily unavailable. Check your connection and try again." }, { status: 502 });
  }
}
