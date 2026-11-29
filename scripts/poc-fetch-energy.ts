import {
  ALPHA3_TO_NUMERIC,
  fetchIndicatorSeries,
  formatPctEn,
  formatPctPt,
  saveCauseJsonFiles,
  sleep,
} from "./worldBankClient";

type EnergyMetricType = "final_consumption" | "electricity_output";

function classifyRenewableShare(pct: number): 0 | 1 | 2 | 3 | 4 {
  if (pct >= 60) return 0;
  if (pct >= 35) return 1;
  if (pct >= 18) return 2;
  if (pct >= 7) return 3;
  return 4;
}

function computeTrend(
  latest: number,
  oldest: number | null,
): "improving" | "stable" | "worsening" {
  if (oldest === null) return "stable";
  const diff = latest - oldest;
  if (diff >= 1.5) return "improving";
  if (diff <= -1.5) return "worsening";
  return "stable";
}

async function runEnergyFetch() {
  console.time("Energia Limpa - Tempo total");
  console.log(
    "Buscando indicadores IEA / IRENA / Banco Mundial de Energia Limpa...",
  );

  const finalEnergyMap = await fetchIndicatorSeries("EG.FEC.RNEW.ZS");
  await sleep(650);
  const elecOutputMap = await fetchIndicatorSeries("EG.ELC.RNEW.ZS");
  await sleep(650);
  const elecAccessMap = await fetchIndicatorSeries("EG.ELC.ACCS.ZS");
  await sleep(650);
  const cleanCookingMap = await fetchIndicatorSeries("EG.CFT.ACCS.ZS");
  await sleep(650);
  const co2PerCapitaMap = await fetchIndicatorSeries("EN.GHG.CO2.PC.CE.AR5");

  const ptCountries: Record<string, unknown> = {};
  const enCountries: Record<string, unknown> = {};

  let primaryCount = 0;
  let fallbackCount = 0;

  for (const [iso3, isoNumeric] of Object.entries(ALPHA3_TO_NUMERIC)) {
    const primarySeries = finalEnergyMap.get(iso3);
    const fallbackSeries = elecOutputMap.get(iso3);

    const activeSeries = primarySeries?.length ? primarySeries : fallbackSeries;
    if (!activeSeries?.length) continue;

    const metricType: EnergyMetricType = primarySeries?.length
      ? "final_consumption"
      : "electricity_output";

    if (metricType === "final_consumption") primaryCount += 1;
    else fallbackCount += 1;

    const latest = activeSeries[0]!;
    const oldest = activeSeries[activeSeries.length - 1] ?? null;

    const pct = Number(latest.value!.toFixed(1));
    const level = classifyRenewableShare(pct);
    const trend = computeTrend(pct, oldest?.value ?? null);
    const year = Number(latest.date);

    const elecAccessLatest = elecAccessMap.get(iso3)?.[0];
    const cleanCookingLatest = cleanCookingMap.get(iso3)?.[0];
    const co2Latest = co2PerCapitaMap.get(iso3)?.[0];

    const co2Pt = co2Latest
      ? `${co2Latest.value!.toFixed(1).replace(".", ",")} t/hab`
      : "—";
    const co2En = co2Latest ? `${co2Latest.value!.toFixed(1)} t/cap` : "—";

    const metricsPt = [
      {
        label: "Acesso à eletricidade",
        value: elecAccessLatest ? formatPctPt(elecAccessLatest.value!) : "—",
        source: `WDI (${elecAccessLatest?.date ?? year})`,
      },
      {
        label: "Cozinha limpa",
        value: cleanCookingLatest
          ? formatPctPt(cleanCookingLatest.value!)
          : "—",
        source: `WHO (${cleanCookingLatest?.date ?? year})`,
      },
      {
        label: "Emissões de CO₂",
        value: co2Pt,
        source: `EDGAR (${co2Latest?.date ?? year})`,
      },
    ];

    const metricsEn = [
      {
        label: "Electricity access",
        value: elecAccessLatest ? formatPctEn(elecAccessLatest.value!) : "—",
        source: `WDI (${elecAccessLatest?.date ?? year})`,
      },
      {
        label: "Clean cooking",
        value: cleanCookingLatest
          ? formatPctEn(cleanCookingLatest.value!)
          : "—",
        source: `WHO (${cleanCookingLatest?.date ?? year})`,
      },
      {
        label: "CO₂ emissions",
        value: co2En,
        source: `EDGAR (${co2Latest?.date ?? year})`,
      },
    ];

    const headlinePt =
      metricType === "final_consumption"
        ? `${formatPctPt(pct)} da energia total vem de fontes renováveis (${year})`
        : `${formatPctPt(pct)} da eletricidade gerada é renovável (${year})`;

    const headlineEn =
      metricType === "final_consumption"
        ? `${formatPctEn(pct)} of total energy from renewables (${year})`
        : `${formatPctEn(pct)} of electricity output from renewables (${year})`;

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
    "clean-energy",
    "World Bank / IEA / WHO / EDGAR",
    ptCountries,
    enCountries,
  );

  console.timeEnd("Energia Limpa - Tempo total");
  console.log(
    `Mapeados: ${primaryCount + fallbackCount} países (${primaryCount} consumo final + ${fallbackCount} geração elétrica)`,
  );
  console.log("Brasil (076):", ptCountries["076"]);
}

runEnergyFetch().catch(console.error);
