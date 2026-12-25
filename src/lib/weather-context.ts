type ForecastDay = { date?: unknown; high?: unknown; low?: unknown; rain?: unknown };

function finiteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? Math.round(value) : null;
}

export function summarizeWeatherContext(value: unknown, locationValue: unknown): string {
  if (!value || typeof value !== "object") return "No current weather forecast was supplied. Do not invent live weather conditions.";
  const weather = value as Record<string, unknown>;
  const location = typeof locationValue === "string" ? locationValue.slice(0, 80) : "the selected farm area";
  const temperature = finiteNumber(weather.temperature);
  const humidity = finiteNumber(weather.humidity);
  const wind = finiteNumber(weather.wind);
  const rain = finiteNumber(weather.rain);
  const observedAt = typeof weather.observedAt === "string" ? weather.observedAt.slice(0, 40) : "time unavailable";
  const daily = Array.isArray(weather.forecast)
    ? (weather.forecast as ForecastDay[]).slice(0, 7).map((day) => {
        const date = typeof day.date === "string" ? day.date.slice(0, 10) : "date unavailable";
        const high = finiteNumber(day.high);
        const low = finiteNumber(day.low);
        const chance = finiteNumber(day.rain);
        return `${date}: high ${high === null ? "unknown" : `${high} C`}, low ${low === null ? "unknown" : `${low} C`}, rain chance ${chance === null ? "unknown" : `${chance}%`}`;
      })
    : [];
  return [
    `Latest Open-Meteo model forecast for ${location}: current temperature ${temperature === null ? "unknown" : `${temperature} C`}, humidity ${humidity === null ? "unknown" : `${humidity}%`}, wind ${wind === null ? "unknown" : `${wind} km/h`}, rain probability ${rain === null ? "unknown" : `${rain}%`}. Forecast timestamp: ${observedAt}.`,
    daily.length ? `Next days: ${daily.join("; ")}.` : "No daily forecast details were supplied.",
    "This is a nearby model forecast, not a measurement inside the farmer's field. Treat it as guidance with uncertainty, not a guarantee. Never claim it is raining at the farm unless the farmer confirms it.",
  ].join(" ");
}