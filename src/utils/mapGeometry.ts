import { geoGraticule10, geoNaturalEarth1, geoPath } from "d3-geo";
import type { Feature, Geometry } from "geojson";
import { feature } from "topojson-client";
import worldData from "world-atlas/countries-50m.json";

export interface CountryFeature {
  id: string;
  name: string;
  pathData: string;
  bounds: [[number, number], [number, number]];
  centroid: [number, number];
  mockLevel: number;
}

export interface RegionPreset {
  id: string;
  label: string;
  x: number;
  y: number;
  scale: number;
}

export interface ColorTheme {
  id: string;
  label: string;
  accent: string;
  scale: [string, string, string, string, string];
}

export const MAP_WIDTH = 960;
export const MAP_HEIGHT = 500;

export const COLOR_THEMES: ColorTheme[] = [
  {
    id: "neutral",
    label: "Base Clean",
    accent: "#0284c7",
    scale: ["#cbd5e1", "#cbd5e1", "#cbd5e1", "#cbd5e1", "#cbd5e1"],
  },
  {
    id: "ocean",
    label: "Água & Clima",
    accent: "#0284c7",
    scale: ["#bae6fd", "#38bdf8", "#0284c7", "#1d4ed8", "#1e1b4b"],
  },
  {
    id: "heat",
    label: "Crise & Calor",
    accent: "#e11d48",
    scale: ["#fef08a", "#fb923c", "#f43f5e", "#be123c", "#4c0519"],
  },
  {
    id: "forest",
    label: "Florestas & Vida",
    accent: "#059669",
    scale: ["#bbf7d0", "#34d399", "#059669", "#065f46", "#022c22"],
  },
];

export const REGION_PRESETS: RegionPreset[] = [
  { id: "world", label: "Mundo", x: 0, y: 0, scale: 1 },
  { id: "americas", label: "Américas", x: -130, y: -70, scale: 1.95 },
  { id: "europe", label: "Europa", x: -860, y: -40, scale: 2.8 },
  { id: "africa", label: "África", x: -670, y: -230, scale: 2.3 },
  { id: "asia", label: "Ásia", x: -1020, y: -110, scale: 2.05 },
  { id: "oceania", label: "Oceania", x: -1580, y: -520, scale: 2.6 },
];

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

export function buildMapScene() {
  const geoJson = feature(worldData, worldData.objects.countries);

  const projection = geoNaturalEarth1()
    .scale(175)
    .translate([MAP_WIDTH / 2, MAP_HEIGHT / 2 + 15]);

  const pathGenerator = geoPath().projection(projection);

  const spherePath = pathGenerator({ type: "Sphere" }) ?? "";
  const graticulePath = pathGenerator(geoGraticule10()) ?? "";

  const countries: CountryFeature[] = geoJson.features
    .filter((item: Feature<Geometry, CountryProperties>) => item.id !== "010")
    .map((item: Feature<Geometry, CountryProperties>, index: number) => {
      const id = String(item.id ?? `country-${index}`);
      const centroid = pathGenerator.centroid(item);
      return {
        id,
        name: item.properties?.name ?? "Desconhecido",
        pathData: pathGenerator(item) ?? "",
        bounds: pathGenerator.bounds(item),
        centroid: Number.isNaN(centroid[0]) ? [0, 0] : centroid,
        mockLevel: hashCountryLevel(id),
      };
    })
    .filter((country) => country.pathData.length > 0);

  return {
    spherePath,
    graticulePath,
    countries,
  };
}