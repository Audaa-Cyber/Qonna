type EthioSeedVariety = {
  id?: number;
  es_code?: string | null;
  registered_name?: string | null;
  variety_common_name?: string | null;
  scientific_name?: string | null;
  released_for?: string | null;
  adaptation_area?: string | null;
  altitude?: string | null;
  rainfall?: string | null;
  soil_type?: string | null;
  release_year?: number | string | null;
  breeder_seed_maintainer?: string | null;
  planting_method?: string | null;
  seed_rate?: string | null;
  planting_date?: string | null;
  days_to_heading?: string | null;
  days_to_maturity?: string | null;
  crop_pest_reaction?: string | null;
  on_farm_yield_amount?: string | null;
  on_station_yield_amount?: string | null;
  variety_source?: string | null;
  date_modified?: string | null;
};

type CatalogCache = { varieties: EthioSeedVariety[]; fetchedAt: string; expiresAt: number };
let catalogCache: CatalogCache | null = null;
let catalogRequest: Promise<CatalogCache> | null = null;

const CATALOG_URL = "https://ethioseed.moa.gov.et/api/v1/varieties-catalog";
const CATALOG_PAGE_URL = "https://ethioseed.moa.gov.et/seed-varieties-imported";
const CACHE_TTL_MS = 5 * 60 * 1000;

