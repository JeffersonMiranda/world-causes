import {
  ALPHA3_TO_NUMERIC,
  fetchIndicatorSeries,
  formatPctEn,
  formatPctPt,
  saveCauseJsonFiles,
  sleep,
} from "./worldBankClient";

function classifyLifeExpectancy(years: number): 0 | 1 | 2 | 3 | 4 {
  if (years >= 80) return 0; // Muito bom
  if (years >= 75) return 1; // Bom
  if (years >= 68) return 2; // Moderado
  if (years >= 60) return 3; // Preocupante
  return 4;                  // Crítico
}

function computeHealthTrend(
  latest: number,
  oldest: number | null,
): "improving" | "stable" | "worsening" {
  if (oldest === null) return "stable";
  const diff = latest - oldest;
  if (diff >= 0.8) return "improving";
  if (diff <= -0.8) return "worsening";
  return "stable";
}

async function runHealthFetch() {
  console.time("Saúde Básica - Tempo total");
  console.log("Buscando indicadores OMS & UNICEF de Saúde Básica...");

  const lifeExpMap = await fetchIndicatorSeries("SP.DYN.LE00.IN");
  await sleep(650);
  const infantMortMap = await fetchIndicatorSeries("SP.DYN.IMRT.IN");
  await sleep(650);
  const vaccineDtpMap = await fetchIndicatorSeries("SH.IMM.IDPT");
  await sleep(650);
  const physiciansMap = await fetchIndicatorSeries("SH.MED.PHYS.ZS");

  const ptCountries: Record<string, unknown> = {};
  const enCountries: Record<string, unknown> = {};

  let mappedCount = 0;

  for (const [iso3, isoNumeric] of Object.entries(ALPHA3_TO_NUMERIC)) {
    const series = lifeExpMap.get(iso3);
    if (!series?.length) continue;

    mappedCount += 1;

    const latest = series[0]!;
    const oldest = series[series.length - 1] ?? null;

    const years = Number(latest.value!.toFixed(1));
    const level = classifyLifeExpectancy(years);
    const trend = computeHealthTrend(years, oldest?.value ?? null);
    const year = Number(latest.date);

    const infantLatest = infantMortMap.get(iso3)?.[0];
    const vaccineLatest = vaccineDtpMap.get(iso3)?.[0];
    const physiciansLatest = physiciansMap.get(iso3)?.[0];

    const infantPt = infantLatest
      ? `${infantLatest.value!.toFixed(1).replace(".", ",")} / mil nasc.`
      : "—";
    const infantEn = infantLatest
      ? `${infantLatest.value!.toFixed(1)} / 1k births`
      : "—";

    const doctorsPt = physiciansLatest
      ? `${physiciansLatest.value!.toFixed(1).replace(".", ",")} / mil hab.`
      : "—";
    const doctorsEn = physiciansLatest
      ? `${physiciansLatest.value!.toFixed(1)} / 1k pop.`
      : "—";

    const metricsPt = [
      {
        label: "Mortalidade infantil",
        value: infantPt,
        source: `UNICEF (${infantLatest?.date ?? year})`,
      },
      {
        label: "Vacinação infantil",
        value: vaccineLatest ? formatPctPt(vaccineLatest.value!) : "—",
        source: `OMS (${vaccineLatest?.date ?? year})`,
      },
      {
        label: "Médicos disponíveis",
        value: doctorsPt,
        source: `OMS (${physiciansLatest?.date ?? year})`,
      },
    ];

    const metricsEn = [
      {
        label: "Infant mortality",
        value: infantEn,
        source: `UNICEF (${infantLatest?.date ?? year})`,
      },
      {
        label: "Child immunization",
        value: vaccineLatest ? formatPctEn(vaccineLatest.value!) : "—",
        source: `WHO (${vaccineLatest?.date ?? year})`,
      },
      {
        label: "Physicians available",
        value: doctorsEn,
        source: `WHO (${physiciansLatest?.date ?? year})`,
      },
    ];

    const yearsPt = years.toFixed(1).replace(".", ",");
    const yearsEn = years.toFixed(1);

    ptCountries[isoNumeric] = {
      level,
      rawValue: years,
      metricType: "life_expectancy",
      year,
      trend,
      isTrending: level >= 3 && trend === "worsening",
      headlineMetric: `${yearsPt} anos de expectativa de vida (${year})`,
      metrics: metricsPt,
    };

    enCountries[isoNumeric] = {
      level,
      rawValue: years,
      metricType: "life_expectancy",
      year,
      trend,
      isTrending: level >= 3 && trend === "worsening",
      headlineMetric: `${yearsEn} years life expectancy (${year})`,
      metrics: metricsEn,
    };
  }

  saveCauseJsonFiles(
    "basic-health",
    "WHO / UNICEF (World Bank API)",
    ptCountries,
    enCountries,
  );

  console.timeEnd("Saúde Básica - Tempo total");
  console.log(`Mapeados: ${mappedCount} países`);
  console.log("Brasil (076):", ptCountries["076"]);
}

runHealthFetch().catch(console.error);