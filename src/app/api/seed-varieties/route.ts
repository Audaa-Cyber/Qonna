import { NextRequest, NextResponse } from "next/server";
import { getLiveEthioSeedVarieties } from "@/lib/ethio-seed";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const crop = request.nextUrl.searchParams.get("crop")?.trim().slice(0, 80) || "";
  if (!crop) return NextResponse.json({ error: "A crop is required." }, { status: 400 });
  try {
    const result = await getLiveEthioSeedVarieties(crop);
    return NextResponse.json(result, { headers: { "Cache-Control": "private, max-age=300" } });
  } catch (error) {
    console.error("Ethio-Seed variety lookup failed", error);
    return NextResponse.json({ error: "The Ministry seed catalogue is temporarily unavailable." }, { status: 502 });
  }
}
