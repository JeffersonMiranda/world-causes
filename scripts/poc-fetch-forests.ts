import {
  ALPHA3_TO_NUMERIC,
  fetchIndicatorSeries,
  formatPctEn,
  formatPctPt,
  saveCauseJsonFiles,
  sleep,
} from "./worldBankClient";

function classifyForestCover(pct: number): 0 | 1 | 2 | 3 | 4 {
  if (pct >= 50) return 0; // Floresta densa / Muito bom
  if (pct >= 35) return 1; // Boa cobertura
  if (pct >= 20) return 2; // Cobertura moderada
  if (pct >= 8) return 3;  // Baixa cobertura / Preocupante
  return 4;                // Crítico / Muito baixa cobertura
}

function computeForestTrend(
  latest: number,
  oldest: number | null,
): "improving" | "stable" | "worsening" {
  if (oldest === null) return "stable";
  const diff = latest - oldest;
  if (diff >= 0.4) return "improving";
  if (diff <= -0.4) return "worsening";
  return "stable";
}

function formatAreaKm2Pt(area: number): string {
  if (area >= 1_000_000) {
    return `${(area / 1_000_000).toFixed(2).replace(".", ",")} mi km²`;
  }
  if (area >= 1_000) {
    return `${Math.round(area / 1_000)} mil km²`;
  }
  return `${Math.round(area)} km²`;
}

function formatAreaKm2En(area: number): string {
  if (area >= 1_000_000) {
    return `${(area / 1_000_000).toFixed(2)}M km²`;
  }
  if (area >= 1_000) {
    return `${Math.round(area / 1_000)}K km²`;
  }
  return `${Math.round(area)} km²`;
}

async function runForestsFetch() {
  console.time("Florestas Vivas - Tempo total");
  console.log("Buscando indicadores FAO & UNEP de Florestas Vivas...");

  const forestPctMap = await fetchIndicatorSeries("AG.LND.FRST.ZS");
  await sleep(650);
  const protectedAreaMap = await fetchIndicatorSeries("ER.LND.PTLD.ZS");
  await sleep(650);
  const agriLandMap = await fetchIndicatorSeries("AG.LND.AGRI.ZS");
  await sleep(650);
  const forestAreaKm2Map = await fetchIndicatorSeries("AG.LND.FRST.K2");

  const ptCountries: Record<string, unknown> = {};
  const enCountries: Record<string, unknown> = {};

  let mappedCount = 0;

  for (const [iso3, isoNumeric] of Object.entries(ALPHA3_TO_NUMERIC)) {
    const series = forestPctMap.get(iso3);
    if (!series?.length) continue;

    mappedCount += 1;

    const latest = series[0]!;
    const oldest = series[series.length - 1] ?? null;

    const pct = Number(latest.value!.toFixed(1));
    const level = classifyForestCover(pct);
    const trend = computeForestTrend(pct, oldest?.value ?? null);
    const year = Number(latest.date);

    const protectedLatest = protectedAreaMap.get(iso3)?.[0];
    const agriLatest = agriLandMap.get(iso3)?.[0];
    const areaKm2Latest = forestAreaKm2Map.get(iso3)?.[0];

    const metricsPt = [
      {
        label: "Áreas protegidas",
        value: protectedLatest ? formatPctPt(protectedLatest.value!) : "—",
        source: `UNEP (${protectedLatest?.date ?? year})`,
      },
      {
        label: "Terra agrícola",
        value: agriLatest ? formatPctPt(agriLatest.value!) : "—",
        source: `FAO (${agriLatest?.date ?? year})`,
      },
      {
        label: "Área florestal",
        value: areaKm2Latest ? formatAreaKm2Pt(areaKm2Latest.value!) : "—",
        source: `FAO (${areaKm2Latest?.date ?? year})`,
      },
    ];

    const metricsEn = [
      {
        label: "Protected areas",
        value: protectedLatest ? formatPctEn(protectedLatest.value!) : "—",
        source: `UNEP (${protectedLatest?.date ?? year})`,
      },
      {
        label: "Agricultural land",
        value: agriLatest ? formatPctEn(agriLatest.value!) : "—",
        source: `FAO (${agriLatest?.date ?? year})`,
      },
      {
        label: "Forest area",
        value: areaKm2Latest ? formatAreaKm2En(areaKm2Latest.value!) : "—",
        source: `FAO (${areaKm2Latest?.date ?? year})`,
      },
    ];

    ptCountries[isoNumeric] = {
      level,
      rawValue: pct,
      metricType: "forest_cover",
      year,
      trend,
      isTrending: trend === "worsening",
      headlineMetric: `${formatPctPt(pct)} do território coberto por florestas (${year})`,
      metrics: metricsPt,
    };

    enCountries[isoNumeric] = {
      level,
      rawValue: pct,
      metricType: "forest_cover",
      year,
      trend,
      isTrending: trend === "worsening",
      headlineMetric: `${formatPctEn(pct)} of land area covered by forests (${year})`,
      metrics: metricsEn,
    };
  }

  saveCauseJsonFiles(
    "living-forests",
    "FAO / UNEP-WCMC (World Bank API)",
    ptCountries,
    enCountries,
  );

  console.timeEnd("Florestas Vivas - Tempo total");
  console.log(`Mapeados: ${mappedCount} países`);
  console.log("Brasil (076):", ptCountries["076"]);
}

runForestsFetch().catch(console.error);