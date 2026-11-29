import {
  ALPHA3_TO_NUMERIC,
  fetchIndicatorSeries,
  formatPctEn,
  formatPctPt,
  saveCauseJsonFiles,
  sleep,
} from "./worldBankClient";

type HungerMetricType = "undernourishment" | "food_insecurity";

function classifyHunger(
  pct: number,
  type: HungerMetricType,
): 0 | 1 | 2 | 3 | 4 {
  if (type === "undernourishment") {
    if (pct <= 2.5) return 0;
    if (pct <= 5.0) return 1;
    if (pct <= 12.0) return 2;
    if (pct <= 22.0) return 3;
    return 4;
  }

  if (pct <= 8.0) return 0;
  if (pct <= 18.0) return 1;
  if (pct <= 35.0) return 2;
  if (pct <= 55.0) return 3;
  return 4;
}

function computeHungerTrend(
  latest: number,
  oldest: number | null,
): "improving" | "stable" | "worsening" {
  if (oldest === null) return "stable";
  const diff = latest - oldest;
  if (diff <= -0.8) return "improving";
  if (diff >= 0.8) return "worsening";
  return "stable";
}

async function runHungerFetch() {
  console.time("Fim da Fome - Tempo total");
  console.log("Buscando indicadores FAO & OMS de Fim da Fome...");

  const undernourishMap = await fetchIndicatorSeries("SN.ITK.DEFC.ZS");
  await sleep(650);
  const insecurityMap = await fetchIndicatorSeries("SN.ITK.MSFI.ZS");
  await sleep(650);
  const severeInsecurityMap = await fetchIndicatorSeries("SN.ITK.SVFI.ZS");
  await sleep(650);
  const stuntingMap = await fetchIndicatorSeries("SH.STA.STNT.ZS");
  await sleep(650);
  const childAnemiaMap = await fetchIndicatorSeries("SH.ANM.CHLD.ZS");

  const ptCountries: Record<string, unknown> = {};
  const enCountries: Record<string, unknown> = {};

  let primaryCount = 0;
  let fallbackCount = 0;

  for (const [iso3, isoNumeric] of Object.entries(ALPHA3_TO_NUMERIC)) {
    const primarySeries = undernourishMap.get(iso3);
    const fallbackSeries = insecurityMap.get(iso3);

    const activeSeries = primarySeries?.length ? primarySeries : fallbackSeries;
    if (!activeSeries?.length) continue;

    const metricType: HungerMetricType = primarySeries?.length
      ? "undernourishment"
      : "food_insecurity";

    if (metricType === "undernourishment") primaryCount += 1;
    else fallbackCount += 1;

    const latest = activeSeries[0]!;
    const oldest = activeSeries[activeSeries.length - 1] ?? null;

    const pct = Number(latest.value!.toFixed(1));
    const level = classifyHunger(pct, metricType);
    const trend = computeHungerTrend(pct, oldest?.value ?? null);
    const year = Number(latest.date);
    const isFaoFloor = metricType === "undernourishment" && pct <= 2.5;

    const insecurityLatest = insecurityMap.get(iso3)?.[0];
    const stuntingLatest = stuntingMap.get(iso3)?.[0];
    const anemiaLatest = childAnemiaMap.get(iso3)?.[0];

    const severeLatest = severeInsecurityMap.get(iso3)?.[0];

    const metricsPt = [
      {
        label: "Insegurança alimentar",
        value: insecurityLatest ? formatPctPt(insecurityLatest.value!) : "—",
        source: `FAO (${insecurityLatest?.date ?? year})`,
      },
      {
        label: "Fome severa (FAO)",
        value: severeLatest ? formatPctPt(severeLatest.value!) : "—",
        source: `FAO (${severeLatest?.date ?? year})`,
      },
      {
        label: "Déficit infantil (<5a)",
        value: stuntingLatest ? formatPctPt(stuntingLatest.value!) : "—",
        source: `UNICEF (${stuntingLatest?.date ?? year})`,
      },
    ];

    const metricsEn = [
      {
        label: "Food insecurity",
        value: insecurityLatest ? formatPctEn(insecurityLatest.value!) : "—",
        source: `FAO (${insecurityLatest?.date ?? year})`,
      },
      {
        label: "Child stunting (<5y)",
        value: stuntingLatest ? formatPctEn(stuntingLatest.value!) : "—",
        source: `UNICEF (${stuntingLatest?.date ?? year})`,
      },
      {
        label: "Child anemia (<5y)",
        value: anemiaLatest ? formatPctEn(anemiaLatest.value!) : "—",
        source: `WHO (${anemiaLatest?.date ?? year})`,
      },
    ];

    const headlinePt =
      metricType === "undernourishment"
        ? isFaoFloor
          ? `<2,5% da população em subnutrição (${year})`
          : `${formatPctPt(pct)} da população em subnutrição (${year})`
        : `${formatPctPt(pct)} em insegurança alimentar moderada ou grave (${year})`;

    const headlineEn =
      metricType === "undernourishment"
        ? isFaoFloor
          ? `<2.5% of population undernourished (${year})`
          : `${formatPctEn(pct)} of population undernourished (${year})`
        : `${formatPctEn(pct)} facing moderate or severe food insecurity (${year})`;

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
    "zero-hunger",
    "FAO / UNICEF / WHO (World Bank API)",
    ptCountries,
    enCountries,
  );

  console.timeEnd("Fim da Fome - Tempo total");
  console.log(
    `Mapeados: ${primaryCount + fallbackCount} países (${primaryCount} subnutrição + ${fallbackCount} insegurança alimentar)`,
  );
  console.log("Brasil (076):", ptCountries["076"]);
}

runHungerFetch().catch(console.error);
