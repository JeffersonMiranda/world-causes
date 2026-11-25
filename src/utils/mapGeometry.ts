import { geoDistance, geoEquirectangular, geoGraticule10, geoPath } from "d3-geo";
import type { Feature, Geometry } from "geojson";
import { feature } from "topojson-client";
import worldData from "world-atlas/countries-110m.json";

export interface CountryFeature {
  id: string;
  name: string;
  shortLabel: string;
  pathData: string;
  bounds: [[number, number], [number, number]];
  centroid: [number, number];
  area: number;
  mockLevel: number;
}

export interface RegionPreset {
  id: string;
  label: string;
  center: [number, number];
  desktopScale: number;
  mobileScale: number;
}

export const MAP_WIDTH = 960;
export const MAP_HEIGHT = 480;

export const REGION_PRESETS: RegionPreset[] = [
  {
    id: "world",
    label: "Mundo",
    center: [10, 14],
    desktopScale: 1,
    mobileScale: 1.7,
  },
  {
    id: "americas",
    label: "Américas",
    center: [-62, -10],
    desktopScale: 2.0,
    mobileScale: 2.7,
  },
  {
    id: "europe",
    label: "Europa",
    center: [14, 50],
    desktopScale: 2.8,
    mobileScale: 3.5,
  },
  {
    id: "africa",
    label: "África",
    center: [20, 2],
    desktopScale: 2.3,
    mobileScale: 2.9,
  },
  {
    id: "asia",
    label: "Ásia",
    center: [92, 28],
    desktopScale: 2.1,
    mobileScale: 2.7,
  },
  {
    id: "oceania",
    label: "Oceania",
    center: [138, -24],
    desktopScale: 2.6,
    mobileScale: 3.2,
  },
];

// Projeção retangular contínua (sem borda oval de globo)
const mapProjection = geoEquirectangular()
  .scale(152)
  .translate([MAP_WIDTH / 2, MAP_HEIGHT / 2 + 24]);

export function projectGeoPoint(coords: [number, number]): [number, number] {
  return mapProjection(coords) ?? [MAP_WIDTH / 2, MAP_HEIGHT / 2];
}

export function detectUserRegion(): RegionPreset {
  try {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
    const regionPrefix = timeZone.split("/")[0]?.toLowerCase() ?? "";

    if (regionPrefix === "america") return REGION_PRESETS[1] as RegionPreset;
    if (regionPrefix === "europe") return REGION_PRESETS[2] as RegionPreset;
    if (regionPrefix === "africa") return REGION_PRESETS[3] as RegionPreset;
    if (regionPrefix === "asia") return REGION_PRESETS[4] as RegionPreset;
    if (regionPrefix === "australia" || regionPrefix === "pacific") {
      return REGION_PRESETS[5] as RegionPreset;
    }
  } catch {
    // Fallback silencioso
  }
  return REGION_PRESETS[1] as RegionPreset;
}

interface CountryProperties {
  name?: string;
}

function hashCountryLevel(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) % 5;
  }
  return Math.abs(hash);
}

function formatShortLabel(name: string): string {
  const aliases: Record<string, string> = {
    "United States of America": "USA",
    "Democratic Republic of the Congo": "DRC",
    "Central African Republic": "CAR",
    "Republic of the Congo": "Congo",
    "United Kingdom": "UK",
    "Russian Federation": "Russia",
    "South Sudan": "S. Sudan",
    "Côte d'Ivoire": "Ivory Coast",
    "Bosnia and Herz.": "Bosnia",
    "Dominican Rep.": "Dom. Rep.",
    "Solomon Is.": "Solomon Is.",
    "Eq. Guinea": "Eq. Guinea",
  };
  return aliases[name] ?? name;
}

interface LabelBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

function boxesOverlap(a: LabelBox, b: LabelBox): boolean {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
}

function filterNonOverlappingLabels(
  countries: CountryFeature[],
): CountryFeature[] {
  const candidates = countries
    .filter(
      (c) =>
        c.area > 165 &&
        c.shortLabel.length <= 13 &&
        c.centroid[0] > 0 &&
        c.centroid[1] > 0,
    )
    .sort((a, b) => b.area - a.area);

  const placedBoxes: LabelBox[] = [];
  const accepted: CountryFeature[] = [];

  for (const country of candidates) {
    const [cx, cy] = country.centroid;
    const halfW = (country.shortLabel.length * 2.05) / 2 + 1.5;
    const halfH = 2.4;

    const box: LabelBox = {
      x0: cx - halfW,
      y0: cy - halfH,
      x1: cx + halfW,
      y1: cy + halfH,
    };

    const hasCollision = placedBoxes.some((existing) =>
      boxesOverlap(box, existing),
    );
    if (!hasCollision) {
      placedBoxes.push(box);
      accepted.push(country);
    }
  }

  return accepted;
}

export function buildMapScene() {
  const geoJson = feature(worldData, worldData.objects.countries);
  const pathGenerator = geoPath().projection(mapProjection);

  const graticulePath = pathGenerator(geoGraticule10()) ?? "";

  const countries: CountryFeature[] = geoJson.features
    .filter((item: Feature<Geometry, CountryProperties>) => item.id !== "010")
    .map((item: Feature<Geometry, CountryProperties>, index: number) => {
      const id = String(item.id ?? `country-${index}`);
      const name = item.properties?.name ?? "Desconhecido";
      const centroid = pathGenerator.centroid(item);
      return {
        id,
        name,
        shortLabel: formatShortLabel(name),
        pathData: pathGenerator(item) ?? "",
        bounds: pathGenerator.bounds(item),
        centroid: Number.isNaN(centroid[0]) ? [0, 0] : centroid,
        area: pathGenerator.area(item),
        mockLevel: hashCountryLevel(id),
      };
    })
    .filter((country) => country.pathData.length > 0);

  return {
    graticulePath,
    countries,
    labelableCountries: filterNonOverlappingLabels(countries),
  };
}

export function buildGeoTourOrder(
  startCountryId: string,
  countries: CountryFeature[],
  validIds?: Set<string>,
): CountryFeature[] {
  const pool = validIds
    ? countries.filter((c) => validIds.has(c.id) || c.id === startCountryId)
    : countries;

  const start = pool.find((c) => c.id === startCountryId);
  if (!start || pool.length <= 1) return pool;

  // Converte centroids [x, y] projetados de volta para [lon, lat] reais
  const coordsMap = new Map<string, [number, number]>();
  for (const country of pool) {
    const inverted = mapProjection.invert?.(country.centroid);
    coordsMap.set(country.id, inverted ?? [0, 0]);
  }

  const ordered: CountryFeature[] = [start];
  const visited = new Set<string>([start.id]);
  let currentCoords = coordsMap.get(start.id)!;

  while (ordered.length < pool.length) {
    let nearest: CountryFeature | null = null;
    let minDistance = Number.POSITIVE_INFINITY;

    for (const candidate of pool) {
      if (visited.has(candidate.id)) continue;
      const candidateCoords = coordsMap.get(candidate.id)!;
      const dist = geoDistance(currentCoords, candidateCoords);
      if (dist < minDistance) {
        minDistance = dist;
        nearest = candidate;
      }
    }

    if (!nearest) break;
    visited.add(nearest.id);
    ordered.push(nearest);
    currentCoords = coordsMap.get(nearest.id)!;
  }

  return ordered;
}