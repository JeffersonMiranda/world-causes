import type { GlobalCause } from "../constants/causesCatalog";
import type { SupportedLocale } from "../i18n";
import type { CountryQuickInsight } from "./countryQuickInfo";

const HIGHER_IS_BETTER_KEYWORDS = [
  "vacina",
  "immunization",
  "vaccination",
  "acesso",
  "access",
  "cobertura",
  "coverage",
  "alfabetiza",
  "literacy",
  "conclusão",
  "completion",
  "saneamento",
  "sanitation",
  "higiene",
  "hygiene",
  "renováv",
  "renewable",
  "limpa",
  "clean",
  "protegid",
  "protected",
  "florest",
  "forest",
  "expectativa de vida",
  "life expectancy",
  "médico",
  "physician",
  "eletricidade",
  "electricity",
];

const LOWER_IS_BETTER_KEYWORDS = [
  "óbito",
  "deaths",
  "estresse",
  "stress",
  "poluído",
  "polluted",
  "fora da escola",
  "out of school",
  "mortalidade",
  "mortality",
  "fome",
  "hunger",
  "subnutri",
  "undernourish",
  "insegurança",
  "insecurity",
  "déficit infantil",
  "desnutrição infantil",
  "stunting",
  "wasting",
  "anemia",
  "co₂",
  "co2",
  "metano",
  "methane",
  "emissões",
  "emissions",
  "gases de efeito estufa",
  "greenhouse gas",
  "fatia global",
  "global share",
  "homicídio",
  "homicide",
  "sem acesso",
  "without access",
  "déficit",
  "deficit",
  "pobreza",
  "poverty",
  "desemprego",
  "unemployment",
];

const PRIMARY_METRIC_LABELS: Record<string, { pt: string; en: string }> = {
  water: {
    pt: "Água gerenciada com segurança",
    en: "Safely managed water",
  },
  hunger: {
    pt: "População em subnutrição",
    en: "Undernourished population",
  },
  energy: {
    pt: "Fontes renováveis",
    en: "Renewable energy",
  },
  climate: {
    pt: "Emissões / risco climático",
    en: "Emissions / climate risk",
  },
  forests: {
    pt: "Cobertura florestal / áreas protegidas",
    en: "Forest cover / protected areas",
  },
  education: {
    pt: "Conclusão / alfabetização",
    en: "Completion / literacy",
  },
  health: {
    pt: "Cobertura essencial de saúde",
    en: "Essential health coverage",
  },
};

const FALLBACK_LEVEL_LABELS: Record<SupportedLocale, string[]> = {
  pt: ["Muito bom", "Bom", "Moderado", "Grave", "Crítico"],
  en: ["Very good", "Good", "Moderate", "Severe", "Critical"],
};

export function isLowerBetterMetric(label: string): boolean {
  const lower = label.toLowerCase();
  if (HIGHER_IS_BETTER_KEYWORDS.some((kw) => lower.includes(kw))) {
    return false;
  }
  return LOWER_IS_BETTER_KEYWORDS.some((kw) => lower.includes(kw));
}

export function parseMetricNumericValue(raw: string): number | null {
  // Ignora razões compostas tipo "45% / 88%", mas aceita unidades como "2,5 t/hab"
  if (/\d\s*\/\s*\d/.test(raw) && !/\/\s*100/.test(raw)) {
    return null;
  }
  const match = raw.match(/-?\d+(?:[.,]\d+)?/);
  if (!match?.[0]) return null;
  const parsed = Number.parseFloat(match[0].replace(",", "."));
  return Number.isNaN(parsed) ? null : parsed;
}

function extractPrimaryMetricCard(
  headlineMetric: string,
  cause: GlobalCause,
  locale: SupportedLocale,
): { label: string; value: string; source: string } | null {
  const valueMatch = headlineMetric.match(
    /([<>≤≥]?\s*\d+(?:[.,]\d+)?(?:\s*(?:%|t\/hab|anos|years|dias|days|US\$|\$))?)/i,
  );
  if (!valueMatch?.[1]) return null;

  const value = valueMatch[1].replace(/\s+/g, " ").trim();
  const yearMatch = headlineMetric.match(/\((\d{4})\)/);
  const source =
    yearMatch?.[1] ?? (locale === "pt" ? "Indicador base" : "Core indicator");

  const mappedLabel = PRIMARY_METRIC_LABELS[cause.id]?.[locale];
  if (mappedLabel) {
    return { label: mappedLabel, value, source };
  }

  // Fallback automático: limpa o número inicial e o ano final da frase
  const cleaned = headlineMetric
    .replace(valueMatch[0], "")
    .replace(/\(\d{4}\)/g, "")
    .replace(/^(da|de|do|com|of|with)\s+/i, "")
    .trim();

  const label =
    cleaned.length > 0
      ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
      : locale === "pt"
        ? "Indicador principal"
        : "Primary indicator";

  return { label, value, source };
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0]!;
  const idx = (sorted.length - 1) * p;
  const low = Math.floor(idx);
  const high = Math.ceil(idx);
  const weight = idx - low;
  return sorted[low]! * (1 - weight) + sorted[high]! * weight;
}

