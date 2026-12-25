import { NextRequest, NextResponse } from "next/server";
import { fromArrayBuffer, fromUrl } from "geotiff";
import proj4 from "proj4";

export const runtime = "nodejs";
export const maxDuration = 60;
export const revalidate = 3600;

const FAO_BASE = "https://data.apps.fao.org/gismgr/api/v2";
const WAPOR_MAPSETS = [
  { code: "L2-RSM-D", label: "Relative soil moisture", purpose: "Satellite-derived relative soil moisture indicator" },
  { code: "L2-AETI-D", label: "Actual evapotranspiration", purpose: "Water used by vegetation and evaporation from the land surface" },
  { code: "L2-NPP-D", label: "Net primary production", purpose: "Satellite-derived vegetation growth indicator" },
] as const;

// Provider responses have nested schemas that differ by dataset; keep this type local to the API boundary.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type JsonRecord = Record<string, any>;

async function getJson(url: string, timeout = 15000): Promise<JsonRecord> {
  const response = await fetch(url, {
    cache: "no-store",
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(timeout),
  });
  if (!response.ok) throw new Error(`Provider returned HTTP ${response.status}`);
  return response.json();
}

async function sampleWaPORPoint(
  mapset: (typeof WAPOR_MAPSETS)[number],
  latitude: number,
  longitude: number,
) {
  try {
    const encoded = encodeURIComponent(mapset.code);
    const statsPayload = await getJson(`${FAO_BASE}/catalog/workspaces/WAPOR-3/mapsets/${encoded}/stats`);
    const lastCode = statsPayload?.response?.rasters?.lastIngested?.code;
    if (typeof lastCode !== "string") return { code: mapset.code, label: mapset.label, available: false };

    const rasterPayload = await getJson(
      `${FAO_BASE}/catalog/workspaces/WAPOR-3/mapsets/${encoded}/rasters/${encodeURIComponent(lastCode)}`,
    );
    const raster = rasterPayload?.response;
    if (!raster?.downloadUrl || !Array.isArray(raster.affineTransform)) {
      return { code: mapset.code, label: mapset.label, available: false };
    }

    const [originX, pixelX, , originY, , pixelY] = raster.affineTransform;
    const pixelColumn = Math.floor((longitude - originX) / pixelX);
    const pixelRow = Math.floor((latitude - originY) / pixelY);
    if (pixelColumn < 0 || pixelRow < 0 || pixelColumn >= raster.width || pixelRow >= raster.height) {
      return { code: mapset.code, label: mapset.label, available: false, reason: "Outside raster extent" };
    }

    // Read one pixel from the Cloud Optimized GeoTIFF using HTTP range requests.
    const tiff = await fromUrl(raster.downloadUrl);
    const image = await tiff.getImage();
    const pixels = await image.readRasters({
      window: [pixelColumn, pixelRow, pixelColumn + 1, pixelRow + 1],
    });
    const raw = Number(pixels[0]?.[0]);
    const noData = Number(raster.noDataValue ?? image.getGDALNoData?.() ?? -9999);
    if (!Number.isFinite(raw) || raw === noData) {
      return {
        code: mapset.code,
        label: mapset.label,
        available: false,
        date: raster.dimensions?.[0]?.member?.startDate ?? null,
        reason: "No valid pixel at this coordinate",
      };
    }

    const scale = Number(raster.scale ?? 1);
    const offset = Number(raster.offset ?? 0);
    const scaledValue = raw * scale + offset;
    // WaPOR RSM is stored as a 0-1 fraction; present it as percent of field capacity.
    const value = mapset.code === "L2-RSM-D" ? scaledValue * 100 : scaledValue;
    const date = raster.dimensions?.[0]?.member?.startDate ?? null;
    const endDate = raster.dimensions?.[0]?.member?.endDate ?? date;
    const ageDays = endDate
      ? Math.max(0, Math.floor((Date.now() - new Date(endDate).getTime()) / 86400000))
      : null;

    return {
      code: mapset.code,
      label: mapset.label,
      purpose: mapset.purpose,
      available: Number.isFinite(value),
      value: Number.isFinite(value) ? Number(value.toFixed(4)) : null,
      unit: mapset.code === "L2-NPP-D" ? "gC/m²/day" : raster.measureUnit ?? null,
      periodStart: date,
      periodEnd: endDate,
      updatedAt: raster.updated ?? null,
      ageDays,
      stale: ageDays !== null && ageDays > 35,
      resolutionMeters: 100,
      source: "FAO WaPOR v3",
      interpretation: mapset.code === "L2-RSM-D" ? "Relative root-zone moisture index expressed as percent of field capacity (0 is wilting point, 100 is field capacity); modelled satellite estimate, not a probe reading." : "One nearby 100 m satellite-derived pixel, not a soil probe reading or a statistic for the entire farm.",
    };
  } catch (error) {
    console.error("QONNA WaPOR point sample failed", mapset.code, error instanceof Error ? error.message : "unknown error");
    return { code: mapset.code, label: mapset.label, available: false, reason: "FAO data temporarily unavailable" };
  }
}

