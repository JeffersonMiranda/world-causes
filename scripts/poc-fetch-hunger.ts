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

type HungerMetricType = "undernourishment" | "food_insecurity";

function classifyHunger(pct: number, type: HungerMetricType): 0 | 1 | 2 | 3 | 4 {
  if (type === "undernourishment") {
    if (pct <= 2.5) return 0; // Ótimo (piso mínimo FAO < 2.5%)
    if (pct <= 5.0) return 1; // Bom
    if (pct <= 12.0) return 2; // Atenção
    if (pct <= 22.0) return 3; // Elevado
    return 4;                  // Crítico
  }

  // Fallback: insegurança alimentar moderada ou severa tende a ser numericamente maior
  if (pct <= 8.0) return 0;
  if (pct <= 18.0) return 1;
  if (pct <= 35.0) return 2;
  if (pct <= 55.0) return 3;
  return 4;
}

// Em fome, queda no percentual = melhoria ("improving"); alta = agravamento ("worsening")
function computeHungerTrend(
  latest: number,
  oldest: number | null,
): "improving" | "stable" | "worsening" {
  if (oldest === null) return "stable";
  const diff = latest - oldest;
  if (diff <= -0.8) return "improving";
  if (diff >= 0.8) return "worsening";
  return "stable";
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchIndicatorSeries(
  indicatorCode: string,
  retries = 3,
) {
  const url = `https://api.worldbank.org/v2/country/all/indicator/${indicatorCode}?format=json&per_page=2500&mrv=6`;

  for (let attempt = 1; attempt <= retries; attempt++) {
    const response = await fetch(url, {
      headers: {
        "User-Agent": "world-causes-poc/1.0 (data-ingestion-script)",
        Accept: "application/json",
      },
    });

    if (response.status === 429 || response.status >= 500) {
      const waitMs = attempt * 2000;
      console.warn(
        `HTTP ${response.status} em ${indicatorCode}. Aguardando ${waitMs}ms antes de tentar novamente (${attempt}/${retries})...`,
      );
      await sleep(waitMs);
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

  throw new Error(`Falha ao consultar ${indicatorCode} após ${retries} tentativas (HTTP 429)`);
}

async function runHungerFetch() {
  console.time("Tempo total de fetch + processamento");
  console.log("Buscando indicadores FAO de Subnutrição e Insegurança Alimentar...");

  // Execução sequencial com pausa para evitar rate limit (HTTP 429)
  const undernourishMap = await fetchIndicatorSeries("SN.ITK.DEFC.ZS");
  
  await sleep(800);
  
  const insecurityMap = await fetchIndicatorSeries("SN.ITK.MSFI.ZS");
  const ptCountries: Record<string, unknown> = {};
  const enCountries: Record<string, unknown> = {};

  let primaryCount = 0;
  let fallbackCount = 0;

  for (const [iso3, isoNumeric] of Object.entries(ALPHA3_TO_NUMERIC)) {
    const primarySeries = undernourishMap.get(iso3);
    const fallbackSeries = insecurityMap.get(iso3);

    const activeSeries = primarySeries?.length ? primarySeries : fallbackSeries;
    if (!activeSeries?.length) continue;

    const metricType: HungerMetricType = primarySeries?.length
      ? "undernourishment"
      : "food_insecurity";

    if (metricType === "undernourishment") primaryCount += 1;
    else fallbackCount += 1;

    const latest = activeSeries[0]!;
    const oldest = activeSeries[activeSeries.length - 1] ?? null;

    const pct = Number(latest.value!.toFixed(1));
    const level = classifyHunger(pct, metricType);
    const trend = computeHungerTrend(pct, oldest?.value ?? null);
    const year = Number(latest.date);
    const pctPt = pct.toString().replace(".", ",");

    const isFaoFloor = metricType === "undernourishment" && pct <= 2.5;

    const headlinePt =
      metricType === "undernourishment"
        ? isFaoFloor
          ? `<2,5% da população em subnutrição (${year})`
          : `${pctPt}% da população em subnutrição (${year})`
        : `${pctPt}% em insegurança alimentar moderada ou grave (${year})`;

    const headlineEn =
      metricType === "undernourishment"
        ? isFaoFloor
          ? `<2.5% of population undernourished (${year})`
          : `${pct}% of population undernourished (${year})`
        : `${pct}% facing moderate or severe food insecurity (${year})`;

    ptCountries[isoNumeric] = {
      level,
      rawValue: pct,
      metricType,
      year,
      trend,
      isTrending: level >= 3 && trend === "worsening",
      headlineMetric: headlinePt,
    };

    enCountries[isoNumeric] = {
      level,
      rawValue: pct,
      metricType,
      year,
      trend,
      isTrending: level >= 3 && trend === "worsening",
      headlineMetric: headlineEn,
    };
  }

  const outDir = path.resolve("public/data/causes");
  fs.mkdirSync(outDir, { recursive: true });

  fs.writeFileSync(
    path.join(outDir, "zero-hunger.pt.json"),
    JSON.stringify(
      {
        causeId: "zero-hunger",
        source: "FAO / World Bank API",
        countries: ptCountries,
      },
      null,
      2,
    ),
  );

  fs.writeFileSync(
    path.join(outDir, "zero-hunger.en.json"),
    JSON.stringify(
      {
        causeId: "zero-hunger",
        source: "FAO / World Bank API",
        countries: enCountries,
      },
      null,
      2,
    ),
  );

  console.timeEnd("Tempo total de fetch + processamento");
  console.log(
    `Total mapeado: ${primaryCount + fallbackCount} países (${primaryCount} subnutrição + ${fallbackCount} insegurança alimentar)`,
  );
  console.log("Brasil (076):", ptCountries["076"]);
  console.log("Haiti (332):", ptCountries["332"]);
  console.log("Madagascar (450):", ptCountries["450"]);
}

runHungerFetch().catch(console.error);