import type { GlobalCause } from "../constants/causesCatalog";
import {
  type LocalizedCountryContent,
  SOUTH_AMERICA_WATER_DATA,
} from "../data/southAmericaWaterData";
import { i18n, type SupportedLocale } from "../i18n";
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
  detailContent: LocalizedCountryContent | null;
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
  cause: GlobalCause,
  locale: SupportedLocale,
): CountryQuickInsight {
  const paddedId = id.padStart(3, "0");
  const t = i18n.global.t;
  const localizedCountryName = getLocalizedCountryName(
    paddedId,
    fallbackName,
    locale,
  );

  const realRecord =
    cause.id === "clean-water"
      ? (SOUTH_AMERICA_WATER_DATA[paddedId] ?? null)
      : null;

  if (!realRecord) {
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
      detailContent: null,
    };
  }

  const localized = realRecord.locales[locale] ?? realRecord.locales.en;
  const levels = i18n.global.tm("levels") as string[];

  return {
    hasData: true,
    displayName: localizedCountryName,
    flag: getFlagEmoji(paddedId),
    level: realRecord.level,
    levelLabel: levels[realRecord.level] ?? "",
    headlineMetric: localized.headlineMetric,
    trend: realRecord.trend,
    trendLabel: t(`trends.${realRecord.trend}`),
    isTrending: Boolean(realRecord.isTrending),
    detailContent: localized,
  };
}