import test from "node:test";
import assert from "node:assert/strict";
import { buildFarmAlerts } from "../src/lib/farm-alerts.ts";
import { buildCropVarietyContext, VARIETY_DECISION_INSTRUCTION } from "../src/lib/crop-variety-context.ts";
import { buildLiveEthioSeedContext, buildLiveEthioSeedStockContext, getLiveEthioSeedVarieties } from "../src/lib/ethio-seed.ts";
import {
  QONNA_CAPABILITIES,
  buildQonnaAboutContext,
  isQonnaCropPlanRequest,
  isQonnaWeatherQuestion,
  resolveQonnaCapability,
} from "../src/lib/qonna-capabilities.ts";

test("weather questions are recognized in all supported languages", () => {
  const cases = [
    "How is the weather in my location?",
    "Will it rain tomorrow?",
    "What is the temperature today?",
    "የአየር ሁኔታ እንዴት ነው?",
    "ነገ ዝናብ ይዘንባል?",
    "Haala qilleensaa naannoo koo akkam?",
    "Roobni boru ni jiraa?",
  ];
  for (const question of cases) {
    assert.equal(isQonnaWeatherQuestion(question), true, question);
    assert.equal(resolveQonnaCapability(question), "weather", question);
  }
});

test("explicit app navigation resolves to the correct feature", () => {
  const cases = new Map([
    ["Open farm location", "farm-location"],
    ["Where do I set my farm location?", "farm-location"],
    ["Open my farm profile", "farm-profile"],
    ["Show me the crop planner", "crop-planner"],
    ["How do I upload a leaf photo?", "leaf-photo"],
    ["የእርሻ ቦታ ክፈት", "farm-location"],
    ["Bakka qonnaa bani", "farm-location"],
  ]);
  for (const [question, expected] of cases) {
    assert.equal(resolveQonnaCapability(question), expected, question);
  }
});

test("greetings and ordinary follow-up questions are not classified as crop-plan requests", () => {
  for (const message of ["Hi", "Hello", "ሰላም", "snt gize nw marsew?", "How long does plowing take?"]) {
    assert.equal(isQonnaCropPlanRequest(message), false, message);
  }
});

test("crop plan prompts containing forecast and rainfall context are not hijacked by weather routing", () => {
  const prompt = "Create a practical Kiremt season plan for Teff. Farm area: daleti. Exact selected farm coordinates: 8.904701896066086, 38.64264928415128. Current crop stage: Preparing land. Use the farm intelligence, local agriculture, soil context, rainfall history and forecast already supplied with this message. Base every recommendation on the available local evidence. Explain the next actions in simple English language. What should I do next?";
  assert.equal(isQonnaCropPlanRequest(prompt), true);
  assert.equal(isQonnaWeatherQuestion(prompt), false);
  assert.equal(resolveQonnaCapability(prompt), null);
});

test("ordinary agricultural questions are not hijacked by navigation", () => {
  const cases = [
    "Why are my teff leaves turning yellow?",
    "What should I do before planting maize?",
    "Can QONNA help me understand my soil?",
    "Tell me about crop rotation.",
  ];
  for (const question of cases) assert.equal(resolveQonnaCapability(question), null, question);
});

test("the capability directory and product context describe current limits", () => {
  assert.deepEqual(QONNA_CAPABILITIES.map((item) => item.id), [
    "weather", "farm-location", "farm-profile", "crop-planner", "leaf-photo",
  ]);
  const context = buildQonnaAboutContext();
  for (const phrase of [
    "voice-first agricultural assistant",
    "English, Amharic and Afaan Oromoo",
    "seven-day forecast",
    "not a confirmed diagnosis",
    "not automatically synced",
    "Feature-phone IVR",
    "future goals",
  ]) assert.ok(context.includes(phrase), `Missing product truth: ${phrase}`);
});

