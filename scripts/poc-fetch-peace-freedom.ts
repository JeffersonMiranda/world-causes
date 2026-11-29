import fs from "node:fs";
import path from "node:path";

interface CountrySeries {
  latest: number;
  latestYear: number;
  previous: number | null;
}

interface CauseMetricItem {
  label: string;
  value: string;
  source: string;
}

interface CountryCauseRecord {
  level: 0 | 1 | 2 | 3 | 4;
  trend: "improving" | "stable" | "worsening";
  headlineMetric: string;
  metrics: CauseMetricItem[];
}

interface CauseSummaryPayload {
  causeId: string;
  locale: "pt" | "en";
  updatedAt: string;
  countries: Record<string, CountryCauseRecord>;
}

const OUTPUT_DIR = path.resolve(process.cwd(), "public/data/causes");
const CAUSE_ID = "peace-freedom";

const OWID_ENDPOINTS = {
  humanRights:
    "https://ourworldindata.org/grapher/human-rights-index-vdem.csv?v=1&csvType=full&useColumnShortNames=true",
  democracy:
    "https://ourworldindata.org/grapher/liberal-democracy-index.csv?v=1&csvType=full&useColumnShortNames=true",
  regime:
    "https://ourworldindata.org/grapher/political-regime.csv?v=1&csvType=full&useColumnShortNames=true",
  homicides:
    "https://ourworldindata.org/grapher/homicide-rate-unodc.csv?v=1&csvType=full&useColumnShortNames=true",
} as const;

const REGIME_LABELS: Record<number, { pt: string; en: string }> = {
  0: { pt: "Autocracia fechada", en: "Closed autocracy" },
  1: { pt: "Autocracia eleitoral", en: "Electoral autocracy" },
  2: { pt: "Democracia eleitoral", en: "Electoral democracy" },
  3: { pt: "Democracia liberal", en: "Liberal democracy" },
};

const ISO3_TO_NUMERIC: Record<string, string> = {
  AFG: "004",
  AGO: "024",
  ALB: "008",
  ARE: "784",
  ARG: "032",
  ARM: "051",
  AUS: "036",
  AUT: "040",
  AZE: "031",
  BDI: "108",
  BEL: "056",
  BEN: "204",
  BFA: "854",
  BGD: "050",
  BGR: "100",
  BHR: "048",
  BHS: "044",
  BIH: "070",
  BLR: "112",
  BLZ: "084",
  BOL: "068",
  BRA: "076",
  BRN: "096",
  BTN: "064",
  BWA: "072",
  CAF: "140",
  CAN: "124",
  CHE: "756",
  CHL: "152",
  CHN: "156",
  CIV: "384",
  CMR: "120",
  COD: "180",
  COG: "178",
  COL: "170",
  COM: "174",
  CPV: "132",
  CRI: "188",
  CUB: "192",
  CYP: "196",
  CZE: "203",
  DEU: "276",
  DJI: "262",
  DNK: "208",
  DOM: "214",
  DZA: "012",
  ECU: "218",
  EGY: "818",
  ERI: "232",
  ESP: "724",
  EST: "233",
  ETH: "231",
  FIN: "246",
  FJI: "242",
  FRA: "250",
  GAB: "266",
  GBR: "826",
  GEO: "268",
  GHA: "288",
  GIN: "324",
  GMB: "270",
  GNB: "624",
  GNQ: "226",
  GRC: "300",
  GTM: "320",
  GUY: "328",
  HND: "340",
  HRV: "191",
  HTI: "332",
  HUN: "348",
  IDN: "360",
  IND: "356",
  IRL: "372",
  IRN: "364",
  IRQ: "368",
  ISL: "352",
  ISR: "376",
  ITA: "380",
  JAM: "388",
  JOR: "400",
  JPN: "392",
  KAZ: "398",
  KEN: "404",
  KGZ: "417",
  KHM: "116",
  KOR: "410",
  KWT: "414",
  LAO: "418",
  LBN: "422",
  LBR: "430",
  LBY: "434",
  LKA: "144",
  LSO: "426",
  LTU: "440",
  LUX: "442",
  LVA: "428",
  MAR: "504",
  MDA: "498",
  MDG: "450",
  MDV: "462",
  MEX: "484",
  MKD: "807",
  MLI: "466",
  MLT: "470",
  MMR: "104",
  MNE: "499",
  MNG: "496",
  MOZ: "508",
  MRT: "478",
  MUS: "480",
  MWI: "454",
  MYS: "458",
  NAM: "516",
  NER: "562",
  NGA: "566",
  NIC: "558",
  NLD: "528",
  NOR: "578",
  NPL: "524",
  NZL: "554",
  OMN: "512",
  PAK: "586",
  PAN: "591",
  PER: "604",
  PHL: "608",
  PNG: "598",
  POL: "616",
  PRI: "630",
  PRK: "408",
  PRT: "620",
  PRY: "600",
  PSE: "275",
  QAT: "634",
  ROU: "642",
  RUS: "643",
  RWA: "646",
  SAU: "682",
  SDN: "729",
  SEN: "686",
  SGP: "702",
  SLB: "090",
  SLE: "694",
  SLV: "222",
  SOM: "706",
  SRB: "688",
  SSD: "728",
  STP: "678",
  SUR: "740",
  SVK: "703",
  SVN: "705",
  SWE: "752",
  SWZ: "748",
  SYR: "760",
  TCD: "148",
  TGO: "768",
  THA: "764",
  TJK: "762",
  TKM: "795",
  TLS: "626",
  TTO: "780",
  TUN: "788",
  TUR: "792",
  TWN: "158",
  TZA: "834",
  UGA: "800",
  UKR: "804",
  URY: "858",
  USA: "840",
  UZB: "860",
  VEN: "862",
  VNM: "704",
  VUT: "548",
  YEM: "887",
  ZAF: "710",
  ZMB: "894",
  ZWE: "716",
};

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

