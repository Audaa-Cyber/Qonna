import { NextRequest, NextResponse } from "next/server";

export const revalidate = 900;

export async function GET(request: NextRequest) {
  const latParam = request.nextUrl.searchParams.get("lat");
  const lonParam = request.nextUrl.searchParams.get("lon");
  if (latParam === null || lonParam === null) return NextResponse.json({ error: "Device GPS coordinates are required. Allow location access and try again." }, { status: 400 });

  const latitude = Number(latParam);
  const longitude = Number(lonParam);
  const location = "Your device GPS location";

  // QONNA is currently focused on Ethiopia. Reject invalid or out-of-country coordinates.
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < 3 || latitude > 15 || longitude < 33 || longitude > 48) return NextResponse.json({ error: "Please share a valid location in Ethiopia." }, { status: 400 });

  try {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.search = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      current: "temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code",
      daily: "precipitation_probability_max,precipitation_sum,relative_humidity_2m_mean,et0_fao_evapotranspiration,temperature_2m_max,temperature_2m_min,weather_code",
      timezone: "Africa/Addis_Ababa",
      forecast_days: "7",
    }).toString();
    const response = await fetch(url, { next: { revalidate: 900 } });
    if (!response.ok) throw new Error("Weather provider unavailable");
    const data = await response.json();
    return NextResponse.json({
      temperature: Math.round(data.current.temperature_2m),
      humidity: data.current.relative_humidity_2m,
      wind: Math.round(data.current.wind_speed_10m),
      rain: data.daily.precipitation_probability_max?.[0] ?? null,
      code: data.current.weather_code,
      observedAt: data.current.time,
      location,
      coordinates: { latitude, longitude },
      forecast: (data.daily.time || []).map((date: string, index: number) => ({ date, high: Math.round(data.daily.temperature_2m_max?.[index] ?? 0), low: Math.round(data.daily.temperature_2m_min?.[index] ?? 0), rain: data.daily.precipitation_probability_max?.[index] ?? null, precipitation: data.daily.precipitation_sum?.[index] ?? null, humidity: data.daily.relative_humidity_2m_mean?.[index] ?? null, et0: data.daily.et0_fao_evapotranspiration?.[index] ?? null, code: data.daily.weather_code?.[index] ?? 0 })),
      source: "Open-Meteo",
    });
  } catch {
    return NextResponse.json({ error: "Live forecast is temporarily unavailable." }, { status: 502 });
  }
}
