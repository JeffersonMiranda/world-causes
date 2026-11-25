import type { GlobalCause } from "../constants/causesCatalog";
import { i18n, type SupportedLocale } from "../i18n";
import type { DynamicCountrySummary } from "../services/causesDataService";
import { getLocalizedCountryName, NUMERIC_TO_ALPHA2 } from "./countryNames";

export type TrendDirection = "worsening" | "stable" | "improving";

export interface CountryQuickInsight {
  hasData: boolean;
  displayName: string;
  flag: string;
  level: number;
  levelLabel: string;
  headlineMetric: string;
  trend: TrendDirection;
  trendLabel: string;
  isTrending: boolean;
}

export function getFlagEmoji(numericIsoId: string): string {
  const padded = numericIsoId.padStart(3, "0");
  const alpha2 = NUMERIC_TO_ALPHA2[padded];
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

  if (!dynamicRecord) {
    return {
      hasData: false,
      displayName: localizedCountryName,
      flag: getFlagEmoji(paddedId),
      level: -1,
      levelLabel: t("ui.noData"),
      headlineMetric: t("ui.noDataMetric"),
      trend: "stable",
      trendLabel: "—",
      isTrending: false,
    };
  }

  const levels = i18n.global.tm("levels") as string[];

  return {
    hasData: true,
    displayName: localizedCountryName,
    flag: getFlagEmoji(paddedId),
    level: dynamicRecord.level,
    levelLabel: levels[dynamicRecord.level] ?? "",
    headlineMetric: dynamicRecord.headlineMetric,
    trend: dynamicRecord.trend,
    trendLabel: t(`trends.${dynamicRecord.trend}`),
    isTrending: Boolean(dynamicRecord.isTrending),
  };
}