async function fetchOwidCsv(url: string, scaleToPercent: boolean) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`OWID HTTP error (${url}): ${response.status}`);
  }

  const csvText = await response.text();
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    throw new Error(`Empty CSV returned from ${url}`);
  }

  const grouped = new Map<string, { year: number; value: number }[]>();

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    const cols = parseCsvLine(line);
    const iso3 = (cols[1] ?? "").toUpperCase();
    const numericId = ISO3_TO_NUMERIC[iso3];
    if (!numericId) continue;

    const year = Number.parseInt(cols[2] ?? "", 10);
    const rawVal = Number.parseFloat(cols[3] ?? "");
    if (Number.isNaN(year) || Number.isNaN(rawVal) || year < 2015) continue;

    const value = scaleToPercent
      ? Math.min(100, Math.max(0, rawVal * 100))
      : rawVal;

    const list = grouped.get(numericId) ?? [];
    list.push({ year, value });
    grouped.set(numericId, list);
  }

  const result = new Map<string, CountrySeries>();
  for (const [numericId, list] of grouped.entries()) {
    list.sort((a, b) => b.year - a.year);
    const latest = list[0];
    if (!latest) continue;
    const previous =
      list.find((item) => item.year <= latest.year - 3) ?? list[1] ?? null;

    result.set(numericId, {
      latest: latest.value,
      latestYear: latest.year,
      previous: previous ? previous.value : null,
    });
  }

  return result;
}

function classifyLevel(score: number): 0 | 1 | 2 | 3 | 4 {
  if (score >= 82) return 0;
  if (score >= 65) return 1;
  if (score >= 46) return 2;
  if (score >= 28) return 3;
  return 4;
}

function computeTrend(
  current: number,
  previous: number | null,
): "improving" | "stable" | "worsening" {
  if (previous === null) return "stable";
  const diff = current - previous;
  if (diff >= 2.5) return "improving";
  if (diff <= -2.5) return "worsening";
  return "stable";
}

function formatNumber(
  value: number,
  decimals: number,
  locale: "pt" | "en",
): string {
  const fixed = value.toFixed(decimals);
  return locale === "pt" ? fixed.replace(".", ",") : fixed;
}

