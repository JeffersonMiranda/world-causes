import {
  ALPHA3_TO_NUMERIC,
  fetchIndicatorSeries,
  formatPctEn,
  formatPctPt,
  saveCauseJsonFiles,
  sleep,
} from "./worldBankClient";

function classifyGhgPerCapita(tonnes: number): 0 | 1 | 2 | 3 | 4 {
  if (tonnes <= 2.5) return 0;   // Muito bom
  if (tonnes <= 5.5) return 1;   // Bom
  if (tonnes <= 9.5) return 2;   // Moderado
  if (tonnes <= 15.0) return 3;  // Preocupante
  return 4;                      // Crítico
}

function computeGhgTrend(
  latest: number,
  oldest: number | null,
): "improving" | "stable" | "worsening" {
  if (oldest === null) return "stable";
  const diff = latest - oldest;
  if (diff <= -0.4) return "improving";
  if (diff >= 0.4) return "worsening";
  return "stable";
}

function formatGlobalSharePt(pct: number): string {
  if (pct < 0.1) return "<0,1%";
  return formatPctPt(pct);
}

function formatGlobalShareEn(pct: number): string {
  if (pct < 0.1) return "<0.1%";
  return formatPctEn(pct);
}

async function runClimateFetch() {
  console.time("Clima & Calor - Tempo total");
  console.log("Buscando indicadores EDGAR & OMS de Clima e Calor...");

  const ghgPerCapitaMap = await fetchIndicatorSeries("EN.GHG.ALL.PC.CE.AR5");
  await sleep(650);
  const ghgTotalMtMap = await fetchIndicatorSeries("EN.GHG.ALL.MT.CE.AR5");
  await sleep(650);
  const methaneMtMap = await fetchIndicatorSeries("EN.GHG.CH4.MT.CE.AR5");
  await sleep(650);
  const airExposureMap = await fetchIndicatorSeries("EN.ATM.PM25.MC.ZS");

  // Soma o total global mais recente entre os países mapeados para calcular a fatia (%)
  let globalTotalMt = 0;
  for (const iso3 of Object.keys(ALPHA3_TO_NUMERIC)) {
    const val = ghgTotalMtMap.get(iso3)?.[0]?.value;
    if (typeof val === "number" && val > 0) {
      globalTotalMt += val;
    }
  }

  const ptCountries: Record<string, unknown> = {};
  const enCountries: Record<string, unknown> = {};

  let mappedCount = 0;

  for (const [iso3, isoNumeric] of Object.entries(ALPHA3_TO_NUMERIC)) {
    const series = ghgPerCapitaMap.get(iso3);
    if (!series?.length) continue;

    mappedCount += 1;

    const latest = series[0]!;
    const oldest = series[series.length - 1] ?? null;

    const perCapita = Number(latest.value!.toFixed(1));
    const level = classifyGhgPerCapita(perCapita);
    const trend = computeGhgTrend(perCapita, oldest?.value ?? null);
    const year = Number(latest.date);

    const totalLatest = ghgTotalMtMap.get(iso3)?.[0];
    const methaneLatest = methaneMtMap.get(iso3)?.[0];
    const airLatest = airExposureMap.get(iso3)?.[0];

    const globalSharePct =
      totalLatest?.value && globalTotalMt > 0
        ? (totalLatest.value / globalTotalMt) * 100
        : null;

    const methaneSharePct =
      methaneLatest?.value && totalLatest?.value && totalLatest.value > 0
        ? Math.min(100, (methaneLatest.value / totalLatest.value) * 100)
        : null;

    const metricsPt = [
      {
        label: "Fatia global",
        value:
          globalSharePct !== null ? formatGlobalSharePt(globalSharePct) : "—",
        source: `EDGAR (${totalLatest?.date ?? year})`,
      },
      {
        label: "Parcela de metano",
        value: methaneSharePct !== null ? formatPctPt(methaneSharePct) : "—",
        source: `EDGAR (${methaneLatest?.date ?? year})`,
      },
      {
        label: "População em ar poluído",
        value: airLatest ? formatPctPt(airLatest.value!) : "—",
        source: `OMS (${airLatest?.date ?? year})`,
      },
    ];

    const metricsEn = [
      {
        label: "Global share",
        value:
          globalSharePct !== null ? formatGlobalShareEn(globalSharePct) : "—",
        source: `EDGAR (${totalLatest?.date ?? year})`,
      },
      {
        label: "Methane share",
        value: methaneSharePct !== null ? formatPctEn(methaneSharePct) : "—",
        source: `EDGAR (${methaneLatest?.date ?? year})`,
      },
      {
        label: "Population in polluted air",
        value: airLatest ? formatPctEn(airLatest.value!) : "—",
        source: `WHO (${airLatest?.date ?? year})`,
      },
    ];

    const perCapitaPt = perCapita.toFixed(1).replace(".", ",");
    const perCapitaEn = perCapita.toFixed(1);

    ptCountries[isoNumeric] = {
      level,
      rawValue: perCapita,
      metricType: "ghg_per_capita",
      year,
      trend,
      isTrending: level >= 3 && trend === "worsening",
      headlineMetric: `${perCapitaPt} t de gases de efeito estufa por pessoa (${year})`,
      metrics: metricsPt,
    };

    enCountries[isoNumeric] = {
      level,
      rawValue: perCapita,
      metricType: "ghg_per_capita",
      year,
      trend,
      isTrending: level >= 3 && trend === "worsening",
      headlineMetric: `${perCapitaEn} t of greenhouse gases per person (${year})`,
      metrics: metricsEn,
    };
  }

  saveCauseJsonFiles(
    "climate-heat",
    "EDGAR / WHO (World Bank API)",
    ptCountries,
    enCountries,
  );

  console.timeEnd("Clima & Calor - Tempo total");
  console.log(`Mapeados: ${mappedCount} países`);
  console.log("Brasil (076):", ptCountries["076"]);
}

runClimateFetch().catch(console.error);