const SOIL_PROPERTIES = [
  { code: "phh2o", label: "Soil pH in water", unit: "pH", divisor: 10 },
  { code: "clay", label: "Clay content", unit: "g/kg", divisor: 1 },
  { code: "sand", label: "Sand content", unit: "g/kg", divisor: 1 },
  { code: "soc", label: "Soil organic carbon", unit: "g/kg", divisor: 10 },
] as const;

async function sampleSoilProperty(
  property: (typeof SOIL_PROPERTIES)[number],
  latitude: number,
  longitude: number,
) {
  try {
    const delta = 0.001;
    const minLon = longitude - delta;
    const maxLon = longitude + delta;
    const minLat = latitude - delta;
    const maxLat = latitude + delta;
    const url = new URL("https://maps.isric.org/mapserv");
    url.searchParams.set("map", `/map/${property.code}.map`);
    url.searchParams.set("SERVICE", "WCS");
    url.searchParams.set("VERSION", "2.0.1");
    url.searchParams.set("REQUEST", "GetCoverage");
    url.searchParams.set("COVERAGEID", `${property.code}_0-5cm_mean`);
    url.searchParams.set("FORMAT", "image/tiff");
    url.searchParams.append("SUBSET", `long(${minLon},${maxLon})`);
    url.searchParams.append("SUBSET", `lat(${minLat},${maxLat})`);
    url.searchParams.set("SUBSETTINGCRS", "http://www.opengis.net/def/crs/EPSG/0/4326");
    url.searchParams.set("OUTPUTCRS", "http://www.opengis.net/def/crs/EPSG/0/4326");

    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(18000) });
    if (!response.ok || !response.headers.get("content-type")?.includes("image/tiff")) {
      throw new Error(`Soil service returned HTTP ${response.status}`);
    }
    const tiff = await fromArrayBuffer(await response.arrayBuffer());
    const image = await tiff.getImage();
    const pixels = await image.readRasters();
    const raw = Number(pixels[0]?.[0]);
    const noData = Number(image.getGDALNoData?.() ?? -32768);
    if (!Number.isFinite(raw) || raw === noData) {
      return { code: property.code, label: property.label, available: false };
    }
    const value = raw / property.divisor;
    return {
      code: property.code,
      label: property.label,
      available: true,
      value: Number(value.toFixed(2)),
      unit: property.unit,
      depth: "0-5 cm",
      resolutionMeters: 250,
      source: "ISRIC SoilGrids 250 m",
      interpretation: "Modelled soil property estimate for the topsoil, not a laboratory soil test.",
    };
  } catch (error) {
    console.error("QONNA SoilGrids sample failed", property.code, error instanceof Error ? error.message : "unknown error");
    return { code: property.code, label: property.label, available: false, reason: "Soil map service temporarily unavailable" };
  }
}

async function getSoilProfile(latitude: number, longitude: number) {
  const observations = await Promise.all(
    SOIL_PROPERTIES.map((property) => sampleSoilProperty(property, latitude, longitude)),
  );
  return {
    available: observations.some((item) => item.available),
    observations,
    source: "ISRIC SoilGrids",
    note: "250 m modelled soil predictions for the 0-5 cm layer. These are regional estimates, not field sampling or a substitute for a soil test.",
  };
}

async function sampleSentinelPixel(href: string, token: string, latitude: number, longitude: number) {
  const signedUrl = `${href}${href.includes("?") ? "&" : "?"}${token}`;
  const tiff = await fromUrl(signedUrl);
  const image = await tiff.getImage();
  const zone = Math.floor((longitude + 180) / 6) + 1;
  const epsg = latitude >= 0 ? 32600 + zone : 32700 + zone;
  const [easting, northing] = proj4("EPSG:4326", `EPSG:${epsg}`, [longitude, latitude]);
  const origin = image.getOrigin();
  const resolution = image.getResolution();
  const column = Math.floor((easting - origin[0]) / resolution[0]);
  const row = Math.floor((northing - origin[1]) / resolution[1]);
  if (column < 0 || row < 0 || column >= image.getWidth() || row >= image.getHeight()) return null;
  const pixels = await image.readRasters({ window: [column, row, column + 1, row + 1] });
  const value = Number(pixels[0]?.[0]);
  const noData = Number(image.getGDALNoData?.() ?? 0);
  return Number.isFinite(value) && value !== noData ? value : null;
}

