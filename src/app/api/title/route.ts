import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 20;

const LANGUAGES = { en: "English", am: "Amharic", om: "Afaan Oromo" } as const;
type LanguageCode = keyof typeof LANGUAGES;

export async function POST(request: NextRequest) {
  const apiKey = process.env.ADDIS_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Title generation is not configured." }, { status: 503 });
  try {
    const body = await request.json();
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 1200) : "";
    const language = (body.language || "en") as LanguageCode;
    const hasPhoto = body.hasPhoto === true;
    if (!message && !hasPhoto) return NextResponse.json({ error: "A conversation topic is required." }, { status: 400 });
    if (!(language in LANGUAGES)) return NextResponse.json({ error: "Unsupported language." }, { status: 400 });
    const prompt = [
      "Create a memorable sidebar title for a farmer's conversation with an agricultural assistant in Ethiopia.",
      "Understand the topic and intent, then name the conversation. Do NOT copy the user's first question or simply truncate it.",
      "Write a natural topic label that helps the farmer recognize this conversation later and continue it.",
      "Use 2 to 6 meaningful words. Be specific, clear, and concise. No ending punctuation, quotation marks, numbering, emojis, or explanations.",
      "Keep crop names, places, and important farming subjects when central. Do not invent details.",
      "Use only " + LANGUAGES[language] + " writing. Do not mix Latin, Ethiopic, or Arabic scripts. Use natural spelling.",
      hasPhoto && !message ? "The farmer shared a crop or leaf photo. Give it a useful crop-health topic title without inventing a diagnosis." : "",
      "Farmer's first message: " + (message || "A crop or leaf photo was shared for assessment."),
      "Return only the title."
    ].filter(Boolean).join("\n");
    const response = await fetch("https://api.addisassistant.com/api/v1/chat_generate", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": apiKey },
      body: JSON.stringify({ prompt, ...(language !== "en" ? { target_language: language } : {}), generation_config: { temperature: 0.2, maxOutputTokens: 40 } }),
      cache: "no-store"
    });
    const payload = await response.json();
    if (!response.ok) return NextResponse.json({ error: "Could not generate a conversation title." }, { status: response.status });
    const rawTitle = payload?.response_text || payload?.data?.response_text || payload?.choices?.[0]?.message?.content;
    if (typeof rawTitle !== "string" || !rawTitle.trim()) return NextResponse.json({ error: "The title service returned an empty title." }, { status: 502 });
    const title = rawTitle.replace(/[\r\n"'“”‘’]+/g, " ").replace(/^[\s*#-]+|[\s*#-]+$/g, "").replace(/\s+/g, " ").trim().slice(0, 56);
    if (!title) return NextResponse.json({ error: "The generated title was invalid." }, { status: 502 });
    return NextResponse.json({ title });
  } catch (error) {
    console.error("Qonna title generation failed", error);
    return NextResponse.json({ error: "Title generation is temporarily unavailable." }, { status: 502 });
  }
}
