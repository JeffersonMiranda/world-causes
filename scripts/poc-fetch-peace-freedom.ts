import fs from "node:fs";
import path from "node:path";

interface WorldBankEntry {
  country: { id: string; value: string };
  countryiso3code: string;
  date: string;
  value: number | null;
}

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

const INDICATORS = {
  voice: "VA.PER.RNK", // Voice & Accountability (0-100 percentile)
  stability: "PV.PER.RNK", // Political Stability & Absence of Violence (0-100 percentile)
  ruleOfLaw: "RL.PER.RNK", // Rule of Law (0-100 percentile)
  homicides: "VC.IHR.PSRC.P5", // Intentional homicides per 100k people
} as const;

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

async function fetchIndicatorSeries(indicatorCode: string) {
  const url = `https://api.worldbank.org/v2/country/all/indicator/${indicatorCode}?format=json&per_page=20000&date=2017:2025`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `World Bank API error (${indicatorCode}): ${response.status}`,
    );
  }

  const json = (await response.json()) as [
    unknown,
    WorldBankEntry[] | undefined,
  ];
  const entries = json[1] ?? [];

  const grouped = new Map<string, { year: number; value: number }[]>();
  for (const row of entries) {
    if (row.value === null || !row.countryiso3code) continue;
    const numericId = ISO3_TO_NUMERIC[row.countryiso3code];
    if (!numericId) continue;

    const year = Number.parseInt(row.date, 10);
    if (Number.isNaN(year)) continue;

    const list = grouped.get(numericId) ?? [];
    list.push({ year, value: row.value });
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
  if (score >= 80) return 0;
  if (score >= 62) return 1;
  if (score >= 44) return 2;
  if (score >= 26) return 3;
  return 4;
}

function computeTrend(
  current: number,
  previous: number | null,
): "improving" | "stable" | "worsening" {
  if (previous === null) return "stable";
  const diff = current - previous;
  if (diff >= 3.5) return "improving";
  if (diff <= -3.5) return "worsening";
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
  console.log("Fetching Peace & Freedom indicators from World Bank API...");

  const [voiceMap, stabilityMap, ruleOfLawMap, homicidesMap] =
    await Promise.all([
      fetchIndicatorSeries(INDICATORS.voice),
      fetchIndicatorSeries(INDICATORS.stability),
      fetchIndicatorSeries(INDICATORS.ruleOfLaw),
      fetchIndicatorSeries(INDICATORS.homicides),
    ]);

  const allCountryIds = new Set<string>([
    ...voiceMap.keys(),
    ...stabilityMap.keys(),
    ...ruleOfLawMap.keys(),
  ]);

  const ptCountries: Record<string, CountryCauseRecord> = {};
  const enCountries: Record<string, CountryCauseRecord> = {};

  for (const numericId of allCountryIds) {
    const voice = voiceMap.get(numericId);
    const stability = stabilityMap.get(numericId);
    const ruleOfLaw = ruleOfLawMap.get(numericId);
    const homicides = homicidesMap.get(numericId);

    const availableScores = [
      voice?.latest,
      stability?.latest,
      ruleOfLaw?.latest,
    ].filter((v): v is number => typeof v === "number");
    if (availableScores.length < 2) continue;

    const avgAvailable =
      availableScores.reduce((a, b) => a + b, 0) / availableScores.length;
    const wVoice = (voice ? voice.latest : avgAvailable) * 0.45;
    const wStab = (stability ? stability.latest : avgAvailable) * 0.35;
    const wLaw = (ruleOfLaw ? ruleOfLaw.latest : avgAvailable) * 0.2;

    const compositeScore = Math.min(100, Math.max(0, wVoice + wStab + wLaw));

    const prevScores = [
      voice?.previous,
      stability?.previous,
      ruleOfLaw?.previous,
    ].filter((v): v is number => typeof v === "number");
    const prevComposite =
      prevScores.length >= 2
        ? prevScores.reduce((a, b) => a + b, 0) / prevScores.length
        : null;

    const level = classifyLevel(compositeScore);
    const trend = computeTrend(compositeScore, prevComposite);

    const scorePt = formatNumber(compositeScore, 0, "pt");
    const scoreEn = formatNumber(compositeScore, 0, "en");

    const ptMetrics: CauseMetricItem[] = [];
    const enMetrics: CauseMetricItem[] = [];

    if (voice) {
      ptMetrics.push({
        label: "Liberdade civil e voz",
        value: `${formatNumber(voice.latest, 0, "pt")}%`,
        source: `WGI ${voice.latestYear}`,
      });
      enMetrics.push({
        label: "Civil liberty & voice",
        value: `${formatNumber(voice.latest, 0, "en")}%`,
        source: `WGI ${voice.latestYear}`,
      });
    }

    if (stability) {
      ptMetrics.push({
        label: "Estabilidade e paz",
        value: `${formatNumber(stability.latest, 0, "pt")}%`,
        source: `WGI ${stability.latestYear}`,
      });
      enMetrics.push({
        label: "Stability & peace",
        value: `${formatNumber(stability.latest, 0, "en")}%`,
        source: `WGI ${stability.latestYear}`,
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
    } else if (ruleOfLaw) {
      ptMetrics.push({
        label: "Estado de Direito",
        value: `${formatNumber(ruleOfLaw.latest, 0, "pt")}%`,
        source: `WGI ${ruleOfLaw.latestYear}`,
      });
      enMetrics.push({
        label: "Rule of law",
        value: `${formatNumber(ruleOfLaw.latest, 0, "en")}%`,
        source: `WGI ${ruleOfLaw.latestYear}`,
      });
    }

    ptCountries[numericId] = {
      level,
      trend,
      headlineMetric: `${scorePt}% no índice de paz e liberdades civis`,
      metrics: ptMetrics,
    };

    enCountries[numericId] = {
      level,
      trend,
      headlineMetric: `${scoreEn}% on peace & civil liberties index`,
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
