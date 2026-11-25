import type { GlobalCause } from "../constants/causesCatalog";
import {
  type CountryCauseRecord,
  SOUTH_AMERICA_WATER_DATA,
} from "../data/southAmericaWaterData";

export type TrendDirection = "worsening" | "stable" | "improving";

export interface CountryQuickInsight {
  hasData: boolean;
  displayName: string;
  flag: string;
  level: number; // -1 quando sem dados, 0..4 quando há dados
  levelLabel: string;
  headlineMetric: string;
  trend: TrendDirection;
  trendLabel: string;
  isTrending: boolean;
  detailRecord: CountryCauseRecord | null;
}

const NUMERIC_TO_ALPHA2: Record<string, string> = {
  "004": "AF", "008": "AL", "012": "DZ", "024": "AO", "032": "AR",
  "036": "AU", "040": "AT", "050": "BD", "056": "BE", "068": "BO",
  "076": "BR", "100": "BG", "116": "KH", "120": "CM", "124": "CA",
  "140": "CF", "144": "LK", "148": "TD", "152": "CL", "156": "CN",
  "170": "CO", "178": "CG", "180": "CD", "188": "CR", "191": "HR",
  "192": "CU", "203": "CZ", "208": "DK", "214": "DO", "218": "EC",
  "818": "EG", "222": "SV", "231": "ET", "246": "FI", "250": "FR",
  "266": "GA", "276": "DE", "288": "GH", "300": "GR", "320": "GT",
  "324": "GN", "328": "GY", "332": "HT", "340": "HN", "348": "HU",
  "352": "IS", "356": "IN", "360": "ID", "364": "IR", "368": "IQ",
  "372": "IE", "376": "IL", "380": "IT", "384": "CI", "388": "JM",
  "392": "JP", "400": "JO", "398": "KZ", "404": "KE", "408": "KP",
  "410": "KR", "414": "KW", "418": "LA", "422": "LB", "430": "LR",
  "434": "LY", "450": "MG", "454": "MW", "458": "MY", "466": "ML",
  "478": "MR", "484": "MX", "496": "MN", "504": "MA", "508": "MZ",
  "104": "MM", "516": "NA", "524": "NP", "528": "NL", "554": "NZ",
  "558": "NI", "562": "NE", "566": "NG", "578": "NO", "512": "OM",
  "586": "PK", "591": "PA", "598": "PG", "600": "PY", "604": "PE",
  "608": "PH", "616": "PL", "620": "PT", "630": "PR", "634": "QA",
  "642": "RO", "643": "RU", "646": "RW", "682": "SA", "686": "SN",
  "688": "RS", "694": "SL", "702": "SG", "703": "SK", "705": "SI",
  "706": "SO", "710": "ZA", "728": "SS", "724": "ES", "729": "SD",
  "740": "SR", "752": "SE", "756": "CH", "760": "SY", "158": "TW",
  "762": "TJ", "834": "TZ", "764": "TH", "768": "TG", "780": "TT",
  "788": "TN", "792": "TR", "795": "TM", "800": "UG", "804": "UA",
  "784": "AE", "826": "GB", "840": "US", "858": "UY", "860": "UZ",
  "862": "VE", "704": "VN", "887": "YE", "894": "ZM", "716": "ZW",
};

const LEVEL_LABELS = [
  "Ótimo",
  "Bom",
  "Atenção",
  "Elevado",
  "Crítico",
] as const;

export function getFlagEmoji(numericIsoId: string): string {
  const padded = numericIsoId.padStart(3, "0");
  const alpha2 = NUMERIC_TO_ALPHA2[padded];
  if (!alpha2) return "🌍";

  const codePoints = [...alpha2].map(
    (char) => 0x1f1e6 + char.charCodeAt(0) - 65,
  );
  return String.fromCodePoint(...codePoints);
}

function getTrendLabel(trend: TrendDirection): string {
  if (trend === "worsening") return "↗ Agravando";
  if (trend === "improving") return "↘ Melhorando";
  return "→ Estável";
}

export function getCountryCauseInsight(
  id: string,
  fallbackName: string,
  cause: GlobalCause,
): CountryQuickInsight {
  const paddedId = id.padStart(3, "0");

  // Por enquanto, apenas "clean-water" possui dados reais da América do Sul
  const realRecord =
    cause.id === "clean-water"
      ? (SOUTH_AMERICA_WATER_DATA[paddedId] ?? null)
      : null;

  if (!realRecord) {
    return {
      hasData: false,
      displayName: fallbackName,
      flag: getFlagEmoji(paddedId),
      level: -1,
      levelLabel: "Sem dados",
      headlineMetric: "Ainda não há dados cadastrados para este país",
      trend: "stable",
      trendLabel: "—",
      isTrending: false,
      detailRecord: null,
    };
  }

  return {
    hasData: true,
    displayName: realRecord.namePt,
    flag: getFlagEmoji(paddedId),
    level: realRecord.level,
    levelLabel: LEVEL_LABELS[realRecord.level] ?? "Atenção",
    headlineMetric: realRecord.headlineMetric,
    trend: realRecord.trend,
    trendLabel: getTrendLabel(realRecord.trend),
    isTrending: Boolean(realRecord.isTrending),
    detailRecord: realRecord,
  };
}