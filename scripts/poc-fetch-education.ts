import {
  ALPHA3_TO_NUMERIC,
  fetchIndicatorSeries,
  formatPctEn,
  formatPctPt,
  saveCauseJsonFiles,
  sleep,
} from "./worldBankClient";

type EducationMetricType = "net_secondary" | "gross_secondary";

function classifySecondaryEnrollment(
  pct: number,
  type: EducationMetricType,
): 0 | 1 | 2 | 3 | 4 {
  if (type === "net_secondary") {
    if (pct >= 90) return 0; // Muito bom
    if (pct >= 78) return 1; // Bom
    if (pct >= 60) return 2; // Moderado
    if (pct >= 40) return 3; // Preocupante
    return 4;                // Crítico
  }

  // Fallback de matrícula bruta (tende a ser ~5-10% mais alta que a líquida)
  if (pct >= 95) return 0;
  if (pct >= 85) return 1;
  if (pct >= 68) return 2;
  if (pct >= 45) return 3;
  return 4;
}

function computeEducationTrend(
  latest: number,
  oldest: number | null,
): "improving" | "stable" | "worsening" {
  if (oldest === null) return "stable";
  const diff = latest - oldest;
  if (diff >= 1.5) return "improving";
  if (diff <= -1.5) return "worsening";
  return "stable";
}

async function runEducationFetch() {
  console.time("Educação - Tempo total");
  console.log("Buscando indicadores UNESCO de Educação...");

  const netSecMap = await fetchIndicatorSeries("SE.SEC.NENR");
  await sleep(650);
  const grossSecMap = await fetchIndicatorSeries("SE.SEC.ENRR");
  await sleep(650);
  const literacyMap = await fetchIndicatorSeries("SE.ADT.LITR.ZS");
  await sleep(650);
  const outOfSchoolMap = await fetchIndicatorSeries("SE.PRM.UNER.ZS");
  await sleep(650);
  const tertiaryMap = await fetchIndicatorSeries("SE.TER.ENRR");

  const ptCountries: Record<string, unknown> = {};
  const enCountries: Record<string, unknown> = {};

  let netCount = 0;
  let fallbackCount = 0;

  for (const [iso3, isoNumeric] of Object.entries(ALPHA3_TO_NUMERIC)) {
    const netSeries = netSecMap.get(iso3);
    const grossSeries = grossSecMap.get(iso3);

    const activeSeries = netSeries?.length ? netSeries : grossSeries;
    if (!activeSeries?.length) continue;

    const metricType: EducationMetricType = netSeries?.length
      ? "net_secondary"
      : "gross_secondary";

    if (metricType === "net_secondary") netCount += 1;
    else fallbackCount += 1;

    const latest = activeSeries[0]!;
    const oldest = activeSeries[activeSeries.length - 1] ?? null;

    // Limita matrícula bruta a 100% para manter coerência visual no anel radial
    const rawCapped = Math.min(100, latest.value!);
    const oldestCapped = oldest ? Math.min(100, oldest.value!) : null;

    const pct = Number(rawCapped.toFixed(1));
    const level = classifySecondaryEnrollment(pct, metricType);
    const trend = computeEducationTrend(pct, oldestCapped);
    const year = Number(latest.date);

    const literacyLatest = literacyMap.get(iso3)?.[0];
    const outOfSchoolLatest = outOfSchoolMap.get(iso3)?.[0];
    const tertiaryLatest = tertiaryMap.get(iso3)?.[0];
    const tertiaryPct = tertiaryLatest
      ? Math.min(100, tertiaryLatest.value!)
      : null;

    const metricsPt = [
      {
        label: "Alfabetização adulta",
        value: literacyLatest ? formatPctPt(literacyLatest.value!) : "—",
        source: `UNESCO (${literacyLatest?.date ?? year})`,
      },
      {
        label: "Crianças fora da escola",
        value: outOfSchoolLatest
          ? formatPctPt(outOfSchoolLatest.value!)
          : "—",
        source: `UNESCO (${outOfSchoolLatest?.date ?? year})`,
      },
      {
        label: "Ensino superior",
        value: tertiaryPct !== null ? formatPctPt(tertiaryPct) : "—",
        source: `UNESCO (${tertiaryLatest?.date ?? year})`,
      },
    ];

    const metricsEn = [
      {
        label: "Adult literacy",
        value: literacyLatest ? formatPctEn(literacyLatest.value!) : "—",
        source: `UNESCO (${literacyLatest?.date ?? year})`,
      },
      {
        label: "Children out of school",
        value: outOfSchoolLatest
          ? formatPctEn(outOfSchoolLatest.value!)
          : "—",
        source: `UNESCO (${outOfSchoolLatest?.date ?? year})`,
      },
      {
        label: "Higher education",
        value: tertiaryPct !== null ? formatPctEn(tertiaryPct) : "—",
        source: `UNESCO (${tertiaryLatest?.date ?? year})`,
      },
    ];

    const headlinePt =
      metricType === "net_secondary"
        ? `${formatPctPt(pct)} dos jovens matriculados no ensino médio (${year})`
        : `${formatPctPt(pct)} de cobertura escolar no ensino médio (${year})`;

    const headlineEn =
      metricType === "net_secondary"
        ? `${formatPctEn(pct)} of youth enrolled in secondary school (${year})`
        : `${formatPctEn(pct)} secondary school enrollment coverage (${year})`;

    ptCountries[isoNumeric] = {
      level,
      rawValue: pct,
      metricType,
      year,
      trend,
      isTrending: level >= 3 && trend === "worsening",
      headlineMetric: headlinePt,
      metrics: metricsPt,
    };

    enCountries[isoNumeric] = {
      level,
      rawValue: pct,
      metricType,
      year,
      trend,
      isTrending: level >= 3 && trend === "worsening",
      headlineMetric: headlineEn,
      metrics: metricsEn,
    };
  }

  saveCauseJsonFiles(
    "education",
    "UNESCO Institute for Statistics (World Bank API)",
    ptCountries,
    enCountries,
  );

  console.timeEnd("Educação - Tempo total");
  console.log(
    `Mapeados: ${netCount + fallbackCount} países (${netCount} matrícula líquida + ${fallbackCount} matrícula bruta)`,
  );
  console.log("Brasil (076):", ptCountries["076"]);
}

runEducationFetch().catch(console.error);