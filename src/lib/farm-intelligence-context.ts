type RecordValue = Record<string, unknown>;

function isRecord(value: unknown): value is RecordValue {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function numeric(value: unknown): string | null {
  return typeof value === "number" && Number.isFinite(value) ? String(value) : null;
}

export function summarizeFarmIntelligence(value: unknown): string {
  if (!isRecord(value)) {
    return "No satellite or historical area data was supplied. Do not invent soil moisture, vegetation condition, rainfall history, or satellite observations.";
  }

  const sections: string[] = [];
  const localAgriculture = isRecord(value.localAgriculture) ? value.localAgriculture : null;
  const livelihood = localAgriculture && isRecord(localAgriculture.livelihoodZone) ? localAgriculture.livelihoodZone : null;
  const administrativeArea = localAgriculture && isRecord(localAgriculture.administrativeArea) ? localAgriculture.administrativeArea : null;
  if (administrativeArea || livelihood) {
    const adminText = administrativeArea ? "Administrative area: " + String(administrativeArea.fullName ?? administrativeArea.name ?? "unknown") + "." : "";
    const livelihoodText = livelihood ? "Intersecting livelihood zone: " + String(livelihood.fullName ?? livelihood.name ?? "unknown") + "; zone type " + String(livelihood.type ?? "not specified") + "; main crops " + String(livelihood.mainCrops ?? "not published") + "; main livestock " + String(livelihood.mainLivestock ?? "not published") + "; source zone data effective year " + String(livelihood.effectiveYear ?? "not supplied") + "." : "";
    sections.push("Local Ethiopian agricultural geography from FEWS NET: " + adminText + " " + livelihoodText + " These are wider-area livelihood-zone characteristics, not confirmation of the crops or livestock on this individual farm.");
  } else {
    sections.push("No local administrative or livelihood-zone match was returned for this GPS point. Do not guess the woreda, local crops, or livestock.");
  }

  const rainfall = isRecord(value.rainfallHistory) ? value.rainfallHistory : null;
  if (rainfall?.available === true) {
    const total = numeric(rainfall.rainfallTotalMm);
    const recent = numeric(rainfall.recentTenDayRainfallMm);
    const mean = numeric(rainfall.meanTemperatureC);
    const elevation = numeric(rainfall.elevationMeters);
    sections.push(
      `Historical gridded weather estimate (${String(rainfall.periodStart ?? "")} to ${String(rainfall.periodEnd ?? "")}): ${total ?? "unknown"} mm total rainfall over ${numeric(rainfall.days) ?? "unknown"} days; ${recent ?? "unknown"} mm in the last ten days; mean temperature ${mean ?? "unknown"} C; modelled elevation ${elevation ?? "unknown"} m. This is a gridded estimate, not a farm rain gauge.`,
    );
  } else {
    sections.push("Historical rainfall data is currently unavailable. Do not infer that no rain fell.");
  }

  const ethiopianSoil = isRecord(value.ethiopianSoil) ? value.ethiopianSoil : null;
  const ethioObservations = Array.isArray(ethiopianSoil?.observations) ? ethiopianSoil.observations : [];
  const ethioAvailable = ethioObservations.filter((item): item is RecordValue => isRecord(item) && item.available === true);
  if (ethioAvailable.length) {
    const details = ethioAvailable.map((item) =>
      `${String(item.label ?? item.key)}: ${numeric(item.value) ?? "unknown"} ${String(item.unit ?? "")}`,
    );
    sections.push(
      `Ethiopian MoA-ATI EthioSIS national soil-fertility map estimates at this coordinate: ${details.join("; ")}. These are model predictions informed by Ethiopian soil-lab samples and satellite covariates; the underlying sample campaigns include 2012-2017. They are not fresh samples from this farm. Do not calculate or prescribe fertilizer/lime rates from these map values alone. If the farmer asks for a fertilizer or lime rate, explain that a current soil test is needed for a reliable rate.`,
    );
  } else {
    sections.push("Ethiopian MoA-ATI EthioSIS soil-fertility map values are unavailable for this coordinate. Do not invent nutrient levels.");
  }

  const soil = isRecord(value.soil) ? value.soil : null;
  const soilObservations = Array.isArray(soil?.observations) ? soil.observations : [];
  const availableSoil = soilObservations.filter((item): item is RecordValue => isRecord(item) && item.available === true);
  if (availableSoil.length) {
    const details = availableSoil.map((item) =>
      `${String(item.label ?? item.code)}: ${numeric(item.value) ?? "unknown"} ${String(item.unit ?? "")}`,
    );
    sections.push(
      `ISRIC SoilGrids modelled topsoil estimates (0-5 cm, approximately 250 m): ${details.join("; ")}. These are static map predictions, not recent measurements or a laboratory soil test. Use them as background only and recommend field soil testing before fertilizer or lime decisions.`,
    );
  } else {
    sections.push("ISRIC SoilGrids topsoil estimates are unavailable for this coordinate. Do not invent soil pH, texture, or organic carbon.");
  }

  const satellite = isRecord(value.satellite) ? value.satellite : null;
  const scene = satellite && isRecord(satellite.latestClearScene) ? satellite.latestClearScene : null;
  const latestScene = satellite && isRecord(satellite.latestScene) ? satellite.latestScene : null;
  if (scene && typeof scene.ndvi === "number") {
    sections.push(
      `Sentinel-2 Level-2A usable satellite observation near the selected coordinates: acquisition ${String(scene.acquiredAt ?? "date unavailable")}, tile cloud cover ${numeric(scene.cloudCover) ?? "unknown"} percent, nearest 10 m pixel NDVI ${numeric(scene.ndvi)}, scene classification ${String(scene.pixelClass ?? "unknown")}, vegetation signal ${String(scene.vegetationSignal ?? "unknown")}, scene ID ${String(scene.id ?? "unavailable")}. NDVI is a vegetation greenness indicator, not a crop health or disease diagnosis. A single 10 m pixel may not represent the farmer's field.`,
    );
    if (latestScene && latestScene.acquiredAt !== scene.acquiredAt) {
      sections.push(`A newer Sentinel-2 scene exists from ${String(latestScene.acquiredAt)} with tile cloud cover ${numeric(latestScene.cloudCover) ?? "unknown"} percent. The selected coordinate did not provide a valid clear land pixel in that newer scene, so the older usable observation is reported instead.`);
    }
  } else if (latestScene) {
    sections.push(
      `A recent Sentinel-2 scene was found (${String(latestScene.acquiredAt ?? "date unavailable")}, tile cloud cover ${numeric(latestScene.cloudCover) ?? "unknown"} percent), but the selected pixel was not clear valid land. No NDVI was calculated. Do not infer crop condition from this scene.`,
    );
  } else {
    sections.push("No usable recent Sentinel-2 observation is available for this coordinate. Do not invent NDVI or crop condition.");
  }

  const fao = isRecord(value.fao) ? value.fao : null;
  const observations = Array.isArray(fao?.observations) ? fao.observations : [];
  const available = observations.filter((item): item is RecordValue => isRecord(item) && item.available === true);
  if (available.length) {
    const details = available.map((item) => {
      const valueText = numeric(item.value) ?? "unknown";
      const age = numeric(item.ageDays);
      const freshness = item.stale === true ? "stale" : "latest available";
      return `${String(item.label ?? item.code)}: ${valueText} ${String(item.unit ?? "source units")}, period ${String(item.periodStart ?? "unknown")} to ${String(item.periodEnd ?? "unknown")} (${freshness}, ${age ?? "unknown"} days old, 100 m pixel)`;
    });
    sections.push(
      `FAO WaPOR v3 satellite-derived point samples: ${details.join("; ")}. These are nearby pixel estimates, not soil tests and not measurements of the entire farm. Check the date before using them; do not call stale data current.`,
    );
  } else {
    sections.push("FAO WaPOR point samples are unavailable for this coordinate. Do not invent soil-moisture, evapotranspiration, or vegetation-productivity values.");
  }

  sections.push(
    "PRIVATE CONTEXT RULE: All observations in this prompt are internal evidence for Qonna, not farmer-facing content. Never dump raw NDVI, nutrient numbers, pixel measurements, map codes, scene IDs, provider names, or technical jargon into an ordinary answer. Convert relevant signals into plain-language meaning and a practical next step. Mention a measurement only if the farmer explicitly asks for technical data. Never imply that a nearby pixel represents the whole farm.",
  );
  sections.push(
    "MANDATORY FARM-DATA SAFETY RULES: A single 10 m Sentinel-2 pixel is not the farmer's whole field. Never say 'the field is bare', 'the crop is healthy', or 'the crop is stressed' based on that pixel. Say exactly that the sampled nearby pixel was classified as bare soil or vegetation on its observation date, and that it may not represent the field. NDVI is a greenness indicator, never a disease diagnosis. WaPOR values older than 35 days are historical context only; state the observation period and age, and never use stale values as current irrigation status. State the exact historical rainfall period and amount; do not generalize a 30-day estimate into recent months or local rain-gauge readings. SoilGrids is a 250 m model estimate of 0-5 cm topsoil, not a soil test; do not infer nutrient deficiency or prescribe fertilizer/lime from pH or texture alone. Use these sources as supporting evidence and explain only the limitations that materially affect the farmer's question. Ask for a specific missing field observation when it would improve the answer. Do not append generic advice to contact an extension worker. Mention local extension support only for decisions that require in-person field assessment, locally approved input rates, a serious or rapidly spreading crop threat, or evidence unavailable to Qonna. Preserve every source date exactly as supplied in YYYY-MM-DD format; never change the year or invent a newer observation date.",
  );
  return sections.join("\n");
}