function normalize(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

const CROP_ALIASES: Record<string, string[]> = {
  teff: ["tef", "teff"],
  "wheat bread durum": ["bread wheat", "durum wheat", "wheat"],
  "barley food malt": ["barley"],
  maize: ["maize", "corn"],
  sorghum: ["sorghum"],
  "finger millet": ["finger millet"],
  rice: ["rice"],
  "faba bean": ["faba bean", "broad bean"],
  "field pea": ["field pea"],
  chickpea: ["chickpea"],
  lentil: ["lentil"],
  "haricot bean": ["haricot bean", "common bean"],
  soybean: ["soybean", "soya bean"],
  sesame: ["sesame"],
  "niger seed noug": ["niger seed", "noug"],
  linseed: ["linseed", "flax"],
  sunflower: ["sunflower"],
  rapeseed: ["rapeseed", "ethiopian mustard"],
  groundnut: ["groundnut", "peanut"],
  tomato: ["tomato"],
  onion: ["onion"],
  garlic: ["garlic"],
  "red pepper": ["red pepper", "hot pepper", "chilli pepper"],
  "ethiopian kale gomen": ["ethiopian kale", "kale", "gomen"],
  cabbage: ["cabbage"],
  potato: ["potato"],
  "sweet potato": ["sweet potato"],
  enset: ["enset"],
  coffee: ["coffee"],
  chat: ["chat", "khat"],
  sugarcane: ["sugarcane", "sugar cane"],
  ginger: ["ginger"],
  banana: ["banana"],
  avocado: ["avocado"],
  mango: ["mango"],
  orange: ["orange"],
  papaya: ["papaya"],
};

function cropAliases(cropName: string) {
  const crop = normalize(cropName);
  for (const [key, aliases] of Object.entries(CROP_ALIASES)) {
    if (crop === key || crop.includes(key) || key.includes(crop)) return aliases;
  }
  return crop ? [crop] : [];
}

function clean(value: unknown, max = 240): string {
  if (typeof value !== "string" && typeof value !== "number") return "";
  const text = String(value).replace(/\s+/g, " ").trim();
  if (!text || /^(-+|none|null|not mentioned|n\/a)$/i.test(text)) return "";
  return text.slice(0, max);
}

export async function getLiveEthioSeedVarieties(cropName: string): Promise<{ varieties: { name: string; code: string }[]; fetchedAt: string }> {
  const aliases = cropAliases(cropName);
  if (!aliases.length) return { varieties: [], fetchedAt: new Date().toISOString() };
  const catalog = await loadCatalog();
  const matches = catalog.varieties.filter((item) => {
    const common = normalize(clean(item.variety_common_name));
    const scientific = normalize(clean(item.scientific_name));
    const registered = normalize(clean(item.registered_name));
    if (!common && !scientific && !registered) return false;
    if (/parental line|parent line|male parent|female parent/.test(`${common} ${registered}`)) return false;
    return aliases.some((alias) => {
      const key = normalize(alias);
      return common.startsWith(key) || scientific.startsWith(key) || registered.startsWith(key);
    });
  });
  const unique = new Map<string, { name: string; code: string }>();
  for (const item of matches) {
    const name = clean(item.registered_name || item.variety_common_name, 120);
    if (!name) continue;
    const code = clean(item.es_code, 40);
    const key = normalize(name) + "|" + normalize(code);
    if (!unique.has(key)) unique.set(key, { name, code });
  }
  return { varieties: Array.from(unique.values()).sort((a, b) => a.name.localeCompare(b.name)), fetchedAt: catalog.fetchedAt };
}

async function loadCatalog(): Promise<CatalogCache> {
  if (catalogCache && catalogCache.expiresAt > Date.now()) return catalogCache;
  if (catalogRequest) return catalogRequest;

  catalogRequest = (async () => {
    const response = await fetch(CATALOG_URL, {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(18_000),
    });
    if (!response.ok) throw new Error(`Ethio-Seed returned HTTP ${response.status}`);
    const payload: unknown = await response.json();
    if (!Array.isArray(payload)) throw new Error("Ethio-Seed returned an unexpected catalogue format");
    const varieties = payload as EthioSeedVariety[];
    const result = { varieties, fetchedAt: new Date().toISOString(), expiresAt: Date.now() + CACHE_TTL_MS };
    catalogCache = result;
    return result;
  })();

  try {
    return await catalogRequest;
  } finally {
    catalogRequest = null;
  }
}

function varietyCompleteness(item: EthioSeedVariety) {
  return [
    item.altitude, item.rainfall, item.soil_type, item.days_to_maturity,
    item.planting_date, item.seed_rate, item.adaptation_area,
    item.breeder_seed_maintainer, item.on_farm_yield_amount, item.crop_pest_reaction,
  ].filter((value) => clean(value)).length;
}

function formatVariety(item: EthioSeedVariety) {
  const fields: [string, unknown][] = [
    ["Registered name", item.registered_name || item.variety_common_name],
    ["ES code", item.es_code],
    ["Common name", item.variety_common_name],
    ["Release year", item.release_year],
    ["Adaptation", item.adaptation_area],
    ["Altitude (m)", item.altitude],
    ["Rainfall (mm)", item.rainfall],
    ["Soil", item.soil_type],
    ["Maturity (days)", item.days_to_maturity],
    ["Heading (days)", item.days_to_heading],
    ["Planting window", item.planting_date],
    ["Planting method", item.planting_method],
    ["Seed rate (kg/ha)", item.seed_rate],
    ["Purpose / release traits", item.released_for],
    ["Pest reaction", item.crop_pest_reaction],
    ["Maintainer", item.breeder_seed_maintainer],
    ["On-farm yield (quintals/ha)", item.on_farm_yield_amount],
    ["On-station yield (quintals/ha)", item.on_station_yield_amount],
    ["Source type", item.variety_source],
    ["Record last modified", item.date_modified],
  ];
  return fields.map(([label, value]) => {
    const text = clean(value);
    return text ? `${label}: ${text}` : "";
  }).filter(Boolean).join("; ");
}

export async function buildLiveEthioSeedContext(cropName: string): Promise<string> {
  const aliases = cropAliases(cropName);
  if (!aliases.length) {
    return "LIVE ETHIO-SEED LOOKUP: The selected crop could not be matched to a crop name for the official catalogue. Do not invent Ministry variety records.";
  }

  try {
    const catalog = await loadCatalog();
    const matches = catalog.varieties.filter((item) => {
      const common = normalize(clean(item.variety_common_name));
      const scientific = normalize(clean(item.scientific_name));
      const registered = normalize(clean(item.registered_name));
      if (!common && !scientific && !registered) return false;
      if (/parental line|parent line|male parent|female parent/.test(`${common} ${registered}`)) return false;
      return aliases.some((alias) => {
        const key = normalize(alias);
        return common.startsWith(key) || scientific.startsWith(key) || registered.startsWith(key);
      });
    });

    if (!matches.length) {
      return [
        "LIVE ETHIO-SEED LOOKUP SUCCEEDED but no variety records matched the selected crop.",
        `Selected crop: ${cropName}.`,
        `Checked: ${catalog.fetchedAt}.`,
        `Source: ${CATALOG_URL}`,
        "Do not substitute varieties from another crop. Say the Ministry catalogue did not return matching records.",
      ].join("\n");
    }

    const selected = [...matches]
      .sort((a, b) => varietyCompleteness(b) - varietyCompleteness(a) ||
        String(b.date_modified || "").localeCompare(String(a.date_modified || "")))
      .slice(0, 18);

    return [
      "LIVE ETHIO-SEED MINISTRY VARIETY CATALOGUE (official public API lookup succeeded):",
      `Selected crop: ${cropName}. Matching catalogue records: ${matches.length}. Records supplied below: ${selected.length}.`,
      `Fetched at: ${catalog.fetchedAt}. Source: ${CATALOG_URL}`,
      "These are live catalogue/registration records, NOT proof of seed stock, current local availability, or a nearby seller. The public API used here does not expose stock quantities or woreda-level availability. Never claim that seed is in stock or available locally based on this catalogue.",
      "Treat blank or '-' fields as unknown, not as zero. This source can contain malformed or inconsistent entries; ignore obvious data errors, especially implausible yield values, instead of repeating them as facts. Do not turn a registered variety into a recommendation automatically. Compare the supplied adaptation, altitude, rainfall, soil, maturity, planting and trial fields against this farm's actual conditions. If evidence is incomplete, state the uncertainty.",
      ...selected.map((item, index) => `${index + 1}. ${formatVariety(item)}`),
    ].join("\n");
  } catch (error) {
    const stale = catalogCache;
    if (stale?.varieties?.length) {
      const matches = stale.varieties.filter((item) => {
        const common = normalize(clean(item.variety_common_name));
        const scientific = normalize(clean(item.scientific_name));
        const registered = normalize(clean(item.registered_name));
        return aliases.some((alias) => {
          const key = normalize(alias);
          return common.startsWith(key) || scientific.startsWith(key) || registered.startsWith(key);
        });
      }).slice(0, 18);
      if (matches.length) {
        return [
          "LIVE ETHIO-SEED REFRESH FAILED; a previously fetched cached Ministry catalogue is being used and is NOT current live data.",
          `Selected crop: ${cropName}. Cache fetched at: ${stale.fetchedAt}.`,
          `Refresh error: ${error instanceof Error ? error.message : "Unknown error"}.`,
          "Do not claim current stock or local availability. Clearly tell the farmer this catalogue copy is cached, not freshly verified.",
          ...matches.map((item, index) => `${index + 1}. ${formatVariety(item)}`),
        ].join("\n");
      }
    }
    return [
      "LIVE ETHIO-SEED LOOKUP FAILED. Do not describe any variety as a current Ministry catalogue result.",
      `Selected crop: ${cropName}.`,
      `Reason: ${error instanceof Error ? error.message : "The official seed catalogue could not be reached"}.`,
      `Official source: ${CATALOG_PAGE_URL}`,
      "You may use other clearly identified, previously supplied research, but must say the live Ministry catalogue could not be checked. Do not claim seed stock or local availability.",
    ].join("\n");
  }
}


type EthioSeedStockRecord = {
  crop: string;
  category: string;
  seedClass: string;
  variety: string;
  unit: string;
  amount: number | null;
  sourceType: "Produced" | "Imported";
};

type StockCache = { records: EthioSeedStockRecord[]; fetchedAt: string; expiresAt: number };
let stockCache: StockCache | null = null;
let stockRequest: Promise<StockCache> | null = null;

const STOCK_PAGES = [
  { type: "Produced" as const, url: "https://ethioseed.moa.gov.et/seed-stock/Produced/" },
  { type: "Imported" as const, url: "https://ethioseed.moa.gov.et/seed-stock/Imported/" },
];
const STOCK_TTL_MS = 10 * 60 * 1000;

function decodeHtml(value: string): string {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/\s+/g, " ")
    .trim();
}