const ETHIOSIS_SOIL_LAYERS = [
  { code: "geonode:n", key: "totalNitrogen", label: "Total nitrogen", unit: "%", divisor: 1000 },
  { code: "geonode:k", key: "exchangeablePotassium", label: "Exchangeable potassium", unit: "mg/kg", divisor: 1 },
  { code: "geonode:ph", key: "ph", label: "Soil pH", unit: "pH", divisor: 1 },
  { code: "geonode:cec", key: "cec", label: "Cation exchange capacity", unit: "cmolc/kg", divisor: 1 },
  { code: "geonode:om", key: "organicMatter", label: "Organic matter", unit: "%", divisor: 1 },
] as const;

async function sampleEthioSISLayer(
  layer: (typeof ETHIOSIS_SOIL_LAYERS)[number],
  latitude: number,
  longitude: number,
) {
  try {
    const delta = 0.01;
    const url = new URL("https://nsis.moa.gov.et/geoserver/wms");
    url.searchParams.set("SERVICE", "WMS");
    url.searchParams.set("VERSION", "1.1.1");
    url.searchParams.set("REQUEST", "GetFeatureInfo");
    url.searchParams.set("LAYERS", layer.code);
    url.searchParams.set("QUERY_LAYERS", layer.code);
    url.searchParams.set("STYLES", "");
    url.searchParams.set("SRS", "EPSG:4326");
    url.searchParams.set("BBOX", `${longitude - delta},${latitude - delta},${longitude + delta},${latitude + delta}`);
    url.searchParams.set("WIDTH", "256");
    url.searchParams.set("HEIGHT", "256");
    url.searchParams.set("FORMAT", "image/png");
    url.searchParams.set("INFO_FORMAT", "application/json");
    url.searchParams.set("FEATURE_COUNT", "1");
    url.searchParams.set("X", "128");
    url.searchParams.set("Y", "128");
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`NSIS WMS returned HTTP ${response.status}`);
    const payload = await response.json();
    const raw = Number(payload?.features?.[0]?.properties?.GRAY_INDEX);
    if (!Number.isFinite(raw)) {
      return { key: layer.key, code: layer.code, label: layer.label, available: false };
    }
    return {
      key: layer.key,
      code: layer.code,
      label: layer.label,
      available: true,
      value: Number((raw / layer.divisor).toFixed(3)),
      unit: layer.unit,
      source: "MoA-ATI EthioSIS / National Soil Information System",
      interpretation: "National soil-fertility map prediction informed by Ethiopian field-lab samples and satellite covariates; not a fresh soil sample from this farm.",
    };
  } catch (error) {
    console.error("QONNA EthioSIS layer sample failed", layer.code, error instanceof Error ? error.message : "unknown error");
    return { key: layer.key, code: layer.code, label: layer.label, available: false, reason: "Ethiopian soil map temporarily unavailable" };
  }
}

async function getEthioSISSoilProfile(latitude: number, longitude: number) {
  const observations = await Promise.all(
    ETHIOSIS_SOIL_LAYERS.map((layer) => sampleEthioSISLayer(layer, latitude, longitude)),
  );
  return {
    available: observations.some((item) => item.available),
    observations,
    source: "MoA-ATI EthioSIS / National Soil Information System",
    note: "Modelled national soil-fertility maps derived from Ethiopian soil-lab samples and satellite covariates. Underlying sample campaigns include 2012-2017; values are not direct current field tests.",
  };
}

