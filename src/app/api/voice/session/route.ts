import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

export const runtime = "nodejs";
export const maxDuration = 15;

const LANGUAGES = ["en", "am", "om"] as const;
type Language = (typeof LANGUAGES)[number];

const messages: Record<Language, {
  missingKey: string; unsupported: string; busy: string; connectionFailed: string; serviceUnavailable: string; incomplete: string;
}> = {
  en: {
    missingKey: "Voice service is temporarily unavailable. Please try again later or send your question as text.",
    unsupported: "This voice language is not supported.",
    busy: "Live speech recognition is busy right now. Please speak after recording starts; QONNA will send your question when you pause.",
    connectionFailed: "Could not connect to live speech recognition. Check your internet connection and try again.",
    serviceUnavailable: "Live speech recognition is temporarily unavailable. Please try again shortly or send your question as text.",
    incomplete: "The speech service could not start a session. Please try again.",
  },
  am: {
    missingKey: "የድምፅ አገልግሎቱ ለጊዜው አይገኝም። እባክዎ ቆይተው ይሞክሩ ወይም ጥያቄዎን በጽሑፍ ይላኩ።",
    unsupported: "ይህ የድምፅ ቋንቋ አይደገፍም።",
    busy: "የቀጥታ የድምፅ አገልግሎቱ ለጊዜው ተጨናንቋል። አሁን ይናገሩ፤ ሲጨርሱ ትንሽ ዝም ይበሉ። QONNA ጥያቄዎን ይልካል።",
    connectionFailed: "ከቀጥታ የድምፅ መለያ አገልግሎት ጋር መገናኘት አልተቻለም። ኢንተርኔትዎን ያረጋግጡና እንደገና ይሞክሩ።",
    serviceUnavailable: "የቀጥታ የድምፅ መለያ አገልግሎቱ ለጊዜው አይገኝም። ቆይተው ይሞክሩ ወይም ጥያቄዎን በጽሑፍ ይላኩ።",
    incomplete: "የድምፅ አገልግሎቱን ማስጀመር አልተቻለም። እንደገና ይሞክሩ።",
  },
  om: {
    missingKey: "Tajaajilli sagalee yeroo ammaa hin argamu. Booda irra deebi'ii yaali yookaan gaaffii kee barreeffamaan ergi.",
    unsupported: "Afaan sagalee kana hin deeggaru.",
    busy: "Tajaajilli sagalee kallattii yeroo ammaa qabameera. Amma dubbadhu; yeroo xumurtu xiqqoo callisi. QONNA gaaffii kee ni erga.",
    connectionFailed: "Tajaajila sagalee kallattiin walqunnamsiisuu hin dandeenye. Interneetii kee mirkaneeffadhuutii irra deebi'ii yaali.",
    serviceUnavailable: "Tajaajilli sagalee kallattii yeroo ammaa hin argamu. Booda irra deebi'ii yaali yookaan gaaffii kee barreeffamaan ergi.",
    incomplete: "Tajaajila sagalee jalqabsiisuu hin dandeenye. Irra deebi'ii yaali.",
  },
};

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const requestedLanguage = body?.language as Language;
  const supportedLanguage = LANGUAGES.includes(requestedLanguage);
  const language: Language = supportedLanguage ? requestedLanguage : "en";
  const copy = messages[language];

  if (!supportedLanguage) return NextResponse.json({ error: copy.unsupported, code: "UNSUPPORTED_LANGUAGE" }, { status: 400 });
  const apiKey = process.env.ADDIS_API_KEY;
  if (!apiKey) return NextResponse.json({ error: copy.missingKey, code: "VOICE_NOT_CONFIGURED" }, { status: 503 });

  try {
    const requestId = randomUUID();
    const response = await fetch("https://api.addisassistant.com/api/v1/scribe/sessions", {
      method: "POST",
      headers: { "x-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ backend: "turbo", chunk: "320ms", request_id: requestId, language }),
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("Qonna Scribe provider rejected session request", { status: response.status });
      if (response.status === 429) {
        const header = response.headers.get("Retry-After");
        const retryAfterSeconds = header && Number.isFinite(Number(header))
          ? Math.max(1, Math.min(60, Number(header)))
          : 10;
        return NextResponse.json(
          { error: copy.busy, retryAfterSeconds, code: "SPEECH_PROVIDER_BUSY" },
          { status: 429, headers: { "Retry-After": String(retryAfterSeconds), "Cache-Control": "no-store" } },
        );
      }
      const status = response.status >= 500 ? 502 : response.status;
      const message = response.status === 401 || response.status === 403
        ? copy.serviceUnavailable
        : response.status >= 500
          ? copy.connectionFailed
          : payload?.detail || payload?.message || copy.serviceUnavailable;
      return NextResponse.json({ error: message, code: "SPEECH_SESSION_FAILED" }, { status, headers: { "Cache-Control": "no-store" } });
    }
    const data = payload?.data || payload;
    if (!data?.websocket_url || !data?.token) {
      return NextResponse.json({ error: copy.incomplete, code: "SPEECH_SESSION_INCOMPLETE" }, { status: 502 });
    }
    return NextResponse.json({ websocketUrl: data.websocket_url, token: data.token, requestId }, { headers: { "Cache-Control": "no-store" } });
  } catch (cause) {
    console.error("Qonna Scribe session failed", cause instanceof Error ? { name: cause.name, message: cause.message } : "unknown error");
    return NextResponse.json(
      { error: copy.connectionFailed, code: "SPEECH_CONNECTION_FAILED" },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
