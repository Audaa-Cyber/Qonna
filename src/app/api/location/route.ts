import { NextRequest, NextResponse } from "next/server";

export const revalidate = 86400;

export async function GET(request: NextRequest) {
  const lat = Number(request.nextUrl.searchParams.get("lat"));
  const lon = Number(request.nextUrl.searchParams.get("lon"));
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) return NextResponse.json({ error: "Valid GPS coordinates are required." }, { status: 400 });
  try {
    const url = new URL("https://nominatim.openstreetmap.org/reverse");
    url.search = new URLSearchParams({ format: "jsonv2", lat: String(lat), lon: String(lon), zoom: "14", addressdetails: "1", "accept-language": "en" }).toString();
    const response = await fetch(url, { headers: { "User-Agent": "QONNA/1.0 (Ethiopian agricultural assistant)", Accept: "application/json" }, next: { revalidate: 86400 }, signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error(`Reverse geocoder returned ${response.status}`);
    const payload = await response.json();
    const address = payload.address ?? {};
    const locality = address.village || address.town || address.city || address.hamlet || address.suburb || address.city_district || address.municipality || "Exact map point";
    const admin = address.state_district || address.county || address.municipality || "";
    const region = address.state || "";
    return NextResponse.json({ label: [locality, admin && admin !== locality ? admin : "", region && region !== admin ? region : ""].filter(Boolean).join(", "), locality, woreda: admin || null, region: region || null, country: address.country || null, countryCode: String(address.country_code || "").toUpperCase(), coordinates: { latitude: lat, longitude: lon }, source: "OpenStreetMap Nominatim reverse geocoding", precision: "Device GPS coordinates; place name is an approximate administrative label, not a surveyed farm boundary." }, { headers: { "Cache-Control": "private, max-age=86400" } });
  } catch {
    return NextResponse.json({ label: `${lat.toFixed(5)}, ${lon.toFixed(5)}`, locality: null, woreda: null, region: null, country: null, countryCode: null, coordinates: { latitude: lat, longitude: lon }, source: "Device GPS coordinates", warning: "Place-name lookup is temporarily unavailable." }, { headers: { "Cache-Control": "private, max-age=300" } });
  }
}
