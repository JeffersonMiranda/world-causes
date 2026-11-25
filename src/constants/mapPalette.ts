export interface ColorTheme {
  id: string;
  label: string;
  accent: string;
  scale: [string, string, string, string, string];
}

export const MAP_SURFACE_PALETTE = {
  viewportBg: "radial-gradient(circle at 50% 45%, #0f294a 0%, #061326 100%)",
  oceanStart: "#0284c7",
  oceanMid: "#0369a1",
  oceanEnd: "#1e3a8a",
  oceanStroke: "#38bdf8",
  graticuleStroke: "#7dd3fc",
  // Fronteira escura nítida que destaca países claros sem sumir nos escuros
  countryStroke: "#334155",
  countryHoverStroke: "#facc15",
  countrySelectedStroke: "#ffffff",
  defaultLand: "#f1f5f9",
} as const;

export const COLOR_THEMES: ColorTheme[] = [
  {
    id: "neutral",
    label: "Base Clean",
    accent: "#0ea5e9",
    scale: ["#f8fafc", "#f1f5f9", "#e2e8f0", "#cbd5e1", "#94a3b8"],
  },
  {
    id: "solar",
    label: "Calor & Crise",
    accent: "#f43f5e",
    scale: ["#fef08a", "#facc15", "#fb923c", "#f43f5e", "#be123c"],
  },
  {
    id: "emerald",
    label: "Florestas & Vida",
    accent: "#10b981",
    scale: ["#d9f99d", "#4ade80", "#10b981", "#059669", "#047857"],
  },
  {
    id: "electric",
    label: "Energia & Clima",
    accent: "#a855f7",
    scale: ["#fde047", "#f472b6", "#c084fc", "#9333ea", "#6b21a8"],
  },
];