function parseStockPage(html: string, sourceType: "Produced" | "Imported"): EthioSeedStockRecord[] {
  const table = html.match(/<table\b[^>]*id=["']seed-variety-list["'][^>]*>([\s\S]*?)<\/table>/i)?.[1];
  if (!table) throw new Error(`Ethio-Seed ${sourceType.toLowerCase()} stock table was not found`);

  const rows = [...table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
  const records: EthioSeedStockRecord[] = [];
  for (const row of rows) {
    const cells = [...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((cell) => decodeHtml(cell[1]));
    if (cells.length < 6) continue;
    const [crop, category, seedClass, variety, unit, amountText] = cells;
    if (!crop || !variety || !seedClass) continue;
    const normalizedAmount = amountText.replace(/,/g, "").match(/-?\d+(?:\.\d+)?/);
    const amount = normalizedAmount ? Number(normalizedAmount[0]) : null;
    records.push({ crop, category, seedClass, variety, unit, amount: Number.isFinite(amount) ? amount : null, sourceType });
  }
  return records;
}

async function loadPublicStock(): Promise<StockCache> {
  if (stockCache && stockCache.expiresAt > Date.now()) return stockCache;
  if (stockRequest) return stockRequest;

  stockRequest = (async () => {
    const pages = await Promise.all(STOCK_PAGES.map(async ({ type, url }) => {
      const response = await fetch(url, {
        headers: { Accept: "text/html" },
        cache: "no-store",
        signal: AbortSignal.timeout(18_000),
      });
      if (!response.ok) throw new Error(`Ethio-Seed ${type.toLowerCase()} stock page returned HTTP ${response.status}`);
      return parseStockPage(await response.text(), type);
    }));
    const records = pages.flat();
    if (!records.length) throw new Error("Ethio-Seed returned no public stock rows");
    const result = { records, fetchedAt: new Date().toISOString(), expiresAt: Date.now() + STOCK_TTL_MS };
    stockCache = result;
    return result;
  })();

  try {
    return await stockRequest;
  } finally {
    stockRequest = null;
  }
}

export async function buildLiveEthioSeedStockContext(cropName: string): Promise<string> {
  try {
    const stock = await loadPublicStock();
    const aliases = cropAliases(cropName).map(normalize);
    const matches = stock.records.filter((record) => {
      const crop = normalize(record.crop);
      return aliases.some((alias) => crop.includes(alias) || alias.includes(crop));
    });
    const sourceList = STOCK_PAGES.map((page) => page.url).join(" ; ");

    if (!matches.length) {
      return [
        "LIVE ETHIO-SEED PUBLIC STOCK CHECK SUCCEEDED, but no current public stock rows matched the selected crop.",
        `Selected crop: ${cropName}. Checked at: ${stock.fetchedAt}.`,
        "This does not prove that no seed exists anywhere. It means the public current produced/imported stock pages returned no matching row for this crop.",
        `Sources: ${sourceList}`,
      ].join("\n");
    }

    const sorted = [...matches].sort((a, b) => {
      const aAmount = a.amount ?? -1;
      const bAmount = b.amount ?? -1;
      return bAmount - aAmount || a.variety.localeCompare(b.variety);
    });

    return [
      "LIVE ETHIO-SEED PUBLIC CURRENT STOCK CHECK (official Ministry pages fetched successfully):",
      `Selected crop: ${cropName}. Matching public rows: ${matches.length}. Checked at: ${stock.fetchedAt}.`,
      "These public pages show current-budget-year produced and imported stock by crop, variety, seed class and amount. They do NOT identify which producer holds each amount, the woreda/branch where it is held, retail price, or whether a farmer can buy it today. Do not describe these national/public rows as nearby or locally purchasable stock. A row with zero means the public page reports zero for that specific class/source row; missing rows do not prove nationwide unavailability.",
      `Sources: ${sourceList}`,
      ...sorted.slice(0, 40).map((record, index) =>
        `${index + 1}. ${record.variety}; crop: ${record.crop}; class: ${record.seedClass}; category: ${record.category}; source: ${record.sourceType}; reported stock: ${record.amount === null ? "not stated" : record.amount} ${record.unit}.`
      ),
    ].join("\n");
  } catch (error) {
    const stale = stockCache;
    if (stale?.records?.length) {
      const aliases = cropAliases(cropName).map(normalize);
      const matches = stale.records.filter((record) => {
        const crop = normalize(record.crop);
        return aliases.some((alias) => crop.includes(alias) || alias.includes(crop));
      });
      if (matches.length) {
        return [
          "LIVE ETHIO-SEED STOCK REFRESH FAILED. The following is a cached public stock snapshot, not a fresh check.",
          `Selected crop: ${cropName}. Cache fetched at: ${stale.fetchedAt}.`,
          "Do not claim this is today's stock or local availability. The public pages do not identify a seller or woreda-level stock location.",
          ...matches.slice(0, 40).map((record, index) =>
            `${index + 1}. ${record.variety}; class: ${record.seedClass}; source: ${record.sourceType}; reported stock: ${record.amount === null ? "not stated" : record.amount} ${record.unit}.`
          ),
        ].join("\n");
      }
    }
    return [
      "LIVE ETHIO-SEED PUBLIC STOCK CHECK FAILED. No current stock quantity has been verified for this request.",
      `Selected crop: ${cropName}. Reason: ${error instanceof Error ? error.message : "Public stock pages could not be reached"}.`,
      "Do not infer stock from the variety catalogue. Tell the farmer the Ministry stock pages could not be checked.",
    ].join("\n");
  }
}
