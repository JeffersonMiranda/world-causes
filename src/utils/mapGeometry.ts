import {
  type GeoPermissibleObjects,
  geoDistance,
  geoGraticule10,
  geoMercator,
  geoPath,
} from "d3-geo";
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

export interface MapScene {
  graticulePath: string;
  countries: CountryFeature[];
  labelableCountries: CountryFeature[];
}

type RawCountryFeature = GeoPermissibleObjects & {
  id?: string | number;
  properties?: {
    name?: string;
    [key: string]: unknown;
  };
};

interface LabelBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export const MAP_WIDTH = 960;
export const MAP_HEIGHT = 560;

const DEFAULT_FALLBACK_REGION: RegionPreset = {
  id: "americas",
  label: "Américas",
  center: [-64, -12],
  desktopScale: 2.0,
  mobileScale: 2.6,
};

export const REGION_PRESETS: RegionPreset[] = [
  {
    id: "world",
    label: "Mundo",
    center: [10, 20],
    desktopScale: 1,
    mobileScale: 1.7,
  },
  DEFAULT_FALLBACK_REGION,
  {
    id: "europe",
    label: "Europa",
    center: [14, 50],
    desktopScale: 2.8,
    mobileScale: 3.4,
  },
  {
    id: "africa",
    label: "África",
    center: [20, 2],
    desktopScale: 2.3,
    mobileScale: 2.8,
  },
  {
    id: "asia",
    label: "Ásia",
    center: [92, 28],
    desktopScale: 2.1,
    mobileScale: 2.6,
  },
  {
    id: "oceania",
    label: "Oceania",
    center: [138, -24],
    desktopScale: 2.6,
    mobileScale: 3.1,
  },
];

const SHORT_LABEL_ALIASES: Record<string, string> = {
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

const ANTARCTICA_ISO_NUMERIC = "010";

// Projeção Mercator conforme: preserva ângulos e orientação norte-sul real dos países
const mapProjection = geoMercator()
  .scale(152.8)
  .translate([MAP_WIDTH / 2, MAP_HEIGHT * 0.665]);

let cachedScene: MapScene | null = null;

function getRegionById(id: string): RegionPreset {
  return (
    REGION_PRESETS.find((region) => region.id === id) ?? DEFAULT_FALLBACK_REGION
  );
}

export function projectGeoPoint(coords: [number, number]): [number, number] {
  return mapProjection(coords) ?? [MAP_WIDTH / 2, MAP_HEIGHT / 2];
}

export function detectUserRegion(): RegionPreset {
  try {
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
    const regionPrefix = timeZone.split("/")[0]?.toLowerCase() ?? "";

    if (regionPrefix === "america") return getRegionById("americas");
    if (regionPrefix === "europe") return getRegionById("europe");
    if (regionPrefix === "africa") return getRegionById("africa");
    if (regionPrefix === "asia") return getRegionById("asia");
    if (regionPrefix === "australia" || regionPrefix === "pacific") {
      return getRegionById("oceania");
    }
  } catch {
    // Fallback silencioso caso Intl não esteja disponível
  }
  return DEFAULT_FALLBACK_REGION;
}

function hashCountryLevel(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) % 5;
  }
  return Math.abs(hash);
}

function formatShortLabel(name: string): string {
  return SHORT_LABEL_ALIASES[name] ?? name;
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
        c.area > 75 &&
        c.shortLabel.length <= 14 &&
        c.centroid[0] > 0 &&
        c.centroid[1] > 0,
    )
    .sort((a, b) => b.area - a.area);

  const placedBoxes: LabelBox[] = [];
  const accepted: CountryFeature[] = [];

  for (const country of candidates) {
    const [cx, cy] = country.centroid;
    // Largura real aproximada para font-size 3.6px + stroke 1.05px + margem entre vizinhos
    const estimatedTextWidth = Math.max(country.shortLabel.length, 5) * 2.25;
    const halfW = estimatedTextWidth / 2 + 2.2;
    const halfH = 2.8;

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

export function buildMapScene(): MapScene {
  if (cachedScene) return cachedScene;

  const topology = worldData as unknown as Parameters<typeof feature>[0];
  const countriesObject = worldData.objects.countries as unknown as Parameters<
    typeof feature
  >[1];
  const geoJson = feature(topology, countriesObject) as unknown as {
    features: RawCountryFeature[];
  };

  const pathGenerator = geoPath().projection(mapProjection);
  const graticulePath = pathGenerator(geoGraticule10()) ?? "";

  const countries: CountryFeature[] = geoJson.features
    .filter((item) => String(item.id ?? "") !== ANTARCTICA_ISO_NUMERIC)
    .map((item, index) => {
      const id = String(item.id ?? `country-${index}`);
      const name = item.properties?.name ?? "Desconhecido";
      const centroid = pathGenerator.centroid(item);

      return {
        id,
        name,
        shortLabel: formatShortLabel(name),
        pathData: pathGenerator(item) ?? "",
        bounds: pathGenerator.bounds(item),
        centroid: Number.isNaN(centroid[0])
          ? ([0, 0] as [number, number])
          : centroid,
        area: pathGenerator.area(item),
        mockLevel: hashCountryLevel(id),
      };
    })
    .filter((country) => country.pathData.length > 0);

  cachedScene = {
    graticulePath,
    countries,
    labelableCountries: filterNonOverlappingLabels(countries),
  };

  return cachedScene;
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

  const coordsMap = new Map<string, [number, number]>();
  for (const country of pool) {
    const inverted = mapProjection.invert?.(country.centroid);
    coordsMap.set(country.id, inverted ?? [0, 0]);
  }

  const ordered: CountryFeature[] = [start];
  const visited = new Set<string>([start.id]);
  let currentCoords: [number, number] = coordsMap.get(start.id) ?? [0, 0];

  while (ordered.length < pool.length) {
    let nearest: CountryFeature | null = null;
    let minDistance = Number.POSITIVE_INFINITY;

    for (const candidate of pool) {
      if (visited.has(candidate.id)) continue;
      const candidateCoords = coordsMap.get(candidate.id) ?? [0, 0];
      const dist = geoDistance(currentCoords, candidateCoords);
      if (dist < minDistance) {
        minDistance = dist;
        nearest = candidate;
      }
    }

    if (!nearest) break;
    visited.add(nearest.id);
    ordered.push(nearest);
    currentCoords = coordsMap.get(nearest.id) ?? [0, 0];
  }

  return ordered;
}