async function run() {
  console.log("Fetching Peace & Freedom datasets from Our World in Data...");

  const [humanRightsMap, democracyMap, regimeMap, homicidesMap] =
    await Promise.all([
      fetchOwidCsv(OWID_ENDPOINTS.humanRights, true),
      fetchOwidCsv(OWID_ENDPOINTS.democracy, true),
      fetchOwidCsv(OWID_ENDPOINTS.regime, false),
      fetchOwidCsv(OWID_ENDPOINTS.homicides, false),
    ]);

  console.log(
    `  -> Mapped: Human Rights (${humanRightsMap.size}), Democracy (${democracyMap.size}), Regime (${regimeMap.size}), Homicides (${homicidesMap.size})`,
  );

  const ptCountries: Record<string, CountryCauseRecord> = {};
  const enCountries: Record<string, CountryCauseRecord> = {};

  for (const [numericId, humanRights] of humanRightsMap.entries()) {
    const democracy = democracyMap.get(numericId);
    const regime = regimeMap.get(numericId);
    const homicides = homicidesMap.get(numericId);

    const civilRightsScore = humanRights.latest;

    // Cor do mapa considera direitos civis + penalização leve se houver violência letal alta
    const homicidePenalty = homicides
      ? Math.min(18, Math.max(0, (homicides.latest - 4) * 0.4))
      : 0;
    const mapScore = Math.min(
      100,
      Math.max(0, civilRightsScore - homicidePenalty),
    );

    const level = classifyLevel(mapScore);
    const trend = computeTrend(civilRightsScore, humanRights.previous);

    const headlinePt = `${formatNumber(civilRightsScore, 0, "pt")}% de garantia de direitos civis`;
    const headlineEn = `${formatNumber(civilRightsScore, 0, "en")}% civil rights protection`;

    const ptMetrics: CauseMetricItem[] = [];
    const enMetrics: CauseMetricItem[] = [];

    if (regime) {
      const code = Math.round(regime.latest);
      const labelObj = REGIME_LABELS[code];
      if (labelObj) {
        ptMetrics.push({
          label: "Regime político",
          value: labelObj.pt,
          source: `V-Dem ${regime.latestYear}`,
        });
        enMetrics.push({
          label: "Political regime",
          value: labelObj.en,
          source: `V-Dem ${regime.latestYear}`,
        });
      }
    }

    if (democracy) {
      ptMetrics.push({
        label: "Índice de democracia liberal",
        value: `${formatNumber(democracy.latest, 0, "pt")}%`,
        source: `V-Dem ${democracy.latestYear}`,
      });
      enMetrics.push({
        label: "Liberal democracy index",
        value: `${formatNumber(democracy.latest, 0, "en")}%`,
        source: `V-Dem ${democracy.latestYear}`,
      });
    }

    if (homicides) {
      ptMetrics.push({
        label: "Homicídios / 100 mil hab.",
        value: `${formatNumber(homicides.latest, 1, "pt")} / 100 mil`,
        source: `UNODC ${homicides.latestYear}`,
      });
      enMetrics.push({
        label: "Homicides / 100k pop.",
        value: `${formatNumber(homicides.latest, 1, "en")} / 100k`,
        source: `UNODC ${homicides.latestYear}`,
      });
    }

    ptCountries[numericId] = {
      level,
      trend,
      headlineMetric: headlinePt,
      metrics: ptMetrics,
    };

    enCountries[numericId] = {
      level,
      trend,
      headlineMetric: headlineEn,
      metrics: enMetrics,
    };
  }

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const nowIso = new Date().toISOString();

  const ptPayload: CauseSummaryPayload = {
    causeId: CAUSE_ID,
    locale: "pt",
    updatedAt: nowIso,
    countries: ptCountries,
  };

  const enPayload: CauseSummaryPayload = {
    causeId: CAUSE_ID,
    locale: "en",
    updatedAt: nowIso,
    countries: enCountries,
  };

  fs.writeFileSync(
    path.join(OUTPUT_DIR, `${CAUSE_ID}.pt.json`),
    JSON.stringify(ptPayload, null, 2),
  );
  fs.writeFileSync(
    path.join(OUTPUT_DIR, `${CAUSE_ID}.en.json`),
    JSON.stringify(enPayload, null, 2),
  );

  console.log(
    `Generated ${CAUSE_ID}.pt.json and ${CAUSE_ID}.en.json for ${Object.keys(ptCountries).length} countries.`,
  );
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
