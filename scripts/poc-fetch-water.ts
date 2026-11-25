import fs from "node:fs";
import path from "node:path";

const ALPHA3_TO_NUMERIC: Record<string, string> = {
  AFG: "004", ALB: "008", DZA: "012", AGO: "024", ARG: "032",
  ARM: "051", AUS: "036", AUT: "040", AZE: "031", BHS: "044",
  BGD: "050", BLR: "112", BEL: "056", BLZ: "084", BEN: "204",
  BTN: "064", BOL: "068", BIH: "070", BWA: "072", BRA: "076",
  BRN: "096", BGR: "100", BFA: "854", BDI: "108", KHM: "116",
  CMR: "120", CAN: "124", CAF: "140", TCD: "148", CHL: "152",
  CHN: "156", COL: "170", COG: "178", COD: "180", CRI: "188",
  CIV: "384", HRV: "191", CUB: "192", CYP: "196", CZE: "203",
  DNK: "208", DJI: "262", DOM: "214", ECU: "218", EGY: "818",
  SLV: "222", GNQ: "226", ERI: "232", EST: "233", SWZ: "748",
  ETH: "231", FJI: "242", FIN: "246", FRA: "250", GAB: "266",
  GMB: "270", GEO: "268", DEU: "276", GHA: "288", GRC: "300",
  GRL: "304", GTM: "320", GIN: "324", GNB: "624", GUY: "328",
  HTI: "332", HND: "340", HUN: "348", ISL: "352", IND: "356",
  IDN: "360", IRN: "364", IRQ: "368", IRL: "372", ISR: "376",
  ITA: "380", JAM: "388", JPN: "392", JOR: "400", KAZ: "398",
  KEN: "404", PRK: "408", KOR: "410", KWT: "414", KGZ: "417",
  LAO: "418", LVA: "428", LBN: "422", LSO: "426", LBR: "430",
  LBY: "434", LTU: "440", LUX: "442", MDG: "450", MWI: "454",
  MYS: "458", MLI: "466", MRT: "478", MEX: "484", MDA: "498",
  MNG: "496", MNE: "499", MAR: "504", MOZ: "508", MMR: "104",
  NAM: "516", NPL: "524", NLD: "528", NCL: "540", NZL: "554",
  NIC: "558", NER: "562", NGA: "566", MKD: "807", NOR: "578",
  OMN: "512", PAK: "586", PSE: "275", PAN: "591", PNG: "598",
  PRY: "600", PER: "604", PHL: "608", POL: "616", PRT: "620",
  PRI: "630", QAT: "634", ROU: "642", RUS: "643", RWA: "646",
  SAU: "682", SEN: "686", SRB: "688", SLE: "694", SGP: "702",
  SVK: "703", SVN: "705", SLB: "090", SOM: "706", ZAF: "710",
  SSD: "728", ESP: "724", LKA: "144", SDN: "729", SUR: "740",
  SWE: "752", CHE: "756", SYR: "760", TWN: "158", TJK: "762",
  TZA: "834", THA: "764", TLS: "626", TGO: "768", TTO: "780",
  TUN: "788", TUR: "792", TKM: "795", UGA: "800", UKR: "804",
  ARE: "784", GBR: "826", USA: "840", URY: "858", UZB: "860",
  VUT: "548", VEN: "862", VNM: "704", ESH: "732", YEM: "887",
  ZMB: "894", ZWE: "716",
};

interface WorldBankEntry {
  countryiso3code: string;
  date: string;
  value: number | null;
}

type MetricType = "safely_managed" | "basic_access";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function classifyWaterAccess(pct: number, type: MetricType): 0 | 1 | 2 | 3 | 4 {
  if (type === "safely_managed") {
    if (pct >= 95) return 0;
    if (pct >= 85) return 1;
    if (pct >= 70) return 2;
    if (pct >= 50) return 3;
    return 4;
  }

  if (pct >= 98) return 1;
  if (pct >= 90) return 2;
  if (pct >= 75) return 3;
  return 4;
}

function computeTrend(
  latest: number,
  oldest: number | null,
): "improving" | "stable" | "worsening" {
  if (oldest === null) return "stable";
  const diff = latest - oldest;
  if (diff >= 1.5) return "improving";
  if (diff <= -1.0) return "worsening";
  return "stable";
}