function scoreToLevel(score: number): number {
  if (score >= 80) return 0;
  if (score >= 62) return 1;
  if (score >= 44) return 2;
  if (score >= 26) return 3;
  return 4;
}

export function buildCompositeInsightsMap(
  rawMap: Map<string, CountryQuickInsight>,
  cause: GlobalCause,
  locale: SupportedLocale,
): Map<string, CountryQuickInsight> {
  // Preserva os rótulos exatos de cada nível (0..4) já traduzidos no dataset
  const levelLabelByIndex = new Map<number, string>();
  for (const insight of rawMap.values()) {
    if (insight.hasData && !levelLabelByIndex.has(insight.level)) {
      levelLabelByIndex.set(insight.level, insight.levelLabel);
    }
  }

  // 1. Promove o indicador principal de cada país para a lista completa de métricas
  const expandedMetricsByCountry = new Map<
    string,
    { label: string; value: string; source: string }[]
  >();
  const valuesByLabel = new Map<string, number[]>();

  for (const [countryId, insight] of rawMap.entries()) {
    if (!insight.hasData) continue;

    const primaryCard = extractPrimaryMetricCard(
      insight.headlineMetric,
      cause,
      locale,
    );
    const existingMetrics = insight.metrics ?? [];
    const alreadyIncluded =
      primaryCard && existingMetrics.some((m) => m.label === primaryCard.label);

    const combined =
      primaryCard && !alreadyIncluded
        ? [primaryCard, ...existingMetrics]
        : [...existingMetrics];

    expandedMetricsByCountry.set(countryId, combined);

    for (const metric of combined) {
      const num = parseMetricNumericValue(metric.value);
      if (num === null) continue;
      const list = valuesByLabel.get(metric.label) ?? [];
      list.push(num);
      valuesByLabel.set(metric.label, list);
    }
  }

  // 2. Calcula bounds globais robustos (p05 e p95) por indicador
  const boundsByLabel = new Map<
    string,
    { min: number; max: number; lowerIsBetter: boolean }
  >();

  for (const [label, nums] of valuesByLabel.entries()) {
    const sorted = [...nums].sort((a, b) => a - b);
    const min = percentile(sorted, 0.05);
    const max = percentile(sorted, 0.95);
    boundsByLabel.set(label, {
      min,
      max,
      lowerIsBetter: isLowerBetterMetric(label),
    });
  }

  // 3. Calcula o índice composto ponderado (0..100) para cada país
  const result = new Map<string, CountryQuickInsight>();

  for (const [countryId, insight] of rawMap.entries()) {
    if (!insight.hasData) {
      result.set(countryId, insight);
      continue;
    }

    const metrics = expandedMetricsByCountry.get(countryId) ?? [];
    const scoredItems: { score: number; isPrimary: boolean }[] = [];

    metrics.forEach((metric, index) => {
      const num = parseMetricNumericValue(metric.value);
      const bounds = boundsByLabel.get(metric.label);
      if (num === null || !bounds) return;

      const span = bounds.max - bounds.min;
      let normalized = 50;
      if (span > 0) {
        const ratio = bounds.lowerIsBetter
          ? (bounds.max - num) / span
          : (num - bounds.min) / span;
        normalized = Math.min(100, Math.max(0, ratio * 100));
      } else {
        normalized = 100;
      }

      scoredItems.push({
        score: normalized,
        isPrimary: index === 0,
      });
    });

    if (scoredItems.length === 0) {
      result.set(countryId, { ...insight, metrics });
      continue;
    }

    let weightedSum = 0;
    let totalWeight = 0;

    if (scoredItems.length === 1) {
      weightedSum = scoredItems[0]!.score;
      totalWeight = 1;
    } else {
      const primaryWeight = 0.4;
      const secondaryWeight = 0.6 / (scoredItems.length - 1);

      for (const item of scoredItems) {
        const w = item.isPrimary ? primaryWeight : secondaryWeight;
        weightedSum += item.score * w;
        totalWeight += w;
      }
    }

    const compositeScore = Math.round(weightedSum / totalWeight);
    const level = scoreToLevel(compositeScore);
    const levelLabel =
      levelLabelByIndex.get(level) ??
      FALLBACK_LEVEL_LABELS[locale][level] ??
      insight.levelLabel;

    const headlineMetric =
      locale === "pt"
        ? `Índice composto: ${compositeScore}/100`
        : `Composite index: ${compositeScore}/100`;

    result.set(countryId, {
      ...insight,
      level,
      levelLabel,
      headlineMetric,
      compositeScore,
      metrics,
    });
  }

  return result;
}
