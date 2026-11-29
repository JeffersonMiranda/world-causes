export interface ColorTheme {
  id: string;
  label: string;
  accent: string;
  scale: [string, string, string, string, string];
}

export const MAP_SURFACE_PALETTE = {
  oceanBg:
    "radial-gradient(circle at 50% 45%, #0084ff 0%, #005bb5 58%, #0a1f44 100%)",
  graticuleStroke: "#7dd3fc",
  countryStroke: "#0f172a",
  countryHoverStroke: "#ffffff",
  countrySelectedStroke: "#ffffff",
  defaultLand: "#f8fafc",
  // Cor discreta para países sem dados na PoC atual
  noDataLand: "#334155",
} as const;

export const COLOR_THEMES: ColorTheme[] = [
  {
    id: "neutral",
    label: "Base Clean",
    accent: "#0084ff",
    scale: ["#ffffff", "#f1f5f9", "#e2e8f0", "#cbd5e1", "#94a3b8"],
  },
  {
    id: "solar",
    label: "Calor & Crise",
    accent: "#ff1e56",
    scale: ["#fef08a", "#fde047", "#ff9f1c", "#ff3b30", "#e11d48"],
  },
  {
    id: "emerald",
    label: "Florestas & Vida",
    accent: "#00c853",
    scale: ["#d9f99d", "#86efac", "#22c55e", "#00b86b", "#0d9488"],
  },
  {
    id: "electric",
    label: "Energia & Clima",
    accent: "#9333ea",
    scale: ["#fde047", "#ff6bcb", "#e879f9", "#a855f7", "#6d28d9"],
  },
];
