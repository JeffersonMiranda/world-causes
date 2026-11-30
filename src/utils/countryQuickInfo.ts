import type { GlobalCause } from "../constants/causesCatalog";
import { i18n, type SupportedLocale } from "../i18n";
import type { DynamicCountrySummary } from "../services/causesDataService";
import { getLocalizedCountryName, NUMERIC_TO_ALPHA2 } from "./countryNames";

export type TrendDirection = "worsening" | "stable" | "improving";

export interface CountryQuickInsight {
  hasData: boolean;
  alpha2?: string | null;
  displayName: string;
  flag: string;
  flagUrl?: string | null;
  level: number;
  levelLabel: string;
  headlineMetric: string;
  compositeScore?: number;
  trend: "improving" | "worsening" | "stable";
  trendLabel: string;
  isTrending?: boolean;
  metrics?: {
    label: string;
    value: string;
    source: string;
  }[];
}

export interface MetricCountryExtreme {
  countryId: string;
  name: string;
  flag: string;
  flagUrl?: string | null;
  formattedValue: string;
  numericValue: number;
}

export interface MetricBenchmark {
  max: MetricCountryExtreme;
  min: MetricCountryExtreme;
  positionPct: number | null;
  isShareMetric?: boolean;
}

export function getAlpha2Code(numericIsoId: string): string | null {
  const padded = numericIsoId.padStart(3, "0");
  return NUMERIC_TO_ALPHA2[padded] ?? null;
}

export function getFlagUrl(numericIsoId: string): string | null {
  const alpha2 = getAlpha2Code(numericIsoId);
  if (!alpha2) return null;
  return `https://flagcdn.com/${alpha2.toLowerCase()}.svg`;
}

export function getFlagEmoji(numericIsoId: string): string {
  const alpha2 = getAlpha2Code(numericIsoId);
  if (!alpha2) return "🌍";

  const codePoints = [...alpha2].map(
    (char) => 0x1f1e6 + char.charCodeAt(0) - 65,
  );
  return String.fromCodePoint(...codePoints);
}

export function getCountryCauseInsight(
  id: string,
  fallbackName: string,
  _cause: GlobalCause,
  locale: SupportedLocale,
  dynamicRecord?: DynamicCountrySummary | null,
): CountryQuickInsight {
  const paddedId = id.padStart(3, "0");
  const t = i18n.global.t;
  const localizedCountryName = getLocalizedCountryName(
    paddedId,
    fallbackName,
    locale,
  );
  const alpha2 = getAlpha2Code(paddedId);
  const flagUrl = getFlagUrl(paddedId);

  if (!dynamicRecord) {
    return {
      hasData: false,
      alpha2,
      flagUrl,
      displayName: localizedCountryName,
      flag: getFlagEmoji(paddedId),
      level: -1,
      levelLabel: t("ui.noData"),
      headlineMetric: t("ui.noDataMetric"),
      trend: "stable",
      trendLabel: "—",
      isTrending: false,
      metrics: [],
    };
  }

  const levels = i18n.global.tm("levels") as string[];

  return {
    hasData: true,
    alpha2,
    flagUrl,
    displayName: localizedCountryName,
    flag: getFlagEmoji(paddedId),
    level: dynamicRecord.level,
    levelLabel: levels[dynamicRecord.level] ?? "",
    headlineMetric: dynamicRecord.headlineMetric,
    trend: dynamicRecord.trend,
    trendLabel: t(`trends.${dynamicRecord.trend}`),
    isTrending: Boolean(dynamicRecord.isTrending),
    metrics: dynamicRecord.metrics ?? [],
  };
}