async function getSentinelScenes(latitude: number, longitude: number) {
  const end = new Date();
  const start = new Date(end.getTime() - 90 * 86400000);
  const isoDay = (date: Date) => date.toISOString().slice(0, 10);
  try {
    const response = await fetch("https://planetarycomputer.microsoft.com/api/stac/v1/search", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/geo+json" },
      body: JSON.stringify({
        collections: ["sentinel-2-l2a"],
        intersects: { type: "Point", coordinates: [longitude, latitude] },
        datetime: `${isoDay(start)}/${isoDay(end)}`,
        query: { "eo:cloud_cover": { lte: 60 } },
        sortby: [{ field: "datetime", direction: "desc" }],
        limit: 8,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(18000),
    });
    if (!response.ok) throw new Error(`Planetary Computer STAC returned HTTP ${response.status}`);
    const payload = await response.json();
    const candidates = (Array.isArray(payload?.features) ? payload.features : []).filter(
      (feature: JsonRecord) => feature.assets?.B04?.href && feature.assets?.B08?.href && feature.assets?.SCL?.href,
    );
    const scenes = candidates.map((feature: JsonRecord) => ({
      id: String(feature.id || ""),
      acquiredAt: feature.properties?.datetime ?? null,
      cloudCover: typeof feature.properties?.["eo:cloud_cover"] === "number" ? feature.properties["eo:cloud_cover"] : null,
    }));
    if (!candidates.length) {
      return { available: false, scenes, latestClearScene: null, latestScene: scenes[0] ?? null, source: "Microsoft Planetary Computer Sentinel-2 L2A", note: "No recent Sentinel-2 scene with the required spectral bands was found." };
    }

    const tokenResponse = await getJson("https://planetarycomputer.microsoft.com/api/sas/v1/token/sentinel-2-l2a");
    const token = tokenResponse.token;
    if (typeof token !== "string" || !token) throw new Error("Planetary Computer did not return a data access token.");

    for (const candidate of candidates) {
      try {
        const sceneClass = await sampleSentinelPixel(candidate.assets.SCL.href, token, latitude, longitude);
        // SCL 4 = vegetation, 5 = bare soil. Skip cloud, shadow, water and invalid pixels.
        if (sceneClass !== 4 && sceneClass !== 5) continue;
        const [red, nir] = await Promise.all([
          sampleSentinelPixel(candidate.assets.B04.href, token, latitude, longitude),
          sampleSentinelPixel(candidate.assets.B08.href, token, latitude, longitude),
        ]);
        if (red === null || nir === null || red + nir <= 0) continue;
        const ndvi = (nir - red) / (nir + red);
        const pixelClass = sceneClass === 4 ? "Vegetation" : "Bare soil";
        const vegetationSignal = ndvi < 0.15 ? "Low green vegetation signal" : ndvi < 0.4 ? "Moderate green vegetation signal" : "Strong green vegetation signal";
        const latestClearScene = {
          id: String(candidate.id || ""),
          acquiredAt: candidate.properties?.datetime ?? null,
          cloudCover: typeof candidate.properties?.["eo:cloud_cover"] === "number" ? candidate.properties["eo:cloud_cover"] : null,
          ndvi: Number(ndvi.toFixed(3)),
          pixelClass,
          vegetationSignal,
          resolutionMeters: 10,
        };
        return {
          available: true,
          scenes,
          latestClearScene,
          latestScene: scenes[0] ?? null,
          source: "Microsoft Planetary Computer Sentinel-2 Level-2A",
          note: "NDVI is calculated from the nearest 10 m red and near-infrared pixels after checking the 20 m scene-classification pixel. It is not a field-wide average or a crop disease diagnosis.",
        };
      } catch (error) {
        console.error("QONNA Sentinel-2 scene sample failed", candidate.id, error instanceof Error ? error.message : "unknown error");
      }
    }
    return {
      available: false,
      scenes,
      latestClearScene: null,
      latestScene: scenes[0] ?? null,
      source: "Microsoft Planetary Computer Sentinel-2 Level-2A",
      note: "Recent scenes were found, but the selected coordinate was cloudy, water, shadow, or had no valid land pixel. No NDVI was reported.",
    };
  } catch (error) {
    console.error("QONNA Sentinel-2 lookup failed", error instanceof Error ? error.message : "unknown error");
    return { available: false, scenes: [], latestClearScene: null, latestScene: null, source: "Microsoft Planetary Computer Sentinel-2", note: "Satellite catalogue or imagery is temporarily unavailable." };
  }
}

async function getRainHistory(latitude: number, longitude: number) {
  const today = new Date();
  const end = new Date(today.getTime() - 5 * 86400000);
  const start = new Date(end.getTime() - 29 * 86400000);
  const format = (date: Date) => date.toISOString().slice(0, 10);
  const url = new URL("https://archive-api.open-meteo.com/v1/archive");
  url.search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    start_date: format(start),
    end_date: format(end),
    daily: "precipitation_sum,temperature_2m_mean,et0_fao_evapotranspiration",
    timezone: "Africa/Addis_Ababa",
  }).toString();
  try {
    const payload = await getJson(url.toString(), 18000);
    const rain: number[] = (payload.daily?.precipitation_sum ?? []).filter((value: unknown) => typeof value === "number");
    const lastTen = rain.slice(-10);
    const total = rain.reduce((sum, value) => sum + value, 0);
    const recentTotal = lastTen.reduce((sum, value) => sum + value, 0);
    const temperatures = (payload.daily?.temperature_2m_mean ?? []).filter((value: unknown) => typeof value === "number");
    return {
      available: rain.length > 0,
      periodStart: payload.daily?.time?.[0] ?? format(start),
      periodEnd: payload.daily?.time?.at(-1) ?? format(end),
      days: rain.length,
      rainfallTotalMm: Number(total.toFixed(1)),
      recentTenDayRainfallMm: Number(recentTotal.toFixed(1)),
      meanTemperatureC: temperatures.length
        ? Number((temperatures.reduce((sum: number, value: number) => sum + value, 0) / temperatures.length).toFixed(1))
        : null,
      elevationMeters: typeof payload.elevation === "number" ? payload.elevation : null,
      source: "Open-Meteo historical weather reanalysis",
      note: "Historical gridded estimate for the selected coordinates, not an on-farm rain gauge.",
    };
  } catch (error) {
    console.error("QONNA historical weather lookup failed", error instanceof Error ? error.message : "unknown error");
    return { available: false, source: "Open-Meteo archive", note: "Historical weather data temporarily unavailable." };
  }
}