async function fetchIndicatorSeries(
  indicatorCode: string,
  retries = 3,
) {
  const url = `https://api.worldbank.org/v2/country/all/indicator/${indicatorCode}?format=json&per_page=2500&mrv=6`;

  for (let attempt = 1; attempt <= retries; attempt++) {
    const response = await fetch(url, {
      headers: {
        "User-Agent": "world-causes-poc/1.0 (water-ingestion)",
        Accept: "application/json",
      },
    });

    if (response.status === 429 || response.status >= 500) {
      await sleep(attempt * 2000);
      continue;
    }

    if (!response.ok) {
      throw new Error(`Erro HTTP ${response.status} ao consultar ${indicatorCode}`);
    }

    const payload = (await response.json()) as [unknown, WorldBankEntry[]];
    const rows = payload[1] ?? [];

    const grouped = new Map<string, WorldBankEntry[]>();
    for (const row of rows) {
      if (!ALPHA3_TO_NUMERIC[row.countryiso3code] || row.value === null) continue;
      const list = grouped.get(row.countryiso3code) ?? [];
      list.push(row);
      grouped.set(row.countryiso3code, list);
    }

    for (const list of grouped.values()) {
      list.sort((a, b) => Number(b.date) - Number(a.date));
    }

    return grouped;
  }

  throw new Error(`Falha ao consultar ${indicatorCode} após ${retries} tentativas`);
}

function formatPctPt(val: number): string {
  return `${val.toFixed(1).replace(".", ",")}%`;
}

function formatPctEn(val: number): string {
  return `${val.toFixed(1)}%`;
}

