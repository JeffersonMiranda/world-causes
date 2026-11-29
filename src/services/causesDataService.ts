import type { SupportedLocale } from "../i18n";
import type { TrendDirection } from "../utils/countryQuickInfo";

export interface DynamicCountrySummary {
  level: 0 | 1 | 2 | 3 | 4;
  rawValue: number;
  metricType?: string;
  year: number;
  trend: TrendDirection;
  isTrending?: boolean;
  headlineMetric: string;
}

export interface CauseSummaryPayload {
  causeId: string;
  source: string;
  countries: Record<string, DynamicCountrySummary>;
}

export interface CountryBasicProfile {
  population: number | null;
  urbanPct: number | null;
  gdpPerCapita: number | null;
  year: number | null;
}

export interface CauseMetricItem {
  label: string;
  value: string;
  source: string;
}

export interface DynamicCountrySummary {
  level: 0 | 1 | 2 | 3 | 4;
  rawValue: number;
  metricType?: string;
  year: number;
  trend: TrendDirection;
  isTrending?: boolean;
  headlineMetric: string;
  metrics?: CauseMetricItem[];
}

const payloadCache = new Map<string, CauseSummaryPayload | null>();
const inflightRequests = new Map<string, Promise<CauseSummaryPayload | null>>();

let profilesCache: Record<string, CountryBasicProfile> | null = null;

export async function fetchCauseSummary(
  causeId: string,
  locale: SupportedLocale,
): Promise<CauseSummaryPayload | null> {
  const cacheKey = `${causeId}:${locale}`;

  if (payloadCache.has(cacheKey)) {
    return payloadCache.get(cacheKey) ?? null;
  }

  const existingRequest = inflightRequests.get(cacheKey);
  if (existingRequest) {
    return existingRequest;
  }

  const request = (async () => {
    try {
      const response = await fetch(`/data/causes/${causeId}.${locale}.json`);
      if (!response.ok) {
        payloadCache.set(cacheKey, null);
        return null;
      }

      const contentType = response.headers.get("content-type") ?? "";
      // Evita parsear o index.html caso o Vite devolva SPA fallback em 404
      if (!contentType.includes("application/json")) {
        payloadCache.set(cacheKey, null);
        return null;
      }

      const data = (await response.json()) as CauseSummaryPayload;
      payloadCache.set(cacheKey, data);
      return data;
    } catch {
      payloadCache.set(cacheKey, null);
      return null;
    } finally {
      inflightRequests.delete(cacheKey);
    }
  })();

  inflightRequests.set(cacheKey, request);
  return request;
}

export async function fetchCountriesProfiles(): Promise<
  Record<string, CountryBasicProfile>
> {
  if (profilesCache) return profilesCache;

  try {
    const response = await fetch("/data/countries-profile.json");
    if (!response.ok) return {};
    profilesCache = (await response.json()) as Record<
      string,
      CountryBasicProfile
    >;
    return profilesCache;
  } catch {
    return {};
  }
}
