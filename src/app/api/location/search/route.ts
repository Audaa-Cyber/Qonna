import { NextRequest, NextResponse } from "next/server";

export const revalidate = 3600;

export async function GET(request: NextRequest) {
  const query = (request.nextUrl.searchParams.get("q") || "").trim();
  if (query.length < 2 || query.length > 120) {
    return NextResponse.json({ error: "Enter at least two characters to search." }, { status: 400 });
  }
  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.search = new URLSearchParams({ q: query, format: "jsonv2", addressdetails: "1", countrycodes: "et", limit: "7", dedupe: "1", "accept-language": "en" }).toString();
    const response = await fetch(url, {
      headers: { "User-Agent": "QONNA/1.0 (Ethiopian agricultural assistant)", Accept: "application/json" },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error(`Place search returned HTTP ${response.status}`);
    const payload = await response.json();
    const results = (Array.isArray(payload) ? payload : []).map((item: Record<string, unknown>) => ({
      label: String(item.display_name || "Unnamed place"), lat: Number(item.lat), lon: Number(item.lon), type: String(item.type || item.class || "place"),
    })).filter((item: { lat: number; lon: number }) => Number.isFinite(item.lat) && Number.isFinite(item.lon) && item.lat >= 3 && item.lat <= 15 && item.lon >= 33 && item.lon <= 48);
    return NextResponse.json({ results, source: "OpenStreetMap Nominatim", note: "Search results are approximate place centroids. Move the map pin or enter coordinates to identify a specific field." }, { headers: { "Cache-Control": "private, max-age=3600, stale-while-revalidate=86400" } });
  } catch {
    return NextResponse.json({ error: "Place search is temporarily unavailable. You can still select a point on the map or enter coordinates." }, { status: 503 });
  }
}