test("farm alerts detect heavy rain, dry spells, heat and possible disease conditions", () => {
  const forecast = [
    { date: "2026-12-26", high: 36, low: 22, rain: 90, precipitation: 34, humidity: 85, et0: 5, code: 63 },
    { date: "2026-12-27", high: 29, low: 18, rain: 10, precipitation: 2, humidity: 84, et0: 4, code: 0 },
    { date: "2026-12-28", high: 29, low: 18, rain: 10, precipitation: 2, humidity: 83, et0: 4, code: 0 },
    { date: "2026-12-29", high: 29, low: 18, rain: 10, precipitation: 2, humidity: 82, et0: 4, code: 0 },
    { date: "2026-12-30", high: 29, low: 18, rain: 10, precipitation: 2, humidity: 82, et0: 4, code: 0 },
    { date: "2026-12-31", high: 29, low: 18, rain: 10, precipitation: 2, humidity: 81, et0: 4, code: 0 },
    { date: "2027-01-01", high: 29, low: 18, rain: 10, precipitation: 2, humidity: 81, et0: 4, code: 0 },
  ];
  const alerts = buildFarmAlerts({ weather: { forecast }, farmProfile: { crop: "Maize" }, planStage: "Growing crop", planSeason: "Kiremt", dismissedIds: [], language: "English" });
  assert.ok(alerts.some((alert) => alert.id.startsWith("heavy-rain-")));
  const dryAlerts = buildFarmAlerts({ weather: { forecast: Array.from({ length: 5 }, (_, index) => ({ date: "2026-12-" + String(26 + index).padStart(2, "0"), high: 28, low: 17, rain: 5, precipitation: 0, humidity: 40, code: 0 })) }, farmProfile: null, planStage: "", planSeason: "", dismissedIds: [], language: "English" });
  assert.ok(dryAlerts.some((alert) => alert.id.startsWith("dry-spell-")));
  assert.ok(alerts.some((alert) => alert.id.startsWith("heat-")));
  assert.ok(alerts.some((alert) => alert.id.startsWith("fungal-risk-")));
  assert.ok(alerts.some((alert) => alert.id.startsWith("crop-stage-")));
});

test("farm alert dismissals suppress only the matching alert", () => {
  const forecast = [{ date: "2026-12-26", high: 37, low: 21, rain: 5, precipitation: 0, humidity: 40, et0: 5, code: 0 }];
  const alerts = buildFarmAlerts({ weather: { forecast }, farmProfile: { crop: "Teff" }, planStage: "Near harvest", planSeason: "Bega", dismissedIds: ["heat-2026-12-26"], language: "English" });
  assert.equal(alerts.some((alert) => alert.id === "heat-2026-12-26"), false);
  assert.ok(alerts.some((alert) => alert.id.startsWith("crop-stage-")));
});

test("teff variety context provides sourced candidates and guards against dry-season rainfed planting", () => {
  const context = buildCropVarietyContext("Teff", "Create a Bega season plan");
  assert.match(context, /Bishoftu/);
  assert.match(context, /Dagim/);
  assert.match(context, /Tsedey/);
  assert.match(context, /Bega/);
  assert.match(context, /irrigation/i);
  assert.match(context, /Do not claim a variety is the best/);
});

test("crop plan instructions require a full farm-specific plan, not only a variety comparison", () => {
  assert.match(VARIETY_DECISION_INSTRUCTION, /one clear recommendation/i);
  assert.match(VARIETY_DECISION_INSTRUCTION, /why it fits THIS farm/i);
  assert.match(VARIETY_DECISION_INSTRUCTION, /second-place option/i);
  assert.match(VARIETY_DECISION_INSTRUCTION, /provisional/i);
  assert.match(VARIETY_DECISION_INSTRUCTION, /single question/i);
  assert.match(VARIETY_DECISION_INSTRUCTION, /450-650 words/i);
  assert.match(VARIETY_DECISION_INSTRUCTION, /land-preparation actions/i);
  assert.match(VARIETY_DECISION_INSTRUCTION, /soil fertility and nutrients/i);
  assert.match(VARIETY_DECISION_INSTRUCTION, /water and weather plan/i);
  assert.match(VARIETY_DECISION_INSTRUCTION, /weed, pest and disease management/i);
  assert.match(VARIETY_DECISION_INSTRUCTION, /harvest and storage/i);
  assert.match(VARIETY_DECISION_INSTRUCTION, /immediate checklist/i);
});