async function runWaterFetch() {
  console.time("Tempo total de fetch + processamento");
  console.log("Buscando indicadores JMP & FAO de Água Limpa (sequencial para evitar HTTP 429)...");

  const safeMap = await fetchIndicatorSeries("SH.H2O.SMDW.ZS");
  await sleep(650);
  const basicMap = await fetchIndicatorSeries("SH.H2O.BASW.ZS");
  await sleep(650);
  const ruralMap = await fetchIndicatorSeries("SH.H2O.BASW.RU.ZS");
  await sleep(650);
  const urbanMap = await fetchIndicatorSeries("SH.H2O.BASW.UR.ZS");
  await sleep(650);
  const sanitationSafeMap = await fetchIndicatorSeries("SH.STA.SMSS.ZS"); // Com tratamento
  await sleep(650);
  const sanitationBasicMap = await fetchIndicatorSeries("SH.STA.BASS.ZS"); // Fallback básico
  await sleep(650);
  const stressMap = await fetchIndicatorSeries("ER.H2O.FWST.ZS");

  const ptCountries: Record<string, unknown> = {};
  const enCountries: Record<string, unknown> = {};

  let safeCount = 0;
  let fallbackCount = 0;

  for (const [iso3, isoNumeric] of Object.entries(ALPHA3_TO_NUMERIC)) {
    const safeSeries = safeMap.get(iso3);
    const basicSeries = basicMap.get(iso3);

    const activeSeries = safeSeries?.length ? safeSeries : basicSeries;
    if (!activeSeries?.length) continue;

    const metricType: MetricType = safeSeries?.length
      ? "safely_managed"
      : "basic_access";

    if (metricType === "safely_managed") safeCount += 1;
    else fallbackCount += 1;

    const latest = activeSeries[0]!;
    const oldest = activeSeries[activeSeries.length - 1] ?? null;

    const pct = Number(latest.value!.toFixed(1));
    const level = classifyWaterAccess(pct, metricType);
    const trend = computeTrend(pct, oldest?.value ?? null);
    const year = Number(latest.date);

    // Extrai valores mais recentes dos 3 indicadores complementares
   // Extrai valores mais recentes dos 3 indicadores complementares
   const ruralLatest = ruralMap.get(iso3)?.[0];
   const urbanLatest = urbanMap.get(iso3)?.[0];
   const sanitationSafeLatest = sanitationSafeMap.get(iso3)?.[0];
   const sanitationBasicLatest = sanitationBasicMap.get(iso3)?.[0];
   const sanitationLatest = sanitationSafeLatest ?? sanitationBasicLatest;
   const isSanitationSafe = Boolean(sanitationSafeLatest);
   const stressLatest = stressMap.get(iso3)?.[0];

   const ruralUrbanPt =
     ruralLatest && urbanLatest
       ? `${formatPctPt(ruralLatest.value!)} / ${formatPctPt(urbanLatest.value!)}`
       : ruralLatest
         ? `${formatPctPt(ruralLatest.value!)} (rural)`
         : "—";

   const ruralUrbanEn =
     ruralLatest && urbanLatest
       ? `${formatPctEn(ruralLatest.value!)} / ${formatPctEn(urbanLatest.value!)}`
       : ruralLatest
         ? `${formatPctEn(ruralLatest.value!)} (rural)`
         : "—";

   const metricsPt = [
     {
       label: "Rural vs. Urbana",
       value: ruralUrbanPt,
       source: `JMP (${ruralLatest?.date ?? urbanLatest?.date ?? year})`,
     },
     {
       label: isSanitationSafe ? "Saneamento seguro" : "Saneamento básico",
       value: sanitationLatest ? formatPctPt(sanitationLatest.value!) : "—",
       source: `JMP (${sanitationLatest?.date ?? year})`,
     },
     {
       label: "Estresse hídrico",
       value: stressLatest ? formatPctPt(stressLatest.value!) : "—",
       source: `FAO (${stressLatest?.date ?? year})`,
     },
   ];

   const metricsEn = [
     {
       label: "Rural vs. Urban",
       value: ruralUrbanEn,
       source: `JMP (${ruralLatest?.date ?? urbanLatest?.date ?? year})`,
     },
     {
       label: isSanitationSafe ? "Safe sanitation" : "Basic sanitation",
       value: sanitationLatest ? formatPctEn(sanitationLatest.value!) : "—",
       source: `JMP (${sanitationLatest?.date ?? year})`,
     },
     {
       label: "Water stress",
       value: stressLatest ? formatPctEn(stressLatest.value!) : "—",
       source: `FAO (${stressLatest?.date ?? year})`,
     },
   ];

    const headlinePt =
      metricType === "safely_managed"
        ? `${formatPctPt(pct)} com água gerenciada com segurança (${year})`
        : `${formatPctPt(pct)} com acesso básico à água potável (${year})`;

    const headlineEn =
      metricType === "safely_managed"
        ? `${formatPctEn(pct)} with safely managed drinking water (${year})`
        : `${formatPctEn(pct)} with at least basic drinking water (${year})`;

    ptCountries[isoNumeric] = {
      level,
      rawValue: pct,
      metricType,
      year,
      trend,
      isTrending: level === 4 && trend === "worsening",
      headlineMetric: headlinePt,
      metrics: metricsPt,
    };

    enCountries[isoNumeric] = {
      level,
      rawValue: pct,
      metricType,
      year,
      trend,
      isTrending: level === 4 && trend === "worsening",
      headlineMetric: headlineEn,
      metrics: metricsEn,
    };
  }

  const outDir = path.resolve("public/data/causes");
  fs.mkdirSync(outDir, { recursive: true });

  fs.writeFileSync(
    path.join(outDir, "clean-water.pt.json"),
    JSON.stringify(
      {
        causeId: "clean-water",
        source: "WHO / UNICEF JMP & FAO (World Bank API)",
        countries: ptCountries,
      },
      null,
      2,
    ),
  );

  fs.writeFileSync(
    path.join(outDir, "clean-water.en.json"),
    JSON.stringify(
      {
        causeId: "clean-water",
        source: "WHO / UNICEF JMP & FAO (World Bank API)",
        countries: enCountries,
      },
      null,
      2,
    ),
  );

  console.timeEnd("Tempo total de fetch + processamento");
  console.log(
    `Total mapeado: ${safeCount + fallbackCount} países (${safeCount} água segura + ${fallbackCount} acesso básico)`,
  );
  console.log("Brasil (076):", ptCountries["076"]);
  console.log("Peru (604):", ptCountries["604"]);
  console.log("México (484):", ptCountries["484"]);
}

runWaterFetch().catch(console.error);