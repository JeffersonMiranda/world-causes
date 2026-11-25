import { geoGraticule10, geoNaturalEarth1, geoPath } from "d3-geo";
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
export const MAP_HEIGHT = 500;

export const REGION_PRESETS: RegionPreset[] = [
  {
    id: "world",
    label: "Mundo",
    center: [10, 12],
    desktopScale: 1,
    mobileScale: 1.5,
  },
  {
    id: "americas",
    label: "Américas",
    center: [-62, -12],
    desktopScale: 2.0,
    mobileScale: 2.6,
  },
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

const mapProjection = geoNaturalEarth1()
  .scale(175)
  .translate([MAP_WIDTH / 2, MAP_HEIGHT / 2 + 15]);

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
  if (name === "United States of America") return "USA";
  if (name === "Democratic Republic of the Congo") return "DR Congo";
  if (name === "Central African Republic") return "CAR";
  if (name === "United Kingdom") return "UK";
  if (name === "Russian Federation") return "Russia";
  return name.length > 14 ? `${name.slice(0, 12)}…` : name;
}

export function buildMapScene() {
  const geoJson = feature(worldData, worldData.objects.countries);
  const pathGenerator = geoPath().projection(mapProjection);

  const spherePath = pathGenerator({ type: "Sphere" }) ?? "";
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

  // Filtra apenas países com área visual suficiente para exibir rótulos no zoom
  const labelableCountries = countries.filter(
    (country) =>
      country.area > 110 &&
      country.centroid[0] > 0 &&
      country.centroid[1] > 0,
  );

  return {
    spherePath,
    graticulePath,
    countries,
    labelableCountries,
  };
}