test("maize variety context compares Ethiopian candidates and guards against unsupported input rates", () => {
  const context = buildCropVarietyContext("Maize", "Create a Kiremt crop plan");
  assert.match(context, /BH546/);
  assert.match(context, /MH140/);
  assert.match(context, /MH141/);
  assert.match(context, /MH142B/);
  assert.match(context, /1,000-1,750 m/);
  assert.match(context, /1,650-2,400 m/);
  assert.match(context, /Do not treat a 30-day rainfall total as annual rainfall/);
  assert.match(context, /Do not infer soil type from pH alone/);
  assert.match(context, /Never default to 'choose improved maize seed suitable for your area'/);
  assert.match(context, /Do not copy a fertilizer rate/);
  assert.equal(buildCropVarietyContext("Wheat", "Create a crop plan"), "");
});

test("live Ethio-Seed lookup filters the official catalogue by crop and marks stock as unverified", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = "";
  globalThis.fetch = async (input) => {
    requestedUrl = String(input);
    return new Response(JSON.stringify([
      {
        id: 901,
        registered_name: "Bishoftu",
        variety_common_name: "Tef - Bishoftu",
        scientific_name: "Eragrostis tef - Bishoftu",
        altitude: "1700-2500",
        rainfall: "700-1200",
        soil_type: "Vertisols",
        days_to_maturity: "95-110",
        breeder_seed_maintainer: "EIAR",
        date_modified: "2026-05-19T07:00:00.000Z",
      },
      {
        id: 902,
        registered_name: "Maize Example",
        variety_common_name: "Maize - Example",
        scientific_name: "Zea mays",
      },
    ]), { status: 200, headers: { "Content-Type": "application/json" } });
  };

  try {
    const context = await buildLiveEthioSeedContext("Teff");
    assert.equal(requestedUrl, "https://ethioseed.moa.gov.et/api/v1/varieties-catalog");
    assert.match(context, /LIVE ETHIO-SEED MINISTRY VARIETY CATALOGUE/);
    assert.match(context, /Bishoftu/);
    assert.doesNotMatch(context, /Maize Example/);
    assert.match(context, /NOT proof of seed stock/);
    assert.match(context, /1700-2500/);
    const varieties = await getLiveEthioSeedVarieties("Teff");
    assert.equal(varieties.varieties.length, 1);
    assert.deepEqual(varieties.varieties[0], { name: "Bishoftu", code: "" });
    assert.ok(varieties.fetchedAt);

    const maizeContext = await buildLiveEthioSeedContext("Maize");
    assert.match(maizeContext, /Maize Example/);
    assert.doesNotMatch(maizeContext, /Bishoftu/);
    const maizeVarieties = await getLiveEthioSeedVarieties("Maize");
    assert.deepEqual(maizeVarieties.varieties, [{ name: "Maize Example", code: "" }]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test("public Ethio-Seed stock lookup returns produced/imported quantities without claiming local availability", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (input) => {
    const url = String(input);
    requests.push(url);
    const source = url.includes("/Produced/") ? "Produced" : "Imported";
    const amount = source === "Produced" ? "731.0" : "125.5";
    const html = `
      <table id="seed-variety-list">
        <thead><tr><th>Crop</th><th>Category</th><th>Class</th><th>Variety</th><th>Unit</th><th>Total Stock</th></tr></thead>
        <tbody>
          <tr><td>Teff (Eragrostis tef)</td><td>Cereal Crops</td><td>Certified (C1)</td><td>Bishoftu</td><td>qt</td><td>${amount}</td></tr>
          <tr><td>Maize (Zea mays)</td><td>Cereal Crops</td><td>Basic</td><td>BH-540</td><td>qt</td><td>999</td></tr>
        </tbody>
      </table>`;
    return new Response(html, { status: 200, headers: { "Content-Type": "text/html" } });
  };

  try {
    const context = await buildLiveEthioSeedStockContext("Teff");
    assert.equal(requests.length, 2);
    assert.match(context, /LIVE ETHIO-SEED PUBLIC CURRENT STOCK CHECK/);
    assert.match(context, /Bishoftu/);
    assert.match(context, /731 qt/);
    assert.match(context, /125\.5 qt/);
    assert.doesNotMatch(context, /BH-540/);
    assert.match(context, /do NOT identify which producer holds each amount/i);
    assert.match(context, /do not describe these national\/public rows as nearby/i);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