async function getLocalAgriculturalContext(latitude: number, longitude: number) {
  try {
    const url = new URL("https://fdw.fews.net/api/geographicunit.json");
    url.search = new URLSearchParams({ latlon: String(latitude) + "," + String(longitude), as_of_date: "today" }).toString();
    const payload = await getJson(url.toString(), 12000);
    const units = Array.isArray(payload) ? payload : Array.isArray(payload?.results) ? payload.results : [];
    const livelihood = units.find((unit: JsonRecord) => String(unit.unit_type_code || unit.unit_type || "").toLowerCase().includes("livelihood"));
    const admin = units.find((unit: JsonRecord) => String(unit.unit_type_code || unit.unit_type || "").toLowerCase().includes("admin") || unit.admin_1 || unit.admin_2);
    let attrs: JsonRecord = {};
    if (livelihood?.attributes) {
      try { attrs = typeof livelihood.attributes === "string" ? JSON.parse(livelihood.attributes) : livelihood.attributes; } catch { attrs = {}; }
    }
    return {
      available: Boolean(livelihood || admin),
      administrativeArea: admin ? { name: admin.name, fullName: admin.full_name, admin1: admin.admin_1 || null, admin2: admin.admin_2 || null, admin3: admin.admin_3 || null } : null,
      livelihoodZone: livelihood ? { name: livelihood.name, fullName: livelihood.full_name, type: livelihood.zone_type || attrs.LZTYPE || null, mainCrops: attrs.MAINCROPS || null, mainLivestock: attrs.MAINLSTOCK || null, effectiveYear: attrs.EFF_YEAR || null } : null,
      source: "FEWS NET Ethiopia geographic units and livelihood zones",
      note: "Administrative and livelihood-zone polygons intersecting the GPS point. Main crops and livestock describe the wider livelihood zone, not a verified crop inventory for this individual farm.",
    };
  } catch (error) {
    console.error("QONNA local agricultural geography lookup failed", error instanceof Error ? error.message : "unknown error");
    return { available: false, source: "FEWS NET Ethiopia geographic units", note: "Local livelihood-zone lookup is temporarily unavailable." };
  }
}

export async function GET(request: NextRequest) {
  const lat = Number(request.nextUrl.searchParams.get("lat"));
  const lon = Number(request.nextUrl.searchParams.get("lon"));
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < 3 || lat > 15 || lon < 33 || lon > 48) {
    return NextResponse.json({ error: "Please provide valid coordinates in Ethiopia." }, { status: 400 });
  }

  const [satellite, rainfall, soil, ethiopianSoil, localAgriculture, ...wapor] = await Promise.all([
    getSentinelScenes(lat, lon),
    getRainHistory(lat, lon),
    getSoilProfile(lat, lon),
    getEthioSISSoilProfile(lat, lon),
    getLocalAgriculturalContext(lat, lon),
    ...WAPOR_MAPSETS.map((mapset) => sampleWaPORPoint(mapset, lat, lon)),
  ]);

  return NextResponse.json({
    location: { latitude: lat, longitude: lon },
    generatedAt: new Date().toISOString(),
    satellite,
    rainfallHistory: rainfall,
    soil,
    ethiopianSoil,
    localAgriculture,
    fao: {
      provider: "FAO WaPOR v3",
      observations: wapor,
      coverage: "Ethiopia is covered by WaPOR national products at approximately 100 m resolution.",
      note: "WaPOR values are delayed satellite-derived estimates. The coordinate samples the nearest pixel and does not represent the whole farm without a field boundary.",
    },
  }, {
    headers: { "Cache-Control": "private, max-age=900, stale-while-revalidate=3600" },
  });
}
