import {
  ALPHA3_TO_NUMERIC,
  fetchIndicatorSeries,
  formatPctEn,
  formatPctPt,
  saveCauseJsonFiles,
  sleep,
} from "./worldBankClient";

type MetricType = "safely_managed" | "basic_access";

function classifyWaterAccess(pct: number, type: MetricType): 0 | 1 | 2 | 3 | 4 {
  if (type === "safely_managed") {
    if (pct >= 95) return 0;
    if (pct >= 85) return 1;
    if (pct >= 70) return 2;
    if (pct >= 50) return 3;
    return 4;
  }

  if (pct >= 98) return 1;
  if (pct >= 90) return 2;
  if (pct >= 75) return 3;
  return 4;
}

function computeTrend(
  latest: number,
  oldest: number | null,
): "improving" | "stable" | "worsening" {
  if (oldest === null) return "stable";
  const diff = latest - oldest;
  if (diff >= 1.5) return "improving";
  if (diff <= -1.0) return "worsening";
  return "stable";
}

async function runWaterFetch() {
  console.time("Água Limpa - Tempo total");
  console.log("Buscando indicadores JMP & WHO de Água Limpa...");

  const safeMap = await fetchIndicatorSeries("SH.H2O.SMDW.ZS");
  await sleep(650);
  const basicMap = await fetchIndicatorSeries("SH.H2O.BASW.ZS");
  await sleep(650);
  const sanitationSafeMap = await fetchIndicatorSeries("SH.STA.SMSS.ZS");
  await sleep(650);
  const sanitationBasicMap = await fetchIndicatorSeries("SH.STA.BASS.ZS");
  await sleep(650);
  const hygieneMap = await fetchIndicatorSeries("SH.STA.HYGN.ZS");
  await sleep(650);
  const washMortalityMap = await fetchIndicatorSeries("SH.STA.WASH.P5");

  const ptCountries: Record<string, unknown> = {};
  const enCountries: Record<string, unknown> = {};

  let safeCount = 0;
  let fallbackCount = 0;

  for (const [iso3, isoNumeric] of Object.entries(ALPHA3_TO_NUMERIC)) {
    const safeSeries = safeMap.get(iso3);
    const basicSeries = basicMap.get(iso3);

    const activeSeries = safeSeries?.length ? safeSeries : basicSeries;
    if (!activeSeries?.length) continue;

    const metricType: MetricType = safeSeries?.length
      ? "safely_managed"
      : "basic_access";

    if (metricType === "safely_managed") safeCount += 1;
    else fallbackCount += 1;

    const latest = activeSeries[0]!;
    const oldest = activeSeries[activeSeries.length - 1] ?? null;

    const pct = Number(latest.value!.toFixed(1));
    const level = classifyWaterAccess(pct, metricType);
    const trend = computeTrend(pct, oldest?.value ?? null);
    const year = Number(latest.date);

    const sanitationSafeLatest = sanitationSafeMap.get(iso3)?.[0];
    const sanitationBasicLatest = sanitationBasicMap.get(iso3)?.[0];
    const sanitationLatest = sanitationSafeLatest ?? sanitationBasicLatest;
    const isSanitationSafe = Boolean(sanitationSafeLatest);

    const hygieneLatest = hygieneMap.get(iso3)?.[0];
    const mortalityLatest = washMortalityMap.get(iso3)?.[0];

    const mortalityPt = mortalityLatest
      ? `${mortalityLatest.value!.toFixed(1).replace(".", ",")} / 100 mil`
      : "—";
    const mortalityEn = mortalityLatest
      ? `${mortalityLatest.value!.toFixed(1)} / 100k`
      : "—";

    const metricsPt = [
      {
        label: isSanitationSafe ? "Saneamento seguro" : "Saneamento básico",
        value: sanitationLatest ? formatPctPt(sanitationLatest.value!) : "—",
        source: `JMP (${sanitationLatest?.date ?? year})`,
      },
      {
        label: "Higiene básica",
        value: hygieneLatest ? formatPctPt(hygieneLatest.value!) : "—",
        source: `JMP (${hygieneLatest?.date ?? year})`,
      },
      {
        label: "Óbitos (água imprópria)",
        value: mortalityPt,
        source: `OMS (${mortalityLatest?.date ?? year})`,
      },
    ];

    const metricsEn = [
      {
        label: isSanitationSafe ? "Safe sanitation" : "Basic sanitation",
        value: sanitationLatest ? formatPctEn(sanitationLatest.value!) : "—",
        source: `JMP (${sanitationLatest?.date ?? year})`,
      },
      {
        label: "Basic hygiene",
        value: hygieneLatest ? formatPctEn(hygieneLatest.value!) : "—",
        source: `JMP (${hygieneLatest?.date ?? year})`,
      },
      {
        label: "Unsafe water deaths",
        value: mortalityEn,
        source: `WHO (${mortalityLatest?.date ?? year})`,
      },
    ];

    const headlinePt =
      metricType === "safely_managed"
        ? `${formatPctPt(pct)} com água gerenciada com segurança (${year})`
        : `${formatPctPt(pct)} com acesso básico à água potável (${year})`;

    const headlineEn =
      metricType === "safely_managed"
        ? `${formatPctEn(pct)} with safely managed drinking water (${year})`
        : `${formatPctEn(pct)} with at least basic drinking water (${year})`;

    ptCountries[isoNumeric] = {
      level,
      rawValue: pct,
      metricType,
      year,
      trend,
      isTrending: level === 4 && trend === "worsening",
      headlineMetric: headlinePt,
      metrics: metricsPt,
    };

    enCountries[isoNumeric] = {
      level,
      rawValue: pct,
      metricType,
      year,
      trend,
      isTrending: level === 4 && trend === "worsening",
      headlineMetric: headlineEn,
      metrics: metricsEn,
    };
  }

  saveCauseJsonFiles(
    "clean-water",
    "WHO / UNICEF JMP (World Bank API)",
    ptCountries,
    enCountries,
  );

  console.timeEnd("Água Limpa - Tempo total");
  console.log(
    `Mapeados: ${safeCount + fallbackCount} países (${safeCount} água segura + ${fallbackCount} acesso básico)`,
  );
  console.log("Brasil (076):", ptCountries["076"]);
}

runWaterFetch().catch(console.error);
